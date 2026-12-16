-- Team members with a name, a title (CTO, Nodal Officer...) and per-person access to
-- the Team page and the Activity log. Accounts can be created from the dashboard.
-- Run after 20261216_team_activity.sql. Safe to run more than once.
--
-- Permissions live in app_metadata ("perms": ["team", "activity"]) because users cannot edit
-- it themselves. Name and title are display-only and live in user_metadata.

create extension if not exists pgcrypto with schema extensions;

-- True for super admins, and for admins who were granted this permission.
create or replace function public.iedc_has(perm text) returns boolean
language sql stable as $$
  select public.iedc_role() = 'superadmin'
      or (public.iedc_role() = 'admin'
          and coalesce(auth.jwt() -> 'app_metadata' -> 'perms', '[]'::jsonb) ? perm)
$$;

drop policy if exists "activity: super admins read" on public.activity_log;
drop policy if exists "activity: allowed people read" on public.activity_log;
create policy "activity: allowed people read" on public.activity_log
  for select to authenticated using (public.iedc_has('activity'));

-- ===== list =====
drop function if exists public.team_list();
create or replace function public.team_list()
returns table (id uuid, email text, name text, title text, role text, perms text[],
               last_sign_in_at timestamptz, created_at timestamptz)
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.iedc_has('team') then raise exception 'You do not have access to the team'; end if;
  return query
    select u.id, u.email::text,
           u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'title',
           u.raw_app_meta_data ->> 'role',
           coalesce(array(select jsonb_array_elements_text(u.raw_app_meta_data -> 'perms')), '{}'),
           u.last_sign_in_at, u.created_at
    from auth.users u order by u.created_at;
end $$;

-- ===== create =====
-- Super admins can create any role with any permissions. Anyone else with the 'team'
-- permission can only create plain admins (no permissions).
create or replace function public.team_create(
  p_email text, p_password text, p_name text, p_title text, p_role text, p_perms text[]
) returns uuid
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  uid uuid := gen_random_uuid();
  mail text := lower(trim(p_email));
  is_super boolean := public.iedc_role() = 'superadmin';
  perms jsonb := to_jsonb(coalesce(p_perms, '{}'::text[]));
begin
  if not public.iedc_has('team') then raise exception 'You do not have access to the team'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'The password needs at least 8 characters'; end if;
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Enter the person''s name'; end if;
  if p_role not in ('admin', 'superadmin') then raise exception 'Unknown role'; end if;
  if exists (select 1 from jsonb_array_elements_text(perms) x where x not in ('team', 'activity')) then
    raise exception 'Unknown permission';
  end if;
  if not is_super and (p_role <> 'admin' or perms <> '[]'::jsonb) then
    raise exception 'Only a super admin can create super admins or grant permissions';
  end if;
  if exists (select 1 from auth.users where lower(email) = mail) then
    raise exception 'That email already has an account';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail,
    crypt(p_password, gen_salt('bf')), now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', p_role, 'perms', perms),
    jsonb_build_object('name', trim(p_name), 'title', nullif(trim(coalesce(p_title, '')), ''), 'email_verified', true),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
          jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true), 'email', now(), now(), now());

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'created', 'team', uid::text, trim(p_name) || ' (' || mail || ')');
  return uid;
end $$;

-- ===== role: admin <-> no access (and super admin, for super admins) =====
create or replace function public.team_set_role(target uuid, new_role text)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare who text; cur text; is_super boolean := public.iedc_role() = 'superadmin';
begin
  if not public.iedc_has('team') then raise exception 'You do not have access to the team'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if new_role is not null and new_role not in ('admin', 'superadmin') then raise exception 'Unknown role'; end if;
  select raw_app_meta_data ->> 'role', email into cur, who from auth.users where id = target;
  if not found then raise exception 'No such user'; end if;
  if not is_super and (cur = 'superadmin' or new_role = 'superadmin') then
    raise exception 'Only a super admin can change super admins';
  end if;

  update auth.users
  set raw_app_meta_data = case when new_role is null
        then coalesce(raw_app_meta_data, '{}'::jsonb) - 'role' - 'perms'
        else coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', new_role) end
  where id = target;

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'role set to ' || coalesce(new_role, 'no access'), 'team', target::text, who);
end $$;

-- ===== name, title and permissions (super admins only) =====
create or replace function public.team_set_profile(target uuid, p_name text, p_title text, p_perms text[])
returns void
language plpgsql security definer set search_path = public, auth as $$
declare who text; perms jsonb := to_jsonb(coalesce(p_perms, '{}'::text[]));
begin
  if public.iedc_role() is distinct from 'superadmin' then raise exception 'Only super admins can edit profiles and permissions'; end if;
  if exists (select 1 from jsonb_array_elements_text(perms) x where x not in ('team', 'activity')) then
    raise exception 'Unknown permission';
  end if;
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
        || jsonb_build_object('name', nullif(trim(coalesce(p_name, '')), ''), 'title', nullif(trim(coalesce(p_title, '')), '')),
      raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('perms', perms)
  where id = target
  returning email into who;
  if not found then raise exception 'No such user'; end if;

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'profile updated', 'team', target::text, who);
end $$;

revoke all on function public.team_list() from public, anon;
revoke all on function public.team_create(text, text, text, text, text, text[]) from public, anon;
revoke all on function public.team_set_role(uuid, text) from public, anon;
revoke all on function public.team_set_profile(uuid, text, text, text[]) from public, anon;
grant execute on function public.team_list() to authenticated;
grant execute on function public.team_create(text, text, text, text, text, text[]) to authenticated;
grant execute on function public.team_set_role(uuid, text) to authenticated;
grant execute on function public.team_set_profile(uuid, text, text, text[]) to authenticated;
