-- Proposed Migration: 20261229134500_add_smart_matching.sql
-- Phase 8 (Stage 1): AI-Powered Smart Matching database layer for SponsorPath.
--
-- Scope (strictly additive — does NOT modify existing tables, columns, triggers,
-- migration history, or RLS policies on the 7 existing public tables):
--   1. Enable pgvector (`vector`) in the `extensions` schema (v0.8.2 available).
--   2. Create `public.athlete_embeddings` and `public.opportunity_embeddings` (384-dim).
--   3. Create `public.match_explanations` (Groq explanation cache, TTL 30 days).
--   4. Create HNSW cosine indexes and supporting B-tree indexes.
--   5. Enable RLS and enforce least-privilege grants (zero anon access, zero direct
--      Data API exposure of raw embedding vectors).
--   6. Create 6 locked-down SECURITY DEFINER RPCs with `set search_path = ''`,
--      fully qualified object references, strict internal auth/role/ownership/
--      eligibility checks, and EXECUTE restricted strictly to `authenticated`.
--      (Cache writes to `public.match_explanations` are intentionally omitted
--      here and reserved for a future trusted server-side writer.)
--
-- Do NOT apply without explicit review and approval.

begin;

-- -----------------------------------------------------------------------------
-- 1. pgvector extension (installed into `extensions` alongside pgcrypto/uuid-ossp)
-- -----------------------------------------------------------------------------
create extension if not exists vector with schema extensions;

-- -----------------------------------------------------------------------------
-- 2. Embedding tables (isolated from existing profile/opportunity tables)
--    Raw vectors are never granted to `anon` or `authenticated` for direct reads.
-- -----------------------------------------------------------------------------
create table if not exists public.athlete_embeddings (
  athlete_id uuid primary key references public.athlete_profiles (user_id) on delete cascade,
  embedding extensions.vector(384) not null,
  model_name text not null check (pg_catalog.char_length(pg_catalog.btrim(model_name)) between 1 and 120),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint athlete_embeddings_finite_nonzero_norm check (
    extensions.vector_norm(embedding) > 0::double precision
    and extensions.vector_norm(embedding) < 'Infinity'::double precision
  )
);

comment on table public.athlete_embeddings is
  '384-dimensional semantic embeddings for athlete profiles (Xenova/all-MiniLM-L6-v2). Not directly readable via Data API.';

create table if not exists public.opportunity_embeddings (
  opportunity_id uuid primary key references public.sponsorship_opportunities (id) on delete cascade,
  embedding extensions.vector(384) not null,
  model_name text not null check (pg_catalog.char_length(pg_catalog.btrim(model_name)) between 1 and 120),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint opportunity_embeddings_finite_nonzero_norm check (
    extensions.vector_norm(embedding) > 0::double precision
    and extensions.vector_norm(embedding) < 'Infinity'::double precision
  )
);

comment on table public.opportunity_embeddings is
  '384-dimensional semantic embeddings for sponsorship opportunities (Xenova/all-MiniLM-L6-v2). Not directly readable via Data API.';

-- -----------------------------------------------------------------------------
-- 3. Groq explanation cache table
-- -----------------------------------------------------------------------------
create table if not exists public.match_explanations (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  opportunity_id uuid not null references public.sponsorship_opportunities (id) on delete cascade,
  athlete_id uuid not null references public.athlete_profiles (user_id) on delete cascade,
  audience text not null check (audience in ('sponsor', 'athlete')),
  score_snapshot smallint not null check (score_snapshot between 0 and 100),
  input_hash text not null check (input_hash ~ '^[0-9a-f]{64}$'),
  explanation text not null check (pg_catalog.char_length(pg_catalog.btrim(explanation)) between 1 and 400),
  model_name text not null check (pg_catalog.char_length(pg_catalog.btrim(model_name)) between 1 and 120),
  source text not null default 'groq' check (source = 'groq'),
  created_at timestamptz not null default pg_catalog.now(),
  expires_at timestamptz not null default (pg_catalog.now() + interval '30 days'),
  constraint match_explanations_valid_expiry check (expires_at > created_at),
  constraint match_explanations_unique_pair_audience unique (opportunity_id, athlete_id, audience)
);

