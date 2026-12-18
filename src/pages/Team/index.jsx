import { Instagram, Linkedin } from "lucide-react";
import { PageIntro, SectionHead } from "@/components/site/Layout";
import { faculty, studentLeads } from "@/const/site";

function Initials({ name }) {
  const letters = (name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  return <div className="flex h-full w-full items-center justify-center font-display text-4xl text-ink-mute">{letters}</div>;
}

function MemberCard({ m }) {
  return (
    <li className="group w-[calc(50%-0.625rem)] min-[480px]:w-[calc(33.333%-0.85rem)] lg:w-[calc(16.666%-1.05rem)]">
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
  // Core team lives in src/const/site.js with photos in src/assets/team, so the page
  // needs no database call and the hashed images stay in the browser cache.
  const members = studentLeads.map((m) => ({ ...m, image_url: m.image }));

  return (
    <>
      <PageIntro kicker="Team" title="The people behind IEDC EMEA.">
        A student execom that plans and runs everything, with faculty who open doors and keep it going year to year.
      </PageIntro>

      <section className="shell pb-16">
        <SectionHead kicker="Faculty" />
        <ul className="mt-8 grid gap-8 sm:grid-cols-2">
          {faculty.map((f) => (
            <li key={f.name} className="group flex gap-5">
              <img src={f.image} alt={f.name} className="h-36 w-28 shrink-0 rounded-xl object-cover grayscale transition duration-500 group-hover:grayscale-0" />
              <div className="flex flex-col justify-end">
                <p className="label text-moss">{f.role}</p>
                <p className="mt-1 font-display text-2xl leading-tight">{f.name}</p>
                {f.dept && <p className="mt-1 text-sm text-ink-soft">{f.dept}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="shell pb-14 md:pb-24">
        <SectionHead kicker={`Student execom${members.length ? ` · ${members.length}` : ""}`} />
        <div className="mt-8">
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-10">
            {members.map((m) => (
              <MemberCard key={m.name} m={m} />
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
