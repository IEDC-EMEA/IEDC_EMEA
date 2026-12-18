-- Event times were saved in "timestamp without time zone" columns. The admin form sends the real moment
-- in UTC (9:00 AM India is 03:30 UTC), the column keeps only that clock time, and the website then reads
-- it as local time. Result: an event set for 9:00 AM showed as 3:30 am.
-- This turns the columns into "timestamp with time zone". The stored values were UTC clock times, so they
-- are converted "at time zone 'UTC'" and every existing event then shows its real time (the quiz that showed
-- 7:33 am becomes 1:03 pm, as entered). Columns that are already timestamptz are left alone, so running
-- it twice is safe.
do $$
declare c text;
begin
  foreach c in array array['start_at', 'end_at', 'registration_closes_at'] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'events' and column_name = c
        and data_type = 'timestamp without time zone'
    ) then
      execute format('alter table public.events alter column %I type timestamptz using %I at time zone ''UTC''', c, c);
      raise notice 'events.% is now timestamptz', c;
    end if;
  end loop;
end $$;

-- Check: the three columns should all say "timestamp with time zone".
select column_name, data_type from information_schema.columns
where table_schema = 'public' and table_name = 'events' and column_name in ('start_at', 'end_at', 'registration_closes_at', 'created_at', 'updated_at');