comment on table public.match_explanations is
  'Cached Groq-generated match explanations scoped by opportunity, athlete, and viewer audience.';

-- -----------------------------------------------------------------------------
-- 4. Indexes (HNSW cosine for vectors + supporting B-tree indexes)
-- -----------------------------------------------------------------------------
create index if not exists idx_athlete_embeddings_hnsw
  on public.athlete_embeddings
  using hnsw (embedding extensions.vector_cosine_ops)
  with (m = 16, ef_construction = 64);

create index if not exists idx_opportunity_embeddings_hnsw
  on public.opportunity_embeddings
  using hnsw (embedding extensions.vector_cosine_ops)
  with (m = 16, ef_construction = 64);

create index if not exists idx_match_explanations_athlete_audience
  on public.match_explanations (athlete_id, audience);

create index if not exists idx_match_explanations_expires_at
  on public.match_explanations (expires_at);

-- -----------------------------------------------------------------------------
-- 5. Row Level Security & Least-Privilege Grants
-- -----------------------------------------------------------------------------
alter table public.athlete_embeddings enable row level security;
alter table public.opportunity_embeddings enable row level security;
alter table public.match_explanations enable row level security;

-- Lock down raw embedding tables completely from client/Data API roles.
-- All reads/writes occur exclusively through the validated SECURITY DEFINER RPCs below.
revoke all on table public.athlete_embeddings from public, anon, authenticated;
revoke all on table public.opportunity_embeddings from public, anon, authenticated;

-- No INSERT/UPDATE/DELETE grants, policies, or client-callable write RPCs for
-- anon/authenticated on match_explanations. Writes are reserved for a future
-- trusted server-side path. Authenticated users may only SELECT their own valid,
-- audience-appropriate explanations.
revoke all on table public.match_explanations from public, anon, authenticated;
grant select on table public.match_explanations to authenticated;

drop policy if exists "Athletes view own match explanations" on public.match_explanations;
create policy "Athletes view own match explanations"
  on public.match_explanations
  for select
  to authenticated
  using (
    audience = 'athlete'
    and athlete_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'athlete'
    )
    and exists (
      select 1
      from public.sponsorship_opportunities o
      where o.id = match_explanations.opportunity_id
        and o.status = 'open'
    )
  );

drop policy if exists "Sponsors view owned opportunity match explanations" on public.match_explanations;
create policy "Sponsors view owned opportunity match explanations"
  on public.match_explanations
  for select
  to authenticated
  using (
    audience = 'sponsor'
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'sponsor'
    )
    and exists (
      select 1
      from public.sponsorship_opportunities o
      where o.id = match_explanations.opportunity_id
        and o.sponsor_id = (select auth.uid())
    )
    and exists (
      select 1
      from public.athlete_profiles ap
      join public.profiles tp
        on tp.id = ap.user_id
      where ap.user_id = match_explanations.athlete_id
        and ap.verification_status = 'verified'
        and tp.role = 'athlete'
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Secure SECURITY DEFINER RPC Functions
--    Every function sets `search_path = ''`, uses fully qualified object names,
--    validates `auth.uid()`, role, ownership, eligibility, and inputs, never
--    returns raw embedding vectors, and revokes EXECUTE from PUBLIC and anon.
-- -----------------------------------------------------------------------------

-- 6a. Check current athlete's embedding metadata (no vector returned)
create or replace function public.get_athlete_embedding_status()
returns table (
  has_embedding boolean,
  model_name text,
  content_hash text,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
begin
  v_actor_id := auth.uid();
  if v_actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_actor_id
      and p.role = 'athlete'
  ) then
    raise exception 'Only authenticated athletes can check athlete embedding status' using errcode = '42501';
  end if;

  return query
  select
    true,
    ae.model_name,
    ae.content_hash,
    ae.updated_at
  from public.athlete_embeddings ae
  where ae.athlete_id = v_actor_id;

  if not found then
    return query select false, null::text, null::text, null::timestamptz;
  end if;
end;
$$;

-- 6b. Check owned opportunity's embedding metadata (no vector returned)
create or replace function public.get_opportunity_embedding_status(
  p_opportunity_id uuid
)
returns table (
  has_embedding boolean,
  model_name text,
  content_hash text,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
begin
  v_actor_id := auth.uid();
  if v_actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_opportunity_id is null then
    raise exception 'Opportunity identifier is required' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_actor_id
      and p.role = 'sponsor'
  ) then
    raise exception 'Only authenticated sponsors can check opportunity embedding status' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.sponsorship_opportunities o
    where o.id = p_opportunity_id
      and o.sponsor_id = v_actor_id
  ) then
    raise exception 'Opportunity not found or access denied' using errcode = '42501';
  end if;

  return query
  select
    true,
    oe.model_name,
    oe.content_hash,
    oe.updated_at
  from public.opportunity_embeddings oe
  where oe.opportunity_id = p_opportunity_id;

  if not found then
    return query select false, null::text, null::text, null::timestamptz;
  end if;
