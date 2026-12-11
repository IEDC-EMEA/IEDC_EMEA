import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { PageIntro, QueryState } from "@/components/site/Layout";
import { Stagger, StaggerItem } from "@/components/site/Motion";

const entrepreneursQuery = (supabase) =>
  supabase.from("entrepreneurs").select("*").order("created_at", { ascending: false });

/**
 * Photo card with name and role over the bottom edge. With an "about" text the card
 * reveals it on hover (mouse) or on tap (touch, keyboard focus works too).
 */
function PersonCard({ p }) {
  const [open, setOpen] = useState(false);
  const hasAbout = Boolean(p.about?.trim());

  const face = (
    <>
      <div className="absolute inset-0 bg-paper-deep" aria-hidden />
      {p.image_url && (
        <img
          src={p.image_url}
          alt=""
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover object-[center_18%] grayscale transition duration-500 [@media(hover:hover)]:group-hover:scale-105 [@media(hover:hover)]:group-hover:grayscale-0 ${open ? "scale-105 grayscale-0" : ""}`}
        />
      )}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-moss-deep/90 via-moss-deep/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-paper">
        <p className="font-display text-xl leading-tight">{p.name}</p>
        {p.designation && <p className="mt-0.5 text-sm text-paper/80">{p.designation}</p>}
      </div>
      {hasAbout && (
        <span aria-hidden className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-paper/90 text-moss-deep [@media(hover:hover)]:hidden">
          <Plus size={15} className={`transition-transform duration-300 ${open ? "rotate-45" : ""}`} />
        </span>
      )}
    </>
  );

  return (
    <StaggerItem className="group">
      {hasAbout ? (
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${p.name}, ${p.designation || "entrepreneur"}. ${open ? "Hide" : "Show"} details`}
          onClick={() => setOpen((v) => !v)}
          onBlur={() => setOpen(false)}
          className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-moss focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          {face}
          <div
            className={`absolute inset-0 flex flex-col justify-between rounded-2xl bg-moss-tint p-4 text-ink sm:p-5 transition duration-300 ease-out ${
              open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            } [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100`}
          >
            <p className="line-clamp-6 font-display text-[15px] leading-snug sm:text-xl">{p.about}</p>
            <div>
              <p className="text-sm font-medium sm:text-base">{p.name}</p>
              {p.designation && <p className="text-xs text-ink-soft sm:text-sm">{p.designation}</p>}
            </div>
          </div>
        </button>
      ) : (
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl">{face}</div>
      )}
    </StaggerItem>
  );
}

export default function Entrepreneurs() {
  const people = useSupabaseQuery(entrepreneursQuery);

  return (
    <>
      <PageIntro
        kicker="Entrepreneurs"
        title="Students who started something."
        aside={
          <Link to="/submit-idea" className="btn-moss">
            Be next: submit an idea <ArrowUpRight size={15} aria-hidden />
          </Link>
        }
      >
        Founders and innovators who came through IEDC EMEA and programmes like EMIRISE.
      </PageIntro>

      <section className="shell pb-24">
        <QueryState query={people} emptyTitle="Profiles coming soon." empty="We’re collecting stories from our student founders.">
          {(rows) => (
            <Stagger className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {rows.map((p) => (
                <PersonCard key={p.id} p={p} />
              ))}
            </Stagger>
          )}
        </QueryState>
      </section>
    </>
  );
}
