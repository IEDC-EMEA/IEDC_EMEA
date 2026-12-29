import { useState } from "react";
import { Image as ImageIcon, X, Globe, Building, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/createClient";
import { compressImage, placeholderPosterUrl, uploadImage } from "@/lib/images";
import { registrationOptions } from "@/const/programme";
import { Label } from "@/components2/ui/label";
import { Button } from "@/components2/ui/button";
import { Input } from "@/components2/ui/input";
import { Textarea } from "@/components2/ui/textarea";
import { DateTimePicker, toLocalInput } from "@/components2/ui/date-time-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components2/ui/select";
import ImagePreview from "../../components2/ImagePreview";

const eventTypes = [
    { value: "online", label: "Online", icon: Globe },
    { value: "offline", label: "Offline", icon: Building },
    { value: "both", label: "Hybrid", icon: Smartphone },
];

export const statusOptions = [
    { value: "draft", label: "Draft", color: "bg-yellow-100 text-yellow-800" },
    { value: "published", label: "Published", color: "bg-green-100 text-green-800" },
    { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-800" },
];

/** Red message shown right under a field that failed validation. */
function FieldError({ id, message }) {
    if (!message) return null;
    return <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-signal">{message}</p>;
}

async function removeImage(url) {
    if (!url) return;
    const parts = url.split("/");
    const at = parts.indexOf("events");
    // Only posters uploaded for an event live in events/. The shared placeholder (defaults/) is never deleted.
    if (at < 0) return;
    const path = parts.slice(at).join("/");
    const { error } = await supabase.storage.from("portfolio").remove([path]);
    if (error) console.error("Error deleting image:", error);
}

const blank = {
    name: "", description: "", venue: "", start_at: "", end_at: "", registration_link: "",
    type: "online", status: "draft", image_url: null, is_featured: false,
    registration_status: "auto", registration_closes_at: "", tagline: "", website_url: "",
};

const fromEvent = (e) => ({
    name: e.name || "", description: e.description || "", venue: e.venue || "",
    start_at: toLocalInput(e.start_at), end_at: toLocalInput(e.end_at),
    registration_link: e.registration_link || "", type: e.type || "online", status: e.status || "draft",
    image_url: e.image_url || null, is_featured: Boolean(e.is_featured),
    registration_status: e.registration_status || "auto",
    registration_closes_at: toLocalInput(e.registration_closes_at), tagline: e.tagline || "", website_url: e.website_url || "",
});

/**
 * The one form for creating and editing an event or a programme (a featured event).
 * Used by Events (standalone events) and Programmes (programmes and the events inside them).
 * `event`: the row being edited, or null for a new one.
 * `featured`: start a new one as a programme. `parentId`: start a new one inside that programme.
 * `onSaved(row)` and `onCancel()` tell the page what to do next.
 */
export default function EventForm({ event = null, featured = false, parentId = null, onSaved, onCancel }) {
    const [formData, setFormData] = useState(event ? fromEvent(event) : { ...blank, is_featured: featured });
    const [thumbnail_img, setThumbnail_Img] = useState(null);
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isProg = formData.is_featured;
    const noun = isProg ? "programme" : "event";
    const clearError = (key) => setErrors((cur) => (cur[key] ? { ...cur, [key]: undefined } : cur));

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        clearError(name);
        setFormData((f) => ({ ...f, [name]: value }));
    };

    const handleFileChange = async (e) => {
        const picked = e.target.files[0];
        if (!picked) return;
        let file = picked;
        try {
            file = await compressImage(picked);
        } catch (err) {
            toast.error(err.message);
            e.target.value = "";
            return;
        }
        setThumbnail_Img(file);
        clearError("image");
        const reader = new FileReader();
        reader.onload = (ev) => setFormData((f) => ({ ...f, image_url: ev.target.result }));
        reader.readAsDataURL(file);
    };

    const removeThumbnail = () => {
        setThumbnail_Img(null);
        setFormData((f) => ({ ...f, image_url: null }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const found = {};
        if (!formData.name.trim()) found.name = `Enter the ${noun} name.`;
        if (!formData.description.trim()) found.description = "Add a short description.";
        if (!formData.start_at) found.start_at = "Pick a start date and time.";
        if (!formData.end_at) found.end_at = "Pick an end date and time.";
        else if (formData.start_at && new Date(formData.end_at) < new Date(formData.start_at)) found.end_at = "The end must be after the start.";
        if (!formData.venue.trim()) found.venue = formData.type === "online" ? "Enter the platform, for example Google Meet." : "Enter the venue.";
        if (formData.is_featured && formData.website_url.trim() && !/^https?:\/\//i.test(formData.website_url.trim())) found.website_url = "Start the address with https://";
        setErrors(found);
        const first = Object.keys(found)[0];
        if (first) {
            toast.error("Some fields need attention. They are marked in red.");
            const field = document.getElementById(first === "image" ? "image-upload-area" : first);
            field?.scrollIntoView({ behavior: "smooth", block: "center" });
            field?.focus?.({ preventScroll: true });
            return;
        }
        setIsSubmitting(true);
        try {
            // A poster is optional: without one the shared "Poster coming soon" image is used (the table needs a value).
            const image_url = thumbnail_img ? await uploadImage(thumbnail_img, "events") : formData.image_url || await placeholderPosterUrl();
            const row = {
                name: formData.name,
                description: formData.description,
                venue: formData.venue,
                start_at: new Date(formData.start_at).toISOString(),
                end_at: new Date(formData.end_at).toISOString(),
                registration_link: formData.registration_link,
                type: formData.type,
                status: formData.status,
                image_url,
                is_featured: formData.is_featured,
                // Sent only when used, so saving still works before the matching migration.
                ...(formData.registration_status !== "auto" || event?.registration_status ? { registration_status: formData.registration_status } : {}),
                ...(formData.registration_closes_at || event?.registration_closes_at ? { registration_closes_at: formData.registration_closes_at ? new Date(formData.registration_closes_at).toISOString() : null } : {}),
                ...(formData.is_featured && (formData.tagline.trim() || event?.tagline) ? { tagline: formData.tagline.trim() || null } : {}),
                ...(formData.is_featured && (formData.website_url.trim() || event?.website_url) ? { website_url: formData.website_url.trim() || null } : {}),
                // Programmes are top level; an event keeps the programme it is in.
                parent_id: formData.is_featured ? null : event ? event.parent_id ?? null : parentId,
            };
            let saved;
            if (event) {
                const { data, error } = await supabase.from("events").update({ ...row, updated_at: new Date().toISOString() }).eq("id", event.id).select();
                if (error) throw error;
                if (image_url !== event.image_url) await removeImage(event.image_url);
                saved = data?.[0] || { ...event, ...row };
            } else {
                const { data, error } = await supabase.from("events").insert([{ ...row, created_at: new Date().toISOString() }]).select();
                if (error) throw error;
                saved = data?.[0] || row;
            }
            toast.success(`${event ? "Saved" : "Created"} ${formData.name}`);
            onSaved?.(saved);
        } catch (error) {
            console.error("Error saving:", error);
            const missing = ["42703", "PGRST204"].includes(error.code);
            toast.error(missing
                ? `Database is missing a column (${error.message}). Run the latest migration in supabase/migrations.`
                : error.code === "23502"
                    ? "A required field is empty. Check the form and try again."
                    : error.message ? `Could not save: ${error.message}` : "Could not save. Try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
            <div>
                <h2 className="font-display text-2xl text-ink">{event ? `Edit ${noun}` : `New ${noun}`}</h2>
                <p className="mt-0.5 text-sm text-ink-soft">Fields marked * are required. Save as Draft to finish later.</p>
            </div>

            <section className="rounded-2xl bg-surface p-5 ring-1 ring-ink/[0.06] md:p-6 space-y-4">
                <div><h3 className="text-base font-semibold text-ink">{isProg ? 'Programme details' : 'Event details'}</h3><p className="mt-0.5 text-sm text-ink-soft">What people see first on the website.</p></div>
                <div>
                    <Label htmlFor="name" className="mb-1.5">{isProg ? 'Programme name *' : 'Event name *'}</Label>
                    <Input id="name" type="text" name="name" value={formData.name} onChange={handleInputChange} placeholder="e.g. Startup Bootcamp 2027" aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />
                    <FieldError id="name" message={errors.name} />
                </div>
                <div>
                    <Label htmlFor="description" className="mb-1.5">Description *</Label>
                    <Textarea id="description" name="description" value={formData.description} onChange={handleInputChange} className="min-h-[140px]" placeholder="What happens, who it is for, what to bring..." rows="5" aria-invalid={!!errors.description} aria-describedby={errors.description ? "description-error" : undefined} />
                    <FieldError id="description" message={errors.description} />
                </div>
            </section>

            <section className="rounded-2xl bg-surface p-5 ring-1 ring-ink/[0.06] md:p-6 space-y-4">
                <div><h3 className="text-base font-semibold text-ink">When and where</h3></div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="start_at" className="mb-1.5">Starts *</Label>
                        <div data-invalid={!!errors.start_at}><DateTimePicker id="start_at" name="start_at" withTime value={formData.start_at} onChange={handleInputChange} /></div>
                        <FieldError id="start_at" message={errors.start_at} />
                    </div>
                    <div>
                        <Label htmlFor="end_at" className="mb-1.5">Ends *</Label>
                        <div data-invalid={!!errors.end_at}><DateTimePicker id="end_at" name="end_at" withTime minDate={formData.start_at} fallback={formData.start_at} value={formData.end_at} onChange={handleInputChange} /></div>
                        <FieldError id="end_at" message={errors.end_at} />
                    </div>
                    <div>
                        <Label htmlFor="type" className="mb-1.5">Event type *</Label>
                        <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })} required>
                            <SelectTrigger id="type"><SelectValue placeholder="Select event type" /></SelectTrigger>
                            <SelectContent>
                                {eventTypes.map((type) => {
                                    const Icon = type.icon;
                                    return (
                                        <SelectItem key={type.value} value={type.value}>
                                            <div className="flex items-center gap-2"><Icon className="h-4 w-4" />{type.label}</div>
                                        </SelectItem>
                                    );
                                })}
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <Label htmlFor="venue" className="mb-1.5">{formData.type === 'online' ? 'Platform *' : 'Venue *'}</Label>
                        <Input id="venue" type="text" name="venue" value={formData.venue} onChange={handleInputChange} placeholder={formData.type === 'online' ? 'e.g. Google Meet' : 'e.g. Seminar Hall, EMEA College'} aria-invalid={!!errors.venue} aria-describedby={errors.venue ? "venue-error" : undefined} />
                        <FieldError id="venue" message={errors.venue} />
                    </div>
                </div>
            </section>

            <section className="rounded-2xl bg-surface p-5 ring-1 ring-ink/[0.06] md:p-6 space-y-4">
                <div><h3 className="text-base font-semibold text-ink">Registration</h3><p className="mt-0.5 text-sm text-ink-soft">The Register button opens this link.</p></div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <Label htmlFor="registration_link" className="mb-1.5">Registration link</Label>
                        <Input id="registration_link" type="url" name="registration_link" value={formData.registration_link} onChange={handleInputChange} placeholder="https://forms.gle/..." />
                        <p className="mt-1.5 text-xs text-ink-mute">Google Form, website or any URL. Leave empty if there is no registration.</p>
                    </div>
                    <div>
                        <Label htmlFor="registration_status" className="mb-1.5">When is it open?</Label>
                        <Select value={formData.registration_status} onValueChange={(value) => setFormData({ ...formData, registration_status: value })}>
                            <SelectTrigger id="registration_status"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {registrationOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <p className="mt-1.5 text-xs text-ink-mute">{registrationOptions.find((o) => o.value === formData.registration_status)?.help}</p>
                    </div>
                </div>
                {['auto', 'open'].includes(formData.registration_status) && (
                    <div className="max-w-md">
                        <Label htmlFor="registration_closes_at" className="mb-1.5">Registration closes (optional)</Label>
                        <DateTimePicker id="registration_closes_at" name="registration_closes_at" withTime fallback={formData.start_at} value={formData.registration_closes_at} onChange={handleInputChange} />
                        <p className="mt-1.5 text-xs text-ink-mute">The Register button hides after this time. Leave empty to close when the event ends.</p>
                    </div>
                )}
                {!formData.registration_link && ['auto', 'open'].includes(formData.registration_status) && (
                    <p className="rounded-lg bg-sun/20 px-3 py-2 text-sm text-ink">No link yet, so no Register button will show.</p>
                )}
            </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <section className="rounded-2xl bg-surface p-5 ring-1 ring-ink/[0.06] md:p-6 space-y-3">
                <div><h3 className="text-base font-semibold text-ink">Poster</h3><p className="mt-0.5 text-sm text-ink-soft">Optional. Portrait works best. Image, up to 2 MB. Without one, a "Poster coming soon" image is shown.</p></div>
                <Input type="file" onChange={handleFileChange} className="hidden" id="image-upload" accept="image/*" />
                {formData.image_url ? (
                    <div className="relative">
                        <ImagePreview src={formData.image_url} alt="Poster preview" size="aspect-[4/5] w-full bg-ink/5" fit="object-contain" />
                        <Button type="button" onClick={removeThumbnail} aria-label="Remove poster" className="absolute -right-2 -top-2 h-7 w-7 rounded-full bg-red-500 p-1 text-white hover:bg-red-600" size="icon">
                            <X className="h-4 w-4" />
                        </Button>
                        <Label htmlFor="image-upload" className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-moss hover:underline">
                            <ImageIcon className="h-4 w-4" /> Change poster
                        </Label>
                    </div>
                ) : (
                    <Label id="image-upload-area" htmlFor="image-upload" data-invalid={!!errors.image} className="flex aspect-[4/5] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink/15 bg-ink/[0.02] text-center transition-colors hover:border-moss hover:bg-moss-tint/30">
                        <ImageIcon className="h-8 w-8 text-ink-mute" />
                        <span className="text-sm font-medium text-ink">Upload poster</span>
                        <span className="text-xs text-ink-mute">Click to choose an image</span>
                    </Label>
                )}
                {errors.image && !formData.image_url && (
                    <FieldError id="image" message={errors.image} />
                )}
            </section>

            <section className="rounded-2xl bg-surface p-5 ring-1 ring-ink/[0.06] md:p-6 space-y-3">
                <div><h3 className="text-base font-semibold text-ink">Publish</h3></div>
                <div>
                    <Label htmlFor="status" className="mb-1.5">Status</Label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                        <SelectTrigger id="status"><SelectValue placeholder="Select status" /></SelectTrigger>
                        <SelectContent>
                            {statusOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <p className="mt-1.5 text-xs text-ink-mute">Drafts are hidden from the public site.</p>
                </div>
            </section>

            {formData.is_featured && (
                <section className="rounded-2xl bg-surface p-5 ring-1 ring-ink/[0.06] md:p-6 space-y-3">
                    <div><h3 className="text-base font-semibold text-ink">Programme</h3></div>
                    <div>
                        <Label htmlFor="tagline" className="mb-1.5">Tagline</Label>
                        <Input id="tagline" name="tagline" value={formData.tagline} onChange={handleInputChange} placeholder="Entrepreneurs Meet for Idea Revamp, Innovation & Start-up at EMEA" />
                        <p className="mt-1.5 text-xs text-ink-mute">Shown under the programme name. Events, speakers and partners are managed in Programmes.</p>
                    </div>
                    <div>
                        <Label htmlFor="website_url" className="mb-1.5">Programme website</Label>
                        <Input id="website_url" type="url" name="website_url" value={formData.website_url} onChange={handleInputChange} placeholder="https://emirise.example.com" aria-invalid={Boolean(errors.website_url)} />
                        <p className="mt-1.5 text-xs text-ink-mute">Optional. If the programme has its own website, a “Visit website” button is shown.</p>
                        <FieldError id="website_url" message={errors.website_url} />
                    </div>
                </section>
            )}

            <div className="flex gap-3">
                <Button type="submit" disabled={isSubmitting} className="flex-1">
                    {isSubmitting ? (event ? 'Saving...' : 'Creating...') : (event ? 'Save changes' : `Create ${noun}`)}
                </Button>
                <Button type="button" onClick={onCancel} variant="outline">Cancel</Button>
            </div>
        </aside>
    </form>
    );
}
