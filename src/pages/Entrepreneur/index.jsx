import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { PageIntro, QueryState } from "@/components/site/Layout";

const entrepreneursQuery = (supabase) =>
  supabase.from("entrepreneurs").select("*").order("created_at", { ascending: false });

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
            <ul className="grid grid-cols-2 gap-x-5 gap-y-10 border-t border-ink pt-8 sm:grid-cols-3 lg:grid-cols-4">
              {rows.map((p) => (
                <li key={p.id} className="group">
                  <div className="aspect-square overflow-hidden rounded-xl bg-paper-deep">
                    {p.image_url && (
                      <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover object-[center_18%] grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0" />
                    )}
                  </div>
                  <p className="mt-3 font-display text-xl leading-tight">{p.name}</p>
                  {p.designation && <p className="mt-1 text-sm text-ink-soft">{p.designation}</p>}
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </section>
    </>
  );
}
