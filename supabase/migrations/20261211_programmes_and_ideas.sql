-- IEDC EMEA: featured programmes (events with sub-events) and the public idea box.
-- Run once in Supabase Dashboard -> SQL Editor. Safe to re-run.

-- 1. Programmes ------------------------------------------------------------
-- A featured event (e.g. EMIRISE) is a programme. Other events point to it via parent_id.
alter table public.events add column if not exists is_featured boolean not null default false;

-- parent_id must match the type of events.id (uuid or bigint), so detect it.
do $$
declare id_type text;
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'events' and column_name = 'parent_id'
  ) then
    select format_type(a.atttypid, a.atttypmod) into id_type
    from pg_attribute a
    where a.attrelid = 'public.events'::regclass and a.attname = 'id';

    execute format(
      'alter table public.events add column parent_id %s references public.events(id) on delete set null',
      id_type
    );
  end if;
end $$;

create index if not exists events_parent_id_idx on public.events (parent_id);

-- An event cannot be its own parent.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_parent_not_self') then
    alter table public.events add constraint events_parent_not_self check (parent_id is null or parent_id <> id);
  end if;
end $$;

-- 2. Idea box ---------------------------------------------------------------
create table if not exists public.ideas (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 120),
  email       text not null check (char_length(email) <= 200),
  phone       text not null check (char_length(phone) <= 20),
  department  text not null check (char_length(department) <= 80),
  year        text not null check (char_length(year) <= 20),
  team        text check (char_length(team) <= 500),
  title       text not null check (char_length(title) between 1 and 140),
  problem     text not null check (char_length(problem) <= 2000),
  solution    text not null check (char_length(solution) <= 2000),
  stage       text not null default 'idea' check (stage in ('idea', 'prototype', 'users', 'revenue')),
  status      text not null default 'new' check (status in ('new', 'reviewing', 'shortlisted', 'archived')),
  notes       text check (char_length(notes) <= 4000)
);

alter table public.ideas enable row level security;

-- Anyone (the public site uses the anon key) may submit, but only as a fresh 'new' idea.
drop policy if exists "ideas: public can submit" on public.ideas;
create policy "ideas: public can submit" on public.ideas
  for insert to anon, authenticated
  with check (status = 'new' and notes is null);

-- Only admins can read, triage and delete. Admin = auth user with role 'admin',
-- the same rule the dashboard's AuthRoleRequire uses. app_metadata is checked first
-- because users cannot edit it themselves; user_metadata is kept for existing admins.
drop policy if exists "ideas: admins manage" on public.ideas;
create policy "ideas: admins manage" on public.ideas
  for all to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
  )
  with check (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
  );
