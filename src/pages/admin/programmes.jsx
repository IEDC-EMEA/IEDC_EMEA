import { useCallback, useEffect, useState } from "react";
import { ListSkeleton } from "@/components/admin/Skeletons";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ExternalLink, EyeOff, ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { uploadImage } from "@/lib/images";
import { formatDay, registrationLabel, registrationState } from "@/lib/events";
import { peopleKinds, registrationOptions, sectionKindLabel, sectionPresets } from "@/const/programme";
import { Button } from "@/components2/ui/button";
import { Input } from "@/components2/ui/input";
import { Textarea } from "@/components2/ui/textarea";
import { Label } from "@/components2/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components2/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components2/ui/tabs";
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

const missingTables = (error) => /event_sections|event_people|relation .* does not exist/i.test(error?.message || "");
const emptySection = { kind: "custom", title: "", body: "", link_label: "", link_url: "", visible: true };
const emptyPerson = { kind: "speaker", name: "", role: "", link_url: "", image_url: null };

/** Reusable delete confirmation. */
function ConfirmDelete({ open, onOpenChange, title, onConfirm }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{title}”?</AlertDialogTitle>
          <AlertDialogDescription>This can’t be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function SectionsTab({ eventId, sections, reload }) {
  const [editing, setEditing] = useState(null); // section being edited or created
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    if (!editing.title.trim()) return toast.error("Give the section a title.");
    setSaving(true);
    const row = {
      kind: editing.kind,
      title: editing.title.trim(),
      body: editing.body?.trim() || null,
      link_label: editing.link_label?.trim() || null,
      link_url: editing.link_url?.trim() || null,
      visible: editing.visible,
    };
    const { error } = editing.id
      ? await supabase.from("event_sections").update(row).eq("id", editing.id)
      : await supabase.from("event_sections").insert([{ ...row, event_id: eventId, sort: Math.max(0, ...sections.map((s) => s.sort)) + 1 }]);
    setSaving(false);
    if (error) return toast.error(missingTables(error) ? "Run the programme pages migration in Supabase first." : error.message);
    toast.success(editing.id ? "Section saved" : "Section added");
    setEditing(null);
    reload();
  };

  const move = async (index, dir) => {
    if (!sections[index + dir]) return;
    // Rows can share a sort value; renumber the whole list so the swap always shows.
    const order = sections.map((s) => s.id);
    [order[index], order[index + dir]] = [order[index + dir], order[index]];
    const results = await Promise.all(order.map((id, i) => supabase.from("event_sections").update({ sort: i + 1 }).eq("id", id)));
    if (results.some((r) => r.error)) toast.error("Couldn’t reorder.");
    reload();
  };

  const remove = async () => {
    const { error } = await supabase.from("event_sections").delete().eq("id", toDelete.id);
    setToDelete(null);
    if (error) return toast.error("Couldn’t delete.");
    toast.success("Section deleted");
    reload();
  };

  const addStandard = async () => {
    const rows = sectionPresets
      .filter((p) => p.kind !== "custom")
      .map((p, i) => ({ event_id: eventId, kind: p.kind, title: p.title, link_label: p.link_label || null, link_url: p.link_url || null, sort: i + 1 }));
    const { error } = await supabase.from("event_sections").insert(rows);
    if (error) return toast.error(missingTables(error) ? "Run the programme pages migration in Supabase first." : error.message);
    toast.success("Standard sections added. Fill in each one.");
    reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">Sections appear on the public page in this order. Each can have its own button link, such as a registration or abstract form.</p>
        <div className="flex gap-2">
          <Select onValueChange={(kind) => { const p = sectionPresets.find((x) => x.kind === kind); setEditing({ ...emptySection, kind, title: p.kind === "custom" ? "" : p.title, link_label: p.link_label || "", link_url: p.link_url || "" }); }} value="">
            <SelectTrigger className="h-10 w-52" aria-label="Add a section"><SelectValue placeholder="+ Add a section" /></SelectTrigger>
            <SelectContent>
              {sectionPresets.map((p) => <SelectItem key={p.kind} value={p.kind}>{p.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/20 p-8 text-center">
          <p className="font-medium">No sections yet.</p>
          <p className="mt-1 text-sm text-ink-soft">Start with the standard set: Summit, Award, Entrepreneurs, Speakers, Partners, Alumni, Institution Innovation Council and Abstract.</p>
          <Button className="mt-4" onClick={addStandard}><Plus className="h-4 w-4" /> Add standard sections</Button>
        </div>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {sections.map((s, i) => (
            <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.06]">
              <div className="flex flex-col">
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="text-ink-mute hover:text-ink disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Move down" disabled={i === sections.length - 1} onClick={() => move(i, 1)} className="text-ink-mute hover:text-ink disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {s.title}
                  {!s.visible && <span className="inline-flex items-center gap-1 rounded-full bg-sun/30 px-2 py-0.5 text-xs"><EyeOff className="h-3 w-3" /> Hidden</span>}
                </p>
                <p className="truncate text-sm text-ink-soft">
                  {sectionKindLabel[s.kind] || s.kind}
                  {s.link_url ? ` · button: ${s.link_label || "Open"}` : ""}
                  {!s.body && !s.link_url && !["speakers", "partners", "alumni"].includes(s.kind) ? " · no text yet" : ""}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Edit ${s.title}`} onClick={() => setEditing({ ...s, body: s.body || "", link_label: s.link_label || "", link_url: s.link_url || "" })}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={`Delete ${s.title}`} onClick={() => setToDelete(s)}><Trash2 className="h-4 w-4 text-signal" /></Button>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {editing && (
            <>
              <SheetHeader>
                <SheetTitle>{editing.id ? "Edit section" : "Add section"}</SheetTitle>
                <SheetDescription>
                  {sectionPresets.find((p) => p.kind === editing.kind)?.hint}
                  {["speakers", "partners", "alumni"].includes(editing.kind) && " The people list is managed in the People tab."}
                </SheetDescription>
              </SheetHeader>
              <form onSubmit={save} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="sec-title">Title *</Label>
                  <Input id="sec-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="sec-body">Text</Label>
                  <Textarea id="sec-body" rows={7} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} placeholder="Details shown on the page. A blank line starts a new paragraph." />
                </div>
                <div className="rounded-xl border border-ink/10 p-4">
                  <p className="text-sm font-medium">Button link (optional)</p>
                  <p className="mb-3 text-xs text-ink-soft">Registration form, abstract submission, application... Leave empty for no button.</p>
                  <Label htmlFor="sec-link-label">Button text</Label>
                  <Input id="sec-link-label" value={editing.link_label} onChange={(e) => setEditing({ ...editing, link_label: e.target.value })} placeholder="Register now" />
                  <Label htmlFor="sec-link-url" className="mt-3 block">Link</Label>
                  <Input id="sec-link-url" type="url" value={editing.link_url} onChange={(e) => setEditing({ ...editing, link_url: e.target.value })} placeholder="https://forms.gle/... or /entrepreneurs" />
                </div>
                <label className="flex items-center gap-3 text-sm">
                  <input type="checkbox" className="h-4 w-4 rounded accent-moss" checked={editing.visible} onChange={(e) => setEditing({ ...editing, visible: e.target.checked })} />
                  Show on the public page
                </label>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save section"}</Button>
                  <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                </div>
              </form>
            </>
          )}
        </SheetContent>
      </Sheet>
      <ConfirmDelete open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title={toDelete?.title} onConfirm={remove} />
    </div>
  );
}

function PeopleTab({ eventId, people, reload }) {
  const [kind, setKind] = useState("speaker");
  const [editing, setEditing] = useState(null);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const list = people.filter((p) => p.kind === kind);
  const meta = peopleKinds.find((k) => k.value === kind);

  const pick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Choose an image file.");
    setFile(f);
    setEditing((cur) => ({ ...cur, image_url: URL.createObjectURL(f) }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!editing.name.trim()) return toast.error("Enter a name.");
    setSaving(true);
    try {
      const image_url = file ? await uploadImage(file, "programmes") : editing.image_url;
      const row = {
        kind: editing.kind,
        name: editing.name.trim(),
        role: editing.role?.trim() || null,
        link_url: editing.link_url?.trim() || null,
        image_url,
      };
      const { error } = editing.id
        ? await supabase.from("event_people").update(row).eq("id", editing.id)
        : await supabase.from("event_people").insert([{ ...row, event_id: eventId, sort: Math.max(0, ...people.filter((p) => p.kind === editing.kind).map((p) => p.sort)) + 1 }]);
      if (error) throw error;
      toast.success(editing.id ? "Saved" : "Added");
      setEditing(null);
      setFile(null);
      reload();
    } catch (err) {
      toast.error(missingTables(err) ? "Run the programme pages migration in Supabase first." : err.message || "Couldn’t save.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const { error } = await supabase.from("event_people").delete().eq("id", toDelete.id);
    setToDelete(null);
    if (error) return toast.error("Couldn’t delete.");
    toast.success("Removed");
    reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-paper-deep p-1" role="tablist" aria-label="People type">
          {peopleKinds.map((k) => (
            <button
              key={k.value}
              type="button"
              role="tab"
              aria-selected={kind === k.value}
              onClick={() => setKind(k.value)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${kind === k.value ? "bg-surface shadow-sm" : "text-ink-soft hover:text-ink"}`}
            >
              {k.label} · {people.filter((p) => p.kind === k.value).length}
            </button>
          ))}
        </div>
        <Button onClick={() => { setFile(null); setEditing({ ...emptyPerson, kind }); }}><Plus className="h-4 w-4" /> Add</Button>
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-sm text-ink-soft">Nobody added under {meta.label.toLowerCase()} yet. They show on the page in the matching section.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-ink/[0.06]">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-paper-deep text-ink-mute">
                {p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.name}</p>
                <p className="truncate text-sm text-ink-soft">{p.role || "No role"}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Edit ${p.name}`} onClick={() => { setFile(null); setEditing({ ...p, role: p.role || "", link_url: p.link_url || "" }); }}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={`Remove ${p.name}`} onClick={() => setToDelete(p)}><Trash2 className="h-4 w-4 text-signal" /></Button>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {editing && (
            <>
              <SheetHeader>
                <SheetTitle>{editing.id ? "Edit" : "Add"} {peopleKinds.find((k) => k.value === editing.kind)?.label.toLowerCase().replace(/s$/, "")}</SheetTitle>
                <SheetDescription>Photos are resized and compressed automatically.</SheetDescription>
              </SheetHeader>
              <form onSubmit={save} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="p-name">Name *</Label>
                  <Input id="p-name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="p-role">Role / organisation</Label>
                  <Input id="p-role" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} placeholder={meta.roleHint} />
                </div>
                <div>
                  <Label htmlFor="p-link">Link (optional)</Label>
                  <Input id="p-link" type="url" value={editing.link_url} onChange={(e) => setEditing({ ...editing, link_url: e.target.value })} placeholder="https://" />
                </div>
                <div>
                  <Label>{editing.kind === "partner" ? "Logo" : "Photo"}</Label>
                  <div className="mt-1 flex items-center gap-3">
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-paper-deep">
                      {editing.image_url ? <img src={editing.image_url} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-ink-mute" />}
                    </div>
                    <input id="p-image" type="file" accept="image/*" className="hidden" onChange={pick} />
                    <Label htmlFor="p-image" className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-ink/15 bg-surface px-4 text-sm font-medium hover:border-moss hover:bg-moss-tint/40">
                      <ImageIcon className="h-4 w-4" /> Choose image
                    </Label>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
                  <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                </div>
              </form>
            </>
          )}
        </SheetContent>
      </Sheet>
      <ConfirmDelete open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title={toDelete?.name} onConfirm={remove} />
    </div>
  );
}

/** Admin page for programme pages such as EMIRISE: pick a year, then manage its registration status, sections and people. */
export default function AdminProgrammes() {
  const [editions, setEditions] = useState(null);
  const [eventId, setEventId] = useState("");
  const [sections, setSections] = useState([]);
  const [people, setPeople] = useState([]);
  const [tablesMissing, setTablesMissing] = useState(false);
  const event = editions?.find((e) => String(e.id) === eventId);

  const loadEditions = useCallback(async () => {
    const { data, error } = await supabase.from("events").select("*").eq("is_featured", true).order("start_at", { ascending: false });
    if (error) return toast.error("Couldn’t load programmes. Has the programmes migration been run?");
    setEditions(data || []);
    setEventId((cur) => cur || (data?.[0] ? String(data[0].id) : ""));
  }, []);

  const loadContent = useCallback(async () => {
    if (!event) return;
    const [s, p] = await Promise.all([
      supabase.from("event_sections").select("*").eq("event_id", event.id).order("sort"),
      supabase.from("event_people").select("*").eq("event_id", event.id).order("sort"),
    ]);
    setTablesMissing(Boolean(s.error || p.error));
    setSections(s.data || []);
    setPeople(p.data || []);
  }, [event]);

  useEffect(() => { loadEditions(); }, [loadEditions]);
  useEffect(() => { loadContent(); }, [loadContent]);

  const setRegistration = async (value) => {
    const { error } = await supabase.from("events").update({ registration_status: value }).eq("id", event.id);
    if (error) return toast.error("Couldn’t save. Run the programme pages migration first.");
    toast.success("Registration updated");
    loadEditions();
  };

  if (!editions) return <ListSkeleton rows={3} />;

  if (editions.length === 0) {
    return (
      <div className="max-w-xl rounded-2xl bg-surface p-8 ring-1 ring-ink/[0.06]">
        <h2 className="font-display text-2xl">No programmes yet</h2>
        <p className="mt-2 text-ink-soft">A programme is a featured event, like EMIRISE 2026. Create the event, tick “Featured programme”, and it appears here.</p>
        <Button asChild className="mt-5"><Link to="/dashboard/events?new=1">Create an event</Link></Button>
      </div>
    );
  }

  const state = event ? registrationState(event) : "none";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-surface p-6 ring-1 ring-ink/[0.06]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Label htmlFor="edition">Programme / year</Label>
            <Select value={eventId} onValueChange={setEventId}>
              <SelectTrigger id="edition" className="mt-1 w-72"><SelectValue /></SelectTrigger>
              <SelectContent>
                {editions.map((e) => (
                  <SelectItem key={e.id} value={String(e.id)}>{e.name}{e.start_at ? ` · ${formatDay(e.start_at)}` : ""}{e.status === "draft" ? " (draft)" : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {event && (
            <div className="flex gap-2">
              <Button variant="outline" asChild><Link to="/dashboard/events">Edit event details</Link></Button>
              <Button variant="outline" asChild><a href={`/event/${event.id}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" /> View page</a></Button>
            </div>
          )}
        </div>

        {event && (
          <div className="mt-6 grid gap-6 border-t border-ink/10 pt-6 md:grid-cols-2">
            <div>
              <Label htmlFor="reg-status">Registration</Label>
              <Select value={event.registration_status || "auto"} onValueChange={setRegistration}>
                <SelectTrigger id="reg-status" className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {registrationOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-ink-soft">{registrationOptions.find((o) => o.value === (event.registration_status || "auto"))?.help}</p>
            </div>
            <div className="text-sm">
              <p className="label">Visitors see</p>
              <p className="mt-1 font-medium">{state === "none" ? "No registration notice" : registrationLabel[state]}</p>
              <p className="mt-1 text-ink-soft">
                {event.registration_link ? <>Registration link: <a className="underline" href={event.registration_link} target="_blank" rel="noopener noreferrer">{event.registration_link}</a></> : "No registration link set. Add one under Edit event details."}
              </p>
            </div>
          </div>
        )}
      </section>

      {tablesMissing && (
        <p className="rounded-xl bg-sun/30 px-4 py-3 text-sm">Sections and people need the programme pages migration: run <code>supabase/migrations/20261214_programme_pages.sql</code> in the Supabase SQL Editor.</p>
      )}

      {event && (
        <Tabs defaultValue="sections">
          <TabsList className="w-full max-w-md">
            <TabsTrigger value="sections" className="flex-1">Sections</TabsTrigger>
            <TabsTrigger value="people" className="flex-1">People</TabsTrigger>
          </TabsList>
          <TabsContent value="sections" className="mt-6">
            <SectionsTab key={event.id} eventId={event.id} sections={sections} reload={loadContent} />
          </TabsContent>
          <TabsContent value="people" className="mt-6">
            <PeopleTab key={event.id} eventId={event.id} people={people} reload={loadContent} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
