import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarPlus, Lightbulb } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { useAuth } from "@/lib/useAuth";
import { eventPhase, formatDateTime } from "@/lib/events";

const inr = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const shortDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "");

async function loadDashboard() {
  const count = (table) => supabase.from(table).select("*", { count: "exact", head: true });
  const [events, ideas, messages, entrepreneurs, reports, money] = await Promise.all([
    supabase.from("events").select("id,name,start_at,end_at,status,registration_link").order("start_at", { ascending: true }),
    // The ideas table exists only after the migration; treat an error as "not set up".
    supabase.from("ideas").select("id,title,name,department,created_at,status").order("created_at", { ascending: false }).limit(50),
    count("contacts"),
    count("entrepreneurs"),
    count("reports"),
    supabase.from("fund_transactions").select("amount,transaction_type"),
  ]);

  const allEvents = events.data || [];
  const balance = (money.data || []).reduce(
    (acc, t) => {
      const amount = parseFloat(t.amount) || 0;
      if (t.transaction_type === "credit") acc.credit += amount;
      else acc.debit += amount;
      return acc;
    },
    { credit: 0, debit: 0 },
  );

  return {
    upcoming: allEvents.filter((e) => ["upcoming", "live"].includes(eventPhase(e))).slice(0, 5),
    drafts: allEvents.filter((e) => e.status === "draft").length,
    ideas: ideas.error ? null : ideas.data || [],
    counts: {
      events: allEvents.length,
      messages: messages.count || 0,
      entrepreneurs: entrepreneurs.count || 0,
      reports: reports.count || 0,
    },
    balance,
  };
}

function Stat({ label, value, to, note }) {
  return (
    <Link to={to} className="group block rounded-xl border border-ink/10 bg-surface p-5 transition-shadow hover:shadow-sm ring-1 ring-ink/[0.06]">
      <p className="label">{label}</p>
      <p className="mt-2 font-display text-4xl">{value}</p>
      <p className="mt-1 flex items-center gap-1 text-sm text-ink-soft group-hover:text-ink">
        {note} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </p>
    </Link>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="rounded-lg border border-ink/10 bg-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadDashboard().then(setData).catch((e) => {
      console.error(e);
      setFailed(true);
    });
  }, []);

  const newIdeas = data?.ideas?.filter((i) => i.status === "new") || [];
  const net = data ? data.balance.credit - data.balance.debit : 0;

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label">Welcome back</p>
          <p className="mt-1 text-ink-soft">{user?.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link data-edit to="/dashboard/events?new=1" className="btn-moss">
            <CalendarPlus className="h-4 w-4" aria-hidden /> New event
          </Link>
          <Link to="/dashboard/ideas" className="btn-line">
            <Lightbulb className="h-4 w-4" aria-hidden /> Review ideas
          </Link>
        </div>
      </div>

      {failed && <p role="alert" className="text-signal">Couldn’t load the dashboard. Refresh to try again.</p>}

      <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
        <Stat label="New ideas" value={data ? (data.ideas ? newIdeas.length : "—") : "…"} to="/dashboard/ideas" note={data?.ideas === null ? "Run DB migration" : "Review"} />
        <Stat label="Upcoming events" value={data ? data.upcoming.length : "…"} to="/dashboard/events" note={data?.drafts ? `${data.drafts} draft${data.drafts > 1 ? "s" : ""} unpublished` : "Manage"} />
        <Stat label="Messages" value={data ? data.counts.messages : "…"} to="/dashboard/feedback" note="Open inbox" />
        <Stat label="Fund balance" value={data ? inr(net) : "…"} to="/dashboard/transactions" note="Transactions" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Latest ideas" action={<Link to="/dashboard/ideas" className="text-sm text-ink-soft hover:text-ink">All ideas</Link>}>
          {!data ? (
            <div className="h-32 animate-pulse rounded bg-ink/[0.05]" />
          ) : data.ideas === null ? (
            <p className="text-sm text-ink-soft">The ideas table isn’t set up yet. Run <code className="font-mono">supabase/migrations/20261211_programmes_and_ideas.sql</code> in Supabase.</p>
          ) : data.ideas.length === 0 ? (
            <p className="text-sm text-ink-soft">No ideas submitted yet. Share the <Link to="/submit-idea" className="underline">idea form</Link> with students.</p>
          ) : (
            <ul className="divide-y divide-ink/10">
              {data.ideas.slice(0, 5).map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{i.title}</p>
                    <p className="text-sm text-ink-soft">{i.name} · {i.department}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    {i.status === "new" && <span className="label text-moss">New</span>}
                    <p className="text-xs text-ink-mute">{shortDate(i.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Coming up" action={<Link to="/dashboard/events" className="text-sm text-ink-soft hover:text-ink">All events</Link>}>
          {!data ? (
            <div className="h-32 animate-pulse rounded bg-ink/[0.05]" />
          ) : data.upcoming.length === 0 ? (
            <p className="text-sm text-ink-soft">Nothing scheduled. The website shows “Next event coming soon” until you add one.</p>
          ) : (
            <ul className="divide-y divide-ink/10">
              {data.upcoming.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{e.name}</p>
                    <p className="text-sm text-ink-soft">{formatDateTime(e.start_at)}</p>
                  </div>
                  <div className="shrink-0 text-right text-xs">
                    {e.status === "draft" ? (
                      <span className="label text-signal">Draft · hidden</span>
                    ) : (
                      <span className="label text-moss">Live on site</span>
                    )}
                    {!e.registration_link && <p className="text-ink-mute">No registration link</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-2 gap-6 border-t border-ink/10 pt-6 text-sm sm:grid-cols-4">
        <p><span className="label block">Events total</span><span className="font-display text-2xl">{data?.counts.events ?? "…"}</span></p>
        <p><span className="label block">Entrepreneurs</span><span className="font-display text-2xl">{data?.counts.entrepreneurs ?? "…"}</span></p>
        <p><span className="label block">Reports</span><span className="font-display text-2xl">{data?.counts.reports ?? "…"}</span></p>
        <p><span className="label block">Credit / Debit</span><span className="font-display text-2xl">{data ? `${inr(data.balance.credit)} / ${inr(data.balance.debit)}` : "…"}</span></p>
      </div>
    </div>
  );
}