end;
$$;

-- 6c. Upsert the authenticated athlete's own embedding (L2-normalized server-side)
create or replace function public.upsert_athlete_embedding(
  p_embedding real[],
  p_model_name text,
  p_content_hash text
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_model_name text;
  v_content_hash text;
  v_raw_vector extensions.vector(384);
  v_norm double precision;
  v_normalized_vector extensions.vector(384);
  v_updated_at timestamptz;
begin
  v_actor_id := auth.uid();
  if v_actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_actor_id
      and p.role = 'athlete'
  ) then
    raise exception 'Only authenticated athletes can store an athlete embedding' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.athlete_profiles ap
    where ap.user_id = v_actor_id
  ) then
    raise exception 'Athlete profile must exist before storing an embedding' using errcode = '23503';
  end if;

  v_model_name := pg_catalog.btrim(coalesce(p_model_name, ''));
  if pg_catalog.char_length(v_model_name) not between 1 and 120 then
    raise exception 'Model name must be between 1 and 120 characters' using errcode = '22023';
  end if;

  v_content_hash := pg_catalog.lower(pg_catalog.btrim(coalesce(p_content_hash, '')));
  if v_content_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Content hash must be a 64-character lowercase SHA-256 hex digest' using errcode = '22023';
  end if;

  if p_embedding is null
     or pg_catalog.array_ndims(p_embedding) is distinct from 1
     or pg_catalog.array_length(p_embedding, 1) is distinct from 384 then
    raise exception 'Embedding must be a 1-dimensional array of exactly 384 numbers' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.unnest(p_embedding) as v(val)
    where v.val is null
       or v.val = 'NaN'::real
       or v.val = 'Infinity'::real
       or v.val = '-Infinity'::real
  ) then
    raise exception 'Embedding values must all be finite numbers' using errcode = '22023';
  end if;

  v_raw_vector := p_embedding::extensions.vector(384);
  v_norm := extensions.vector_norm(v_raw_vector);

  if v_norm is null
     or v_norm <= 0::double precision
     or not (v_norm < 'Infinity'::double precision) then
    raise exception 'Embedding norm must be a positive finite number' using errcode = '22023';
  end if;

  v_normalized_vector := extensions.l2_normalize(v_raw_vector);

  insert into public.athlete_embeddings (
    athlete_id,
    embedding,
    model_name,
    content_hash,
    updated_at
  )
  values (
    v_actor_id,
    v_normalized_vector,
    v_model_name,
    v_content_hash,
    pg_catalog.now()
  )
  on conflict (athlete_id) do update
    set embedding = excluded.embedding,
        model_name = excluded.model_name,
        content_hash = excluded.content_hash,
        updated_at = pg_catalog.now()
  returning updated_at into v_updated_at;

  return v_updated_at;
end;
$$;

