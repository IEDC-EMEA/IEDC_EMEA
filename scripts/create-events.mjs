#!/usr/bin/env node
// Bulk-create events and programmes from a JSON file.
//
//   node --env-file=.env scripts/create-events.mjs scripts/events.example.json            (dry run: checks and prints)
//   node --env-file=.env scripts/create-events.mjs scripts/events.example.json --apply    (writes to the database)
//
// Needs in the environment (.env is read by --env-file):
//   VITE_SUPABASE_API_URL, VITE_SUPABASE_API_KEY   the project's public URL and anon key (already in .env)
//   IEDC_ADMIN_EMAIL, IEDC_ADMIN_PASSWORD          an admin login. Type them on the command line, never save them in a file.
// The script signs in as that admin, so the same access rules as the admin site apply. It needs no service key.
/* global process */
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const apply = args.includes("--apply");
const file = args.find((a) => !a.startsWith("--"));
if (!file) {
  console.error("Usage: node --env-file=.env scripts/create-events.mjs <events.json> [--apply]");
  process.exit(1);
}

const TYPES = ["online", "offline", "both"];
const STATUSES = ["draft", "published", "cancelled"];
const REGISTRATION = ["auto", "open", "coming_soon", "closed"];
const IMAGE_TYPES = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" };
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // same cap as the admin form
const PLACEHOLDER_PATH = "defaults/event-poster.webp"; // one shared file in the "portfolio" bucket
const CACHE_SECONDS = "31536000";

