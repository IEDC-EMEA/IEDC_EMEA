import { useMemo, useState } from "react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { currentEdition, eventPhase, groupEvents, publicEventsQuery, EVENTS_KEY, splitEmirise } from "@/lib/events";
import { EmptyBlock, ErrorBlock, LoadingBlock, PageIntro, SectionHead } from "@/components/site/Layout";
import { EmiriseBanner, EventRow, ProgrammeFeature } from "@/components/site/EventBits";

const filters = [
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "all", label: "All" },
];

const isOpen = (e) => ["upcoming", "live"].includes(eventPhase(e));

export default function Events() {
  const events = useSupabaseQuery(publicEventsQuery, [], EVENTS_KEY);
  const [filter, setFilter] = useState(null);

  const { programmes, list, counts, edition } = useMemo(() => {
    const { editions, rest: all } = splitEmirise(events.data || []);
    const current = currentEdition(editions);
    const { programmes } = groupEvents(all);
    const nonProgramme = all.filter((e) => !e.is_featured);
    const upcoming = nonProgramme.filter(isOpen).sort((a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0));
    const past = nonProgramme.filter((e) => !isOpen(e));
    return {
      // Only an edition that is still ahead or under way gets the banner.
      edition: current && isOpen(current) ? current : null,
      programmes,
      list: { upcoming, past, all: [...upcoming, ...past] },
      counts: { upcoming: upcoming.length, past: past.length, all: upcoming.length + past.length },
    };
  }, [events.data]);

  // Default to "upcoming" when there is something upcoming, else show the archive.
  const active = filter ?? (counts.upcoming > 0 ? "upcoming" : "all");
  const programmeName = useMemo(() => new Map(programmes.map((p) => [p.id, p.name])), [programmes]);

  return (
    <>
      <PageIntro kicker="Events & programmes" title="The calendar.">
        Hackathons, workshops, talks and summits run by IEDC EMEA. Register straight from the list. Most
        registrations go to a Google Form or the event’s own page.
      </PageIntro>

      <div className="shell pb-14 md:pb-24">
        {events.loading && <LoadingBlock rows={4} />}
        {events.error && <ErrorBlock onRetry={events.reload} />}

        {events.data && (
          <>
            {edition && <div className="mb-14"><EmiriseBanner edition={edition} /></div>}

            {programmes.length > 0 && (
              <section className="mb-20">
                <SectionHead kicker="Featured programmes" />
                <div className="mt-8 space-y-8">
                  {programmes.map((p) => (
                    <ProgrammeFeature key={p.id} programme={p} maxChildren={6} />
                  ))}
                </div>
              </section>
            )}

            <section>
              <div className="flex flex-col gap-4 border-t border-ink/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="label">All events</p>
                <div role="tablist" aria-label="Filter events" className="flex gap-1">
                  {filters.map((f) => (
                    <button
                      key={f.key}
                      role="tab"
                      type="button"
                      aria-selected={active === f.key}
                      onClick={() => setFilter(f.key)}
                      className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                        active === f.key ? "bg-moss text-paper" : "text-ink-soft hover:bg-ink/[0.06] hover:text-ink"
                      }`}
                    >
                      {f.label} <span className="font-mono text-xs opacity-60">{counts[f.key]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                {list[active].length === 0 ? (
                  <EmptyBlock title={active === "upcoming" ? "Nothing scheduled right now." : "No events yet."}>
                    {active === "upcoming" && "New events are announced here and on our socials. Check the past events in the meantime."}
                  </EmptyBlock>
                ) : (
                  <ul className="border-b border-ink/15">
                    {list[active].map((e) => (
                      <EventRow key={e.id} event={e} partOf={programmeName.get(e.parent_id)} />
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </>
  );
}
