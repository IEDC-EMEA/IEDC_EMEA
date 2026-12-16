-- Role hardening. Run PART 1 alone first, read the result, then run PART 2.
--
-- Problem: roles were also read from user_metadata, which every signed-in user can edit
-- for themselves (supabase.auth.updateUser({ data: { role: 'admin' } })). That is a
-- privilege escalation. Only app_metadata (server-side, not user-editable) may carry a role.

-- ===== PART 1: review (read-only) =====
-- Every account that claims a role. Check each email is a real admin you know.
select id, email, raw_user_meta_data ->> 'role' as claimed_in_user_metadata,
       raw_app_meta_data ->> 'role' as in_app_metadata, created_at, last_sign_in_at
from auth.users
where raw_user_meta_data ->> 'role' in ('admin', 'superadmin')
   or raw_app_meta_data ->> 'role' in ('admin', 'superadmin')
order by created_at;

-- ===== PART 2: apply (run after reviewing Part 1) =====
-- 2a. Keep legitimate admins: copy their role into app_metadata.
--     If Part 1 showed an account you do NOT trust, add:  and email not in ('that@email')
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('role', raw_user_meta_data ->> 'role')
where raw_user_meta_data ->> 'role' in ('admin', 'superadmin')
  and coalesce(raw_app_meta_data ->> 'role', '') = '';

-- 2b. Remove the self-editable claim everywhere.
update auth.users
set raw_user_meta_data = raw_user_meta_data - 'role'
where raw_user_meta_data ? 'role';

-- 2c. The role check now trusts app_metadata only.
create or replace function public.iedc_role() returns text
language sql stable as $$
  select auth.jwt() -> 'app_metadata' ->> 'role'
$$;

-- 2d. The ideas policy had its own copy of the old check.
drop policy if exists "ideas: admins manage" on public.ideas;
create policy "ideas: admins manage" on public.ideas
  for all to authenticated
  using (public.iedc_role() in ('admin', 'superadmin'))
  with check (public.iedc_role() in ('admin', 'superadmin'));
