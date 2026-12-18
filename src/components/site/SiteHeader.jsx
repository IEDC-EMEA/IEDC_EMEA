import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, useReducedMotion } from "motion/react";
import logo from "@/assets/logo/wordmark.webp";
import { contact, navItems } from "@/const/site";
import { useEmiriseLive } from "@/lib/useEmiriseLive";

/** A small pulsing dot, shown next to EMIRISE while it is open for registration or happening. */
function LiveDot({ state }) {
  return (
    <>
      <span aria-hidden className="relative ml-1.5 inline-flex h-2 w-2 align-middle">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sun opacity-75 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-sun" />
      </span>
      <span className="sr-only">{state === "live" ? " (happening now)" : " (registration open)"}</span>
    </>
  );
}

function NavItem({ item, className = "", onClick, live }) {
  if (item.hash) {
    return (
      <HashLink smooth to={item.to} onClick={onClick} className={className}>
        {item.label}
      </HashLink>
    );
  }
  return (
    <NavLink to={item.to} end={item.to === "/"} onClick={onClick} className={`${className} ${live && item.to === "/emirise" ? "!font-semibold !text-moss-deep" : ""}`}>
      {item.label}
      {live && item.to === "/emirise" && <LiveDot state={live} />}
    </NavLink>
  );
}

/** Mobile menu: a side sheet (Radix Dialog, as in shadcn's Sheet) with staggered links. */
function MobileMenu({ open, onOpenChange }) {
  const live = useEmiriseLive();
  const reduce = useReducedMotion();
  const close = () => onOpenChange(false);
  const item = (i) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, x: 28 },
          animate: { opacity: 1, x: 0 },
          transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: 0.12 + i * 0.05 },
        };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <button type="button" className="-mr-2 rounded-full p-2 transition-colors hover:bg-ink/[0.06] lg:hidden" aria-label="Open menu">
          <Menu size={22} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 md:hidden" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-[86%] max-w-sm flex-col bg-paper shadow-2xl duration-500 ease-out data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:slide-in-from-right md:hidden">
          <div className="flex h-16 items-center justify-between border-b border-ink/10 px-5">
            <Dialog.Title className="label">Menu</Dialog.Title>
            <Dialog.Description className="sr-only">Site navigation</Dialog.Description>
            <Dialog.Close className="-mr-2 rounded-full p-2 hover:bg-ink/[0.06]" aria-label="Close menu">
              <X size={22} />
            </Dialog.Close>
          </div>

          <nav aria-label="Main" className="flex-1 overflow-y-auto px-5 py-4">
            <ul>
              {[{ label: "Home", to: "/" }, ...navItems].map((nav, i) => (
                <motion.li key={nav.to} {...item(i)} className="border-b border-ink/10">
                  <NavItem
                    item={nav}
                    live={live}
                    onClick={close}
                    className="flex items-center justify-between py-4 font-display text-3xl text-ink transition-colors hover:text-moss [&.active]:text-moss"
                  />
                </motion.li>
              ))}
            </ul>
          </nav>

          <motion.div {...item(navItems.length + 1)} className="space-y-4 border-t border-ink/10 p-5">
            <Link to="/submit-idea" onClick={close} className="btn-moss w-full py-3">
              Submit an idea <ArrowUpRight size={16} aria-hidden />
            </Link>
            <a href={`mailto:${contact.email}`} className="block text-center text-sm text-ink-soft">{contact.email}</a>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function SiteHeader() {
  const live = useEmiriseLive();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
        scrolled ? "border-ink/10 bg-paper/85 shadow-[0_8px_24px_-18px_rgba(22,20,15,0.5)] backdrop-blur-md" : "border-transparent bg-paper"
      }`}
    >
      <div className="shell flex h-16 items-center justify-between gap-6 md:h-[72px]">
        <Link to="/" className="shrink-0" aria-label="IEDC EMEA home">
          <img src={logo} alt="IEDC EMEA" className="h-8 w-auto md:h-9" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <NavItem
              key={item.to}
              item={item}
              live={live}
              className="whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] text-ink-soft transition-colors hover:bg-ink/[0.05] hover:text-ink [&.active]:bg-moss-tint [&.active]:text-moss-deep"
            />
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/submit-idea" className="btn-moss hidden sm:inline-flex">
            Submit an idea <ArrowUpRight size={16} aria-hidden />
          </Link>
          <MobileMenu open={open} onOpenChange={setOpen} />
        </div>
      </div>
    </header>
  );
}
