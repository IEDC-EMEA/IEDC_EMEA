import { Link } from "react-router-dom";
import { ArrowRight, RotateCw } from "lucide-react";
import { Enter, Reveal } from "@/components/site/Motion";

/** Numbered section heading: "03 — Programmes" with a hairline rule. */
export function SectionHead({ index, kicker, title, action, tone = "light", className = "" }) {
  const dark = tone === "dark";
  return (
    <Reveal className={`flex flex-col gap-4 border-t pt-5 md:flex-row md:items-end md:justify-between ${dark ? "border-paper/25" : "border-ink/15"} ${className}`}>
      <div>
        <p className={`label ${dark ? "text-paper/60" : ""}`}>
          {index && <span className={dark ? "text-paper" : "text-moss"}>{index}</span>}
          {index && " — "}
          {kicker}
        </p>
        {title && <h2 className="mt-3 max-w-3xl font-display text-4xl leading-[1.05] md:text-[52px]">{title}</h2>}
      </div>
      {action}
    </Reveal>
  );
}

/** Text link with an arrow, used for "see all" actions. */
export function ArrowLink({ to, children, className = "" }) {
  return (
    <Link to={to} className={`group inline-flex items-center gap-2 text-[15px] font-medium text-ink ${className}`}>
      <span className="border-b border-ink/30 pb-0.5 group-hover:border-ink">{children}</span>
      <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}

/** Top-of-page intro for inner pages. */
export function PageIntro({ kicker, title, children, aside }) {
  return (
    <Enter as="section" className="shell pb-10 pt-12 md:pb-14 md:pt-20">
      <p className="label">{kicker}</p>
      <div className="mt-4 grid gap-8 md:grid-cols-12 md:items-end">
        <h1 className="font-display text-5xl leading-[0.98] tracking-tight md:col-span-8 md:text-7xl">{title}</h1>
        {aside && <div className="md:col-span-4">{aside}</div>}
      </div>
      {children && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">{children}</div>}
    </Enter>
  );
}

export function LoadingBlock({ rows = 3, label = "Loading" }) {
  return (
    <div role="status" aria-label={label} className="space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-20 animate-pulse bg-ink/[0.06]" />
      ))}
    </div>
  );
}

export function ErrorBlock({ message = "We couldn’t load this right now.", onRetry }) {
  return (
    <div role="alert" className="border border-ink/15 p-6">
      <p className="font-display text-2xl">{message}</p>
      <p className="mt-1 text-ink-soft">Check your connection and try again.</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-line mt-4">
          <RotateCw size={15} aria-hidden /> Try again
        </button>
      )}
    </div>
  );
}

export function EmptyBlock({ title, children }) {
  return (
    <div className="border border-dashed border-ink/25 p-8 text-center">
      <p className="font-display text-2xl">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-md text-ink-soft">{children}</p>}
    </div>
  );
}

/** Renders loading / error / empty / content for a useSupabaseQuery result. */
export function QueryState({ query, empty, emptyTitle, loadingRows, children }) {
  if (query.loading) return <LoadingBlock rows={loadingRows} />;
  if (query.error) return <ErrorBlock onRetry={query.reload} />;
  if (!query.data || query.data.length === 0) return <EmptyBlock title={emptyTitle}>{empty}</EmptyBlock>;
  return children(query.data);
}
