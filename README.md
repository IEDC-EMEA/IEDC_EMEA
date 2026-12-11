# IEDCEMEA Community


The IEDC EMEA  webpage serves as a comprehensive platform to showcase the vision, mission, and activities of the IEDC Community at EMEA College. It aims to engage students, faculty, and the wider community, fostering collaboration and connection.

### Features

- **About  Community:** An overview of our mission, vision, and core objectives.
- **Events:** Detailed information on upcoming, recent, and past events.
- **Teams:** A comprehensive list of team members along with their roles and contributions.
<!-- - **Community Highlights:** Features showcasing Tinkerhub and Shehike initiatives. -->
- **Social Media Links:** Direct access to our community's social media profiles for updates and engagement.
- **Membership Registration:** Seamless integration with Airtable API for easy membership registration.
- **Query Management:** Efficient handling of queries through Airtable API integration.

### Database setup (programmes & idea box)

Run `supabase/migrations/20261211_programmes_and_ideas.sql` once in the Supabase SQL Editor. It adds:

- `events.is_featured` and `events.parent_id`: mark an event as a featured programme (e.g. EMIRISE) and attach sub-events to it from **Dashboard → Events**. Each event's registration link (Google Form, website, etc.) becomes a Register button on the site until the event ends.
- `ideas` table with row-level security: anyone can submit through `/submit-idea`; only admins can read and triage it in **Dashboard → Ideas**.

Only events that are not in `draft` status appear on the public site.

### Super admin, pause and saver mode

Then run `supabase/migrations/20261212_superadmin_and_settings.sql`. It adds a `site_settings` table and a `superadmin` role. Make your account super admin (then sign out and in again):

```sql
update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"superadmin"}' where email = 'you@example.com';
```

In **Dashboard → Settings** a super admin can:

- **Pause the website**: visitors see a pause screen; admins still use the panel.
- **Pause website and admin panel**: everyone except super admins sees the pause screen.
- **Saver mode** (on by default): event posters load only on each event's own page.

The pause is enforced in the app, not in the database: it hides the site, but the public tables stay readable through the API.

### Images

- The core team (`/team`) is in `src/const/site.js` with photos in `src/assets/team`. Edit those files to change it; the photos are bundled and cached by the browser.
- Admin uploads are resized to 1600px and converted to WebP in the browser before upload, and must be under 2 MB after that. Uploaded files are cached for a year.
