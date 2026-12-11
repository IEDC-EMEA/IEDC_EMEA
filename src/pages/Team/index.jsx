import { Instagram, Linkedin } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { ErrorBlock, LoadingBlock, PageIntro, SectionHead } from "@/components/site/Layout";
import { faculty, studentLeads } from "@/const/site";

const teamQuery = (supabase) => supabase.from("teams").select("*").order("created_at", { ascending: true });

function Initials({ name }) {
  const letters = (name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  return <div className="flex h-full w-full items-center justify-center font-display text-4xl text-ink-mute">{letters}</div>;
}

function MemberCard({ m }) {
  return (
    <li className="group">
      <div className="aspect-[4/5] overflow-hidden rounded-xl bg-paper-deep">
        {m.image_url ? (
          <img src={m.image_url} alt={m.name} loading="lazy" className="h-full w-full object-cover object-[center_18%] grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0" />
        ) : (
          <Initials name={m.name} />
        )}
      </div>
      <p className="label mt-3 text-moss">{m.role || "Member"}</p>
      <p className="mt-0.5 font-medium leading-snug">{m.name}</p>
      {m.designation && <p className="text-sm text-ink-soft">{m.designation}</p>}
      {(m.linkedin_url || m.instagram_url) && (
        <div className="mt-2 flex gap-3 text-ink-soft">
          {m.linkedin_url && (
            <a href={m.linkedin_url} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="hover:text-ink">
              <Linkedin size={16} />
            </a>
          )}
          {m.instagram_url && (
            <a href={m.instagram_url} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on Instagram`} className="hover:text-ink">
              <Instagram size={16} />
            </a>
          )}
        </div>
      )}
    </li>
  );
}

export default function Team() {
  const team = useSupabaseQuery(teamQuery);
  // Until the team table is filled in, show the current student leads.
  const members = team.data?.length ? team.data : studentLeads.map((m) => ({ ...m, image_url: m.image }));

  return (
    <>
      <PageIntro kicker="Team" title="The people behind IEDC EMEA.">
        A student execom that plans and runs everything, with faculty who open doors and keep it going year to year.
      </PageIntro>

      <section className="shell pb-16">
        <SectionHead kicker="Faculty" />
        <ul className="mt-8 grid gap-8 sm:grid-cols-2">
          {faculty.map((f) => (
            <li key={f.name} className="flex gap-5">
              <img src={f.image} alt={f.name} className="h-36 w-28 shrink-0 rounded-xl object-cover grayscale" />
              <div className="flex flex-col justify-end">
                <p className="label text-moss">{f.role}</p>
                <p className="mt-1 font-display text-2xl leading-tight">{f.name}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="shell pb-24">
        <SectionHead kicker={`Student execom${members.length ? ` · ${members.length}` : ""}`} />
        <div className="mt-8">
          {team.loading && <LoadingBlock rows={2} />}
          {team.error && <ErrorBlock onRetry={team.reload} />}
          {!team.loading && !team.error && (
            <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
              {members.map((m) => (
                <MemberCard key={m.id || m.name} m={m} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
