import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { canEdit, useAuth } from "@/lib/useAuth";
import { PHOTO_SIZE, uploadImage } from "@/lib/images";
import { eventPhase, formatDay, phaseLabel, registrationLabel, registrationState } from "@/lib/events";
import { peopleKinds, registrationOptions } from "@/const/programme";
import { Button } from "@/components2/ui/button";
import { Input } from "@/components2/ui/input";
import { Textarea } from "@/components2/ui/textarea";
import { Label } from "@/components2/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components2/ui/select";
import EventForm from "@/components/admin/EventForm";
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
const emptyPerson = { kind: "speaker", name: "", role: "", description: "", link_url: "", image_url: null };

/** Reusable delete confirmation. */
function ConfirmDelete({ open, onOpenChange, title, detail = "This can’t be undone.", onConfirm }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{title}”?</AlertDialogTitle>
          <AlertDialogDescription>{detail}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}


/** The events that belong to this programme. Add and Edit open the event form right here. */
function EventsTab({ programme, events, openForm }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-ink-soft">These events appear on the {programme.name} page.</p>
        <Button data-edit onClick={() => openForm({ parentId: programme.id })}><Plus className="h-4 w-4" /> Add event</Button>
      </div>
      {events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-sm text-ink-soft">No events in this programme yet. Add the first one.</p>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {events.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.06]">
              <div className="min-w-0">
                <p className="truncate font-medium">{e.name}{e.status === "draft" && <span className="ml-2 rounded-full bg-sun/30 px-2 py-0.5 text-xs">Draft</span>}</p>
                <p className="text-sm text-ink-soft">{e.start_at ? formatDay(e.start_at) : "No date"}</p>
              </div>
              <Button data-edit variant="outline" onClick={() => openForm({ event: e })}><Pencil className="h-4 w-4" /> Edit</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PeopleTab({ eventId, people, reload }) {
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const list = filter === "all" ? people : people.filter((p) => p.kind === filter);
  const metaOf = (k) => peopleKinds.find((x) => x.value === k);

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
      const image_url = file ? await uploadImage(file, "programmes", PHOTO_SIZE) : editing.image_url;
      const row = {
        kind: editing.kind,
        name: editing.name.trim(),
        role: editing.role?.trim() || null,
        // Sent only when used, so saving still works before the description migration.
        ...(editing.description?.trim() || editing.had_description ? { description: editing.description?.trim() || null } : {}),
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
        <div className="inline-flex flex-wrap rounded-xl bg-paper-deep p-1" role="tablist" aria-label="Filter by type">
          {[{ value: "all", label: "Everyone" }, ...peopleKinds].map((k) => (
            <button
              key={k.value}
              type="button"
              role="tab"
              aria-selected={filter === k.value}
              onClick={() => setFilter(k.value)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${filter === k.value ? "bg-surface shadow-sm" : "text-ink-soft hover:text-ink"}`}
            >
              {k.label} · {k.value === "all" ? people.length : people.filter((p) => p.kind === k.value).length}
            </button>
          ))}
        </div>
        <Button data-edit onClick={() => { setFile(null); setEditing({ ...emptyPerson, kind: filter === "all" ? "speaker" : filter }); }}><Plus className="h-4 w-4" /> Add person</Button>
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-sm text-ink-soft">Nobody added yet. Guests, speakers, partners and alumni show on the programme page, grouped by type.</p>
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
                <span className="mt-1 inline-block rounded-full bg-paper-deep px-2 py-0.5 text-xs text-ink-soft">{metaOf(p.kind)?.label}</span>
              </div>
              <Button data-edit variant="ghost" size="icon" aria-label={`Edit ${p.name}`} onClick={() => { setFile(null); setEditing({ ...p, had_description: Boolean(p.description), role: p.role || "", description: p.description || "", link_url: p.link_url || "" }); }}><Pencil className="h-4 w-4" /></Button>
              <Button data-edit variant="ghost" size="icon" aria-label={`Remove ${p.name}`} onClick={() => setToDelete(p)}><Trash2 className="h-4 w-4 text-signal" /></Button>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {editing && (
            <>
              <SheetHeader>
                <SheetTitle>{editing.id ? "Edit person" : "Add person"}</SheetTitle>
                <SheetDescription>Only the name is required. Photos are resized and compressed automatically.</SheetDescription>
              </SheetHeader>
              <form onSubmit={save} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="p-kind">Type</Label>
                  <Select value={editing.kind} onValueChange={(v) => setEditing({ ...editing, kind: v })}>
                    <SelectTrigger id="p-kind" className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {peopleKinds.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="p-name">Name *</Label>
                  <Input id="p-name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required />
                </div>
                <div>
                  <Label htmlFor="p-role">Role / organisation</Label>
                  <Input id="p-role" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} placeholder={metaOf(editing.kind)?.roleHint} />
                </div>
                <div>
                  <Label htmlFor="p-desc">About (optional)</Label>
                  <Textarea id="p-desc" rows={4} maxLength={240} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} placeholder="A short line or two. Visitors read it on the back of the card, which turns over when they hover or tap." />
                  <p className="mt-1 text-xs text-ink-mute">{(editing.description || "").length}/240</p>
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

/** Every programme (featured event), newest first. Open one to manage its events, speakers and registration. */
function ProgrammeList({ editions, counts, open, openForm }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-ink-soft">A programme is a flagship like EMIRISE. Each year or edition is its own programme, with its own events, speakers and registration.</p>
        <Button data-edit onClick={() => openForm({ featured: true })}><Plus className="h-4 w-4" /> New programme</Button>
      </div>
      {editions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 p-10 text-center text-sm text-ink-soft">No programmes yet. Create the first one.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {editions.map((e) => {
            const state = registrationState(e);
            const phase = eventPhase(e);
            return (
              <li key={e.id}>
                <button type="button" onClick={() => open(e.id)} className="flex w-full items-center gap-4 rounded-2xl bg-surface p-4 text-left ring-1 ring-ink/[0.06] transition-shadow hover:shadow-md">
                  <span className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-paper-deep text-ink-mute">
                    {e.image_url ? <img src={e.image_url} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{e.name}</span>
                    <span className="block text-sm text-ink-soft">{e.start_at ? formatDay(e.start_at) : "No date"} · {counts[e.id] || 0} events</span>
                    <span className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      <span className={`rounded-full px-2 py-0.5 ${e.status === "published" ? "bg-moss-tint text-moss-deep" : "bg-sun/30"}`}>{e.status === "published" ? "Live" : e.status === "draft" ? "Draft" : "Cancelled"}</span>
                      {phase !== "cancelled" && <span className={`rounded-full px-2 py-0.5 ${phase === "past" ? "bg-ink/10 text-ink-soft" : phase === "live" ? "bg-sun/40" : "ring-1 ring-ink/15"}`}>{phaseLabel[phase]}</span>}
                      {(state === "open" || state === "soon") && <span className="rounded-full bg-paper-deep px-2 py-0.5">{registrationLabel[state]}</span>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Admin page for programmes such as EMIRISE: the list of programmes, then one programme's registration, events and speakers. */
export default function AdminProgrammes() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const eventId = params.get("p") || "";
  const [editions, setEditions] = useState(null);
  const [counts, setCounts] = useState({});
  const [children, setChildren] = useState([]);
  const [people, setPeople] = useState([]);
  const [tablesMissing, setTablesMissing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [form, setForm] = useState(null); // { event?, featured?, parentId? } while the form is open
  const event = editions?.find((e) => String(e.id) === eventId);

  const loadEditions = useCallback(async () => {
    const [f, c] = await Promise.all([
      supabase.from("events").select("*").eq("is_featured", true).order("start_at", { ascending: false }),
      supabase.from("events").select("id,parent_id").not("parent_id", "is", null),
    ]);
    if (f.error) return toast.error("Couldn’t load programmes. Has the programmes migration been run?");
    setEditions(f.data || []);
    const n = {};
    (c.data || []).forEach((r) => { n[r.parent_id] = (n[r.parent_id] || 0) + 1; });
    setCounts(n);
  }, []);

  const loadContent = useCallback(async () => {
    if (!event) return;
    const [c, p] = await Promise.all([
      supabase.from("events").select("*").eq("parent_id", event.id).order("start_at"),
      supabase.from("event_people").select("*").eq("event_id", event.id).order("sort"),
    ]);
    setTablesMissing(Boolean(p.error));
    setChildren(c.data || []);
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

  // Removes the programme with its events, guests and partners.
  const removeProgramme = async () => {
    const ids = [event.id, ...children.map((c) => c.id)];
    const steps = [
      supabase.from("event_people").delete().in("event_id", ids),
      supabase.from("event_sections").delete().in("event_id", ids),
      supabase.from("events").delete().eq("parent_id", event.id),
    ];
    for (const step of steps) {
      const { error } = await step;
      if (error && !missingTables(error)) return toast.error(`Couldn’t delete: ${error.message}`);
    }
    const { error } = await supabase.from("events").delete().eq("id", event.id);
    if (error) return toast.error(`Couldn’t delete: ${error.message}`);
    setConfirmDelete(false);
    toast.success(`Deleted ${event.name}`);
    setParams({});
    loadEditions();
  };

  if (!editions) return <div role="status" aria-label="Loading" className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-ink/[0.07]" />)}</div>;
  if (form) {
    const closeForm = () => setForm(null);
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={closeForm} className="-ml-3"><ArrowLeft className="h-4 w-4" /> {event ? event.name : "All programmes"}</Button>
        <EventForm
          key={form.event?.id ?? "new"}
          event={form.event || null}
          featured={Boolean(form.featured)}
          parentId={form.parentId ?? null}
          onCancel={closeForm}
          onSaved={(row) => {
            closeForm();
            loadEditions();
            loadContent();
            if (form.featured) setParams({ p: String(row.id) });
          }}
        />
      </div>
    );
  }
  if (!event) return <ProgrammeList editions={editions} counts={counts} open={(id) => setParams({ p: String(id) })} openForm={setForm} />;

  const state = registrationState(event);

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => setParams({})} className="-ml-3"><ArrowLeft className="h-4 w-4" /> All programmes</Button>
      <section className="rounded-2xl bg-surface p-6 ring-1 ring-ink/[0.06]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl">{event.name}</h2>
            <p className="text-sm text-ink-soft">{event.start_at ? formatDay(event.start_at) : "No date"}{event.status === "draft" ? " · Draft, not on the website" : ""}</p>
          </div>
          <div className="flex gap-2">
            <Button data-edit variant="outline" onClick={() => setForm({ event })}><Pencil className="h-4 w-4" /> Edit programme details</Button>
            <Button variant="outline" asChild><a href={`/event/${event.id}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" /> View page</a></Button>
            <Button data-edit variant="outline" onClick={() => setConfirmDelete(true)} className="text-signal"><Trash2 className="h-4 w-4" /> Delete</Button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 border-t border-ink/10 pt-6 md:grid-cols-2">
          <div>
            <Label htmlFor="reg-status">Registration</Label>
            <Select value={event.registration_status || "auto"} onValueChange={setRegistration} disabled={!canEdit(user)}>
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
              {event.registration_link ? <>Registration link: <a className="underline" href={event.registration_link} target="_blank" rel="noopener noreferrer">{event.registration_link}</a></> : "No registration link set. Add one under Edit programme details."}
            </p>
            {event.website_url && <p className="mt-1 text-ink-soft">Website: <a className="underline" href={event.website_url} target="_blank" rel="noopener noreferrer">{event.website_url}</a></p>}
          </div>
        </div>
      </section>

      <ConfirmDelete
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={event.name}
        detail={`This also deletes its ${children.length} event${children.length === 1 ? "" : "s"}, guests and partners. It can’t be undone. To hide it instead, edit the programme and set it to Draft.`}
        onConfirm={removeProgramme}
      />

      {tablesMissing && (
        <p className="rounded-xl bg-sun/30 px-4 py-3 text-sm">Speakers and partners need the programme pages migration: run <code>supabase/migrations/20261214_programme_pages.sql</code> in the Supabase SQL Editor.</p>
      )}

      <Tabs defaultValue="events">
        <TabsList className="w-full max-w-md">
          <TabsTrigger value="events" className="flex-1">Events</TabsTrigger>
          <TabsTrigger value="people" className="flex-1">Guests & partners</TabsTrigger>
        </TabsList>
        <TabsContent value="events" className="mt-6">
          <EventsTab key={event.id} programme={event} events={children} openForm={setForm} />
        </TabsContent>
        <TabsContent value="people" className="mt-6">
          <PeopleTab key={event.id} eventId={event.id} people={people} reload={loadContent} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
