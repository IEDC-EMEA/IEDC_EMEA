// Shared rules for how events from the `events` table appear on the public site.

/** Public pages never show drafts. Rows with no status (older data) are treated as public. */
export const publicEventsQuery = (supabase) =>
  supabase
    .from("events")
    .select("*")
    .or("status.is.null,status.neq.draft")
    .order("start_at", { ascending: false });

/** Cache keys for the shared query results (see useSupabaseQuery). `ids` is a comma-separated list of programme ids. */
/** True when the event has a real poster. The shared "Poster coming soon" image counts as none. */
export const hasPoster = (event) => Boolean(event?.image_url) && !event.image_url.includes("defaults/event-poster");

/** The programme's own website, only if it is a normal web address (never a script or other link type). */
export const websiteUrl = (event) => (/^https?:\/\//i.test(event?.website_url || "") ? event.website_url : null);

export const EVENTS_KEY = "events:public";
export const peopleKey = (ids) => `people:${ids}`;
export const peopleQuery = (ids) => (supabase) => supabase.from("event_people").select("*").in("event_id", ids.split(",")).order("sort");

/** "upcoming" | "live" | "past" | "cancelled" */
export function eventPhase(event, now = new Date()) {
  if (event?.status === "cancelled") return "cancelled";
  const start = event?.start_at ? new Date(event.start_at) : null;
  const end = event?.end_at ? new Date(event.end_at) : start;
  if (!start) return "upcoming";
  if (start > now) return "upcoming";
  if (end && end >= now) return "live";
  return "past";
}

/**
 * "open" | "soon" | "closed" | "none". An admin can set registration_status to
 * open / coming_soon / closed. "auto" (the default) means open while the event has a
 * link and has not ended, closed once it has, and none without a link.
 */
export function registrationState(event) {
  if (!event) return "none";
  const phase = eventPhase(event);
  if (phase === "cancelled") return "closed";
  const mode = event.registration_status || "auto";
  // A close date shuts registration by itself, unless the admin forced it "coming soon" or "closed".
  const pastClose = event.registration_closes_at && new Date(event.registration_closes_at) <= new Date();
  if (pastClose && (mode === "open" || mode === "auto")) return "closed";
  if (mode === "open") return "open";
  if (mode === "coming_soon") return "soon";
  if (mode === "closed") return "closed";
  if (event.registration_link) return phase === "past" ? "closed" : "open";
  return "none";
}

/** The Register button shows only while registration is open and a link is set. */
export function canRegister(event) {
  return registrationState(event) === "open" && Boolean(event?.registration_link);
}

export const registrationLabel = {
  open: "Registration open",
  soon: "Registration opens soon",
  closed: "Registration closed",
};

export const phaseLabel = {
  upcoming: "Upcoming",
  live: "Happening now",
  past: "Completed",
  cancelled: "Cancelled",
};

export const typeLabel = { online: "Online", offline: "On campus", both: "Hybrid" };

/**
 * Featured programmes with their sub-events attached as `children`.
 * Works before the programme columns exist: no `is_featured` means no programmes.
 */
export function groupEvents(events = []) {
  const byParent = new Map();
  for (const e of events) {
    if (e.parent_id == null) continue;
    if (!byParent.has(e.parent_id)) byParent.set(e.parent_id, []);
    byParent.get(e.parent_id).push(e);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0));
  }

  const programmes = events
    .filter((e) => e.is_featured)
    .map((p) => ({ ...p, children: byParent.get(p.id) || [] }));

  return { programmes };
}

/** Soonest upcoming/live event (or null), plus the most recent completed one. */
export function nextEvent(events = []) {
  const open = events
    .filter((e) => ["upcoming", "live"].includes(eventPhase(e)))
    .sort((a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0));
  const past = events
    .filter((e) => eventPhase(e) === "past")
    .sort((a, b) => new Date(b.start_at || 0) - new Date(a.start_at || 0));
  return { next: open[0] || null, last: past[0] || null };
}

const tz = { timeZone: "Asia/Kolkata" };

export function formatDay(value) {
  if (!value) return "Date to be announced";
  return new Date(value).toLocaleDateString("en-IN", { ...tz, day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "Date to be announced";
  return new Date(value).toLocaleString("en-IN", {
    ...tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Parts for a big calendar-style date block. */
export function dateParts(value) {
  if (!value) return { day: "--", month: "TBA", year: "" };
  const d = new Date(value);
  const get = (opts) => d.toLocaleDateString("en-IN", { ...tz, ...opts });
  return { day: get({ day: "2-digit" }), month: get({ month: "short" }), year: get({ year: "numeric" }) };
}

/** "24–25 Feb 2025" style range. */
export function formatRange(start, end) {
  if (!start) return "Date to be announced";
  if (!end) return formatDay(start);
  const a = dateParts(start);
  const b = dateParts(end);
  if (a.year === b.year && a.month === b.month) {
    return a.day === b.day ? formatDay(start) : `${Number(a.day)}–${Number(b.day)} ${a.month} ${a.year}`;
  }
  return `${formatDay(start)} – ${formatDay(end)}`;
}

/** EMIRISE has its own page and section; it never appears in the general events lists. */
export const isEmirise = (e) => /emirise/i.test(e?.name || "");

/** Splits events into EMIRISE editions and everything else (EMIRISE sub-events stay with EMIRISE). */
export function splitEmirise(events = []) {
  const editions = events.filter((e) => e.is_featured && isEmirise(e));
  const ids = new Set(editions.map((e) => e.id));
  const rest = events.filter((e) => !ids.has(e.id) && !ids.has(e.parent_id));
  return { editions, rest };
}

/** The edition to feature: soonest upcoming or live, else the most recent. */
export function currentEdition(editions = []) {
  const byStart = (a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0);
  return (
    editions.filter((e) => ["upcoming", "live"].includes(eventPhase(e))).sort(byStart)[0] ||
    [...editions].sort(byStart).pop() ||
    null
  );
}

/** "EMIRISE 3.0" -> "3.0", "EMIRISE 2026" -> "2026". Falls back to the start year. */
export const editionTag = (e) =>
  e.name.replace(/^\s*emirise\s*/i, "").trim() || (e.start_at ? String(new Date(e.start_at).getFullYear()) : "");
