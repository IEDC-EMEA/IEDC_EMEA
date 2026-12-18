import { toast } from "sonner";
import { peopleKinds } from "@/const/programme";
import { Reveal, Stagger, StaggerItem } from "@/components/site/Motion";
import FlipCard from "@/components/site/FlipCard";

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

/** Photo (or initials when there is none). With an "about" text the photo turns over to show it. */
function PersonCard({ person: p, logos }) {
  const about = p.description?.trim();
  const media = p.image_url ? (
    <img src={p.image_url} alt="" draggable={false} loading="lazy" decoding="async" className={`h-full w-full select-none ${logos ? "object-contain" : "object-cover object-[center_18%]"}`} />
  ) : (
    <Initials name={p.name} />
  );
  const frame = `relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-2xl ${logos ? "bg-surface p-4 ring-1 ring-ink/[0.06]" : p.image_url ? "bg-paper-deep" : "bg-moss-tint"}`;
  const label = (
    <div className="mt-3 text-center">
      <p className="font-medium leading-snug">{p.name}</p>
      {p.role && <p className="text-sm text-ink-soft">{p.role}</p>}
      {p.link_url && <a href={p.link_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-moss underline">Visit</a>}
    </div>
  );
  // Every card turns over. The back is the About when there is one, else the name and role in larger type.
  return (
    <div>
      <FlipCard
        className="aspect-[4/5]"
        label={`${p.name}. Turn the card to read more`}
        front={<div className={frame}>{media}</div>}
        back={
          <div className="flex h-full flex-col items-center justify-center overflow-y-auto bg-moss-deep p-5 text-center text-paper">
            {about ? (
              <p className="text-sm leading-relaxed">{about}</p>
            ) : (
              <>
                <p className="font-display text-2xl leading-tight">{p.name}</p>
                {p.role && <p className="mt-2 text-sm text-paper/80">{p.role}</p>}
              </>
            )}
          </div>
        }
      />
      {label}
    </div>
  );
}

/** Centred and wrapping, so one or two guests are not stranded at the left and the last row is centred. Cards are larger when there are few. */
export function People({ list, kind }) {
  if (!list.length) return null;
  const size = list.length <= 3 ? "lg:w-64" : list.length === 4 ? "lg:w-56" : "lg:w-52";
  return (
    <Stagger className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-8">
      {list.map((p) => (
        <StaggerItem key={p.id} className={`w-[calc(50%-0.625rem)] sm:w-48 ${size}`}><PersonCard person={p} logos={kind === "partner"} /></StaggerItem>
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
      <Reveal as="section" key={k.value} id={`p-${k.value}`} className="scroll-mt-28">
        <h2 className="text-center font-display text-3xl leading-tight md:text-4xl">{k.heading}</h2>
        <People list={list} kind={k.value} />
      </Reveal>
    );
  });
}
