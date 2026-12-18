# Bulk-create events

Create events and programmes from a JSON file instead of the admin form.

```
npm run events:create -- scripts/my-events.json           # dry run: checks everything, writes nothing
IEDC_ADMIN_EMAIL=you@example.com IEDC_ADMIN_PASSWORD='...' \
  npm run events:create -- scripts/my-events.json --apply # creates them
```

Start from `events.example.json`. Each event takes the same fields as the admin form:

| Field | Notes |
|---|---|
| `name`, `description`, `venue` | required (for an online event, `venue` is the platform) |
| `start`, `end` | required, written `2027-01-13 09:30`, always read as India time |
| `type` | `offline` (default), `online` or `both` |
| `status` | `draft` (default), `published` or `cancelled` |
| `registration_link` | optional |
| `registration_status` | `auto` (default), `open`, `coming_soon`, `closed` |
| `registration_closes` | optional, same format as `start` |
| `featured`, `tagline` | `"featured": true` makes it a programme |
| `programme` | put the event inside the programme with this name (made earlier in the file, or already in the database) |
| `poster` | path to a .webp, .jpg or .png under 2 MB, relative to the JSON file |

A `defaults` block at the top applies to every event; an event's own value wins.

- **Posters:** the database needs one. An event without `poster` gets the shared "Poster coming soon" image (`event-placeholder.webp`, uploaded once to `portfolio/defaults/`). Replace it later with Edit in admin; the shared file is never deleted.
- **Safe to run twice:** an event with the same name, start time and programme is skipped.
- **Access:** it signs in as the admin you give, so the same rules as the admin site apply. It does not use a service key. Do not save the password in a file.
- It stops before writing anything if a single event has a problem.
