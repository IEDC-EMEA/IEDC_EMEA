import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import logo from "@/assets/logo/wordmark.webp";
import { navItems } from "@/const/site";

const linkBase = "text-[15px] transition-colors duration-150";

function NavItem({ item, className = "", onClick }) {
  if (item.hash) {
    return (
      <HashLink smooth to={item.to} onClick={onClick} className={`${linkBase} text-ink-soft hover:text-ink ${className}`}>
        {item.label}
      </HashLink>
    );
  }
  return (
    <NavLink
      to={item.to}
      onClick={onClick}
      className={({ isActive }) =>
        `${linkBase} ${isActive ? "text-ink underline decoration-moss decoration-2 underline-offset-[6px]" : "text-ink-soft hover:text-ink"} ${className}`
      }
    >
      {item.label}
    </NavLink>
  );
}

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink/15 bg-paper/95 backdrop-blur-sm">
      <div className="shell flex h-16 items-center justify-between gap-6 md:h-[72px]">
        <Link to="/" className="shrink-0" aria-label="IEDC EMEA home">
          <img src={logo} alt="IEDC EMEA" className="h-8 w-auto md:h-9" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <NavItem key={item.to} item={item} />
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/submit-idea" className="btn-ink hidden sm:inline-flex">
            Submit an idea <ArrowUpRight size={16} aria-hidden />
          </Link>
          <button
            type="button"
            className="-mr-2 p-2 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-ink/15 bg-paper md:hidden">
          <ul className="shell divide-y divide-ink/10">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavItem item={item} onClick={() => setOpen(false)} className="block py-4 font-display text-2xl" />
              </li>
            ))}
            <li className="py-5">
              <Link to="/submit-idea" className="btn-ink w-full">
                Submit an idea <ArrowUpRight size={16} aria-hidden />
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
