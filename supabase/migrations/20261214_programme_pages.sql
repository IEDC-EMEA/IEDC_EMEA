-- EMIRISE / programme pages: registration status, tagline, page sections and people.
-- Run after 20261211 and 20261212. Safe to run more than once.

create or replace function public.iedc_role() returns text
language sql stable as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role')
$$;

-- 1. Registration status and tagline on events ---------------------------------
-- auto = open while there is a link and the event has not ended; or force open / coming_soon / closed.
alter table public.events add column if not exists registration_status text not null default 'auto';
alter table public.events add column if not exists tagline text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_registration_status_check') then
    alter table public.events add constraint events_registration_status_check
      check (registration_status in ('auto', 'open', 'coming_soon', 'closed'));
  end if;
end $$;

-- 2. Page sections and people (event_id must match the type of events.id) ----------
do $$
declare id_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into id_type
  from pg_attribute a where a.attrelid = 'public.events'::regclass and a.attname = 'id';

  execute format($f$
    create table if not exists public.event_sections (
      id          uuid primary key default gen_random_uuid(),
      event_id    %s not null references public.events(id) on delete cascade,
      kind        text not null default 'custom',
      title       text not null,
      body        text,
      link_label  text,
      link_url    text,
      sort        integer not null default 0,
      visible     boolean not null default true,
      created_at  timestamptz not null default now()
    )$f$, id_type);

  execute format($f$
    create table if not exists public.event_people (
      id          uuid primary key default gen_random_uuid(),
      event_id    %s not null references public.events(id) on delete cascade,
      kind        text not null check (kind in ('speaker', 'partner', 'alumni')),
      name        text not null,
      role        text,
      image_url   text,
      link_url    text,
      sort        integer not null default 0,
      created_at  timestamptz not null default now()
    )$f$, id_type);
end $$;

create index if not exists event_sections_event_idx on public.event_sections (event_id, sort);
create index if not exists event_people_event_idx on public.event_people (event_id, kind, sort);

alter table public.event_sections enable row level security;
alter table public.event_people enable row level security;

-- Public can read content of events that are not drafts; admins can read and change everything.
drop policy if exists "sections: public read" on public.event_sections;
create policy "sections: public read" on public.event_sections for select
  using (exists (select 1 from public.events e where e.id = event_id and coalesce(e.status, '') <> 'draft'));

drop policy if exists "sections: admins manage" on public.event_sections;
create policy "sections: admins manage" on public.event_sections for all to authenticated
  using (public.iedc_role() in ('admin', 'superadmin'))
  with check (public.iedc_role() in ('admin', 'superadmin'));

drop policy if exists "people: public read" on public.event_people;
create policy "people: public read" on public.event_people for select
  using (exists (select 1 from public.events e where e.id = event_id and coalesce(e.status, '') <> 'draft'));

drop policy if exists "people: admins manage" on public.event_people;
create policy "people: admins manage" on public.event_people for all to authenticated
  using (public.iedc_role() in ('admin', 'superadmin'))
  with check (public.iedc_role() in ('admin', 'superadmin'));
