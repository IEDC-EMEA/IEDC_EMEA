import { useCallback, useEffect, useState } from "react";
import { ListSkeleton } from "@/components/admin/Skeletons";
import { toast } from "sonner";
import { Copy, Pencil, ShieldCheck, UserPlus, Wand2 } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { can, isSuperAdmin, useAuth } from "@/lib/useAuth";
import { Button } from "@/components2/ui/button";
import { Input } from "@/components2/ui/input";
import { Label } from "@/components2/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components2/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components2/ui/sheet";

const roles = [
  { value: "admin", label: "Admin" },
  { value: "superadmin", label: "Super admin" },
  { value: "none", label: "No access" },
];
const permissions = [
  { key: "team", label: "Team page", help: "See the team and add new admins." },
  { key: "activity", label: "Activity log", help: "See who changed what." },
  { key: "funds", label: "Fund transactions", help: "Open and add fund transactions." },
];
const titles = ["CTO", "Nodal Officer", "IEDC Lead", "Coordinator", "Faculty"];
const emptyForm = { name: "", title: "", email: "", password: "", role: "admin", perms: [] };
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Never");

// No look-alike characters (0/O, 1/l/I) so a password read out loud or typed from a message is not misread.
const makePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => chars[n % chars.length]).join("");
};

function PermissionBoxes({ value, onChange }) {
  const toggle = (key) => onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  return (
    <fieldset className="space-y-2 rounded-xl border border-ink/10 p-4">
      <legend className="px-1 text-sm font-medium">Can also open</legend>
      {permissions.map((p) => (
        <label key={p.key} className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded accent-moss" checked={value.includes(p.key)} onChange={() => toggle(p.key)} />
          <span><b>{p.label}</b><span className="block text-ink-soft">{p.help}</span></span>
        </label>
      ))}
    </fieldset>
  );
}

