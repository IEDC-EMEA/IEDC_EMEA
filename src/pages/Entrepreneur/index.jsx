import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { PageIntro, QueryState } from "@/components/site/Layout";
import { Stagger, StaggerItem } from "@/components/site/Motion";
import FlipCard from "@/components/site/FlipCard";

const entrepreneursQuery = (supabase) =>
  supabase.from("entrepreneurs").select("*").order("created_at", { ascending: false });

/** Photo card with name and role over the bottom edge. With an "about" text it turns over to show it. */
function PersonCard({ p }) {
  const about = p.about?.trim();
  const front = (
    <>
      <div className="absolute inset-0 bg-paper-deep" aria-hidden />
      {p.image_url && (
        <img src={p.image_url} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[center_18%]" />
      )}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-moss-deep/90 via-moss-deep/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-paper">
        <p className="font-display text-xl leading-tight">{p.name}</p>
        {p.designation && <p className="mt-0.5 text-sm text-paper/80">{p.designation}</p>}
      </div>
    </>
  );
  return (
    <StaggerItem>
      {about ? (
        <FlipCard
          className="aspect-[4/5]"
          label={`${p.name}, ${p.designation || "entrepreneur"}. Turn the card to read about them`}
          front={front}
          back={
            <div className="flex h-full flex-col justify-between bg-moss-deep p-5 text-paper">
              <p className="overflow-y-auto font-display text-lg leading-snug">{about}</p>
              <div className="pt-3">
                <p className="text-sm font-medium">{p.name}</p>
                {p.designation && <p className="text-xs text-paper/70">{p.designation}</p>}
              </div>
            </div>
          }
        />
      ) : (
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl">{front}</div>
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
