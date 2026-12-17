import { useCallback, useEffect, useState } from "react";
import { ListSkeleton } from "@/components/admin/Skeletons";
import { toast } from "sonner";
import { Copy, Mail, Pencil, ShieldCheck, Trash2, UserPlus, Wand2 } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { can, isSuperAdmin, useAuth } from "@/lib/useAuth";
import { sendPasswordEmail } from "@/lib/passwordEmail";
import { Button } from "@/components2/ui/button";
import { Input } from "@/components2/ui/input";
import { Label } from "@/components2/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components2/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components2/ui/alert-dialog";

// Extra pages a team member can open. "edit" is the View only / Can edit switch, shown separately.
const pages = [
  { key: "funds", label: "Fund transactions", help: "Open the fund transactions page." },
  { key: "activity", label: "Activity log", help: "See who changed what." },
  { key: "team", label: "Team", help: "See the team and add view-only people." },
];
const titleSuggestions = ["CTO", "Nodal Officer", "IEDC Lead", "Coordinator", "Student Coordinator", "Faculty"];
const emptyForm = { name: "", email: "", title: "", phone: "", department: "", password: "", perms: [] };
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Never");

// No look-alike characters (0/O, 1/l/I) so a password read out loud or typed from a message is not misread.
const makePassword = () => {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
};

