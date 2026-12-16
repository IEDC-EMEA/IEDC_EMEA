import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { canRegister, eventPhase, formatDateTime, formatRange, phaseLabel, typeLabel } from "@/lib/events";
import { peopleKinds } from "@/const/programme";
import { EmptyBlock } from "@/components/site/Layout";
import { EventRow, PhaseTag, RegisterLink, RegistrationBadge } from "@/components/site/EventBits";
import { Reveal, Stagger, StaggerItem } from "@/components/site/Motion";

export async function share(event) {
  const url = window.location.href;
  try {
    if (navigator.share) return await navigator.share({ title: event.name, url });
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch (err) {
    if (err?.name !== "AbortError") toast.error("Couldn’t share. Copy the address bar link instead.");
  }
}

/** "EMIRISE 2026" and "EMIRISE 2025" are editions of the same programme. */
const baseName = (name = "") => name.replace(/\s*(19|20)\d{2}\s*$/, "").trim().toLowerCase();
// The year in the name wins ("EMIRISE 2026" starting in January 2027 is still 2026).
const editionLabel = (e) =>
  e.name.match(/(19|20)\d{2}\s*$/)?.[0] || (e.start_at ? String(new Date(e.start_at).getFullYear()) : e.name);

export function Facts({ event }) {
  const rows = [
    ["When", formatDateTime(event.start_at)],
    event.end_at && ["Ends", formatDateTime(event.end_at)],
    event.venue && ["Where", event.venue],
    event.type && typeLabel[event.type] && ["Format", typeLabel[event.type]],
    ["Status", phaseLabel[eventPhase(event)]],
  ].filter(Boolean);
  return (
    <dl className="rounded-2xl bg-surface p-5 ring-1 ring-ink/[0.06]">
      {rows.map(([k, v], i) => (
        <div key={k} className={`grid grid-cols-[72px_1fr] gap-4 py-2.5 ${i ? "border-t border-ink/10" : ""}`}>
          <dt className="label pt-0.5">{k}</dt>
          <dd className="text-sm">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Initials({ name }) {
  const letters = (name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  return <span className="font-display text-4xl text-moss">{letters}</span>;
}

/** Photo (or initials when there is none). With an "about" text, hover, focus or a tap shows it over the card. */
function PersonCard({ person: p, logos }) {
  const [open, setOpen] = useState(false);
  const about = p.description?.trim();
  const media = p.image_url ? (
    <img src={p.image_url} alt="" loading="lazy" className={`h-full w-full ${logos ? "object-contain" : "object-cover object-[center_18%]"}`} />
  ) : (
    <Initials name={p.name} />
  );
  const frame = `relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl ${logos ? "bg-surface p-4 ring-1 ring-ink/[0.06]" : p.image_url ? "bg-paper-deep" : "bg-moss-tint"}`;
  const label = (
    <>
      <p className="mt-3 font-medium leading-snug">{p.name}</p>
      {p.role && <p className="text-sm text-ink-soft">{p.role}</p>}
    </>
  );

  if (about) {
    return (
      <div className="group">
        <button type="button" aria-expanded={open} aria-label={`About ${p.name}`} onClick={() => setOpen((o) => !o)} className={`${frame} text-left`}>
          {media}
          <span className={`absolute inset-0 overflow-y-auto bg-moss-deep/95 p-4 text-sm leading-relaxed text-paper transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 ${open ? "opacity-100" : "opacity-0"}`}>
            {about}
          </span>
        </button>
        {label}
        {p.link_url && <a href={p.link_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-moss underline">Visit</a>}
      </div>
    );
  }
  const inner = <><div className={frame}>{media}</div>{label}</>;
  return p.link_url ? <a href={p.link_url} target="_blank" rel="noopener noreferrer" className="block hover:opacity-90">{inner}</a> : <div>{inner}</div>;
}

export function People({ list, kind }) {
  if (!list.length) return null;
  return (
    <Stagger className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {list.map((p) => (
        <StaggerItem key={p.id}><PersonCard person={p} logos={kind === "partner"} /></StaggerItem>
      ))}
    </Stagger>
  );
}

/** One headed list per kind of person that has entries: speakers, partners, alumni. Empty kinds are skipped. */
export function PeopleGroups({ people }) {
  return peopleKinds.map((k) => {
    const list = people.filter((p) => p.kind === k.value);
    if (!list.length) return null;
    return (
      <Reveal as="section" key={k.value} id={`p-${k.value}`} className="scroll-mt-28 rounded-3xl bg-surface p-6 ring-1 ring-ink/[0.06] md:p-10">
        <h2 className="font-display text-3xl leading-tight md:text-4xl">{k.heading}</h2>
        <People list={list} kind={k.value} />
      </Reveal>
    );
  });
}

/**
 * Page for a featured programme (e.g. EMIRISE): header with registration status,
 * people lists (speakers, partners, alumni) and the events inside it.
 * `editionHref` builds the link for each year; it differs between /emirise and /event/:id.
 */
export default function ProgrammePage({ event, all, editionHref }) {
  const peopleQ = useSupabaseQuery(
    (supabase) => supabase.from("event_people").select("*").eq("event_id", event.id).order("sort"),
    [event.id],
  );
  // If the people table is missing the page still shows the event itself.
  const people = peopleQ.data || [];

  const children = all
    .filter((e) => e.parent_id === event.id)
    .sort((a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0));
  const editions = all
    .filter((e) => e.is_featured && baseName(e.name) === baseName(event.name))
    .sort((a, b) => new Date(b.start_at || 0) - new Date(a.start_at || 0));

  return (
    <article className="pb-24">
      <div className="shell pt-8">
        <nav aria-label="Breadcrumb" className="label">
          <Link to="/events" className="inline-flex items-center gap-1 hover:text-ink">
            <ArrowLeft size={13} aria-hidden /> Events
          </Link>
        </nav>
      </div>

      <header className="shell grid gap-10 pt-8 md:grid-cols-12 md:pt-12">
        <div className="md:col-span-7">
          <p className="flex flex-wrap items-center gap-3">
            <span className="label text-ink">Flagship programme</span>
            <PhaseTag event={event} />
            <RegistrationBadge event={event} />
          </p>
          <h1 className="mt-4 font-display text-5xl font-bold leading-[0.98] md:text-7xl">{event.name}</h1>
          {event.tagline && <p className="mt-3 text-lg text-ink-soft">{event.tagline}</p>}
          <p className="mt-4 text-sm font-medium text-ink-soft">
            {formatRange(event.start_at, event.end_at || children[children.length - 1]?.start_at)}
            {event.venue && ` · ${event.venue}`}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <RegisterLink event={event} />
            {!canRegister(event) && children.some(canRegister) && (
              <a href="#schedule" className="btn-moss">Register for an event inside</a>
            )}
            <button type="button" onClick={() => share(event)} className="btn-line">
              <Share2 size={15} aria-hidden /> Share
            </button>
          </div>

          {event.description && <p className="prose-plain mt-10 max-w-2xl whitespace-pre-line">{event.description}</p>}
        </div>

        <aside className="space-y-6 md:col-span-5">
          {event.image_url && (
            <img src={event.image_url} alt={`${event.name} poster`} className="w-full rounded-3xl bg-paper-deep object-contain" />
          )}
          <Facts event={event} />
        </aside>
      </header>

      {editions.length > 1 && (
        <nav aria-label="Editions" className="shell mt-12 flex flex-wrap items-center gap-2">
          <span className="label mr-2">Editions</span>
          {editions.map((e) => (
            <Link
              key={e.id}
              to={editionHref(e)}
              aria-current={e.id === event.id ? "page" : undefined}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${e.id === event.id ? "bg-moss text-paper" : "bg-moss-tint text-moss-deep hover:bg-emerald-200"}`}
            >
              {editionLabel(e)}
            </Link>
          ))}
        </nav>
      )}

      {people.length > 0 && <div className="shell mt-12 space-y-6"><PeopleGroups people={people} /></div>}

      <section id="schedule" className="shell mt-20 scroll-mt-24">
        <div className="border-t border-ink pt-5">
          <p className="label">Inside {event.name}</p>
          <h2 className="mt-3 font-display text-4xl">Events & registration</h2>
        </div>
        <div className="mt-6">
          {children.length === 0 ? (
            <EmptyBlock title="Events will be announced soon.">Check back here for the schedule and registration links.</EmptyBlock>
          ) : (
            <ul className="border-b border-ink/15">
              {children.map((c) => (
                <EventRow key={c.id} event={c} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </article>
  );
}
