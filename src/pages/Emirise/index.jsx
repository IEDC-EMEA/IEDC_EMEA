import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { eventPhase, publicEventsQuery } from "@/lib/events";
import { emirise } from "@/const/programme";
import { ErrorBlock, LoadingBlock } from "@/components/site/Layout";
import ProgrammePage from "@/pages/Programme";
import emiriseImg from "@/assets/home/emirise.webp";

/** Shown until the first EMIRISE edition is published from the admin panel. */
function Preview() {
  return (
    <div className="shell grid gap-10 py-16 md:grid-cols-12 md:py-24">
      <div className="md:col-span-7">
        <p className="label text-ink">Flagship programme</p>
        <h1 className="mt-4 font-display text-6xl font-bold leading-[0.95] md:text-8xl">{emirise.name}</h1>
        <p className="mt-4 text-lg text-ink-soft">{emirise.tagline}</p>
        <p className="prose-plain mt-8 max-w-2xl">{emirise.about}</p>
        <p className="mt-8 inline-block rounded-full bg-sun px-4 py-1.5 text-sm font-semibold">Next edition coming soon</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/entrepreneurs" className="btn-moss">Meet the entrepreneurs <ArrowRight size={15} aria-hidden /></Link>
          <Link to="/submit-idea" className="btn-line">Submit an idea</Link>
        </div>
      </div>
      <div className="md:col-span-5">
        <img src={emiriseImg} alt="EMIRISE poster" className="w-full rounded-3xl" />
      </div>
    </div>
  );
}

/** /emirise: the current edition, with a year switcher when there are several. */
export default function Emirise() {
  const events = useSupabaseQuery(publicEventsQuery);
  const [params] = useSearchParams();

  if (events.loading) return <div className="shell py-16"><LoadingBlock rows={3} /></div>;
  if (events.error) return <div className="shell py-16"><ErrorBlock onRetry={events.reload} /></div>;

  const all = events.data || [];
  const editions = all.filter((e) => e.is_featured && /emirise/i.test(e.name));
  if (editions.length === 0) return <Preview />;

  // Default: the soonest upcoming or live edition, otherwise the most recent one.
  const byStart = (a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0);
  const current =
    editions.filter((e) => ["upcoming", "live"].includes(eventPhase(e))).sort(byStart)[0] ||
    [...editions].sort(byStart).pop();
  const chosen = editions.find((e) => String(e.id) === params.get("e")) || current;

  return <ProgrammePage key={chosen.id} event={chosen} all={all} editionHref={(e) => `/emirise?e=${e.id}`} />;
}
