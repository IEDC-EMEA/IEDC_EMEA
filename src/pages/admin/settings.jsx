import { Textarea } from "@/components2/ui/textarea";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Globe, ImageOff, PauseCircle, PlayCircle, ShieldCheck, ShieldOff } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { isSuperAdmin, useAuth } from "@/lib/useAuth";
import { usePause, useSiteSettings } from "@/lib/siteSettings";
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

const pauseOptions = [
  {
    value: "site",
    icon: Globe,
    title: "Pause website",
    text: "Visitors see the pause screen. Admins can still use this panel.",
  },
  {
    value: "all",
    icon: ShieldOff,
    title: "Pause website and admin panel",
    text: "Everyone sees the pause screen, admins included. Only super admins keep access.",
  },
];

/** Site-wide switches. Everyone with dashboard access can see them; only super admins can change them. */
/** Any signed-in admin can change their own password. */
function ChangePassword() {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return toast.error("The password needs at least 8 characters");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return toast.error(error.message);
    setPw("");
    toast.success("Password changed");
  };
  return (
    <section className="rounded-2xl border border-ink/10 bg-surface p-6">
      <h2 className="font-display text-xl">Your password</h2>
      <p className="mt-1 text-sm text-ink-soft">Choose a new password for your own account.</p>
      <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1">
          <label htmlFor="new-pass" className="mb-1 block text-sm font-medium">New password</label>
          <input id="new-pass" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className="h-10 w-full rounded-lg border border-ink/15 bg-paper px-3 text-sm" />
        </div>
        <button type="submit" disabled={busy} className="btn btn-moss">{busy ? "Saving..." : "Change password"}</button>
      </form>
    </section>
  );
}

export default function AdminSettings() {
  const { user } = useAuth();
  const { settings, reload } = useSiteSettings();
  const pause = usePause();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(settings.pause_message || "");
  const [confirm, setConfirm] = useState(null); // pause option waiting for confirmation
  const canEdit = isSuperAdmin(user);
  const saver = settings.saver_mode !== false;

  useEffect(() => setMessage(settings.pause_message || ""), [settings.pause_message]);

  const save = async (rows, success) => {
    setSaving(true);
    const now = new Date().toISOString();
    const { error } = await supabase.from("site_settings").upsert(rows.map((r) => ({ ...r, updated_at: now })));
    setSaving(false);
    if (error) return toast.error("Couldn’t save. Has the settings migration been run?");
    await reload();
    toast.success(success);
  };

  const applyPause = (value) =>
    save(
      [
        { key: "pause", value },
        { key: "pause_message", value: message.trim() },
      ],
      value === "off" ? "Website is open again" : "Website paused",
    );

  return (
    <div className="max-w-4xl space-y-6">
      {!canEdit && (
        <p className="flex items-center gap-2 rounded-xl border border-ink/10 bg-surface px-4 py-3 text-sm text-ink-soft">
          <ShieldCheck className="h-4 w-4 text-moss" aria-hidden /> Only a super admin can change these settings.
        </p>
      )}

      <section className="rounded-2xl border border-ink/10 bg-surface p-6">
        <div className="flex items-start justify-between gap-6">
          <div className="flex gap-4">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${pause === "off" ? "bg-moss-tint text-moss" : "bg-sun text-ink"}`}>
              <PauseCircle className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-xl">Pause the website</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {pause === "off"
                  ? "The website is live."
                  : pause === "site"
                    ? "Paused: visitors see the pause screen."
                    : "Paused: website and admin panel are closed to everyone except super admins."}
              </p>
            </div>
          </div>
          {pause !== "off" && (
            <button type="button" disabled={!canEdit || saving} onClick={() => applyPause("off")} className="btn btn-moss shrink-0">
              <PlayCircle className="h-4 w-4" aria-hidden /> Reopen
            </button>
          )}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {pauseOptions.map((o) => {
            const active = pause === o.value;
            return (
              <button
                key={o.value}
                type="button"
                disabled={!canEdit || saving || active}
                onClick={() => setConfirm(o)}
                className={`rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed ${
                  active ? "border-sun bg-sun/20" : "border-ink/10 hover:border-moss hover:bg-moss-tint/40 disabled:opacity-60 disabled:hover:border-ink/10 disabled:hover:bg-transparent"
                }`}
              >
                <o.icon className="h-5 w-5 text-moss" aria-hidden />
                <p className="mt-3 font-medium">{o.title}</p>
                <p className="mt-1 text-sm text-ink-soft">{o.text}</p>
                {active && <p className="label mt-3 text-ink">Active now</p>}
              </button>
            );
          })}
        </div>

        <label htmlFor="pause-message" className="field-label mt-6 block">
          Message on the pause screen (optional)
        </label>
        <Textarea
          id="pause-message"
          rows={2}
          value={message}
          disabled={!canEdit}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="The site is paused for updates. Please check back soon."
          className="mt-2"
        />
        {pause !== "off" && canEdit && message.trim() !== (settings.pause_message || "") && (
          <button type="button" disabled={saving} onClick={() => save([{ key: "pause_message", value: message.trim() }], "Message updated")} className="btn btn-line mt-3">
            Update message
          </button>
        )}
      </section>

      <section className="flex items-start justify-between gap-6 rounded-2xl border border-ink/10 bg-surface p-6">
        <div className="flex gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-moss-tint text-moss">
            <ImageOff className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-xl">Saver mode</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Event posters load only on each event’s own page. Lists, the home page card and programme blocks show text only.
              Pages load faster and use less Supabase bandwidth.
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={saver}
          aria-label="Saver mode"
          disabled={!canEdit || saving}
          onClick={() => save([{ key: "saver_mode", value: !saver }], saver ? "Saver mode off" : "Saver mode on")}
          className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${saver ? "bg-moss" : "bg-ink/20"}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-surface shadow transition-all ${saver ? "left-6" : "left-1"}`} />
        </button>
      </section>

      <ChangePassword />

      <AlertDialog open={!!confirm} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}?</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.text} You can reopen it from this page at any time.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                applyPause(confirm.value);
                setConfirm(null);
              }}
            >
              Pause now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
