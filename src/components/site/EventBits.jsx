import { useSaverMode } from "@/lib/siteSettings";
import { Link } from "react-router-dom";
import { Reveal } from "@/components/site/Motion";
import FadeImg from "@/components/site/FadeImg";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import {
  canRegister,
  dateParts,
  editionTag,
  eventPhase,
  formatDateTime,
  formatRange,
  hasPoster,
  phaseLabel,
  registrationLabel,
  registrationState,
  typeLabel,
} from "@/lib/events";

const phaseStyle = {
  upcoming: "text-moss",
  live: "text-signal",
  past: "text-ink-mute",
  cancelled: "text-ink-mute line-through",
};

export function PhaseTag({ event, className = "" }) {
  const phase = eventPhase(event);
  return (
    <span className={`label inline-flex items-center gap-1.5 ${phaseStyle[phase]} ${className}`}>
      {phase === "live" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" aria-hidden />}
      {phaseLabel[phase]}
    </span>
  );
}

const registrationStyle = {
  open: "bg-moss text-paper",
  soon: "bg-sun text-ink",
  closed: "bg-ink/10 text-ink-soft",
};

/** "Registration open / opens soon / closed" pill. Nothing when the event has no registration. */
export function RegistrationBadge({ event, className = "", onDark = false }) {
  const state = registrationState(event);
  if (state === "none") return null;
  const style = onDark && state === "closed" ? "bg-paper/15 text-paper/80" : registrationStyle[state];
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${style} ${className}`}>
      {registrationLabel[state]}
    </span>
  );
}

function registerText(url) {
  try {
    const host = new URL(url).hostname;
    if (host === "forms.gle" || host.endsWith("docs.google.com")) return "Register · Google Form";
    if (host.includes("makemypass") || host.includes("lu.ma") || host.includes("devfolio")) return "Register";
  } catch {
    /* invalid URL: fall through */
  }
  return "Register";
}

/** External registration button. Renders nothing once registration is closed. */
export function RegisterLink({ event, variant = "moss", className = "" }) {
  if (!canRegister(event)) return null;
  return (
    <a
      href={event.registration_link}
      target="_blank"
      rel="noopener noreferrer"
      className={`${variant === "sun" ? "btn bg-sun text-ink hover:bg-paper" : "btn-moss"} ${className}`}
      aria-label={`Register for ${event.name} (opens in a new tab)`}
    >
      {registerText(event.registration_link)} <ArrowUpRight size={15} aria-hidden />
    </a>
  );
}

export function DateBlock({ value, className = "" }) {
  const { day, month, year } = dateParts(value);
  return (
    <div className={`w-16 shrink-0 text-center ${className}`}>
      <p className="font-display text-4xl leading-none">{day}</p>
      <p className="label mt-1 text-ink">{month}</p>
      <p className="label">{year}</p>
    </div>
  );
}

/** One line in an event list: date | poster | details | actions. */
export function EventRow({ event, compact = false, partOf }) {
  const saver = useSaverMode();
  const showThumb = !compact && !saver;
  return (
    <Reveal as="li" y={16} className={`group relative grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 border-t border-ink/15 py-6 transition-colors duration-300 hover:bg-moss-tint/50 ${showThumb ? "sm:grid-cols-[auto_auto_1fr_auto]" : "sm:grid-cols-[auto_1fr_auto]"} sm:items-center sm:px-3`}>
      <DateBlock value={event.start_at} />
      {showThumb && (
        <div className="hidden h-20 w-28 overflow-hidden bg-paper-deep sm:block">
          {hasPoster(event) ? (
            <img src={event.image_url} alt="" loading="lazy" className="h-full w-full object-cover grayscale transition duration-300 group-hover:grayscale-0" />
          ) : (
            <div aria-hidden className="flex h-full w-full items-center justify-center bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgba(22,20,15,0.07)_6px_7px)] font-mono text-[10px] uppercase tracking-widest text-ink-mute">
              IEDC
            </div>
          )}
        </div>
      )}
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-3">
          <PhaseTag event={event} />
          {partOf && <span className="label">Part of {partOf}</span>}
        </p>
        <h3 className="mt-1 font-display text-2xl leading-tight">
          <Link to={`/event/${event.id}`} className="after:absolute after:inset-0 hover:underline hover:decoration-1 hover:underline-offset-4">
            {event.name}
          </Link>
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink-soft">
          <span>{formatDateTime(event.start_at)}</span>
          {event.venue && (
            <span className="inline-flex items-center gap-1">
              <MapPin size={13} aria-hidden /> {event.venue}
            </span>
          )}
          {event.type && typeLabel[event.type] && <span>{typeLabel[event.type]}</span>}
        </p>
      </div>
      <div className="relative z-10 col-span-2 flex items-center gap-3 sm:col-span-1 sm:justify-end">
        <RegisterLink event={event} />
        {!canRegister(event) && (
          <ArrowRight size={20} className="hidden text-ink-mute transition-transform group-hover:translate-x-1 group-hover:text-ink sm:block" aria-hidden />
        )}
      </div>
    </Reveal>
  );
}

/**
 * Poster card for an event inside a programme: poster (or a date panel when there is none), name, time, place, Register.
 * A programme has only a handful of events, so posters show even in saver mode (lists of many events still skip them).
 */
export function EventCard({ event }) {
  const { day, month, year } = dateParts(event.start_at);
  const time = event.start_at ? new Date(event.start_at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }) : "";
  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-surface ring-1 ring-ink/[0.06] transition-shadow duration-300 hover:shadow-lg">
      {hasPoster(event) ? (
        <div className="relative h-72 w-full overflow-hidden bg-paper-deep">
          <FadeImg src={event.image_url} alt="" draggable={false} loading="lazy" decoding="async" wrapClass="h-full w-full" className="h-full w-full select-none object-contain" />
          <span className="absolute left-3 top-3 rounded-xl bg-paper/95 px-3 py-2 text-center leading-none shadow-sm">
            <span className="block font-display text-2xl">{day}</span>
            <span className="label mt-1 block">{month}</span>
          </span>
        </div>
      ) : (
        // No poster yet: a short date panel instead of an empty picture box.
        <div className="relative isolate flex h-36 w-full items-end justify-between overflow-hidden bg-moss-deep p-5 text-paper">
          <span aria-hidden className="absolute -right-10 -top-12 -z-10 h-40 w-40 rounded-full bg-moss/60" />
          <span aria-hidden className="absolute -bottom-16 left-24 -z-10 h-32 w-32 rounded-full bg-sun/15" />
          <span className="font-display text-7xl leading-[0.85]">{day}</span>
          <span className="text-right">
            <span className="block font-display text-xl uppercase tracking-wide text-sun">{month} {year}</span>
            {time && <span className="mt-2 inline-block rounded-full border border-paper/30 px-3 py-0.5 text-xs">{time}</span>}
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <PhaseTag event={event} />
        <h3 className="mt-1 font-display text-2xl leading-tight">
          <Link to={`/event/${event.id}`} className="after:absolute after:inset-0 hover:underline hover:decoration-1 hover:underline-offset-4">
            {event.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-ink-soft">{formatDateTime(event.start_at)}</p>
        {event.venue && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-sm text-ink-soft"><MapPin size={13} aria-hidden /> {event.venue}</p>
        )}
        <div className="relative z-10 mt-auto flex items-center gap-3 pt-4">
          <RegisterLink event={event} />
          {!canRegister(event) && <span className="text-sm text-ink-soft">Details <ArrowRight size={14} className="inline" aria-hidden /></span>}
        </div>
      </div>
    </div>
  );
}

/**
 * Banner for the current EMIRISE edition on the Events page, which otherwise leaves EMIRISE to its own page.
 * The whole banner opens /emirise; the Register button goes straight to the form.
 */
export function EmiriseBanner({ edition }) {
  const tag = editionTag(edition);
  return (
    <Reveal as="article" className="group relative isolate overflow-hidden rounded-3xl bg-moss-deep text-paper">
      <span aria-hidden className="absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-moss/50 blur-3xl" />
      <span aria-hidden className="absolute -bottom-28 left-1/3 -z-10 h-60 w-60 rounded-full bg-sun/15 blur-3xl" />
      <div className="flex flex-col gap-8 p-6 md:flex-row md:items-center md:justify-between md:p-10">
        <div className="min-w-0 md:max-w-xl">
          <p className="flex flex-wrap items-center gap-3">
            <span className="label text-paper/60">Flagship programme</span>
            <RegistrationBadge event={edition} onDark />
          </p>
          <h2 className="mt-3 flex flex-wrap items-end gap-x-3 font-display text-5xl leading-[0.9] md:text-7xl">
            <Link to="/emirise" className="after:absolute after:inset-0">EMIRISE</Link>
            {tag && <span className="mb-1 rounded-xl bg-sun px-2.5 py-0.5 text-2xl text-ink md:text-3xl">{tag}</span>}
          </h2>
          {edition.tagline && <p className="mt-3 text-lg text-paper/85">{edition.tagline}</p>}
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-paper/75">
            <span className="inline-flex items-center gap-2"><CalendarDays size={14} aria-hidden /> {formatRange(edition.start_at, edition.end_at)}</span>
            {edition.venue && <span className="inline-flex items-center gap-2"><MapPin size={14} aria-hidden /> {edition.venue}</span>}
          </p>
          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
            <Link to="/emirise" className="btn bg-sun text-ink hover:bg-paper">See the programme <ArrowRight size={15} aria-hidden /></Link>
            {canRegister(edition) && (
              <a href={edition.registration_link} target="_blank" rel="noopener noreferrer" className="btn border border-paper/40 text-paper hover:border-paper">
                Register <ArrowUpRight size={15} aria-hidden />
              </a>
            )}
          </div>
        </div>
        {hasPoster(edition) && (
          <div className="mx-auto w-40 shrink-0 rotate-[3deg] overflow-hidden rounded-2xl bg-moss/40 shadow-2xl ring-4 ring-paper/90 transition-transform duration-500 group-hover:rotate-0 md:mx-0 md:w-52">
            <FadeImg src={edition.image_url} alt={`${edition.name} poster`} draggable={false} loading="lazy" decoding="async" reserve="aspect-[3/4]" className="w-full select-none object-contain" />
          </div>
        )}
      </div>
    </Reveal>
  );
}

/** Featured programme (e.g. EMIRISE) with the sub-events that belong to it. */
export function ProgrammeFeature({ programme, maxChildren = 4 }) {
  const children = programme.children || [];
  const shown = children.slice(0, maxChildren);
  const lastChild = children[children.length - 1];
  const showPoster = !useSaverMode();
  return (
    <Reveal as="article" className="group/prog grid gap-0 overflow-hidden rounded-2xl bg-moss-deep text-paper md:grid-cols-12">
      {showPoster && (
      <div className="flex items-center justify-center p-5 md:col-span-5 md:p-6">
        {programme.image_url ? (
          <div className="overflow-hidden rounded-3xl">
            <FadeImg src={programme.image_url} alt={`${programme.name} poster`} reserve="aspect-[3/4] max-h-[520px]" className="max-h-[520px] w-full object-contain transition-transform duration-700 ease-out group-hover/prog:scale-[1.03]" />
          </div>
        ) : (
          <span className="flex min-h-[220px] w-full items-center justify-center rounded-3xl bg-paper-deep px-4 text-center font-display text-5xl text-ink-mute">{programme.name}</span>
        )}
      </div>
      )}
      <div className={`flex flex-col p-6 md:p-10 ${showPoster ? "md:col-span-7" : "md:col-span-12"}`}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="label text-paper/60">
            Flagship programme · {formatRange(programme.start_at, programme.end_at || lastChild?.end_at || lastChild?.start_at)}
          </span>
          <RegistrationBadge event={programme} onDark />
        </p>
        <h3 className="mt-3 font-display text-5xl leading-none md:text-6xl">{programme.name}</h3>
        {programme.tagline && <p className="mt-2 text-paper/85">{programme.tagline}</p>}
        {programme.description && (
          <p className="mt-4 line-clamp-[7] max-w-xl whitespace-pre-line text-paper/75">{programme.description}</p>
        )}

        {shown.length > 0 && (
          <ul className="mt-8 divide-y divide-paper/15 border-y border-paper/15">
            {shown.map((child) => (
              <li key={child.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <Link to={`/event/${child.id}`} className="font-medium hover:underline hover:underline-offset-4">
                    {child.name}
                  </Link>
                  <p className="text-sm text-paper/60">{formatDateTime(child.start_at)}</p>
                </div>
                {canRegister(child) ? (
                  <a
                    href={child.registration_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn bg-sun px-4 py-2 text-ink hover:bg-paper"
                    aria-label={`Register for ${child.name} (opens in a new tab)`}
                  >
                    Register <ArrowUpRight size={14} aria-hidden />
                  </a>
                ) : (
                  <span className="label text-paper/50">{phaseLabel[eventPhase(child)]}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link to={`/event/${programme.id}`} className="btn bg-paper text-ink hover:bg-moss-tint">
            {children.length > 0 ? `See all ${children.length} events` : "View programme"} <ArrowRight size={15} aria-hidden />
          </Link>
          {canRegister(programme) && (
            <a href={programme.registration_link} target="_blank" rel="noopener noreferrer" className="btn border border-paper/40 text-paper hover:border-paper">
              Register for {programme.name} <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
        </div>
      </div>
    </Reveal>
  );
}
