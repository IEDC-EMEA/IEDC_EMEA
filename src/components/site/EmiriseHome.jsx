import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { useSaverMode } from "@/lib/siteSettings";
import { canRegister, currentEdition, editionTag, formatRange } from "@/lib/events";
import { emirise } from "@/const/programme";
import { RegistrationBadge, WebsiteLink } from "@/components/site/EventBits";
import { Reveal } from "@/components/site/Motion";
import posterImg from "@/assets/home/emirise.webp";
import buildingImg from "@/assets/home/emea-building.webp";

/**
 * Home-page showcase for EMIRISE: its own look, separate from the events lists.
 * `editions` are the featured EMIRISE events from the database; without any it shows the static programme.
 */
export default function EmiriseHome({ editions }) {
  const saver = useSaverMode();
  const edition = currentEdition(editions);
  const tag = edition ? editionTag(edition) : "";
  // The edition's own poster is the current one; saver mode keeps remote images off list-style sections.
  const poster = edition?.image_url && !saver ? edition.image_url : posterImg;
  const about = edition?.description || emirise.about;

  return (
    <Reveal as="article" className="relative isolate overflow-hidden rounded-[2rem] bg-moss-deep text-paper">
      <div aria-hidden className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-moss/50 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 left-1/3 -z-10 h-72 w-72 rounded-full bg-sun/15 blur-3xl" />

      <div className="grid md:grid-cols-12">
        <div className="relative z-10 p-7 md:col-span-7 md:p-12">
          <p className="flex flex-wrap items-center gap-3">
            <span className="label text-paper/60">Our flagship programme</span>
            {edition && <RegistrationBadge event={edition} onDark />}
          </p>
          <h3 className="mt-4 flex flex-wrap items-end gap-x-4 font-display text-6xl leading-[0.9] md:text-8xl">
            {emirise.name}
            {tag && <span className="mb-1 rounded-2xl bg-sun px-3 py-1 text-3xl text-ink md:mb-2 md:text-4xl">{tag}</span>}
          </h3>
          <p className="mt-4 max-w-xl text-lg text-paper/85">{edition?.tagline || emirise.tagline}</p>

          {edition && (
            <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-paper/75">
              <span className="inline-flex items-center gap-2"><CalendarDays size={15} aria-hidden /> {formatRange(edition.start_at, edition.end_at)}</span>
              {edition.venue && <span className="inline-flex items-center gap-2"><MapPin size={15} aria-hidden /> {edition.venue}</span>}
            </p>
          )}
          <p className="mt-5 line-clamp-4 max-w-xl whitespace-pre-line text-paper/70">{about}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/emirise" className="btn bg-sun text-ink hover:bg-paper">
              Explore EMIRISE <ArrowRight size={15} aria-hidden />
            </Link>
            {edition && canRegister(edition) && (
              <a href={edition.registration_link} target="_blank" rel="noopener noreferrer" className="btn border border-paper/40 text-paper hover:border-paper">
                Register <ArrowUpRight size={15} aria-hidden />
              </a>
            )}
            {edition && <WebsiteLink event={edition} />}
          </div>
        </div>

        <div className="relative min-h-[320px] overflow-hidden md:col-span-5 md:min-h-[520px]">
          <img
            src={buildingImg}
            alt="EMEA College of Arts and Science, Kondotty"
            loading="lazy"
            className="absolute bottom-0 left-1/2 w-[135%] max-w-none -translate-x-1/2 md:left-auto md:right-[-35%] md:w-[160%] md:translate-x-0"
          />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-moss-deep to-transparent" aria-hidden />
          <div className="absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-moss-deep to-transparent md:block" aria-hidden />
          <img
            src={poster}
            alt={`${edition?.name || emirise.name} poster`}
            className="absolute left-6 top-6 w-44 rotate-[-4deg] rounded-2xl shadow-2xl ring-4 ring-paper/90 md:left-0 md:top-10 md:w-56"
          />
        </div>
      </div>
    </Reveal>
  );
}
