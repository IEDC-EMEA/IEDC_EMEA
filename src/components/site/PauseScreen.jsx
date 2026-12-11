import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { PauseCircle } from "lucide-react";
import { useSiteSettings } from "@/lib/siteSettings";
import { contact } from "@/const/site";
import wordmark from "@/assets/logo/wordmark.webp";

/** Full-screen notice shown while a super admin has paused the site. Nothing behind it is usable. */
export default function PauseScreen({ children }) {
  const { settings } = useSiteSettings();
  const reduce = useReducedMotion();
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-moss-deep/95 p-5 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-labelledby="pause-title">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-3xl bg-paper p-8 text-center text-ink shadow-2xl"
      >
        <img src={wordmark} alt="IEDC EMEA" className="mx-auto h-7 w-auto" />
        <span className="mx-auto mt-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-sun text-ink">
          <PauseCircle className="h-7 w-7" aria-hidden />
        </span>
        <h1 id="pause-title" className="mt-5 font-display text-3xl">We’re taking a short break.</h1>
        <p className="mt-3 whitespace-pre-line text-ink-soft">
          {settings.pause_message?.trim() || "The site is paused for updates. Please check back soon."}
        </p>
        <a href={`mailto:${contact.email}`} className="mt-6 inline-block text-sm text-moss underline underline-offset-4">
          {contact.email}
        </a>
        {children}
      </motion.div>
    </div>
  );
}

/** Small link so a super admin can still reach the sign-in page from the pause screen. */
export function PauseSignInLink() {
  return (
    <p className="mt-6 border-t border-ink/10 pt-4 text-xs text-ink-mute">
      Team member? <Link to="/signin" className="underline underline-offset-4">Sign in</Link>
    </p>
  );
}
