import { iedcStructure as s } from "@/const/programme";

/** One box in the chart. */
function Node({ children, tone = "light", className = "" }) {
  const tones = {
    deep: "bg-moss-deep text-paper",
    moss: "bg-moss text-paper",
    light: "bg-moss-tint text-ink",
    sun: "bg-sun text-ink",
  };
  return <div className={`rounded-xl px-4 py-3 text-center text-sm font-medium ${tones[tone]} ${className}`}>{children}</div>;
}

const Line = () => <div aria-hidden className="mx-auto h-6 w-px bg-ink/25" />;

/** How an IEDC is organised, as set by KSUM. Built from data so no image is needed. */
export default function IedcStructure() {
  return (
    <figure aria-label="Structure of IEDC" className="mx-auto max-w-4xl">
      <div className="mx-auto max-w-xs">
        <Node tone="deep">{s.top[0]}</Node>
        <Line />
        <Node tone="moss">{s.top[1]}</Node>
        <Line />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col">
          <Node tone="light" className="my-auto">{s.committee}</Node>
        </div>
        <div>
          <Node tone="light">{s.nodal}</Node>
          <Line />
          <Node tone="sun">{s.lead}</Node>
        </div>
      </div>

      <Line />
      <ul className="grid grid-cols-2 gap-3 border-t border-ink/25 pt-6 sm:grid-cols-3 lg:grid-cols-6">
        {s.leads.map((name) => (
          <li key={name}>
            <Node tone="light" className="flex h-full items-center justify-center">{name}</Node>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-xl border border-dashed border-ink/25 px-4 py-3 text-center text-sm text-ink-soft">{s.base} join each lead’s team</p>
    </figure>
  );
}
