-- Proposed Migration: Create in-app notifications table, indexes, RLS policies,
-- and tamper-resistant notification creation RPC for SponsorPath (Phase 7).
--
-- Verified against live Supabase project `sponsorpath` (mupbljnqobqquspgwzju):
--   - public.profiles (id, role, full_name)
--   - public.sponsor_profiles (user_id, company_name)
--   - public.sponsorship_opportunities (id, sponsor_id, title)
--   - public.opportunity_applications (id, opportunity_id, athlete_id, status)
--   - public.sponsorship_offers (id, sponsor_id, athlete_id, title, status)
--
-- Does NOT modify any existing tables, columns, triggers, or RLS policies.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (
    type in (
      'application_received',
      'application_accepted',
      'application_rejected',
      'offer_received',
      'offer_accepted',
      'offer_rejected'
    )
  ),
  title text not null check (char_length(trim(title)) between 1 and 140),
  message text not null check (char_length(trim(message)) between 1 and 500),
  entity_type text not null check (
    entity_type in ('application', 'opportunity', 'offer')
  ),
  entity_id uuid not null,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.notifications is
  'In-app notifications for SponsorPath athletes and sponsors.';

-- Fast lookup for recent notifications per user.
create index if not exists idx_notifications_recipient_created_at
  on public.notifications (recipient_id, created_at desc);

-- Fast unread badge count and unread filtering per user.
create index if not exists idx_notifications_recipient_unread
  on public.notifications (recipient_id)
  where is_read = false;

-- Deduplication guarantee: prevents duplicate notifications for the same event.
create unique index if not exists idx_notifications_unique_event
  on public.notifications (recipient_id, type, entity_type, entity_id);

-- Strict Row Level Security
alter table public.notifications enable row level security;

-- Revoke broad client write privileges; only allow reading, deleting,
-- and updating read state on a user's own notifications.
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (is_read, read_at) on public.notifications to authenticated;

drop policy if exists "Users can view their own notifications" on public.notifications;
create policy "Users can view their own notifications"
  on public.notifications
  for select
  to authenticated
  using ((select auth.uid()) = recipient_id);

drop policy if exists "Users can update read state of their own notifications" on public.notifications;
create policy "Users can update read state of their own notifications"
  on public.notifications
  for update
  to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

drop policy if exists "Users can delete their own notifications" on public.notifications;
create policy "Users can delete their own notifications"
  on public.notifications
  for delete
  to authenticated
  using ((select auth.uid()) = recipient_id);

-- Intentionally NO INSERT policy for anon or authenticated roles.
-- Notifications cannot be inserted directly from the client or forged for another user.

