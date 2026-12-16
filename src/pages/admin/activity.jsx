import { useEffect, useMemo, useState } from "react";
import { ListSkeleton } from "@/components/admin/Skeletons";
import { ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { can, useAuth } from "@/lib/useAuth";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components2/ui/select";

const things = {
  events: "event", event_sections: "programme section", event_people: "programme person",
  entrepreneurs: "entrepreneur", reports: "report", fund_transactions: "fund transaction",
  ideas: "idea", contacts: "message", site_settings: "setting", team: "team member",
};
const tone = { created: "bg-moss-tint text-moss-deep", updated: "bg-sun/30 text-ink", deleted: "bg-signal/15 text-signal" };
const when = (d) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Super admins and admins they allow: who changed what, newest first. Written by database triggers. */
export default function AdminActivity() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [entity, setEntity] = useState("all");
  const [person, setPerson] = useState("all");

  useEffect(() => {
    if (!can(user, "activity")) return;
    supabase.from("activity_log").select("*").order("at", { ascending: false }).limit(300)
      .then(({ data, error: e }) => { setError(e); setRows(data || []); });
  }, [user]);

  const people = useMemo(() => [...new Set((rows || []).map((r) => r.actor_email).filter(Boolean))], [rows]);
  const shown = (rows || []).filter((r) => (entity === "all" || r.entity === entity) && (person === "all" || r.actor_email === person));

  if (!can(user, "activity")) {
    return <p className="flex items-center gap-2 rounded-xl bg-surface px-4 py-3 text-sm text-ink-soft ring-1 ring-ink/[0.06]"><ShieldCheck className="h-4 w-4 text-moss" aria-hidden /> You do not have access to the activity log. Ask a super admin.</p>;
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-xl bg-sun/30 px-4 py-3 text-sm">Run <code>supabase/migrations/20261216_team_activity.sql</code> in the Supabase SQL Editor to turn this on.</p>}
      <div className="flex flex-wrap gap-3">
        <Select value={entity} onValueChange={setEntity}>
          <SelectTrigger className="w-52" aria-label="Filter by type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Everything</SelectItem>
            {Object.entries(things).map(([k, v]) => <SelectItem key={k} value={k}>{v[0].toUpperCase() + v.slice(1)}s</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="w-64" aria-label="Filter by person"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Everyone</SelectItem>
            {people.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {rows === null ? (
        <ListSkeleton rows={6} />
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-sm text-ink-soft">Nothing logged yet. Changes made from now on appear here.</p>
      ) : (
        <ul className="divide-y divide-ink/10 rounded-2xl bg-surface ring-1 ring-ink/[0.06]">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start gap-3 p-4">
              <span className={`mt-0.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[r.action] || "bg-paper-deep"}`}>{r.action}</span>
              <div className="min-w-0 flex-1">
                <p>
                  <b>{r.actor_email || "Unknown"}</b>{" "}
                  {r.action.startsWith("role")
                    ? <>changed the role of {r.entity_name} ({r.action.replace("role set to ", "now ")})</>
                    : <>{r.action} {things[r.entity] || r.entity}{r.entity_name && <> “{r.entity_name}”</>}</>}
                </p>
                {r.changed?.length > 0 && <p className="text-sm text-ink-soft">Changed: {r.changed.join(", ")}</p>}
              </div>
              <time className="text-sm text-ink-soft" dateTime={r.at}>{when(r.at)}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
