import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { PageIntro, QueryState } from "@/components/site/Layout";
import { Stagger, StaggerItem } from "@/components/site/Motion";
import FlipCard from "@/components/site/FlipCard";

const entrepreneursQuery = (supabase) =>
  supabase.from("entrepreneurs").select("*").order("created_at", { ascending: false });

/** Photo with the name and role below it, like the guests. Every card turns over: the About on the back, or the name and role when there is none. */
function PersonCard({ p }) {
  const about = p.about?.trim();
  const photo = (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-moss-tint">
      {p.image_url ? (
        <img src={p.image_url} alt="" draggable={false} loading="lazy" decoding="async" className="h-full w-full select-none object-cover object-[center_18%]" />
      ) : (
        <span aria-hidden className="flex h-full w-full items-center justify-center font-display text-5xl text-moss-deep/60">
          {(p.name || "?").trim().charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
  return (
    <StaggerItem>
      <FlipCard
        className="aspect-[4/5]"
        label={`${p.name}, ${p.designation || "entrepreneur"}. Turn the card to read more`}
        front={photo}
        back={
          <div className="flex h-full flex-col items-center justify-center overflow-y-auto bg-moss-deep p-5 text-center text-paper">
            {about ? (
              <p className="font-display text-lg leading-snug">{about}</p>
            ) : (
              <>
                <p className="font-display text-2xl leading-tight">{p.name}</p>
                {p.designation && <p className="mt-2 text-sm text-paper/80">{p.designation}</p>}
              </>
            )}
          </div>
        }
      />
      <div className="mt-3 text-center">
        <p className="font-medium leading-snug">{p.name}</p>
        {p.designation && <p className="text-sm text-ink-soft">{p.designation}</p>}
      </div>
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

      <section className="shell pb-14 md:pb-24">
        <QueryState query={people} emptyTitle="Profiles coming soon." empty="We’re collecting stories from our student founders.">
          {(rows) => (
            <Stagger className="flex flex-wrap justify-center gap-4 sm:gap-5 [&>*]:w-[calc(50%-0.5rem)] sm:[&>*]:w-[calc(33.333%-0.85rem)] lg:[&>*]:w-[calc(25%-0.95rem)]">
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
