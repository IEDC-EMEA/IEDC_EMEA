import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Rocket } from "lucide-react";

const targets = [
  { id: "home", label: "Home", path: "/" },
  { id: "emirise", label: "EMIRISE", path: "/emirise" },
];

/**
 * /launch: a full-screen page for the moment the site goes public. Pick where to land (Home or EMIRISE),
 * press Launch, a short reveal plays, and the site opens there. /launch?to=emirise preselects EMIRISE.
 * It is not linked from anywhere and search engines are asked to skip it.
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

  const launch = () => {
    if (launching) return;
    if (reduce) return navigate(target.path);
    setLaunching(true);
    window.setTimeout(() => navigate(target.path), 1300);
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
          initial={{ clipPath: "circle(0% at 50% 72%)" }}
          animate={{ clipPath: "circle(150% at 50% 72%)" }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-10 flex items-center justify-center bg-paper text-ink"
        >
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.5 }} className="font-display text-4xl font-bold md:text-7xl">
            Welcome to IEDC EMEA
          </motion.p>
        </motion.div>
      )}
    </main>
  );
}
