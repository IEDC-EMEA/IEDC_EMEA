-- Super admin role + site-wide settings (saver mode, pause switch).
-- Run after 20261211_programmes_and_ideas.sql. Safe to run more than once.

-- Role from the signed-in user's JWT: 'superadmin', 'admin' or null.
-- app_metadata first (users can't edit it), user_metadata kept for existing admins.
create or replace function public.iedc_role() returns text
language sql stable as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role')
$$;

-- Super admins can do everything admins can on the ideas table.
drop policy if exists "ideas: admins manage" on public.ideas;
create policy "ideas: admins manage" on public.ideas
  for all to authenticated
  using (public.iedc_role() in ('admin', 'superadmin'))
  with check (public.iedc_role() in ('admin', 'superadmin'));

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

-- The public site reads settings; only super admins change them.
drop policy if exists "settings read" on public.site_settings;
create policy "settings read" on public.site_settings for select using (true);

drop policy if exists "settings superadmin write" on public.site_settings;
create policy "settings superadmin write" on public.site_settings
  for all to authenticated
  using (public.iedc_role() = 'superadmin')
  with check (public.iedc_role() = 'superadmin');

-- saver_mode: event images only on detail pages.
-- pause: 'off' | 'site' (public site closed) | 'all' (site and admin panel closed; super admins keep access).
insert into public.site_settings (key, value) values
  ('saver_mode', 'true'),
  ('pause', '"off"'),
  ('pause_message', '""')
on conflict (key) do nothing;

-- Make an account super admin (change the email), then sign out and in again:
-- update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"superadmin"}' where email = 'you@example.com';
