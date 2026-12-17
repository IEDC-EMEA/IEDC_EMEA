import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Briefcase,
  CalendarDays,
  FileText,
  History,
  Layers,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import * as Dialog from "@radix-ui/react-dialog";
import AuthRoleRequire from "@/components2/router/AuthRoleRequire";
import { supabase } from "@/lib/createClient";
import { can, canEdit, isSuperAdmin, useAuth } from "@/lib/useAuth";
import { usePause } from "@/lib/siteSettings";
import PauseScreen from "@/components/site/PauseScreen";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components2/ui/alert-dialog";
import logo from "@/assets/logo/wordmark.webp";

const navGroups = [
  {
    label: "Overview",
    items: [{ name: "Dashboard", route: "/dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    label: "Website",
    items: [
      { name: "Events", route: "/dashboard/events", icon: CalendarDays },
      { name: "Programmes", route: "/dashboard/programmes", icon: Layers },
      { name: "Entrepreneurs", route: "/dashboard/entrepreneurs", icon: Briefcase },
      { name: "Reports", route: "/dashboard/reports", icon: FileText },
    ],
  },
  {
    label: "Inbox",
    items: [
      { name: "Ideas", route: "/dashboard/ideas", icon: Lightbulb },
      { name: "Messages", route: "/dashboard/feedback", icon: MessageSquare },
    ],
  },
  {
    label: "Accounts",
    items: [
      { name: "Fund transactions", route: "/dashboard/transactions", icon: Wallet, perm: "funds" },
      { name: "Team", route: "/dashboard/team", icon: Users, perm: "team" },
      { name: "Activity log", route: "/dashboard/activity", icon: History, perm: "activity" },
      { name: "Settings", route: "/dashboard/settings", icon: Settings },
    ],
  },
];

const allItems = navGroups.flatMap((g) => g.items);

function SignOutButton() {
  const navigate = useNavigate();

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) return toast.error("Couldn’t sign out. Try again.");
    toast.success("Signed out");
    navigate("/signin", { replace: true });
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-ink-soft hover:bg-ink/[0.06] hover:text-ink">
          <LogOut className="h-4 w-4" aria-hidden /> Sign out
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out?</AlertDialogTitle>
          <AlertDialogDescription>Unsaved changes on this page will be lost.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={signOut}>Sign out</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Sidebar({ onNavigate }) {
  const { user } = useAuth();
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-ink/10 px-5">
        <Link to="/dashboard" onClick={onNavigate} aria-label="Dashboard home">
          <img src={logo} alt="IEDC EMEA" className="h-7 w-auto" />
        </Link>
        <span className="label ml-2 mt-1">Admin</span>
      </div>

      <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="label px-3 pb-2">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.filter((i) => !i.perm || can(user, i.perm)).map(({ name, route, icon: Icon, end }) => (
                <li key={route}>
                  <NavLink
                    to={route}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                        isActive ? "bg-moss font-medium text-paper" : "text-ink-soft hover:bg-ink/[0.06] hover:text-ink"
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {name}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-ink/10 p-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-ink-soft hover:bg-ink/[0.06] hover:text-ink">
          <ArrowUpRight className="h-4 w-4" aria-hidden /> View website
        </a>
        <SignOutButton />
        {user?.email && <p className="truncate px-3 pt-2 text-xs text-ink-mute" title={user.email}>{user.email}</p>}
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const current = [...allItems].sort((a, b) => b.route.length - a.route.length).find((i) => pathname.startsWith(i.route));

  useEffect(() => setMobileOpen(false), [pathname]);

  // Hide add, edit and delete controls from view-only people (see the CSS rule in index.css).
  const viewOnly = Boolean(user) && !canEdit(user);
  useEffect(() => {
    document.body.classList.toggle("view-only", viewOnly);
    return () => document.body.classList.remove("view-only");
  }, [viewOnly]);

  return (
    <AuthRoleRequire>
      <PanelPauseGate>
      <div className="fixed inset-0 flex overflow-clip bg-paper text-ink">
        <aside className="hidden w-60 shrink-0 border-r border-ink/10 bg-paper-deep md:block">
          <Sidebar />
        </aside>

        {/* Mobile menu: a side sheet sliding in from the left, animated like the public site's menu. */}
        <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 md:hidden" />
            <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[86%] bg-paper-deep shadow-2xl duration-500 ease-out data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:slide-in-from-left md:hidden">
              <Dialog.Title className="sr-only">Admin menu</Dialog.Title>
              <Dialog.Description className="sr-only">Admin panel navigation</Dialog.Description>
              <Dialog.Close className="absolute right-3 top-4 z-10 rounded-full p-1 text-ink-soft hover:bg-ink/[0.06]" aria-label="Close menu">
                <X className="h-5 w-5" />
              </Dialog.Close>
              <Sidebar onNavigate={() => setMobileOpen(false)} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center gap-3 border-b border-ink/10 px-4 md:px-8">
            <button type="button" className="-ml-1 p-1 md:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-2xl">{current?.name || "Dashboard"}</h1>
          </header>

          <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8">
            <div className="mx-auto max-w-[1600px]">
              {user && !canEdit(user) && (
                <p role="status" className="mb-6 rounded-xl bg-sun/25 px-4 py-3 text-sm text-ink">
                  <strong className="font-medium">View only.</strong> You can look at everything you have access to, but not change anything. Ask a super admin if you need to edit.
                </p>
              )}
              <Outlet />
            </div>
          </main>
        </div>
      </div>
      </PanelPauseGate>
    </AuthRoleRequire>
  );
}

/** When the whole site is paused ("all"), only super admins can use the panel. */
function PanelPauseGate({ children }) {
  const { user } = useAuth();
  const pause = usePause();
  if (pause === "all" && !isSuperAdmin(user)) {
    return (
      <PauseScreen>
        <div className="mt-6 border-t border-ink/10 pt-4 text-sm">
          <p className="text-ink-soft">The admin panel is paused by a super admin.</p>
          <div className="mt-3">
            <SignOutButton />
          </div>
        </div>
      </PauseScreen>
    );
  }
  return children;
}
