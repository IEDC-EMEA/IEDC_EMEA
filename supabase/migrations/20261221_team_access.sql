-- Team access, done properly. Safe to run more than once. Needs 20261215 (iedc_role) and 20261216 (activity_log).
-- It replaces 20261217 and 20261218, so it does not matter whether those were run.
--
-- Model
--   * Super admin: the owner. Set only in Supabase (app_metadata.role = 'superadmin'). The Team page
--     can never create, change, disable or delete one.
--   * Team member: app_metadata.role = 'admin' plus permissions in app_metadata.perms:
--       'edit'      create, change and delete things (events, programmes, entrepreneurs, reports, ideas,
--                   messages, fund transactions). Without it the person is view only.
--       'funds'     open the Fund transactions page
--       'activity'  open the Activity log
--       'team'      open the Team page and manage people whose access is no greater than their own
--   * Name, job title, mobile and department are display-only and live in user_metadata.
--   * Disabling bans the account (it can no longer sign in); deleting removes it.

create extension if not exists pgcrypto with schema extensions;

-- True for super admins, and for admins who were granted this permission.
create or replace function public.iedc_has(perm text) returns boolean
language sql stable as $$
  select public.iedc_role() = 'superadmin'
      or (public.iedc_role() = 'admin'
          and coalesce(auth.jwt() -> 'app_metadata' -> 'perms', '[]'::jsonb) ? perm)
$$;

-- Everyone except an admin who lacks the 'edit' permission may write. (Visitors and other roles are
-- not affected: this only restricts team members.)
create or replace function public.iedc_can_write() returns boolean
language sql stable as $$
  select coalesce(public.iedc_role(), '') <> 'admin' or public.iedc_has('edit')
$$;

-- ===== one-time backfill =====
-- Admins that existed before this model could edit everything and open fund transactions.
-- They keep that; a super admin can untick it per person. app_metadata.access_v2 marks the ones done.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('access_v2', true, 'perms',
           (select coalesce(jsonb_agg(distinct p), '[]'::jsonb)
            from jsonb_array_elements_text(coalesce(raw_app_meta_data -> 'perms', '[]'::jsonb) || '["edit","funds"]'::jsonb) p))
where raw_app_meta_data ->> 'role' = 'admin'
  and coalesce(raw_app_meta_data ->> 'access_v2', '') = '';

