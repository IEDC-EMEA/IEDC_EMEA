import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { canRegister, eventPhase, formatDateTime, formatRange, phaseLabel, publicEventsQuery, typeLabel } from "@/lib/events";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/site/Layout";
import { EventRow, PhaseTag, RegisterLink } from "@/components/site/EventBits";

async function share(event) {
  const url = window.location.href;
  try {
    if (navigator.share) return await navigator.share({ title: event.name, url });
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch (err) {
    if (err?.name !== "AbortError") toast.error("Couldn’t share. Copy the address bar link instead.");
  }
}

function Facts({ event, children }) {
  const rows = [
    ["When", formatDateTime(event.start_at)],
    event.end_at && ["Ends", formatDateTime(event.end_at)],
    event.venue && ["Where", event.venue],
    event.type && typeLabel[event.type] && ["Format", typeLabel[event.type]],
    ["Status", phaseLabel[eventPhase(event)]],
  ].filter(Boolean);

  return (
    <dl className="border-t border-ink">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[88px_1fr] gap-4 border-b border-ink/15 py-3">
          <dt className="label pt-0.5">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
      {children}
    </dl>
  );
}

export default function SingleEvent() {
  const { id } = useParams();
  // One query for all public events: gives the event, its programme and its sub-events,
  // and keeps drafts hidden by the same rule as the list pages.
  const events = useSupabaseQuery(publicEventsQuery);

  if (events.loading) return <div className="shell py-16"><LoadingBlock rows={3} /></div>;
  if (events.error) return <div className="shell py-16"><ErrorBlock onRetry={events.reload} /></div>;

  const all = events.data || [];
  const event = all.find((e) => String(e.id) === String(id));

  if (!event) {
    return (
      <div className="shell py-20">
        <EmptyBlock title="This event isn’t available.">
          It may have been removed or not published yet. <Link to="/events" className="underline">See all events</Link>.
        </EmptyBlock>
      </div>
    );
  }

  const parent = event.parent_id != null ? all.find((e) => e.id === event.parent_id) : null;
  const children = all
    .filter((e) => e.parent_id === event.id)
    .sort((a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0));
  const isProgramme = Boolean(event.is_featured) || children.length > 0;
  const openChildren = children.filter(canRegister);

  return (
    <article className="pb-24">
      <div className="shell pt-8">
        <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-2">
          <Link to="/events" className="inline-flex items-center gap-1 hover:text-ink">
            <ArrowLeft size={13} aria-hidden /> Events
          </Link>
          {parent && (
            <>
              <span aria-hidden>/</span>
              <Link to={`/event/${parent.id}`} className="hover:text-ink">{parent.name}</Link>
            </>
          )}
        </nav>
      </div>

      <header className="shell grid gap-10 pt-8 md:grid-cols-12 md:pt-12">
        <div className="md:col-span-7">
          <p className="flex flex-wrap items-center gap-3">
            {isProgramme && <span className="label text-ink">Flagship programme</span>}
            {parent && <span className="label">Part of {parent.name}</span>}
            <PhaseTag event={event} />
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[0.98] tracking-tight md:text-7xl">{event.name}</h1>
          <p className="mt-4 font-mono text-sm text-ink-soft">
            {isProgramme
              ? formatRange(event.start_at, event.end_at || children[children.length - 1]?.start_at)
              : formatDateTime(event.start_at)}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <RegisterLink event={event} variant="ink" />
            {isProgramme && openChildren.length > 0 && (
              <a href="#schedule" className="btn-moss">
                {openChildren.length} event{openChildren.length > 1 ? "s" : ""} open for registration
              </a>
            )}
            <button type="button" onClick={() => share(event)} className="btn-line">
              <Share2 size={15} aria-hidden /> Share
            </button>
          </div>
          {!canRegister(event) && event.registration_link && eventPhase(event) === "past" && (
            <p className="mt-4 text-sm text-ink-mute">Registration for this event has closed.</p>
          )}

          {event.description && <div className="prose-plain mt-10 max-w-2xl">{event.description}</div>}
        </div>

        <aside className="space-y-8 md:col-span-5">
          {event.image_url && (
            <img src={event.image_url} alt={`${event.name} poster`} className="w-full bg-paper-deep object-contain" />
          )}
          <Facts event={event} />
        </aside>
      </header>

      {isProgramme && (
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
      )}
    </article>
  );
}
