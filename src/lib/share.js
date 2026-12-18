import { toast } from "sonner";
import { formatDateTime, hasPoster } from "@/lib/events";

const posters = new Map(); // image url -> File, loaded ahead of the click

const clip = (text, max) => {
  const t = (text || "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max).replace(/\s+\S*$/, "") + "…" : t;
};

/**
 * Starts loading the poster as a file. Call it when the page shows, so the Share button can attach the
 * picture straight away: browsers only let a share start right after a tap, and cannot wait for a download.
 */
export function preparePoster(event) {
  const url = hasPoster(event) ? event.image_url : null;
  if (!url || posters.has(url) || typeof File === "undefined") return;
  posters.set(url, null);
  fetch(url)
    .then((r) => (r.ok ? r.blob() : Promise.reject()))
    .then((blob) => posters.set(url, new File([blob], "poster." + (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg"), { type: blob.type })))
    .catch(() => posters.delete(url));
}

/** What a shared message says: the name, when and where, a short description and the link. */
export function shareText(event, url) {
  const when = event.start_at ? formatDateTime(event.start_at) : "";
  const lines = [event.name, [when, event.venue].filter(Boolean).join(" · "), "", clip(event.description, 220), "", url];
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Shares the event: poster picture, name, details and link where the device allows it; else the text; else copies it. */
export async function shareEvent(event, url = window.location.href) {
  const text = shareText(event, url);
  const file = hasPoster(event) ? posters.get(event.image_url) : null;
  try {
    if (navigator.share) {
      if (file && navigator.canShare?.({ files: [file] })) return await navigator.share({ title: event.name, text, files: [file] });
      return await navigator.share({ title: event.name, text });
    }
    await navigator.clipboard.writeText(text);
    toast.success("Details and link copied");
  } catch (err) {
    if (err?.name !== "AbortError") toast.error("Couldn’t share. Copy the address bar link instead.");
  }
}
