import { Link } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { ArrowUpRight } from "lucide-react";
import { contact, ksumRegister } from "@/const/site";

const cols = [
  {
    title: "Explore",
    links: [
      { label: "Events & programmes", to: "/events" },
      { label: "Team", to: "/team" },
      { label: "Entrepreneurs", to: "/entrepreneurs" },
      { label: "Reports", to: "/reports" },
    ],
  },
  {
    title: "Take part",
    links: [
      { label: "Submit an idea", to: "/submit-idea" },
      { label: "Join via KSUM portal", href: ksumRegister },
      { label: "Ask a question", to: "/#contact", hash: true },
      { label: "EMEA College", href: contact.college },
    ],
  },
];

function FooterLink({ link }) {
  const cls = "text-paper/75 transition-colors hover:text-paper";
  if (link.href) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={`${cls} inline-flex items-center gap-1`}>
        {link.label} <ArrowUpRight size={14} aria-hidden />
      </a>
    );
  }
  if (link.hash) return <HashLink smooth to={link.to} className={cls}>{link.label}</HashLink>;
  return <Link to={link.to} className={cls}>{link.label}</Link>;
}

export default function SiteFooter() {
  return (
    <footer className="bg-ink text-paper">
      <div className="shell grid gap-12 py-16 md:grid-cols-12 md:py-20">
        <div className="md:col-span-6">
          <p className="label text-paper/50">Got something half-built?</p>
          <p className="mt-4 max-w-md font-display text-4xl leading-[1.05] md:text-5xl">
            Bring it in. We’ll help you take the next step.
          </p>
          <Link to="/submit-idea" className="btn mt-8 bg-paper text-ink hover:bg-moss-tint">
            Submit an idea <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>

        {cols.map((col) => (
          <div key={col.title} className="md:col-span-3">
            <p className="label text-paper/50">{col.title}</p>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              {col.links.map((link) => (
                <li key={link.label}>
                  <FooterLink link={link} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-paper/15">
        <div className="shell flex flex-col gap-3 py-6 text-sm text-paper/60 md:flex-row md:items-center md:justify-between">
          <p>
            IEDC EMEA · {contact.address.join(", ")} ·{" "}
            <a href={`mailto:${contact.email}`} className="hover:text-paper">{contact.email}</a>
          </p>
          <p>
            Built by{" "}
            <a href="https://zamil.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-paper/85 hover:text-paper">Shamil</a>
            {" & "}
            <a href="https://www.instagram.com/dayyan._ali/" target="_blank" rel="noopener noreferrer" className="text-paper/85 hover:text-paper">Dayyan Ali</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