-- ===== database-level enforcement =====
-- Restrictive policies are ANDed with whatever policies already exist on a table, so this adds
-- the rule without replacing anything. A view-only admin cannot insert, update or delete.
do $$
declare t text;
begin
  foreach t in array array['events', 'entrepreneurs', 'reports', 'fund_transactions', 'ideas', 'contacts',
                           'event_people', 'event_sections'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "view only: no insert" on public.%I', t);
      execute format('drop policy if exists "view only: no update" on public.%I', t);
      execute format('drop policy if exists "view only: no delete" on public.%I', t);
      execute format('create policy "view only: no insert" on public.%I as restrictive for insert to authenticated with check (public.iedc_can_write())', t);
      execute format('create policy "view only: no update" on public.%I as restrictive for update to authenticated using (public.iedc_can_write()) with check (public.iedc_can_write())', t);
      execute format('create policy "view only: no delete" on public.%I as restrictive for delete to authenticated using (public.iedc_can_write())', t);
    end if;
  end loop;
end $$;

-- Fund transactions are only readable by people with the 'funds' permission.
do $$
begin
  if to_regclass('public.fund_transactions') is not null then
    drop policy if exists "funds: only with permission" on public.fund_transactions;
    create policy "funds: only with permission" on public.fund_transactions
      as restrictive for select to authenticated
      using (coalesce(public.iedc_role(), '') <> 'admin' or public.iedc_has('funds'));
  end if;
end $$;

-- Uploaded posters and photos (storage bucket "portfolio"). Skipped if storage is not accessible here.
do $$
begin
  drop policy if exists "view only: no upload" on storage.objects;
  drop policy if exists "view only: no replace" on storage.objects;
  drop policy if exists "view only: no remove" on storage.objects;
  create policy "view only: no upload" on storage.objects as restrictive for insert to authenticated
    with check (bucket_id <> 'portfolio' or public.iedc_can_write());
  create policy "view only: no replace" on storage.objects as restrictive for update to authenticated
    using (bucket_id <> 'portfolio' or public.iedc_can_write());
  create policy "view only: no remove" on storage.objects as restrictive for delete to authenticated
    using (bucket_id <> 'portfolio' or public.iedc_can_write());
exception when others then
  raise notice 'Skipped storage policies: %', sqlerrm;
end $$;

drop policy if exists "activity: super admins read" on public.activity_log;
drop policy if exists "activity: allowed people read" on public.activity_log;
create policy "activity: allowed people read" on public.activity_log
  for select to authenticated using (public.iedc_has('activity'));

-- ===== functions =====
drop function if exists public.team_list();
drop function if exists public.team_create(text, text, text, text, text, text[]);
drop function if exists public.team_set_role(uuid, text);
drop function if exists public.team_set_profile(uuid, text, text, text[]);

create or replace function public.team_list()
returns table (id uuid, email text, name text, title text, phone text, department text, role text,
               perms text[], disabled boolean, last_sign_in_at timestamptz, created_at timestamptz)
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.iedc_has('team') then raise exception 'You do not have access to the team'; end if;
  return query
    select u.id, u.email::text,
           u.raw_user_meta_data ->> 'name', u.raw_user_meta_data ->> 'title',
           u.raw_user_meta_data ->> 'phone', u.raw_user_meta_data ->> 'department',
           u.raw_app_meta_data ->> 'role',
           coalesce(array(select jsonb_array_elements_text(u.raw_app_meta_data -> 'perms')), '{}'),
           coalesce(u.banned_until > now(), false),
           u.last_sign_in_at, u.created_at
    from auth.users u
    order by (u.raw_app_meta_data ->> 'role') desc nulls last, u.created_at;
end $$;

-- Always creates a team member (role 'admin'). Super admins cannot be created here.
-- You can only give access you have yourself (super admins can give any).
create or replace function public.team_create(
  p_email text, p_password text, p_name text, p_title text, p_phone text, p_department text, p_perms text[]
) returns uuid
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  uid uuid := gen_random_uuid();
  mail text := lower(trim(p_email));
  perms jsonb := to_jsonb(coalesce(p_perms, '{}'::text[]));
begin
  if not public.iedc_has('team') then raise exception 'You do not have access to the team'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'The password needs at least 8 characters'; end if;
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Enter the person''s name'; end if;
  if exists (select 1 from jsonb_array_elements_text(perms) x where x not in ('edit', 'funds', 'activity', 'team')) then
    raise exception 'Unknown permission';
  end if;
  if public.iedc_role() is distinct from 'superadmin'
     and exists (select 1 from jsonb_array_elements_text(perms) x
                 where not (coalesce(auth.jwt() -> 'app_metadata' -> 'perms', '[]'::jsonb) ? x)) then
    raise exception 'You can only give access you have yourself';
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
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'),
                       'role', 'admin', 'perms', perms, 'access_v2', true),
    jsonb_build_object('name', trim(p_name),
                       'title', nullif(trim(coalesce(p_title, '')), ''),
                       'phone', nullif(trim(coalesce(p_phone, '')), ''),
                       'department', nullif(trim(coalesce(p_department, '')), ''),
                       'email_verified', true),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
          jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true), 'email', now(), now(), now());

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'added to team', 'team', uid::text, trim(p_name) || ' (' || mail || ')');
  return uid;
end $$;

-- Who may manage whom. Super admins can manage anyone except that super admins are protected (see each
-- function). Everyone else with the 'team' permission can only manage team members whose access is no greater
-- than their own, never themselves and never a super admin. Returns the target's email and role.
create or replace function public.team_guard(target uuid, out who text, out cur text)
language plpgsql security definer set search_path = public, auth as $$
declare
  tperms jsonb;
  mine jsonb := coalesce(auth.jwt() -> 'app_metadata' -> 'perms', '[]'::jsonb);
begin
  if not public.iedc_has('team') then raise exception 'You do not have access to the team'; end if;
  select u.email::text, u.raw_app_meta_data ->> 'role', coalesce(u.raw_app_meta_data -> 'perms', '[]'::jsonb)
    into who, cur, tperms from auth.users u where u.id = target;
  if not found then raise exception 'No such user'; end if;
  if public.iedc_role() = 'superadmin' then return; end if;
  if target = auth.uid() then raise exception 'You cannot change your own account here'; end if;
  if cur = 'superadmin' then raise exception 'Only a super admin can change a super admin'; end if;
  if exists (select 1 from jsonb_array_elements_text(tperms) x where not (mine ? x)) then
    raise exception 'You can only manage people whose access is no greater than yours';
  end if;