-- 6d. Upsert an embedding for a sponsor-owned opportunity (L2-normalized server-side)
create or replace function public.upsert_opportunity_embedding(
  p_opportunity_id uuid,
  p_embedding real[],
  p_model_name text,
  p_content_hash text
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_model_name text;
  v_content_hash text;
  v_raw_vector extensions.vector(384);
  v_norm double precision;
  v_normalized_vector extensions.vector(384);
  v_updated_at timestamptz;
begin
  v_actor_id := auth.uid();
  if v_actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_opportunity_id is null then
    raise exception 'Opportunity identifier is required' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_actor_id
      and p.role = 'sponsor'
  ) then
    raise exception 'Only authenticated sponsors can store an opportunity embedding' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.sponsorship_opportunities o
    where o.id = p_opportunity_id
      and o.sponsor_id = v_actor_id
  ) then
    raise exception 'Opportunity not found or access denied' using errcode = '42501';
  end if;

  v_model_name := pg_catalog.btrim(coalesce(p_model_name, ''));
  if pg_catalog.char_length(v_model_name) not between 1 and 120 then
    raise exception 'Model name must be between 1 and 120 characters' using errcode = '22023';
  end if;

  v_content_hash := pg_catalog.lower(pg_catalog.btrim(coalesce(p_content_hash, '')));
  if v_content_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Content hash must be a 64-character lowercase SHA-256 hex digest' using errcode = '22023';
  end if;

  if p_embedding is null
     or pg_catalog.array_ndims(p_embedding) is distinct from 1
     or pg_catalog.array_length(p_embedding, 1) is distinct from 384 then
    raise exception 'Embedding must be a 1-dimensional array of exactly 384 numbers' using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.unnest(p_embedding) as v(val)
    where v.val is null
       or v.val = 'NaN'::real
       or v.val = 'Infinity'::real
       or v.val = '-Infinity'::real
  ) then
    raise exception 'Embedding values must all be finite numbers' using errcode = '22023';
  end if;

  v_raw_vector := p_embedding::extensions.vector(384);
  v_norm := extensions.vector_norm(v_raw_vector);

  if v_norm is null
     or v_norm <= 0::double precision
     or not (v_norm < 'Infinity'::double precision) then
    raise exception 'Embedding norm must be a positive finite number' using errcode = '22023';
  end if;

  v_normalized_vector := extensions.l2_normalize(v_raw_vector);

  insert into public.opportunity_embeddings (
    opportunity_id,
    embedding,
    model_name,
    content_hash,
    updated_at
  )
  values (
    p_opportunity_id,
    v_normalized_vector,
    v_model_name,
    v_content_hash,
    pg_catalog.now()
  )
  on conflict (opportunity_id) do update
    set embedding = excluded.embedding,
        model_name = excluded.model_name,
        content_hash = excluded.content_hash,
        updated_at = pg_catalog.now()
  returning updated_at into v_updated_at;

  return v_updated_at;
end;
$$;

-- 6e. Sponsor-side semantic candidate search (verified athletes only, no raw vectors)
create or replace function public.match_athletes_for_opportunity(
  p_opportunity_id uuid,
  p_limit integer default 20,
  p_model_name text default 'Xenova/all-MiniLM-L6-v2',
  p_sport text default null
)
returns table (
  athlete_id uuid,
  full_name text,
  city text,
  sport text,
  level text,
  bio text,
  funding_goal text,
  verification_status text,
  cosine_similarity double precision
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_limit integer;
  v_model_name text;
  v_sport_filter text;
  v_query_embedding extensions.vector(384);
begin
  v_actor_id := auth.uid();
  if v_actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_opportunity_id is null then
    raise exception 'Opportunity identifier is required' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_actor_id
      and p.role = 'sponsor'
  ) then
    raise exception 'Only authenticated sponsors can request athlete recommendations' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.sponsorship_opportunities o
    where o.id = p_opportunity_id
      and o.sponsor_id = v_actor_id
  ) then
    raise exception 'Opportunity not found or access denied' using errcode = '42501';
  end if;

  v_limit := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_model_name := coalesce(nullif(pg_catalog.btrim(p_model_name), ''), 'Xenova/all-MiniLM-L6-v2');
  v_sport_filter := nullif(pg_catalog.lower(pg_catalog.btrim(p_sport)), '');

  select oe.embedding
    into v_query_embedding
  from public.opportunity_embeddings oe
  where oe.opportunity_id = p_opportunity_id
    and oe.model_name = v_model_name;

  if v_query_embedding is null then
    return;
  end if;

  return query
  select
    ap.user_id as athlete_id,
    p.full_name,
    p.city,
    ap.sport,
    ap.level,
    ap.bio,
    ap.funding_goal,
    ap.verification_status,
    greatest(
      -1.0::double precision,
      least(
        1.0::double precision,
        1.0::double precision - (ae.embedding operator(extensions.<=>) v_query_embedding)
      )
    ) as cosine_similarity
  from public.athlete_embeddings ae
  join public.athlete_profiles ap
    on ap.user_id = ae.athlete_id
  join public.profiles p
    on p.id = ap.user_id
  where ae.model_name = v_model_name
    and ap.verification_status = 'verified'
    and p.role = 'athlete'
    and (
      v_sport_filter is null
      or pg_catalog.lower(pg_catalog.btrim(ap.sport)) = v_sport_filter
    )
  order by ae.embedding operator(extensions.<=>) v_query_embedding asc
  limit v_limit;
