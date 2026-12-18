import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Rocket } from "lucide-react";
import wordmark from "@/assets/logo/wordmark.webp";
import { prefetchQuery } from "@/lib/useSupabaseQuery";
import { currentEdition, EVENTS_KEY, isEmirise, peopleKey, peopleQuery, publicEventsQuery } from "@/lib/events";

const targets = [
  { id: "home", label: "Home", path: "/" },
  { id: "emirise", label: "EMIRISE", path: "/emirise" },
];

const SHOW_MS = 2400; // how long the welcome card stays, at least
const GIVE_UP_MS = 7000; // never keep anyone waiting longer than this if the network is slow

const wait = (ms) => new Promise((r) => window.setTimeout(r, ms));
const loadImage = (url) => {
  const img = new Image();
  img.src = url;
  return img.decode().catch(() => {});
};

/** Fetches what the page behind the button needs, so it opens already filled in. Never throws. */
async function warm(target) {
  try {
    const events = await prefetchQuery(EVENTS_KEY, publicEventsQuery);
    if (target.id !== "emirise") return;
    const editions = (events || []).filter((e) => e.is_featured && isEmirise(e));
    const ids = editions.map((e) => e.id).join(",");
    const people = ids ? await prefetchQuery(peopleKey(ids), peopleQuery(ids)) : [];
    const chosen = currentEdition(editions);
    const urls = [chosen?.image_url, ...(people || []).filter((p) => p.event_id === chosen?.id).map((p) => p.image_url)].filter(Boolean);
    await Promise.all(urls.map(loadImage));
  } catch {
    // The page loads its own data if this failed.
  }
}

/**
 * /launch: a full-screen page for the moment the site goes public. Pick where to land (Home or EMIRISE),
 * press Launch, a welcome card plays while the next page loads behind it, then the site opens there.
 * /launch?to=emirise preselects EMIRISE. Not linked from anywhere; search engines are asked to skip it.
 */
export default function Launch() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [params] = useSearchParams();
  const [target, setTarget] = useState(targets.find((t) => t.id === params.get("to")) || targets[0]);
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  const launch = async () => {
    if (launching) return;
    setLaunching(true);
    // Show the card for a moment and load the next page at the same time; leave when both are done.
    await Promise.race([Promise.all([wait(reduce ? 0 : SHOW_MS), warm(target)]), wait(GIVE_UP_MS)]);
    // A cross-fade from the welcome card into the page, in browsers that can do it.
    navigate(target.path, { viewTransition: !reduce });
  };

  return (
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-moss-deep px-6 text-center text-paper">
      <div aria-hidden className="absolute -left-32 top-10 -z-10 h-96 w-96 rounded-full bg-moss/50 blur-3xl" />
      <div aria-hidden className="absolute -right-20 bottom-0 -z-10 h-96 w-96 rounded-full bg-sun/20 blur-3xl" />

      <p className="label text-paper/60">IEDC EMEA · EMEA College of Arts &amp; Science, Kondotty</p>
      <h1 className="mt-5 max-w-3xl font-display text-5xl font-bold leading-[0.95] md:text-8xl">Ready to launch.</h1>
      <p className="mt-5 max-w-md text-lg text-paper/80">Choose where the website opens, then press Launch.</p>

      <div role="radiogroup" aria-label="Open the website at" className="mt-8 inline-flex rounded-full bg-paper/10 p-1">
        {targets.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={target.id === t.id}
            onClick={() => setTarget(t)}
            disabled={launching}
            className={`rounded-full px-6 py-2 text-sm font-medium transition-colors ${target.id === t.id ? "bg-paper text-ink" : "text-paper/80 hover:text-paper"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={launch}
        disabled={launching}
        className="group mt-10 inline-flex h-32 w-32 items-center justify-center rounded-full bg-sun font-display text-2xl font-bold text-ink shadow-[0_0_0_10px_rgba(240,180,60,0.2)] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-paper disabled:cursor-wait md:h-40 md:w-40"
        aria-label={`Launch the website at ${target.label}`}
      >
        <span className="flex flex-col items-center gap-1">
          <Rocket aria-hidden className="h-7 w-7 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
          Launch
        </span>
      </button>

      {launching && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduce ? 0 : 0.35 }}
          className="fixed inset-0 z-10 flex items-center justify-center bg-ink/60 px-5 backdrop-blur-sm"
        >
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-sm rounded-3xl bg-paper p-8 text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] md:p-10"
          >
            <img src={wordmark} alt="IEDC EMEA" className="mx-auto h-10 w-auto md:h-12" />
            <h2 className="mt-6 font-display text-3xl font-bold leading-tight md:text-4xl">Welcome to IEDC&nbsp;EMEA</h2>
            <p className="mt-2 text-ink-soft">Opening {target.label}…</p>
            <div className="mt-7 h-1.5 overflow-hidden rounded-full bg-ink/10">
              <motion.div
                className="h-full rounded-full bg-moss"
                initial={{ width: reduce ? "100%" : "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: reduce ? 0 : SHOW_MS / 1000, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </main>
  );
}
