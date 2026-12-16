import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Share2 } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { canRegister, currentEdition, editionTag, eventPhase, formatRange, isEmirise, phaseLabel, publicEventsQuery } from "@/lib/events";
import { emirise, sectionPeopleKind } from "@/const/programme";
import { ErrorBlock, LoadingBlock } from "@/components/site/Layout";
import { EventRow, RegisterLink, RegistrationBadge } from "@/components/site/EventBits";
import { Reveal } from "@/components/site/Motion";
import IedcStructure from "@/components/site/IedcStructure";
import { People, SectionButton, share } from "@/pages/Programme";
import posterImg from "@/assets/home/emirise.webp";
import buildingImg from "@/assets/home/emea-building.webp";

// Section cards cycle through these tones so the page has rhythm.
const tones = [
  "bg-surface ring-1 ring-ink/[0.06]",
  "bg-moss-tint text-ink",
  "bg-sun/25 ring-1 ring-sun/40",
];
const wide = new Set(["structure", "speakers", "partners", "alumni", "entrepreneurs"]);

function Card({ section, people, index }) {
  const peopleKind = sectionPeopleKind[section.kind];
  const list = peopleKind ? people.filter((p) => p.kind === peopleKind) : [];
  const empty = !section.body?.trim() && !list.length && !section.link_url && section.kind !== "structure";
  const span = wide.has(section.kind) ? "md:col-span-2" : "md:[&:last-child:nth-child(odd)]:col-span-2";
  return (
    <Reveal as="section" id={`s-${section.id}`} className={`scroll-mt-28 rounded-3xl p-6 md:p-9 ${tones[index % tones.length]} ${span}`}>
      <span className="font-mono text-sm text-moss">{String(index + 1).padStart(2, "0")}</span>
      <h2 className="mt-2 font-display text-3xl leading-tight md:text-4xl">{section.title}</h2>
      {section.body?.trim() && <p className="mt-4 max-w-3xl whitespace-pre-line text-ink-soft">{section.body}</p>}
      {empty && <p className="mt-4 text-ink-mute">Details coming soon.</p>}
      {section.kind === "structure" && <div className="mt-8"><IedcStructure /></div>}
      {peopleKind && <People list={list} kind={peopleKind} />}
      <SectionButton section={section} />
    </Reveal>
  );
}

function Hero({ event, children }) {
  const tag = event ? editionTag(event) : "";
  const poster = event?.image_url || posterImg;
  return (
    <header className="relative isolate overflow-hidden bg-moss-deep text-paper">
      <div aria-hidden className="absolute -left-32 top-10 -z-10 h-96 w-96 rounded-full bg-moss/50 blur-3xl" />
      <div aria-hidden className="absolute -right-20 -top-10 -z-10 h-80 w-80 rounded-full bg-sun/20 blur-3xl" />
      <div className="shell grid gap-10 pt-14 md:grid-cols-12 md:pt-20">
        <div className="md:col-span-7">
          <p className="flex flex-wrap items-center gap-3">
            <span className="label text-paper/60">Flagship programme · IEDC EMEA</span>
            {event && <RegistrationBadge event={event} onDark />}
          </p>
          <h1 className="mt-5 flex flex-wrap items-end gap-x-5 font-display text-7xl font-bold leading-[0.88] md:text-[9rem]">
            {emirise.name}
            {tag && <span className="mb-2 rounded-2xl bg-sun px-4 py-1 text-4xl text-ink md:mb-4 md:text-6xl">{tag}</span>}
          </h1>
          <p className="mt-6 max-w-xl text-xl text-paper/85">{event?.tagline || emirise.tagline}</p>
          {event && (
            <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-paper/80">
              <span className="inline-flex items-center gap-2"><CalendarDays size={16} aria-hidden /> {formatRange(event.start_at, event.end_at)}</span>
              {event.venue && <span className="inline-flex items-center gap-2"><MapPin size={16} aria-hidden /> {event.venue}</span>}
            </p>
          )}
          <div className="mt-9 flex flex-wrap items-center gap-3">
            {event ? <RegisterLink event={event} /> : <span className="rounded-full bg-sun px-5 py-2.5 text-sm font-semibold text-ink">Next edition coming soon</span>}
            <Link to="/entrepreneurs" className="btn border border-paper/40 text-paper hover:border-paper">Meet the entrepreneurs <ArrowRight size={15} aria-hidden /></Link>
            {event && (
              <button type="button" onClick={() => share(event)} className="btn border border-paper/40 text-paper hover:border-paper">
                <Share2 size={15} aria-hidden /> Share
              </button>
            )}
          </div>
        </div>
        <div className="flex justify-center md:col-span-5 md:justify-end">
          <img src={poster} alt={`${event?.name || emirise.name} poster`} className="w-64 rotate-[3deg] self-start rounded-3xl shadow-2xl ring-4 ring-paper/90 md:w-80" />
        </div>
      </div>
      <div className="relative mt-4">
        <img src={buildingImg} alt="EMEA College of Arts and Science, Kondotty" className="mx-auto w-full max-w-5xl" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-paper to-transparent" />
      </div>
      {children}
    </header>
  );
}

