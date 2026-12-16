-- Optional time when registration closes by itself. Run once in the Supabase SQL Editor. Safe to re-run.
alter table public.events add column if not exists registration_closes_at timestamptz;