function AddPerson({ open, onOpenChange, superAdmin, onDone }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  useEffect(() => { if (open) { setForm({ ...emptyForm, password: makePassword() }); setErrors({}); setCreated(null); } }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = "Enter their name.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) found.email = "Enter a valid email.";
    if (form.password.length < 8) found.password = "At least 8 characters.";
    setErrors(found);
    if (Object.keys(found).length) return toast.error("Some fields need attention. They are marked in red.");
    setSaving(true);
    const { error } = await supabase.rpc("team_create", {
      p_email: form.email.trim(), p_password: form.password, p_name: form.name.trim(), p_title: form.title.trim(),
      p_role: form.role, p_perms: form.role === "admin" ? form.perms : [],
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(`${form.name.trim()} added`);
    setCreated({ email: form.email.trim().toLowerCase(), password: form.password });
    onDone();
  };

  const copy = async () => {
    const text = `IEDC EMEA admin\n${window.location.origin}/signin\nEmail: ${created.email}\nPassword: ${created.password}`;
    try { await navigator.clipboard.writeText(text); toast.success("Sign-in details copied"); } catch { toast.error("Couldn’t copy. Select the text instead."); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{created ? "Account created" : "Add a team member"}</SheetTitle>
          <SheetDescription>{created ? "Share these sign-in details with them privately." : "They sign in with this email and password."}</SheetDescription>
        </SheetHeader>

        {created ? (
          <div className="mt-6 space-y-4">
            <dl className="space-y-3 rounded-xl bg-moss-tint/60 p-4 text-sm">
              <div><dt className="label">Email</dt><dd className="mt-0.5 font-medium">{created.email}</dd></div>
              <div><dt className="label">Password</dt><dd className="mt-0.5 font-mono font-medium">{created.password}</dd></div>
            </dl>
            <p className="text-sm text-ink-soft">This is the only time the password is shown. It can’t be read back later.</p>
            <div className="flex gap-2">
              <Button onClick={copy}><Copy className="h-4 w-4" /> Copy sign-in details</Button>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-6 space-y-4">
            <div>
              <Label htmlFor="t-name">Name *</Label>
              <Input id="t-name" value={form.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} />
              {errors.name && <p role="alert" className="mt-1.5 text-sm font-medium text-signal">{errors.name}</p>}
            </div>
            <div>
              <Label htmlFor="t-title">Title</Label>
              <Input id="t-title" list="team-titles" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="CTO, Nodal Officer..." />
              <datalist id="team-titles">{titles.map((t) => <option key={t} value={t} />)}</datalist>
            </div>
            <div>
              <Label htmlFor="t-email">Email *</Label>
              <Input id="t-email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} />
              {errors.email && <p role="alert" className="mt-1.5 text-sm font-medium text-signal">{errors.email}</p>}
            </div>
            <div>
              <Label htmlFor="t-password">Password *</Label>
              <div className="flex gap-2">
                <Input id="t-password" className="font-mono" value={form.password} onChange={(e) => set("password", e.target.value)} aria-invalid={!!errors.password} />
                <Button type="button" variant="outline" onClick={() => set("password", makePassword())} aria-label="Generate a password"><Wand2 className="h-4 w-4" /></Button>
              </div>
              {errors.password && <p role="alert" className="mt-1.5 text-sm font-medium text-signal">{errors.password}</p>}
            </div>
            {superAdmin && (
              <div>
                <Label htmlFor="t-role">Role</Label>
                <Select value={form.role} onValueChange={(v) => set("role", v)}>
                  <SelectTrigger id="t-role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="superadmin">Super admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            {superAdmin && form.role === "admin" && <PermissionBoxes value={form.perms} onChange={(v) => set("perms", v)} />}
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={saving}>{saving ? "Creating..." : "Create account"}</Button>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}

function EditPerson({ person, onClose, onDone }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (person) setForm({ name: person.name || "", title: person.title || "", perms: person.perms || [], password: "" }); }, [person]);

  const save = async (e) => {
    e.preventDefault();
    if (form.password && form.password.length < 8) return toast.error("The password needs at least 8 characters");
    setSaving(true);
    let { error } = await supabase.rpc("team_set_profile", { target: person.id, p_name: form.name, p_title: form.title, p_perms: person.role === "admin" ? form.perms : [] });
    if (!error && form.password) ({ error } = await supabase.rpc("team_set_password", { target: person.id, p_password: form.password }));
    setSaving(false);
    if (error) return toast.error(/team_set_password|function/i.test(error.message) ? "Run 20261218_funds_permission.sql first" : error.message);
    toast.success(form.password ? "Saved. Share the new password with them privately." : "Saved. Permission changes apply the next time they sign in.");
    onClose();
    onDone();
  };

  return (
    <Sheet open={!!person} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {person && form && (
          <>
            <SheetHeader>
              <SheetTitle>Edit {person.name || person.email}</SheetTitle>
              <SheetDescription>{person.email}</SheetDescription>
            </SheetHeader>
            <form onSubmit={save} className="mt-6 space-y-4">
              <div><Label htmlFor="e-name">Name</Label><Input id="e-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div>
                <Label htmlFor="e-title">Title</Label>
                <Input id="e-title" list="team-titles" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                <datalist id="team-titles">{titles.map((t) => <option key={t} value={t} />)}</datalist>
              </div>
              {person.role === "admin" && <PermissionBoxes value={form.perms} onChange={(v) => setForm({ ...form, perms: v })} />}
              {person.role === "superadmin" && <p className="text-sm text-ink-soft">Super admins can open everything.</p>}
              <div>
                <Label htmlFor="e-pass">New password (optional)</Label>
                <Input id="e-pass" type="text" autoComplete="off" placeholder="Leave empty to keep theirs" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <p className="mt-1 text-xs text-ink-soft">No email is sent. Share it with them privately.</p>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
                <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              </div>
            </form>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/** Super admins, and admins they allow: see everyone with an account, add people and set their role. */
export default function AdminTeam() {
  const { user } = useAuth();
  const superAdmin = isSuperAdmin(user);
  const [people, setPeople] = useState(null);
  const [missing, setMissing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("team_list");
    if (error) {
      const noFn = /team_list|function/i.test(error.message);
      setMissing(noFn);
      if (!noFn) toast.error(error.message);
      return setPeople([]);
    }
    setMissing(false);
    setPeople(data);
  }, []);
  useEffect(() => { if (can(user, "team")) load(); }, [load, user]);

  if (!can(user, "team")) {
    return <p className="flex items-center gap-2 rounded-xl bg-surface px-4 py-3 text-sm text-ink-soft ring-1 ring-ink/[0.06]"><ShieldCheck className="h-4 w-4 text-moss" aria-hidden /> You do not have access to the team page. Ask a super admin.</p>;
  }

  const setRole = async (person, value) => {
    const { error } = await supabase.rpc("team_set_role", { target: person.id, new_role: value === "none" ? null : value });
    if (error) return toast.error(error.message);
    toast.success(`${person.name || person.email} is now ${roles.find((r) => r.value === value).label.toLowerCase()}`);
    load();
  };
  // Admins who are not super admins cannot touch super admins.
  const locked = (p) => p.id === user.id || (!superAdmin && p.role === "superadmin");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-ink-soft">
          Everyone who can sign in to this dashboard. Add a person with their email and a password, then share the details with them privately.
          Role and permission changes apply the next time they sign in.
        </p>
        <Button onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" /> Add a person</Button>
      </div>

      {missing && <p className="rounded-xl bg-sun/30 px-4 py-3 text-sm">Run <code>supabase/migrations/20261217_team_permissions.sql</code> in the Supabase SQL Editor to turn this on.</p>}

      {people === null ? (
        <ListSkeleton rows={4} columns={2} />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {people.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.06]">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span className="truncate">{p.name || p.email}</span>
                  {p.title && <span className="rounded-full bg-sun/30 px-2 py-0.5 text-xs">{p.title}</span>}
                  {p.id === user.id && <span className="rounded-full bg-moss-tint px-2 py-0.5 text-xs text-moss-deep">You</span>}
                </p>
                {p.name && <p className="truncate text-sm text-ink-soft">{p.email}</p>}
                <p className="text-sm text-ink-soft">
                  Last sign in: {when(p.last_sign_in_at)}
                  {p.role === "admin" && p.perms?.length > 0 && <> · Can open: {p.perms.map((k) => permissions.find((x) => x.key === k)?.label).filter(Boolean).join(", ")}</>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {locked(p) ? (
                  <span className="text-sm text-ink-soft">{roles.find((r) => r.value === (p.role || "none")).label}</span>
                ) : (
                  <Select value={p.role || "none"} onValueChange={(v) => setRole(p, v)}>
                    <SelectTrigger className="w-40" aria-label={`Role for ${p.email}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {roles.filter((r) => superAdmin || r.value !== "superadmin").map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
                {superAdmin && <Button variant="ghost" size="icon" aria-label={`Edit ${p.name || p.email}`} onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></Button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <AddPerson open={adding} onOpenChange={setAdding} superAdmin={superAdmin} onDone={load} />
      <EditPerson person={editing} onClose={() => setEditing(null)} onDone={load} />
    </div>
  );
}