/** The EMIRISE page for one edition (or the static preview when `event` is null). */
export function EmiriseView({ event, all = [] }) {
  const sectionsQ = useSupabaseQuery(
    (supabase) => supabase.from("event_sections").select("*").eq("event_id", event?.id).eq("visible", true).order("sort"),
    [event?.id],
  );
  const peopleQ = useSupabaseQuery(
    (supabase) => supabase.from("event_people").select("*").eq("event_id", event?.id).order("sort"),
    [event?.id],
  );
  const sections = event ? sectionsQ.data || [] : [];
  const people = event ? peopleQ.data || [] : [];
  const children = event
    ? all.filter((e) => e.parent_id === event.id).sort((a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0))
    : [];
  const editions = all.filter((e) => e.is_featured && isEmirise(e)).sort((a, b) => new Date(b.start_at || 0) - new Date(a.start_at || 0));

  return (
    <article className="pb-24">
      <Hero event={event} />

      {editions.length > 1 && (
        <nav aria-label="Editions" className="shell flex flex-wrap items-center gap-2">
          <span className="label mr-2">Editions</span>
          {editions.map((e) => (
            <Link
              key={e.id}
              to={`/emirise?e=${e.id}`}
              aria-current={e.id === event?.id ? "page" : undefined}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${e.id === event?.id ? "bg-moss text-paper" : "bg-moss-tint text-moss-deep hover:bg-emerald-200"}`}
            >
              {editionTag(e)}
            </Link>
          ))}
        </nav>
      )}

      <section className="shell mt-14 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="label text-ink">About EMIRISE</p>
          <p className="mt-4 whitespace-pre-line font-display text-2xl leading-snug md:text-3xl">{event?.description || emirise.about}</p>
        </div>
        {event && (
          <dl className="grid grid-cols-2 gap-3 self-start md:col-span-5">
            {[["Edition", editionTag(event) || event.name], ["Status", phaseLabel[eventPhase(event)]], ["Venue", event.venue || "EMEA College"], ["Registration", canRegister(event) ? "Open" : "See above"]].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.06]">
                <dt className="label">{k}</dt>
                <dd className="mt-1 font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {sections.length > 0 && (
        <>
          <nav aria-label="On this page" className="shell mt-12 flex flex-wrap gap-2">
            {sections.map((s) => (
              <a key={s.id} href={`#s-${s.id}`} className="rounded-full border border-ink/15 px-3.5 py-1.5 text-sm text-ink-soft transition-colors hover:border-moss hover:text-ink">
                {s.title}
              </a>
            ))}
          </nav>
          <div className="shell mt-6 grid gap-6 md:grid-cols-2">
            {sections.map((s, i) => <Card key={s.id} section={s} people={people} index={i} />)}
          </div>
        </>
      )}

      {children.length > 0 && (
        <section id="schedule" className="shell mt-20 scroll-mt-24">
          <div className="border-t border-ink pt-5">
            <p className="label">Inside {event.name}</p>
            <h2 className="mt-3 font-display text-4xl">Programme & registration</h2>
          </div>
          <ul className="mt-6 border-b border-ink/15">{children.map((c) => <EventRow key={c.id} event={c} />)}</ul>
        </section>
      )}
    </article>
  );
}

/** /emirise: the current edition, with a year switcher when there are several. */
export default function Emirise() {
  const events = useSupabaseQuery(publicEventsQuery);
  const [params] = useSearchParams();

  if (events.loading) return <div className="shell py-16"><LoadingBlock rows={3} /></div>;
  if (events.error) return <div className="shell py-16"><ErrorBlock onRetry={events.reload} /></div>;

  const all = events.data || [];
  const editions = all.filter((e) => e.is_featured && isEmirise(e));
  const chosen = editions.find((e) => String(e.id) === params.get("e")) || currentEdition(editions);
  return <EmiriseView key={chosen?.id ?? "preview"} event={chosen} all={all} />;
}
