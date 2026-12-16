import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { canRegister, eventPhase, formatDateTime, formatRange, phaseLabel, typeLabel } from "@/lib/events";
import { sectionPeopleKind } from "@/const/programme";
import { EmptyBlock } from "@/components/site/Layout";
import { EventRow, PhaseTag, RegisterLink, RegistrationBadge } from "@/components/site/EventBits";
import { Reveal, Stagger, StaggerItem } from "@/components/site/Motion";
import IedcStructure from "@/components/site/IedcStructure";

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

export function SectionButton({ section, className = "btn-moss mt-6 inline-flex" }) {
  if (!section.link_url) return null;
  const label = section.link_label?.trim() || "Open";
  return section.link_url.startsWith("/") ? (
    <Link to={section.link_url} className={className}>{label} <ArrowUpRight size={15} aria-hidden /></Link>
  ) : (
    <a href={section.link_url} target="_blank" rel="noopener noreferrer" className={className}>
      {label} <ArrowUpRight size={15} aria-hidden />
    </a>
  );
}

function Initials({ name }) {
  const letters = (name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  return <span className="font-display text-3xl text-ink-mute">{letters}</span>;
}

export function People({ list, kind }) {
  if (!list.length) return null;
  const logos = kind === "partner";
  return (
    <Stagger className={`mt-8 grid gap-4 ${logos ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`}>
      {list.map((p) => {
        const inner = (
          <>
            <div className={`flex aspect-square items-center justify-center overflow-hidden rounded-2xl ${logos ? "bg-surface p-4 ring-1 ring-ink/[0.06]" : "bg-paper-deep"}`}>
              {p.image_url ? (
                <img src={p.image_url} alt="" loading="lazy" className={`h-full w-full ${logos ? "object-contain" : "object-cover object-[center_18%]"}`} />
              ) : (
                <Initials name={p.name} />
              )}
            </div>
            <p className="mt-3 font-medium leading-snug">{p.name}</p>
            {p.role && <p className="text-sm text-ink-soft">{p.role}</p>}
          </>
        );
        return (
          <StaggerItem key={p.id}>
            {p.link_url ? (
              <a href={p.link_url} target="_blank" rel="noopener noreferrer" className="block hover:opacity-90">{inner}</a>
            ) : (
              inner
            )}
          </StaggerItem>
        );
      })}
    </Stagger>
  );
}

function Section({ section, people }) {
  const peopleKind = sectionPeopleKind[section.kind];
  const list = peopleKind ? people.filter((p) => p.kind === peopleKind) : [];
  const empty = !section.body?.trim() && !list.length && !section.link_url && section.kind !== "structure";
  return (
    <Reveal as="section" id={`s-${section.id}`} className="scroll-mt-28 rounded-3xl bg-surface p-6 ring-1 ring-ink/[0.06] md:p-10">
      <h2 className="font-display text-3xl leading-tight md:text-4xl">{section.title}</h2>
      {section.body?.trim() && <p className="mt-4 max-w-3xl whitespace-pre-line text-ink-soft">{section.body}</p>}
      {empty && <p className="mt-4 text-ink-mute">Details coming soon.</p>}
      {section.kind === "structure" && <div className="mt-8"><IedcStructure /></div>}
      {peopleKind && <People list={list} kind={peopleKind} />}
      <SectionButton section={section} />
    </Reveal>
  );
}

/**
 * Page for a featured programme (e.g. EMIRISE): header with registration status,
 * admin-managed sections, people lists and the events inside it.
 * `editionHref` builds the link for each year; it differs between /emirise and /event/:id.
 */
export default function ProgrammePage({ event, all, editionHref }) {
  const sectionsQ = useSupabaseQuery(
    (supabase) => supabase.from("event_sections").select("*").eq("event_id", event.id).eq("visible", true).order("sort"),
    [event.id],
  );
  const peopleQ = useSupabaseQuery(
    (supabase) => supabase.from("event_people").select("*").eq("event_id", event.id).order("sort"),
    [event.id],
  );
  // If the content tables are missing the page still shows the event itself.
  const sections = sectionsQ.data || [];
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

      {(sections.length > 0 || children.length > 0) && (
        <nav aria-label="On this page" className="shell mt-10 flex flex-wrap gap-2">
          {sections.map((s) => (
            <a key={s.id} href={`#s-${s.id}`} className="rounded-full border border-ink/15 px-3.5 py-1.5 text-sm text-ink-soft transition-colors hover:border-moss hover:text-ink">
              {s.title}
            </a>
          ))}
          {children.length > 0 && (
            <a href="#schedule" className="rounded-full border border-ink/15 px-3.5 py-1.5 text-sm text-ink-soft transition-colors hover:border-moss hover:text-ink">
              Events & registration
            </a>
          )}
        </nav>
      )}

      {sections.length > 0 && (
        <div className="shell mt-8 space-y-6">
          {sections.map((s) => (
            <Section key={s.id} section={s} people={people} />
          ))}
        </div>
      )}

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
