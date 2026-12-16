-- Team accounts and activity log. Run after 20261212 (needs public.iedc_role()).
-- Works best after 20261215_role_hardening.sql, so only app_metadata carries roles.

-- ===== Activity log =====
create table if not exists public.activity_log (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),
  actor_id     uuid,
  actor_email  text,
  action       text not null,          -- created / updated / deleted / role changed
  entity       text not null,          -- table name, or 'team'
  entity_id    text,
  entity_name  text,
  changed      text[]                  -- column names touched by an update (never the values)
);
create index if not exists activity_log_at_idx on public.activity_log (at desc);
alter table public.activity_log enable row level security;

-- Only super admins read it. No insert/update/delete policy: only the triggers below write.
drop policy if exists "activity: super admins read" on public.activity_log;
create policy "activity: super admins read" on public.activity_log
  for select to authenticated using (public.iedc_role() = 'superadmin');

create or replace function public.log_activity() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  rec jsonb;
  old_rec jsonb;
  keys text[];
begin
  -- Visitors submitting forms (ideas, messages) are not team activity.
  if uid is null then return null; end if;

  rec := to_jsonb(coalesce(new, old));
  if tg_op = 'UPDATE' then
    old_rec := to_jsonb(old);
    select array_agg(k order by k) into keys
    from jsonb_object_keys(rec) k
    where (rec -> k) is distinct from (old_rec -> k) and k <> 'updated_at';
    if keys is null then return null; end if;
  end if;

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name, changed)
  values (
    uid,
    auth.jwt() ->> 'email',
    case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end,
    tg_table_name,
    rec ->> 'id',
    left(coalesce(rec ->> 'name', rec ->> 'title', rec ->> 'key', rec ->> 'description', rec ->> 'email'), 120),
    keys
  );
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['events','event_sections','event_people','entrepreneurs','reports',
                           'fund_transactions','ideas','contacts','site_settings']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists log_activity on public.%I', t);
      execute format('create trigger log_activity after insert or update or delete on public.%I
                      for each row execute function public.log_activity()', t);
    end if;
  end loop;
end $$;

-- ===== Team accounts =====
-- Accounts are created in Supabase (Authentication, Users, Add user / Invite).
-- These two functions let a super admin see them and set their role from the dashboard.
create or replace function public.team_list()
returns table (id uuid, email text, role text, last_sign_in_at timestamptz, created_at timestamptz)
language plpgsql security definer set search_path = public, auth as $$
begin
  if public.iedc_role() is distinct from 'superadmin' then raise exception 'Only super admins can view the team'; end if;
  return query
    select u.id, u.email::text, u.raw_app_meta_data ->> 'role', u.last_sign_in_at, u.created_at
    from auth.users u order by u.created_at;
end $$;

create or replace function public.team_set_role(target uuid, new_role text)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare who text;
begin
  if public.iedc_role() is distinct from 'superadmin' then raise exception 'Only super admins can change roles'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if new_role is not null and new_role not in ('admin', 'superadmin') then raise exception 'Unknown role'; end if;

  update auth.users
  set raw_app_meta_data = case when new_role is null
        then coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
        else coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', new_role) end
  where id = target
  returning email into who;
  if not found then raise exception 'No such user'; end if;

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'role set to ' || coalesce(new_role, 'no access'), 'team', target::text, who);
end $$;

revoke all on function public.team_list() from public, anon;
revoke all on function public.team_set_role(uuid, text) from public, anon;
grant execute on function public.team_list() to authenticated;
grant execute on function public.team_set_role(uuid, text) to authenticated;
