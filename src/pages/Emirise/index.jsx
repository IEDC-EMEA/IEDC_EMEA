import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FadeImg from "@/components/site/FadeImg";
import { ArrowRight, CalendarDays, MapPin, Share2 } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { canRegister, currentEdition, editionTag, eventPhase, formatDay, formatRange, isEmirise, phaseLabel, publicEventsQuery, EVENTS_KEY, peopleKey, peopleQuery } from "@/lib/events";
import { emirise } from "@/const/programme";
import { ErrorBlock, LoadingBlock } from "@/components/site/Layout";
import { EventRow, RegisterLink, RegistrationBadge, WebsiteLink } from "@/components/site/EventBits";
import { PeopleGroups } from "@/pages/Programme";
import { preparePoster, shareEvent } from "@/lib/share";
import posterImg from "@/assets/home/emirise.webp";
import buildingImg from "@/assets/home/emea-building.webp";

/** Large title: "EMIRISE" with an edition badge, or the programme's own name. */
function heading(event) {
  if (!event || isEmirise(event)) return { title: emirise.name, tag: event ? editionTag(event) : "" };
  return { title: event.name, tag: "" };
}

function Hero({ event, children }) {
  const { title, tag } = heading(event);
  const emiriseLike = !event || isEmirise(event);
  // The EMIRISE poster is only the fallback for EMIRISE itself.
  const poster = event?.image_url || (emiriseLike ? posterImg : null);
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
          <h1 className={`mt-5 flex flex-wrap items-end gap-x-5 font-display font-bold leading-[0.9] ${title.length > 12 ? "text-5xl md:text-7xl" : "text-7xl leading-[0.88] md:text-[9rem]"}`}>
            {title}
            {tag && <span className="mb-2 rounded-2xl bg-sun px-4 py-1 text-4xl text-ink md:mb-4 md:text-6xl">{tag}</span>}
          </h1>
          {(event ? event.tagline : emirise.tagline) && <p className="mt-6 max-w-xl text-xl text-paper/85">{event ? event.tagline : emirise.tagline}</p>}
          {event && (
            <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-paper/80">
              <span className="inline-flex items-center gap-2"><CalendarDays size={16} aria-hidden /> {formatRange(event.start_at, event.end_at)}</span>
              {event.venue && <span className="inline-flex items-center gap-2"><MapPin size={16} aria-hidden /> {event.venue}</span>}
            </p>
          )}
          <div className="mt-9 flex flex-wrap items-center gap-3">
            {event ? <RegisterLink event={event} variant="sun" /> : <span className="rounded-full bg-sun px-5 py-2.5 text-sm font-semibold text-ink">Next edition coming soon</span>}
            {event && <WebsiteLink event={event} />}
            {emiriseLike && <Link to="/entrepreneurs" className="btn border border-paper/40 text-paper hover:border-paper">Meet the entrepreneurs <ArrowRight size={15} aria-hidden /></Link>}
            {event && (
              <button type="button" onClick={() => shareEvent(event)} className="btn border border-paper/40 text-paper hover:border-paper">
                <Share2 size={15} aria-hidden /> Share
              </button>
            )}
          </div>
        </div>
        {poster && <div className="flex justify-center md:col-span-5 md:justify-end">
          {/* The frame takes the poster's own shape, so there is no gap around it. Until the picture loads it holds a 2:3 shape, so the page does not jump while it loads or when editions switch. */}
          <div className="w-64 rotate-[3deg] self-start overflow-hidden rounded-3xl bg-moss/40 shadow-2xl ring-4 ring-paper/90 md:w-80">
            <FadeImg src={poster} alt={`${event?.name || emirise.name} poster`} fetchPriority="high" decoding="async" reserve="aspect-[2/3]" className="block w-full select-none" draggable={false} />
          </div>
        </div>}
      </div>
      <div className="relative mt-4">
        <img src={buildingImg} alt="EMEA College of Arts and Science, Kondotty" width={1399} height={727} loading="lazy" decoding="async" className="mx-auto h-auto w-full max-w-5xl [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-paper to-transparent" />
      </div>
      {children}
    </header>
  );
}

