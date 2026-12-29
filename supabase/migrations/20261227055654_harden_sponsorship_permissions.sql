-- Proposed Migration: 20261227060000_harden_sponsorship_permissions.sql
-- Hardens table/column grants, sponsor application review RLS policy,
-- anon privileges, and SECURITY DEFINER trigger function EXECUTE privileges.
--
-- Does NOT modify existing table schemas, trigger definitions, function owners,
-- or public.notifications. Wrapped in a transaction for atomic rollback.

begin;

-- A. public.profiles: prevent authenticated users from modifying role, id, or created_at.
revoke update on table public.profiles from authenticated;
grant update (full_name, city) on table public.profiles to authenticated;

-- B. public.opportunity_applications: restrict sponsor review updates strictly to
--    pending -> accepted/rejected and prevent altering athlete_id, opportunity_id, or message.
revoke update on table public.opportunity_applications from authenticated;
grant update (status, updated_at) on table public.opportunity_applications to authenticated;

drop policy if exists "Sponsors review applications" on public.opportunity_applications;
create policy "Sponsors review applications"
  on public.opportunity_applications
  for update
  to authenticated
  using (
    status = 'pending'::text
    and exists (
      select 1
      from public.sponsorship_opportunities o
      where o.id = opportunity_applications.opportunity_id
        and o.sponsor_id = (select auth.uid())
    )
  )
  with check (
    status = any (array['accepted'::text, 'rejected'::text])
    and exists (
      select 1
      from public.sponsorship_opportunities o
      where o.id = opportunity_applications.opportunity_id
        and o.sponsor_id = (select auth.uid())
    )
  );

-- C. public.sponsorship_offers: prevent altering amount, currency, title, message,
--    sponsor_id, athlete_id, or opportunity_id during accept/reject/withdraw updates.
revoke update on table public.sponsorship_offers from authenticated;
grant update (status, updated_at) on table public.sponsorship_offers to authenticated;

-- D. Remove unnecessary direct table grants from anon on the 6 original tables.
--    (public.notifications already has no anon grants; PUBLIC has no grants on any table.)
revoke all on table public.profiles from anon;
revoke all on table public.athlete_profiles from anon;
revoke all on table public.sponsor_profiles from anon;
revoke all on table public.sponsorship_opportunities from anon;
revoke all on table public.opportunity_applications from anon;
revoke all on table public.sponsorship_offers from anon;

-- E. Revoke RPC EXECUTE privileges on trigger/event-trigger functions.
--    Both triggers remain fully operational; postgres and service_role keep EXECUTE.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

commit;
