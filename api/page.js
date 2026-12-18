/* eslint-env node */
// Link previews. The site is a single-page app, so every address serves the same index.html and a shared link
// would show the home page's title and logo. For /event/:id and /emirise this function serves the same page with
// that event's name, description and poster in its tags (what WhatsApp, Telegram, Google and others read).
// People still get the normal app: only the <head> differs. On any failure it serves the plain page.

const SITE = "https://iedc.emeacollege.ac.in";
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clip = (t, n) => {
  const s = (t || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s;
};

const setTag = (html, attr, name, content) =>
  html.replace(new RegExp(`(<meta\\s+${attr}="${name}"\\s+content=")[^"]*(")`, "i"), (_, a, b) => a + esc(content) + b);

async function findEvent(url, key, { id, emirise }) {
  const base = `${url}/rest/v1/events?select=id,name,description,image_url,start_at,venue,tagline&or=(status.is.null,status.neq.draft)`;
  const query = emirise ? `${base}&is_featured=eq.true&name=ilike.*emirise*&order=start_at.desc&limit=1` : `${base}&id=eq.${encodeURIComponent(id)}&limit=1`;
  const r = await fetch(query, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!r.ok) return null;
  return (await r.json())[0] || null;
}

export default async function handler(req, res) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const origin = `${proto}://${req.headers.host}`;
  let html;
  try {
    html = await (await fetch(`${origin}/index.html`)).text();
  } catch {
    res.statusCode = 302;
    res.setHeader("Location", "/");
    return res.end();
  }

  try {
    const url = process.env.VITE_SUPABASE_API_URL || process.env.SUPABASE_URL;
    const key = process.env.VITE_SUPABASE_API_KEY || process.env.SUPABASE_ANON_KEY;
    const { id, type } = req.query || {};
    const event = url && key && (type === "emirise" || /^\d+$/.test(id || "")) ? await findEvent(url, key, { id, emirise: type === "emirise" }) : null;
    if (event) {
      const when = event.start_at
        ? new Date(event.start_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
        : "";
      const title = `${event.name} | IEDC EMEA`;
      const description = clip([when, event.venue].filter(Boolean).join(" · ") + (event.description || event.tagline ? ". " + (event.description || event.tagline) : ""), 200);
      const canonical = `${SITE}${type === "emirise" ? "/emirise" : `/event/${event.id}`}`;
      const image = event.image_url && !event.image_url.includes("defaults/event-poster") ? event.image_url : `${SITE}/logo192.png`;
      html = html
        .replace(/<title>[^<]*<\/title>/i, `<title>${esc(title)}</title>`)
        .replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, `$1${canonical}$2`);
      for (const [attr, name, value] of [
        ["name", "description", description],
        ["property", "og:title", title],
        ["property", "og:description", description],
        ["property", "og:image", image],
        ["property", "og:url", canonical],
        ["name", "twitter:title", title],
        ["name", "twitter:description", description],
        ["name", "twitter:image", image],
      ]) html = setTag(html, attr, name, value);
    }
  } catch {
    // Keep the plain page.
  }

  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  res.end(html);
}