/** The page for a featured programme: one EMIRISE edition, any other programme, or the static EMIRISE preview when `event` is null. */
export function EmiriseView({ event, all = [], people: given, peopleLoading = false }) {
  // Load the poster as a file now, so Share can attach it the moment it is tapped.
  useEffect(() => { if (event) preparePoster(event); }, [event]);
  // /emirise passes everyone's guests for all editions up front, so switching edition is instant.
  // Other callers (a programme page) leave `people` out and the page loads its own.
  const own = useSupabaseQuery(
    (supabase) => (given ? Promise.resolve({ data: null }) : supabase.from("event_people").select("*").eq("event_id", event?.id).order("sort")),
    [event?.id, Boolean(given)],
  );
  const people = event ? given ?? own.data ?? [] : [];
  const loadingPeople = event && (given ? peopleLoading : own.loading);
  const children = event
    ? all.filter((e) => e.parent_id === event.id).sort((a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0))
    : [];
  const { title } = heading(event);
  // Events inside the programme, grouped by day.
  const days = [];
  for (const c of children) {
    const label = formatDay(c.start_at);
    const last = days[days.length - 1];
    if (last && last.label === label) last.items.push(c);
    else days.push({ label, items: [c] });
  }
  const editions = (event && !isEmirise(event) ? [] : all.filter((e) => e.is_featured && isEmirise(e))).sort((a, b) => new Date(b.start_at || 0) - new Date(a.start_at || 0));

  return (
    <article className="pb-14 md:pb-24">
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

      {event && (people.length > 0 || loadingPeople || children.length > 0) && (
        <nav aria-label="On this page" className="shell mt-8 flex flex-wrap gap-2 md:mt-10">
          {[["about", "About"], (people.length > 0 || loadingPeople) && ["guests", "Guests"], children.length > 0 && ["events", "Events"]].filter(Boolean).map(([id, label]) => (
            <a key={id} href={`#${id}`} className="rounded-full bg-surface px-4 py-1.5 text-sm text-ink-soft ring-1 ring-ink/10 transition-colors hover:text-ink">{label}</a>
          ))}
        </nav>
      )}

      {/* Only this part fades when the edition changes, so the header and the poster frame stay put. */}
      <div key={event?.id ?? "preview"} className="animate-in fade-in duration-300">
        <section id="about" className="shell mt-8 grid scroll-mt-24 gap-8 md:mt-14 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-7">
            <p className="label text-ink">About {title}</p>
            <p className="mt-4 whitespace-pre-line font-display text-xl leading-snug md:text-3xl">{event ? event.description : emirise.about}</p>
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

        {loadingPeople && (
          <div id="guests" className="shell mt-10 md:mt-12" role="status" aria-label="Loading guests">
            <div className="mx-auto h-9 w-56 animate-pulse rounded bg-ink/[0.07]" />
            <div className="mt-8 flex flex-wrap justify-center gap-6">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[4/5] w-40 animate-pulse rounded-2xl bg-ink/[0.07] md:w-52" />)}
            </div>
          </div>
        )}
        {people.length > 0 && <div id="guests" className="shell mt-10 scroll-mt-24 space-y-10 md:mt-12 md:space-y-12"><PeopleGroups people={people} /></div>}

        {children.length > 0 && (
          <section id="events" className="shell mt-12 scroll-mt-24 md:mt-20">
            <div className="border-t border-ink pt-5">
              <p className="label">Inside {event.name}</p>
              <h2 className="mt-3 font-display text-3xl md:text-4xl">Programme & registration</h2>
            </div>
            {days.map((d, i) => (
              <div key={d.label} className="mt-8">
                {days.length > 1 && <h3 className="mb-4 flex items-baseline gap-3"><span className="rounded-full bg-moss px-3 py-1 text-sm font-medium text-paper">Day {i + 1}</span><span className="text-ink-soft">{d.label}</span></h3>}
                <ul className="border-b border-ink/15">
                  {d.items.map((c) => <EventRow key={c.id} event={c} compact />)}
                </ul>
              </div>
            ))}
          </section>
        )}
      </div>
    </article>
  );
}

/** /emirise: the current edition, with a year switcher when there are several. */
export default function Emirise() {
  const events = useSupabaseQuery(publicEventsQuery, [], EVENTS_KEY);
  const [params] = useSearchParams();
  const all = events.data || [];
  const editions = all.filter((e) => e.is_featured && isEmirise(e));
  const ids = editions.map((e) => e.id).join(",");
  // Guests of every edition in one request, so switching editions needs no new loading.
  const peopleQ = useSupabaseQuery(
    (supabase) => (ids ? peopleQuery(ids)(supabase) : Promise.resolve({ data: [] })),
    [ids],
    ids ? peopleKey(ids) : null,
  );

  if (events.loading) return <div className="shell py-16"><LoadingBlock rows={3} /></div>;
  if (events.error) return <div className="shell py-16"><ErrorBlock onRetry={events.reload} /></div>;

  const chosen = editions.find((e) => String(e.id) === params.get("e")) || currentEdition(editions);
  const people = (peopleQ.data || []).filter((p) => p.event_id === chosen?.id);
  return <EmiriseView event={chosen} all={all} people={people} peopleLoading={peopleQ.loading} />;
}
