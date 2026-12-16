-- Optional "about" text for speakers, partners and alumni (shown when visitors hover over or tap a card).
-- Run once in the Supabase SQL Editor. Safe to re-run.
alter table public.event_people add column if not exists description text;
notify pgrst, 'reload schema';
