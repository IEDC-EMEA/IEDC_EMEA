import { useState } from "react";
import { toast } from "sonner";
import { peopleKinds } from "@/const/programme";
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