/** "2027-01-13 09:30" is read as India time, so the machine's own time zone never matters. */
function toIso(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(String(text || "").trim());
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const input = JSON.parse(readFileSync(resolve(file), "utf8"));
const defaults = input.defaults || {};
const base = dirname(resolve(file));

// ---- 1. Check everything before touching the database -------------------------------------
const problems = [];
const plan = (input.events || []).map((raw, i) => {
  const e = { ...defaults, ...raw };
  const label = `#${i + 1} ${e.name || "(no name)"}`;
  const bad = (msg) => problems.push(`${label}: ${msg}`);
  if (!e.name?.trim()) bad("name is required");
  if (!e.description?.trim()) bad("description is required");
  const start_at = toIso(e.start);
  const end_at = toIso(e.end);
  if (!start_at) bad('"start" must look like 2027-01-13 09:30');
  if (!end_at) bad('"end" must look like 2027-01-13 12:30');
  if (start_at && end_at && end_at < start_at) bad("end is before start");
  if (!e.venue?.trim()) bad("venue is required (for online events, the platform)");
  const type = e.type || "offline";
  if (!TYPES.includes(type)) bad(`type must be one of ${TYPES.join(", ")}`);
  const status = e.status || "draft";
  if (!STATUSES.includes(status)) bad(`status must be one of ${STATUSES.join(", ")}`);
  const registration_status = e.registration_status || "auto";
  if (!REGISTRATION.includes(registration_status)) bad(`registration_status must be one of ${REGISTRATION.join(", ")}`);
  if (e.featured && e.programme) bad("a programme (featured) cannot sit inside another programme");
  let poster = null;
  if (e.poster) {
    poster = resolve(base, e.poster);
    if (!existsSync(poster)) bad(`poster file not found: ${e.poster}`);
    else if (!IMAGE_TYPES[extname(poster).toLowerCase()]) bad("poster must be .webp, .jpg or .png");
    else if (statSync(poster).size > MAX_IMAGE_BYTES) bad("poster is over 2 MB; shrink it first");
  }
  return {
    label, poster, programme: e.programme?.trim() || null,
    row: {
      name: e.name?.trim(), description: e.description?.trim(), venue: e.venue?.trim(),
      start_at, end_at, type, status, registration_status,
      registration_link: e.registration_link || "",
      is_featured: Boolean(e.featured),
      ...(e.tagline ? { tagline: e.tagline } : {}),
      ...(e.registration_closes ? { registration_closes_at: toIso(e.registration_closes) } : {}),
    },
  };
});
if (!plan.length) problems.push('the file has no "events" list');

console.log(`${apply ? "APPLY" : "DRY RUN"}: ${plan.length} event(s) from ${file}\n`);
for (const p of plan) {
  console.log(`- ${p.row.name} · ${p.row.start_at?.slice(0, 16) ?? "?"}Z · ${p.row.is_featured ? "PROGRAMME" : p.programme ? `in ${p.programme}` : "standalone"} · ${p.row.status} · ${p.poster ? "poster: " + p.poster.replace(base + "/", "") : "placeholder poster"}`);
}
if (problems.length) {
  console.error(`\n${problems.length} problem(s), nothing was written:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
if (!apply) {
  console.log("\nLooks good. Run again with --apply to create them.");
  process.exit(0);
}

// ---- 2. Sign in and write -----------------------------------------------------------------
const { VITE_SUPABASE_API_URL: url, VITE_SUPABASE_API_KEY: key, IEDC_ADMIN_EMAIL: email, IEDC_ADMIN_PASSWORD: password } = process.env;
if (!url || !key || !email || !password) {
  console.error("\nSet IEDC_ADMIN_EMAIL and IEDC_ADMIN_PASSWORD (and run with --env-file=.env for the project URL and key).");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });
const login = await supabase.auth.signInWithPassword({ email, password });
if (login.error) {
  console.error("\nSign-in failed:", login.error.message);
  process.exit(1);
}

async function publicUrl(path) {
  return supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
}
async function uploadPoster(path, localFile) {
  const ext = extname(localFile).toLowerCase();
  const { error } = await supabase.storage.from("portfolio").upload(path, readFileSync(localFile), {
    contentType: IMAGE_TYPES[ext], cacheControl: CACHE_SECONDS, upsert: false,
  });
  if (error) throw new Error(`poster upload failed (${error.message})`);
  return publicUrl(path);
}
/** The shared placeholder is uploaded once and reused by every event without a poster. */
let placeholderUrl;
async function placeholder() {
  if (placeholderUrl) return placeholderUrl;
  placeholderUrl = await publicUrl(PLACEHOLDER_PATH);
  if ((await fetch(placeholderUrl, { method: "HEAD" })).ok) return placeholderUrl;
  return (placeholderUrl = await uploadPoster(PLACEHOLDER_PATH, resolve(here, "event-placeholder.webp")));
}

const created = new Map(); // programme name (lower case) -> id, for programmes made earlier in this run
async function programmeId(name) {
  const key = name.toLowerCase();
  if (created.has(key)) return created.get(key);
  const { data, error } = await supabase.from("events").select("id,name").eq("is_featured", true).ilike("name", name);
  if (error) throw error;
  const hit = (data || []).find((r) => r.name.toLowerCase() === key);
  if (!hit) throw new Error(`programme "${name}" not found. Create it first, or list it earlier in the file with "featured": true`);
  return hit.id;
}

let made = 0, skipped = 0, failed = 0;
for (const p of plan) {
  try {
    const parent_id = p.programme ? await programmeId(p.programme) : null;
    // Running the file twice must not duplicate: same name, same start, same programme = already there.
    let dup = supabase.from("events").select("id").eq("name", p.row.name).eq("start_at", p.row.start_at);
    dup = parent_id ? dup.eq("parent_id", parent_id) : dup.is("parent_id", null);
    const found = await dup.limit(1);
    if (found.error) throw found.error;
    if (found.data?.length) {
      if (p.row.is_featured) created.set(p.row.name.toLowerCase(), found.data[0].id);
      console.log(`skip   ${p.row.name} (already exists)`);
      skipped++;
      continue;
    }
    const image_url = p.poster
      ? await uploadPoster(`events/${Date.now()}_${Math.random().toString(36).slice(2, 8)}${extname(p.poster).toLowerCase()}`, p.poster)
      : await placeholder();
    const { data, error } = await supabase.from("events").insert([{ ...p.row, image_url, parent_id, created_at: new Date().toISOString() }]).select("id").single();
    if (error) throw error;
    if (p.row.is_featured) created.set(p.row.name.toLowerCase(), data.id);
    console.log(`create ${p.row.name} (id ${data.id})`);
    made++;
  } catch (err) {
    console.error(`FAIL   ${p.label}: ${err.message}`);
    failed++;
  }
}
console.log(`\nDone: ${made} created, ${skipped} skipped, ${failed} failed.`);
process.exit(failed ? 1 : 0);
