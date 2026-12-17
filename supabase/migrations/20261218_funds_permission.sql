-- Fund transactions become a selectable permission ('funds'), and super admins can set a new
-- password for someone. Run after 20261217_team_permissions.sql. Safe to run twice.

-- Everyone who is an admin today keeps access to fund transactions.
update auth.users
set raw_app_meta_data = raw_app_meta_data || jsonb_build_object('perms',
      (select coalesce(jsonb_agg(distinct p), '[]'::jsonb)
       from jsonb_array_elements_text(coalesce(raw_app_meta_data -> 'perms', '[]'::jsonb) || '["funds"]'::jsonb) p))
where raw_app_meta_data ->> 'role' = 'admin';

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
  if exists (select 1 from jsonb_array_elements_text(perms) x where x not in ('team', 'activity', 'funds')) then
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

-- ===== name, title and permissions (super admins only) =====
create or replace function public.team_set_profile(target uuid, p_name text, p_title text, p_perms text[])
returns void
language plpgsql security definer set search_path = public, auth as $$
declare who text; perms jsonb := to_jsonb(coalesce(p_perms, '{}'::text[]));
begin
  if public.iedc_role() is distinct from 'superadmin' then raise exception 'Only super admins can edit profiles and permissions'; end if;
  if exists (select 1 from jsonb_array_elements_text(perms) x where x not in ('team', 'activity', 'funds')) then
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

-- ===== new password for someone (super admins only) =====
create or replace function public.team_set_password(target uuid, p_password text)
returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
declare who text;
begin
  if public.iedc_role() is distinct from 'superadmin' then raise exception 'Only super admins can set a password'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'The password needs at least 8 characters'; end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now()
  where id = target returning email into who;
  if not found then raise exception 'No such user'; end if;
  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'password reset', 'team', target::text, who);
end $$;

revoke all on function public.team_set_password(uuid, text) from public, anon;
grant execute on function public.team_set_password(uuid, text) to authenticated;
