import { useSaverMode } from "@/lib/siteSettings";
import { Link } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { ArrowRight, ArrowUpRight, Cpu, Mic, Presentation, Rocket, Wrench } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { eventPhase, formatDateTime, groupEvents, nextEvent, publicEventsQuery } from "@/lib/events";
import { ArrowLink, ErrorBlock, LoadingBlock, SectionHead } from "@/components/site/Layout";
import { EventRow, PhaseTag, ProgrammeFeature, RegisterLink } from "@/components/site/EventBits";
import { faculty, faqs, ksumRegister, pillars, studentLeads, tracks } from "@/const/site";
import ContactSection from "./ContactSection";
import { Enter, Reveal, Stagger, StaggerItem } from "@/components/site/Motion";
import emiriseImg from "@/assets/home/emirise.png";
import ksumLogo from "@/assets/support/KSM.png";
import iedcLogo from "@/assets/support/IEDC-Logo.png";
import keralaLogo from "@/assets/support/GovtKerala.png";

function Hero({ events }) {
  const saver = useSaverMode();
  const { next, last } = nextEvent(events.data || []);

  return (
    <section className="shell grid gap-10 pb-14 pt-12 md:grid-cols-12 md:pb-20 md:pt-20">
      <Enter className="md:col-span-7 lg:col-span-8">
        <p className="label">IEDC · EMEA College of Arts & Science, Kondotty</p>
        <h1 className="mt-5 font-display text-[3.2rem] font-bold leading-[0.95] sm:text-7xl lg:text-[96px]">
          Build the thing you keep <span className="mark">talking about.</span>
        </h1>
        <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink-soft">
          IEDC EMEA is the college’s innovation and entrepreneurship centre, part of the Kerala Startup Mission
          network. Students from every department come here to test ideas, build prototypes and start ventures.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link to="/submit-idea" className="btn-moss">
            Submit an idea <ArrowUpRight size={16} aria-hidden />
          </Link>
          <Link to="/events" className="btn-line">
            See what’s on
          </Link>
        </div>
      </Enter>

      <Enter as="aside" delay={0.15} className="md:col-span-5 lg:col-span-4 md:self-end" aria-label="Next event">
        <div className="rounded-2xl border border-ink/15 bg-paper p-5 shadow-[0_24px_48px_-28px_rgba(18,74,49,0.45)]">
          <p className="label flex items-center justify-between">
            <span>On the board</span>
            {next && <PhaseTag event={next} />}
          </p>
          {events.loading && <div className="mt-4 h-40 animate-pulse bg-ink/[0.06]" />}
          {!events.loading && !next && (
            <>
              <p className="mt-6 font-display text-3xl leading-tight">Next event coming soon.</p>
              <p className="mt-2 text-ink-soft">
                We’re planning what’s next. Have an idea for a workshop or talk? Tell us.
              </p>
              <HashLink smooth to="/#contact" className="btn-line mt-5">Suggest an event</HashLink>
              {last && (
                <Link to={`/event/${last.id}`} className="group mt-6 flex items-center justify-between gap-3 border-t border-ink/15 pt-4">
                  <span className="min-w-0">
                    <span className="label block">Last event</span>
                    <span className="mt-1 block truncate font-medium group-hover:underline group-hover:underline-offset-4">{last.name}</span>
                    <span className="text-sm text-ink-soft">{formatDateTime(last.start_at)}</span>
                  </span>
                  <ArrowRight size={18} className="shrink-0 text-ink-mute transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              )}
            </>
          )}
          {next && (
            <>
              {next.image_url && !saver && (
                <Link to={`/event/${next.id}`} className="mt-4 block aspect-[4/3] overflow-hidden bg-paper-deep">
                  <img src={next.image_url} alt={`${next.name} poster`} className="h-full w-full object-cover" />
                </Link>
              )}
              <h2 className="mt-4 font-display text-2xl leading-tight">
                <Link to={`/event/${next.id}`} className="hover:underline hover:underline-offset-4">{next.name}</Link>
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                {formatDateTime(next.start_at)}
                {next.venue && ` · ${next.venue}`}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <RegisterLink event={next} />
                <ArrowLink to={`/event/${next.id}`}>Details</ArrowLink>
              </div>
            </>
          )}
        </div>
      </Enter>
    </section>
  );
}

function BackedBy() {
  return (
    <section aria-label="Backed by" className="border-y border-ink/15">
      <div className="shell flex flex-col gap-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="label shrink-0">Part of a statewide network</p>
        <ul className="flex flex-wrap items-center gap-x-10 gap-y-4">
          <li><img src={iedcLogo} alt="Innovation and Entrepreneurship Development Centre" className="h-14 w-auto mix-blend-multiply grayscale" /></li>
          <li><img src={ksumLogo} alt="Kerala Startup Mission" className="h-14 w-auto mix-blend-multiply grayscale" /></li>
          <li><img src={keralaLogo} alt="Government of Kerala" className="h-14 w-auto mix-blend-multiply grayscale" /></li>
        </ul>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="shell scroll-mt-24 py-16 md:py-20">
      <SectionHead kicker="What IEDC is" />
      <div className="mt-10 grid gap-12 md:grid-cols-12">
        <Reveal as="p" className="font-display text-3xl leading-snug md:col-span-7 md:text-[40px]">
          A flagship Kerala Startup Mission programme, run on campus, so students can try building something real
          before they graduate, not after.
        </Reveal>
        <dl className="md:col-span-5">
          {pillars.map((p) => (
            <div key={p.title} className="border-t border-ink/15 py-5 first:border-t-0 first:pt-0">
              <dt className="label text-ink">{p.title}</dt>
              <dd className="mt-2 leading-relaxed text-ink-soft">{p.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const trackIcons = [Cpu, Wrench, Mic, Presentation, Rocket];

function Tracks() {
  return (
    <section className="py-16 md:py-20">
      <div className="shell">
        <SectionHead kicker="What we run" title="Five ways in, whatever stage you’re at." />
        <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tracks.map((t, i) => {
            const Icon = trackIcons[i % trackIcons.length];
            const style = i === 0 ? "bg-moss text-paper lg:col-span-2" : i === tracks.length - 1 ? "bg-sun text-ink" : "bg-moss-tint text-ink";
            const tile = i === 0 ? "bg-paper/15 text-sun" : "bg-paper text-moss";
            return (
              <StaggerItem key={t.title} className={`flex min-h-[230px] flex-col rounded-3xl p-7 transition-transform duration-300 hover:-translate-y-1 ${style}`}>
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tile}`}>
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                <h3 className={`mt-auto pt-10 font-display font-semibold leading-tight ${i === 0 ? "text-3xl md:text-4xl" : "text-2xl"}`}>{t.title}</h3>
                <p className={`mt-2 max-w-md text-[15px] leading-relaxed ${i === 0 ? "text-paper/80" : "text-ink-soft"}`}>{t.text}</p>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}

/** Shown until a featured programme is set in the admin panel. */
function EmiriseFallback() {
  return (
    <article className="grid overflow-hidden rounded-2xl bg-moss-deep text-paper md:grid-cols-12">
      <div className="bg-paper md:col-span-5">
        <img src={emiriseImg} alt="EMIRISE 2025 poster" className="h-full w-full object-contain" />
      </div>
      <div className="flex flex-col p-6 md:col-span-7 md:p-10">
        <p className="label text-paper/60">Flagship programme · 24–25 Feb 2025</p>
        <h3 className="mt-3 font-display text-5xl leading-none md:text-6xl">EMIRISE</h3>
        <p className="mt-2 text-paper/80">Student Entrepreneurs’ Summit & Idea Presentation</p>
        <p className="mt-5 max-w-xl text-paper/70">
          EMIRISE is IEDC EMEA’s flagship innovation and entrepreneurship programme. It finds student ideas,
          gives them structured mentoring and hands-on workshops, and puts them in front of industry people on
          stage.
        </p>
        <div className="mt-8">
          <Link to="/entrepreneurs" className="btn bg-sun text-ink hover:bg-paper">
            Meet the entrepreneurs <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}

function Featured({ events }) {
  const { programmes } = groupEvents(events.data || []);
  const shown = programmes.slice(0, 2);

  return (
    <section className="shell py-16 md:py-20">
      <SectionHead
        kicker="Flagship programmes"
        title="The big ones, and everything happening under them."
        action={<ArrowLink to="/events">All events</ArrowLink>}
      />
      <div className="mt-12 space-y-8">
        {events.loading && <LoadingBlock rows={1} />}
        {!events.loading && shown.length === 0 && <EmiriseFallback />}
        {shown.map((p) => (
          <ProgrammeFeature key={p.id} programme={p} />
        ))}
      </div>
    </section>
  );
}

function Activities({ events }) {
  const list = (events.data || []).filter((e) => !e.is_featured);
  const open = list
    .filter((e) => ["upcoming", "live"].includes(eventPhase(e)))
    .sort((a, b) => new Date(a.start_at || 0) - new Date(b.start_at || 0));
  const past = list.filter((e) => !["upcoming", "live"].includes(eventPhase(e)));
  const shown = [...open, ...past].slice(0, 5);

  return (
    <section className="shell pb-16 md:pb-20">
      <SectionHead
        kicker="Activity log"
        title="What’s coming up, and what we’ve done."
        action={<ArrowLink to="/events">Full calendar</ArrowLink>}
      />
      <div className="mt-8">
        {events.loading && <LoadingBlock rows={3} />}
        {events.error && <ErrorBlock onRetry={events.reload} />}
        {!events.loading && !events.error && shown.length === 0 && (
          <p className="border-t border-ink/15 py-6 text-ink-soft">No events posted yet.</p>
        )}
        {shown.length > 0 && (
          <ul className="border-b border-ink/15">
            {shown.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function People() {
  const [principal, nodal] = faculty;
  return (
    <section className="bg-paper-deep py-16 md:py-20">
      <div className="shell">
        <SectionHead kicker="People" title="Run by students, backed by faculty." action={<ArrowLink to="/team">Full team</ArrowLink>} />

        <div className="mt-12 grid gap-10 md:grid-cols-12">
          <figure className="md:col-span-7">
            <blockquote className="font-display text-3xl leading-snug md:text-4xl">“{nodal.quote}”</blockquote>
            <figcaption className="mt-6 flex items-center gap-4">
              <img src={nodal.image} alt="" className="h-14 w-14 object-cover grayscale" />
              <span>
                <span className="block font-medium">{nodal.name}</span>
                <span className="text-sm text-ink-soft">{nodal.role}</span>
              </span>
            </figcaption>
          </figure>
          <div className="flex items-end gap-4 md:col-span-4 md:col-start-9">
            <img src={principal.image} alt="" className="h-28 w-24 object-cover grayscale" />
            <div>
              <p className="label">Patron</p>
              <p className="mt-1 font-medium">{principal.name}</p>
              <p className="text-sm text-ink-soft">{principal.role}</p>
            </div>
          </div>
        </div>

        <Stagger className="mt-16 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {studentLeads.map((m) => (
            <StaggerItem key={m.name} className="group">
              <div className="aspect-[4/5] overflow-hidden rounded-xl bg-paper">
                <img
                  src={m.image}
                  alt={m.name}
                  loading="lazy"
                  className="h-full w-full object-cover object-[center_18%] grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
                />
              </div>
              <p className="label mt-3 text-moss">{m.role}</p>
              <p className="mt-0.5 font-medium leading-snug">{m.name}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="shell py-16 md:py-20">
      <SectionHead kicker="Questions" />
      <div className="mt-10 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="font-display text-3xl leading-snug">New here? Start with these.</p>
          <a href={ksumRegister} target="_blank" rel="noopener noreferrer" className="btn-line mt-6">
            Register on KSUM portal <ArrowUpRight size={15} aria-hidden />
          </a>
        </div>
        <div className="md:col-span-8">
          {faqs.map((f) => (
            <details key={f.q} className="group border-t border-ink/15 last:border-b">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="font-mono text-xl text-moss transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="max-w-2xl pb-6 leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const events = useSupabaseQuery(publicEventsQuery);

  return (
    <>
      <Hero events={events} />
      <BackedBy />
      <About />
      <Tracks />
      <Featured events={events} />
      <Activities events={events} />
      <People />
      <Faq />
      <ContactSection />
    </>
  );
}
