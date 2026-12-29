-- Optional own website for a programme (for example an EMIRISE edition with its own site).
-- When set, the site shows a "Visit website" button. Safe to run twice.
alter table public.events add column if not exists website_url text;

alter table public.events drop constraint if exists events_website_url_http;
alter table public.events add constraint events_website_url_http
  check (website_url is null or website_url ~* '^https?://');
