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