-- Tamper-resistant SECURITY DEFINER RPC called by authenticated server actions.
-- It does NOT accept recipient_id, title, message, or entity_type from callers:
-- all values are derived strictly from authoritative database rows after verifying
-- that auth.uid() is the authorized actor for that real event/status.
create or replace function public.create_event_notification(
  p_type text,
  p_entity_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_recipient_id uuid;
  v_entity_type text;
  v_title text;
  v_message text;
  v_actor_name text;
  v_item_title text;
  v_notification_id uuid;
begin
  v_actor_id := auth.uid();
  if v_actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_entity_id is null then
    raise exception 'Entity identifier is required' using errcode = '22023';
  end if;

  if p_type = 'application_received' then
    select o.sponsor_id, left(coalesce(nullif(trim(o.title), ''), 'your opportunity'), 120)
      into v_recipient_id, v_item_title
    from public.opportunity_applications a
    join public.sponsorship_opportunities o on o.id = a.opportunity_id
    where a.id = p_entity_id
      and a.athlete_id = v_actor_id
      and a.status = 'pending';

    if v_recipient_id is null or v_recipient_id = v_actor_id then
      return null;
    end if;

    select left(coalesce(nullif(trim(p.full_name), ''), 'An athlete'), 80)
      into v_actor_name
    from public.profiles p
    where p.id = v_actor_id;

    v_entity_type := 'application';
    v_title := 'New application received';
    v_message := format(
      '%s applied to "%s".',
      coalesce(v_actor_name, 'An athlete'),
      v_item_title
    );

  elsif p_type in ('application_accepted', 'application_rejected') then
    select a.athlete_id, left(coalesce(nullif(trim(o.title), ''), 'an opportunity'), 120)
      into v_recipient_id, v_item_title
    from public.opportunity_applications a
    join public.sponsorship_opportunities o on o.id = a.opportunity_id
    where a.id = p_entity_id
      and o.sponsor_id = v_actor_id
      and a.status = case
        when p_type = 'application_accepted' then 'accepted'
        else 'rejected'
      end;

    if v_recipient_id is null or v_recipient_id = v_actor_id then
      return null;
    end if;

    select left(coalesce(nullif(trim(sp.company_name), ''), 'A sponsor'), 80)
      into v_actor_name
    from public.sponsor_profiles sp
    where sp.user_id = v_actor_id;

    v_entity_type := 'application';
    if p_type = 'application_accepted' then
      v_title := 'Application accepted';
      v_message := format(
        '%s accepted your application for "%s".',
        coalesce(v_actor_name, 'A sponsor'),
        v_item_title
      );
    else
      v_title := 'Application rejected';
      v_message := format(
        '%s rejected your application for "%s".',
        coalesce(v_actor_name, 'A sponsor'),
        v_item_title
      );
    end if;

  elsif p_type = 'offer_received' then
    select off.athlete_id, left(coalesce(nullif(trim(off.title), ''), 'Sponsorship offer'), 120)
      into v_recipient_id, v_item_title
    from public.sponsorship_offers off
    where off.id = p_entity_id
      and off.sponsor_id = v_actor_id
      and off.status = 'pending';

    if v_recipient_id is null or v_recipient_id = v_actor_id then
      return null;
    end if;

    select left(coalesce(nullif(trim(sp.company_name), ''), 'A sponsor'), 80)
      into v_actor_name
    from public.sponsor_profiles sp
    where sp.user_id = v_actor_id;

    v_entity_type := 'offer';
    v_title := 'New sponsorship offer';
    v_message := format(
      '%s sent you an offer: "%s".',
      coalesce(v_actor_name, 'A sponsor'),
      v_item_title
    );

  elsif p_type in ('offer_accepted', 'offer_rejected') then
    select off.sponsor_id, left(coalesce(nullif(trim(off.title), ''), 'Sponsorship offer'), 120)
      into v_recipient_id, v_item_title
    from public.sponsorship_offers off
    where off.id = p_entity_id
      and off.athlete_id = v_actor_id
      and off.status = case
        when p_type = 'offer_accepted' then 'accepted'
        else 'rejected'
      end;

    if v_recipient_id is null or v_recipient_id = v_actor_id then
      return null;
    end if;

    select left(coalesce(nullif(trim(p.full_name), ''), 'An athlete'), 80)
      into v_actor_name
    from public.profiles p
    where p.id = v_actor_id;

    v_entity_type := 'offer';
    if p_type = 'offer_accepted' then
      v_title := 'Sponsorship offer accepted';
      v_message := format(
        '%s accepted your offer "%s".',
        coalesce(v_actor_name, 'An athlete'),
        v_item_title
      );
    else
      v_title := 'Sponsorship offer rejected';
      v_message := format(
        '%s rejected your offer "%s".',
        coalesce(v_actor_name, 'An athlete'),
        v_item_title
      );
    end if;

  else
    raise exception 'Unsupported notification type: %', p_type using errcode = '22023';
  end if;

  insert into public.notifications (
    recipient_id,
    type,
    title,
    message,
    entity_type,
    entity_id,
    is_read
  )
  values (
    v_recipient_id,
    p_type,
    left(v_title, 140),
    left(v_message, 500),
    v_entity_type,
    p_entity_id,
    false
  )
  on conflict (recipient_id, type, entity_type, entity_id) do nothing
  returning id into v_notification_id;

  return v_notification_id;
end;
$$;

revoke execute on function public.create_event_notification(text, uuid) from public, anon;
grant execute on function public.create_event_notification(text, uuid) to authenticated;