/** View only or Can edit, plus the extra pages. `allowed`: what the signed-in person may give (null = anything). */
function AccessFields({ perms, onChange, allowed = null }) {
  const has = (k) => perms.includes(k);
  const may = (k) => !allowed || allowed.includes(k);
  const set = (k, on) => onChange(on ? [...new Set([...perms, k])] : perms.filter((p) => p !== k));
  return (
    <fieldset className="space-y-4">
      <legend className="label mb-2">Access</legend>
      <div role="radiogroup" aria-label="What they can do" className="grid gap-2 sm:grid-cols-2">
        {[
          { edit: false, label: "View only", help: "Can look at everything they can open, but change nothing." },
          { edit: true, label: "Can edit", help: "Can also add, change and delete events, programmes, entrepreneurs, reports and ideas." },
        ].map((o) => (
          <label key={o.label} className={`flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 transition-colors ${has("edit") === o.edit ? "bg-moss-tint ring-moss" : "ring-ink/15 hover:bg-ink/[0.03]"}`}>
            <input type="radio" name="level" className="mt-1 accent-moss" checked={has("edit") === o.edit} disabled={o.edit && !may("edit")} onChange={() => set("edit", o.edit)} />
            <span><span className="block text-sm font-medium">{o.label}</span><span className="block text-xs text-ink-soft">{o.help}</span></span>
          </label>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Also allow</p>
        {pages.map((p) => (
          <label key={p.key} className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4 rounded accent-moss" checked={has(p.key)} disabled={!may(p.key)} onChange={(e) => set(p.key, e.target.checked)} />
            <span><span className="block text-sm font-medium">{p.label}</span><span className="block text-xs text-ink-soft">{p.help}</span></span>
          </label>
        ))}
      </div>
      {allowed && <p className="text-xs text-ink-soft">You can only give access you have yourself.</p>}
    </fieldset>
  );
}

/** Name, job title, mobile and department. Title, mobile and department are optional. */
function DetailFields({ form, set, emailEditable }) {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="t-name">Name *</Label>
        <Input id="t-name" value={form.name} onChange={(e) => set({ name: e.target.value })} className="mt-1" autoComplete="off" />
      </div>
      <div>
        <Label htmlFor="t-email">Email *</Label>
        <Input id="t-email" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} disabled={!emailEditable} className="mt-1" autoComplete="off" />
        {!emailEditable && <p className="mt-1 text-xs text-ink-soft">The email is their sign-in and cannot be changed.</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="t-title">Job title (optional)</Label>
          <Input id="t-title" list="t-titles" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="CTO, Coordinator…" className="mt-1" />
          <datalist id="t-titles">{titleSuggestions.map((t) => <option key={t} value={t} />)}</datalist>
        </div>
        <div>
          <Label htmlFor="t-dept">Department (optional)</Label>
          <Input id="t-dept" value={form.department} onChange={(e) => set({ department: e.target.value })} placeholder="Commerce, Computer Science…" className="mt-1" />
        </div>
      </div>
      <div>
        <Label htmlFor="t-phone">Mobile (optional)</Label>
        <Input id="t-phone" type="tel" inputMode="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="Only the team sees this" className="mt-1" />
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-1 flex gap-2">
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" placeholder="At least 8 characters" className="font-mono" />
        <Button type="button" variant="outline" onClick={() => onChange(makePassword())}><Wand2 className="h-4 w-4" /> Generate</Button>
        <Button type="button" variant="outline" aria-label="Copy password" disabled={!value} onClick={() => navigator.clipboard.writeText(value).then(() => toast.success("Password copied"))}>
          <Copy className="h-4 w-4" />
        </Button>
      </div>
      <p className="mt-1 text-xs text-ink-soft">Not emailed. Share it with them privately. They can change it in Settings.</p>
    </div>
  );
}

function AddPerson({ open, onOpenChange, allowed, onDone }) {
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState(true); // email them a link to set their own password
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  useEffect(() => { if (open) { setForm({ ...emptyForm, password: makePassword() }); setInvite(true); } }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.rpc("team_create", {
      p_email: form.email, p_password: form.password, p_name: form.name, p_title: form.title,
      p_phone: form.phone, p_department: form.department, p_perms: form.perms,
    });
    if (error) { setBusy(false); return toast.error(error.message); }
    // Invite: the password above is a throwaway nobody sees; they choose their own from the emailed link.
    const sent = invite ? await sendPasswordEmail(form.email) : null;
    setBusy(false);
    if (!invite) toast.success(`${form.name} added. Share their password privately.`);
    else if (!sent.error) toast.success(`${form.name} added. An email with a link to set their password is on its way.`);
    else toast.warning(`${form.name} was added, but the email did not go out: ${sent.error} Open them and use “Send password link” to try again.`, { duration: 10000 });
    onOpenChange(false);
    onDone();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Add a person</SheetTitle>
          <SheetDescription>They sign in at the Admin page with their email and the password they choose.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="mt-6 space-y-6">
          <DetailFields form={form} set={set} emailEditable />
          <fieldset className="space-y-3">
            <legend className="label mb-2">Sign-in</legend>
            {[
              { value: true, label: "Email them a link to set their own password", help: "Recommended. Nobody has to share a password." },
              { value: false, label: "I’ll set a password and share it", help: "Use this if email is not working yet." },
            ].map((o) => (
              <label key={String(o.value)} className={`flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 transition-colors ${invite === o.value ? "bg-moss-tint ring-moss" : "ring-ink/15 hover:bg-ink/[0.03]"}`}>
                <input type="radio" name="signin-mode" className="mt-1 accent-moss" checked={invite === o.value} onChange={() => setInvite(o.value)} />
                <span><span className="block text-sm font-medium">{o.label}</span><span className="block text-xs text-ink-soft">{o.help}</span></span>
              </label>
            ))}
            {!invite && <PasswordField id="t-pass" label="Password *" value={form.password} onChange={(password) => set({ password })} />}
          </fieldset>
          <AccessFields perms={form.perms} onChange={(perms) => set({ perms })} allowed={allowed} />
          <Button type="submit" disabled={busy} className="w-full">{busy ? "Adding…" : invite ? "Add and send invite" : "Add person"}</Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function EditPerson({ person, isYou, allowed, onClose, onDone }) {
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // "delete" | null
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const owner = person?.role === "superadmin";
  const hasAccess = person?.role === "admin";
  useEffect(() => {
    if (person) setForm({ name: person.name || "", email: person.email, title: person.title || "", phone: person.phone || "", department: person.department || "", password: "", perms: person.perms || [] });
  }, [person]);

  const run = async (fn, okMessage) => {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) { toast.error(error.message); return false; }
    toast.success(okMessage);
    onDone();
    return true;
  };

  const save = async (e) => {
    e.preventDefault();
    const saved = await run(() => supabase.rpc("team_update", {
      target: person.id, p_name: form.name, p_title: form.title, p_phone: form.phone, p_department: form.department, p_perms: form.perms,
    }), "Saved");
    if (saved && form.password) {
      const reset = await run(() => supabase.rpc("team_set_password", { target: person.id, p_password: form.password }), "New password set. Share it privately.");
      if (!reset) return;
    }
    if (saved) onClose();
  };

  const sendLink = async () => {
    setBusy(true);
    const { error } = await sendPasswordEmail(person.email);
    setBusy(false);
    if (error) return toast.error(error);
    toast.success(`A link to set a password was emailed to ${person.email}.`);
  };
  const toggleActive = () => run(() => supabase.rpc("team_set_active", { target: person.id, p_active: person.disabled }), person.disabled ? "Enabled" : "Disabled. They can no longer sign in.").then((ok) => ok && onClose());
  const remove = () => run(() => supabase.rpc("team_delete", { target: person.id }), "Deleted").then((ok) => { setConfirm(null); if (ok) onClose(); });

  return (
    <>
      <Sheet open={!!person} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{person?.name || person?.email}</SheetTitle>
            <SheetDescription>{person?.email}</SheetDescription>
          </SheetHeader>
          {person && (
            <form onSubmit={save} className="mt-6 space-y-6">
              <DetailFields form={form} set={set} emailEditable={false} />
              {owner ? (
                <p className="flex items-start gap-2 rounded-xl bg-moss-tint p-3 text-sm text-moss-deep">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  Super admin: full access to everything. This is set in Supabase, never here, so it cannot be changed, disabled or deleted from this page.
                </p>
              ) : hasAccess ? (
                <AccessFields perms={form.perms} onChange={(perms) => set({ perms })} allowed={allowed} />
              ) : (
                <p className="rounded-xl bg-paper-deep p-3 text-sm text-ink-soft">This account has no dashboard access. You can delete it.</p>
              )}
              {!person.disabled && (!owner || isYou) && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-paper-deep p-3">
                  <p className="text-sm text-ink-soft">Email {isYou ? "yourself" : "them"} a link to set a new password.</p>
                  <Button type="button" variant="outline" disabled={busy} onClick={sendLink}><Mail className="h-4 w-4" /> Send password link</Button>
                </div>
              )}
              {(!owner || isYou) && <PasswordField id="t-newpass" label={isYou ? "New password (optional)" : "Set a new password (optional)"} value={form.password} onChange={(password) => set({ password })} />}
              <Button type="submit" disabled={busy} className="w-full">{busy ? "Saving…" : "Save changes"}</Button>

              {!owner && !isYou && (
                <div className="space-y-3 border-t border-ink/10 pt-6">
                  <p className="label">Danger zone</p>
                  {hasAccess && (
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm text-ink-soft">{person.disabled ? "Disabled: they cannot sign in." : "Disable stops them signing in. You can turn it back on."}</p>
                      <Button type="button" variant="outline" disabled={busy} onClick={toggleActive}>{person.disabled ? "Enable" : "Disable"}</Button>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-ink-soft">Delete removes the account for good.</p>
                    <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirm("delete")} className="text-signal"><Trash2 className="h-4 w-4" /> Delete</Button>
                  </div>
                </div>
              )}
            </form>
          )}
        </SheetContent>
      </Sheet>
      <AlertDialog open={confirm === "delete"} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {person?.name || person?.email}?</AlertDialogTitle>
            <AlertDialogDescription>Their account is removed and they can never sign in again. This can’t be undone. To keep the account but stop access, use Disable instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

const chip = "rounded-full px-2 py-0.5 text-xs";

function PersonCard({ person, isYou, canManage, onEdit }) {
  const owner = person.role === "superadmin";
  const level = owner ? "Super admin" : person.role !== "admin" ? "No access" : person.perms.includes("edit") ? "Can edit" : "View only";
  const extras = pages.filter((p) => person.perms.includes(p.key)).map((p) => p.label);
  const meta = [person.title, person.department, person.phone].filter(Boolean).join(" · ");
  return (
    <li className={`flex items-start justify-between gap-3 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.06] ${person.disabled ? "opacity-70" : ""}`}>
      <div className="min-w-0 space-y-1.5">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          <span className="truncate">{person.name || person.email}</span>
          {isYou && <span className={`${chip} bg-moss-tint text-moss-deep`}>You</span>}
          {person.disabled && <span className={`${chip} bg-signal/15 text-signal`}>Disabled</span>}
        </p>
        <p className="truncate text-sm text-ink-soft">{person.name ? person.email : ""}{person.name && meta ? " · " : ""}{meta}</p>
        <p className="flex flex-wrap gap-1.5">
          <span className={`${chip} ${owner ? "bg-moss text-paper" : level === "Can edit" ? "bg-moss-tint text-moss-deep" : "bg-paper-deep text-ink-soft"}`}>{level}</span>
          {!owner && extras.map((x) => <span key={x} className={`${chip} bg-paper-deep`}>{x}</span>)}
        </p>
        <p className="text-xs text-ink-mute">Last sign in: {when(person.last_sign_in_at)}</p>
      </div>
      {canManage && (
        <Button variant="ghost" size="icon" aria-label={`Edit ${person.name || person.email}`} onClick={() => onEdit(person)}><Pencil className="h-4 w-4" /></Button>
      )}
    </li>
  );
}

/** Super admins, and people they allow: see everyone with an account, add people and set what they can do. */
export default function AdminTeam() {
  const { user } = useAuth();
  const superAdmin = isSuperAdmin(user);
  // What this person may give to others: anything for a super admin, otherwise only what they have themselves.
  const allowed = superAdmin ? null : user?.app_metadata?.perms || [];
  // Super admins edit everyone (never the access of a super admin). Others manage only people whose access is
  // no greater than theirs, never themselves and never a super admin. The database enforces the same rules.
  const canManage = (p) => superAdmin || (p.id !== user.id && p.role !== "superadmin" && (p.perms || []).every((x) => allowed.includes(x)));
  const [people, setPeople] = useState(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("team_list");
    if (error) return toast.error(/team_list|schema cache|does not exist/i.test(error.message) ? "Run the latest team migration (20261221_team_access.sql) in Supabase." : error.message);
    setPeople(data || []);
  }, []);

  useEffect(() => { if (can(user, "team")) load(); }, [load, user]);

  if (!can(user, "team")) {
    return <p className="rounded-2xl border border-dashed border-ink/20 p-10 text-center text-sm text-ink-soft">You don’t have access to the team page. Ask a super admin.</p>;
  }
  if (!people) return <ListSkeleton rows={4} />;

  // The person being edited, kept fresh after a save.
  const current = editing && people.find((p) => p.id === editing.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-2xl text-sm text-ink-soft">
          Everyone with an account on this dashboard. Add a person and they get an email with a link to set their own password.
          {superAdmin ? " Open someone to change what they can do, disable them or delete them." : " You can manage people whose access is no greater than yours."}
        </p>
        <Button onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" /> Add a person</Button>
      </div>

      <ul className="grid gap-3 lg:grid-cols-2">
        {people.map((p) => <PersonCard key={p.id} person={p} isYou={p.id === user.id} canManage={canManage(p)} onEdit={setEditing} />)}
      </ul>

      <AddPerson open={adding} onOpenChange={setAdding} allowed={allowed} onDone={load} />
      <EditPerson person={current || null} isYou={current?.id === user.id} allowed={allowed} onClose={() => setEditing(null)} onDone={load} />
    </div>
  );
}