end $$;

-- Details for anyone; access (permissions) only for team members. You can only give access you have yourself.
create or replace function public.team_update(
  target uuid, p_name text, p_title text, p_phone text, p_department text, p_perms text[]
) returns void
language plpgsql security definer set search_path = public, auth as $$
declare
  who text; cur text;
  perms jsonb := to_jsonb(coalesce(p_perms, '{}'::text[]));
  mine jsonb := coalesce(auth.jwt() -> 'app_metadata' -> 'perms', '[]'::jsonb);
begin
  select g.who, g.cur into who, cur from public.team_guard(target) g;
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Enter the person''s name'; end if;
  if exists (select 1 from jsonb_array_elements_text(perms) x where x not in ('edit', 'funds', 'activity', 'team')) then
    raise exception 'Unknown permission';
  end if;
  if public.iedc_role() <> 'superadmin'
     and exists (select 1 from jsonb_array_elements_text(perms) x where not (mine ? x)) then
    raise exception 'You can only give access you have yourself';
  end if;

  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
        || jsonb_build_object('name', trim(p_name),
                              'title', nullif(trim(coalesce(p_title, '')), ''),
                              'phone', nullif(trim(coalesce(p_phone, '')), ''),
                              'department', nullif(trim(coalesce(p_department, '')), '')),
      raw_app_meta_data = case when cur = 'admin'
        then coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('perms', perms, 'access_v2', true)
        else raw_app_meta_data end
  where id = target;

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'updated', 'team', target::text, who);
end $$;

-- Disable (cannot sign in) or enable again. Not yourself, not a super admin.
create or replace function public.team_set_active(target uuid, p_active boolean)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare who text; cur text;
begin
  select g.who, g.cur into who, cur from public.team_guard(target) g;
  if target = auth.uid() then raise exception 'You cannot disable yourself'; end if;
  if cur = 'superadmin' then raise exception 'A super admin cannot be disabled here'; end if;

  update auth.users set banned_until = case when p_active then null else 'infinity'::timestamptz end where id = target;
  -- Sign them out everywhere. Their current page can keep working for a short while until its token expires.
  if not p_active then delete from auth.sessions where user_id = target; end if;

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', case when p_active then 'enabled' else 'disabled' end, 'team', target::text, who);
end $$;

-- Delete the account for good. Not yourself, not a super admin.
create or replace function public.team_delete(target uuid)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare who text; cur text;
begin
  select g.who, g.cur into who, cur from public.team_guard(target) g;
  if target = auth.uid() then raise exception 'You cannot delete yourself'; end if;
  if cur = 'superadmin' then raise exception 'A super admin cannot be deleted here'; end if;

  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'deleted', 'team', target::text, who);
  delete from auth.users where id = target;
end $$;

-- A new password for someone. Another super admin's password cannot be set here.
create or replace function public.team_set_password(target uuid, p_password text)
returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
declare who text; cur text;
begin
  select g.who, g.cur into who, cur from public.team_guard(target) g;
  if length(coalesce(p_password, '')) < 8 then raise exception 'The password needs at least 8 characters'; end if;
  if cur = 'superadmin' and target <> auth.uid() then raise exception 'Another super admin''s password cannot be set here'; end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now() where id = target;
  insert into public.activity_log (actor_id, actor_email, action, entity, entity_id, entity_name)
  values (auth.uid(), auth.jwt() ->> 'email', 'password reset', 'team', target::text, who);
end $$;

revoke all on function public.team_guard(uuid) from public, anon, authenticated;
revoke all on function public.team_list() from public, anon;
revoke all on function public.team_create(text, text, text, text, text, text, text[]) from public, anon;
revoke all on function public.team_update(uuid, text, text, text, text, text[]) from public, anon;
revoke all on function public.team_set_active(uuid, boolean) from public, anon;
revoke all on function public.team_delete(uuid) from public, anon;
revoke all on function public.team_set_password(uuid, text) from public, anon;
grant execute on function public.team_list() to authenticated;
grant execute on function public.team_create(text, text, text, text, text, text, text[]) to authenticated;
grant execute on function public.team_update(uuid, text, text, text, text, text[]) to authenticated;
grant execute on function public.team_set_active(uuid, boolean) to authenticated;
grant execute on function public.team_delete(uuid) to authenticated;
grant execute on function public.team_set_password(uuid, text) to authenticated;

notify pgrst, 'reload schema';
