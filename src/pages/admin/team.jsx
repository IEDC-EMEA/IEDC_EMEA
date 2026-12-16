import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, UserPlus } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { isSuperAdmin, useAuth } from "@/lib/useAuth";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components2/ui/select";

const roles = [
  { value: "admin", label: "Admin", help: "Can manage events, entrepreneurs, reports, ideas and messages." },
  { value: "superadmin", label: "Super admin", help: "Everything an admin can, plus settings, the team and the activity log." },
  { value: "none", label: "No access", help: "Can sign in but cannot open the dashboard." },
];
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Never");

/** Super admin only: see everyone with an account and choose what they may do. */
export default function AdminTeam() {
  const { user } = useAuth();
  const [people, setPeople] = useState(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("team_list");
    if (error) {
      setMissing(/team_list|function/i.test(error.message));
      if (!/team_list|function/i.test(error.message)) toast.error(error.message);
      return setPeople([]);
    }
    setMissing(false);
    setPeople(data);
  }, []);
  useEffect(() => { if (isSuperAdmin(user)) load(); }, [load, user]);

  if (!isSuperAdmin(user)) {
    return <p className="flex items-center gap-2 rounded-xl bg-surface px-4 py-3 text-sm text-ink-soft ring-1 ring-ink/[0.06]"><ShieldCheck className="h-4 w-4 text-moss" aria-hidden /> Only super admins can manage the team.</p>;
  }

  const setRole = async (person, value) => {
    const { error } = await supabase.rpc("team_set_role", { target: person.id, new_role: value === "none" ? null : value });
    if (error) return toast.error(error.message);
    toast.success(`${person.email} is now ${roles.find((r) => r.value === value).label.toLowerCase()}`);
    load();
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-surface p-6 ring-1 ring-ink/[0.06]">
        <h2 className="flex items-center gap-2 font-display text-2xl"><UserPlus className="h-5 w-5 text-moss" aria-hidden /> Add a team member</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-soft">
          <li>Open Supabase, Authentication, Users, then <b>Add user</b> (or Invite by email).</li>
          <li>They appear in the list below. Give them a role.</li>
          <li>The role applies the next time they sign in.</li>
        </ol>
      </section>

      {missing && (
        <p className="rounded-xl bg-sun/30 px-4 py-3 text-sm">Run <code>supabase/migrations/20261216_team_activity.sql</code> in the Supabase SQL Editor to turn this on.</p>
      )}

      {people === null ? (
        <p className="text-ink-soft">Loading...</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {people.map((p) => {
            const me = p.id === user.id;
            return (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.06]">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.email} {me && <span className="ml-1 rounded-full bg-moss-tint px-2 py-0.5 text-xs text-moss-deep">You</span>}</p>
                  <p className="text-sm text-ink-soft">Last sign in: {when(p.last_sign_in_at)}</p>
                </div>
                {me ? (
                  <span className="text-sm text-ink-soft">Super admin</span>
                ) : (
                  <Select value={p.role || "none"} onValueChange={(v) => setRole(p, v)}>
                    <SelectTrigger className="w-44" aria-label={`Role for ${p.email}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {roles.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <ul className="space-y-1 text-sm text-ink-soft">
        {roles.map((r) => <li key={r.value}><b className="text-ink">{r.label}:</b> {r.help}</li>)}
      </ul>
    </div>
  );
}