end;
$$;

-- 6f. Athlete-side semantic candidate search (open opportunities only, no raw vectors)
--     Intentionally accepts NO athlete_id argument; derived strictly from auth.uid().
create or replace function public.match_opportunities_for_athlete(
  p_limit integer default 20,
  p_model_name text default 'Xenova/all-MiniLM-L6-v2',
  p_sport text default null
)
returns table (
  opportunity_id uuid,
  sponsor_id uuid,
  company_name text,
  industry text,
  title text,
  description text,
  sport text,
  location text,
  budget_min numeric,
  budget_max numeric,
  currency text,
  requirements text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  cosine_similarity double precision
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
  v_limit integer;
  v_model_name text;
  v_sport_filter text;
  v_query_embedding extensions.vector(384);
begin
  v_actor_id := auth.uid();
  if v_actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_actor_id
      and p.role = 'athlete'
  ) then
    raise exception 'Only authenticated athletes can request opportunity recommendations' using errcode = '42501';
  end if;

  v_limit := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_model_name := coalesce(nullif(pg_catalog.btrim(p_model_name), ''), 'Xenova/all-MiniLM-L6-v2');
  v_sport_filter := nullif(pg_catalog.lower(pg_catalog.btrim(p_sport)), '');

  select ae.embedding
    into v_query_embedding
  from public.athlete_embeddings ae
  where ae.athlete_id = v_actor_id
    and ae.model_name = v_model_name;

  if v_query_embedding is null then
    return;
  end if;

  return query
  select
    o.id as opportunity_id,
    o.sponsor_id,
    sp.company_name,
    sp.industry,
    o.title,
    o.description,
    o.sport,
    o.location,
    o.budget_min,
    o.budget_max,
    o.currency,
    o.requirements,
    o.status,
    o.created_at,
    o.updated_at,
    greatest(
      -1.0::double precision,
      least(
        1.0::double precision,
        1.0::double precision - (oe.embedding operator(extensions.<=>) v_query_embedding)
      )
    ) as cosine_similarity
  from public.opportunity_embeddings oe
  join public.sponsorship_opportunities o
    on o.id = oe.opportunity_id
  left join public.sponsor_profiles sp
    on sp.user_id = o.sponsor_id
  where oe.model_name = v_model_name
    and o.status = 'open'
    and (
      v_sport_filter is null
      or pg_catalog.lower(pg_catalog.btrim(o.sport)) = v_sport_filter
    )
  order by oe.embedding operator(extensions.<=>) v_query_embedding asc
  limit v_limit;
end;
$$;

-- Restrict RPC execution strictly to authenticated users (never PUBLIC or anon).
revoke execute on function public.get_athlete_embedding_status() from public, anon;
grant execute on function public.get_athlete_embedding_status() to authenticated;

revoke execute on function public.get_opportunity_embedding_status(uuid) from public, anon;
grant execute on function public.get_opportunity_embedding_status(uuid) to authenticated;

revoke execute on function public.upsert_athlete_embedding(real[], text, text) from public, anon;
grant execute on function public.upsert_athlete_embedding(real[], text, text) to authenticated;

revoke execute on function public.upsert_opportunity_embedding(uuid, real[], text, text) from public, anon;
grant execute on function public.upsert_opportunity_embedding(uuid, real[], text, text) to authenticated;

revoke execute on function public.match_athletes_for_opportunity(uuid, integer, text, text) from public, anon;
grant execute on function public.match_athletes_for_opportunity(uuid, integer, text, text) to authenticated;

revoke execute on function public.match_opportunities_for_athlete(integer, text, text) from public, anon;
grant execute on function public.match_opportunities_for_athlete(integer, text, text) to authenticated;

commit;
