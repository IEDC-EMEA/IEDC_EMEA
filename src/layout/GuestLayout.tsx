import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { motion, useReducedMotion } from "motion/react";
import PauseScreen, { PauseSignInLink } from "@/components/site/PauseScreen";
import { usePause } from "@/lib/siteSettings";
import { isSuperAdmin, useAuth } from "@/lib/useAuth";

function GuestLayout() {
  const { pathname, hash } = useLocation();
  const reduce = useReducedMotion();
  const pause = usePause();
  const { user } = useAuth();
  const superAdmin = isSuperAdmin(user);

  // New page starts at the top; hash links scroll themselves.
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  // Paused: visitors and admins see only the pause screen. Super admins browse as normal.
  if (pause !== "off" && !superAdmin) {
    return (
      <PauseScreen>
        <PauseSignInLink />
      </PauseScreen>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      {pause !== "off" && (
        <p className="bg-sun px-4 py-2 text-center text-sm font-medium text-ink">
          The website is paused. Only you (super admin) can see it. Reopen it in Dashboard, Settings.
        </p>
      )}
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <SiteHeader />
      <motion.main
        id="main"
        key={pathname}
        className="flex-grow"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <Outlet />
      </motion.main>
      <SiteFooter />
    </div>
  );
}

export default GuestLayout;
