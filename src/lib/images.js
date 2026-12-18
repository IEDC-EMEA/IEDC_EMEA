/**
 * Shrinks an uploaded image before it goes to Supabase Storage, re-encoded as WebP.
 * Posters: max 1200px on the long side. People and profile photos (PHOTO_SIZE): max 720px.
 * Saves storage and visitors' data.
 * Throws a readable Error when the file isn't an image or is still over 2 MB.
 */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const MAX_SIDE = 1200;
/** Cards show people at under 300px wide, so 720px is plenty (retina included). */
export const PHOTO_SIZE = { maxSide: 720, quality: 0.78 };

export async function compressImage(file, { maxSide = MAX_SIDE, quality = 0.8 } = {}) {
  if (!file?.type?.startsWith("image/")) throw new Error("Choose an image file (JPG, PNG or WebP).");
  if (file.size > MAX_INPUT_BYTES) throw new Error("That image is over 20 MB. Choose a smaller one.");
  // GIFs and SVGs would lose animation or sharpness; keep them as they are.
  if (file.type === "image/gif" || file.type === "image/svg+xml") return checkSize(file);

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  if (!blob) return checkSize(file);
  const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
  // Keep the original if re-encoding somehow made it bigger.
  const out = blob.size < file.size ? new File([blob], name, { type: "image/webp" }) : file;
  return checkSize(out);
}

function checkSize(file) {
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Image is still over 2 MB after compressing. Use a smaller one.");
  return file;
}

/** Uploaded files get unique names, so browsers and the CDN can cache them for a year. */
export const IMAGE_CACHE_SECONDS = "31536000";

/** Compresses an image and uploads it to the public "portfolio" bucket. Returns its public URL. */
export async function uploadImage(file, folder, size) {
  const { supabase } = await import("@/lib/createClient");
  const small = await compressImage(file, size);
  const ext = small.name.split(".").pop();
  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("portfolio").upload(path, small, { cacheControl: IMAGE_CACHE_SECONDS, upsert: false });
  if (error) throw new Error("Failed to upload image");
  return supabase.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
}

/** The shared "Poster coming soon" image lives at one fixed path, used by every event without a poster. */
export const PLACEHOLDER_POSTER_PATH = "defaults/event-poster.webp";

/**
 * Public URL of the shared placeholder poster, uploading it the first time it is needed.
 * The events table needs a poster, so an event saved without one points here.
 */
export async function placeholderPosterUrl() {
  const { supabase } = await import("@/lib/createClient");
  const bucket = supabase.storage.from("portfolio");
  const url = bucket.getPublicUrl(PLACEHOLDER_POSTER_PATH).data.publicUrl;
  try {
    if ((await fetch(url, { method: "HEAD" })).ok) return url;
  } catch {
    // Offline or blocked: fall through and try the upload.
  }
  const { default: asset } = await import("@/assets/event-placeholder.webp");
  const blob = await (await fetch(asset)).blob();
  const { error } = await bucket.upload(PLACEHOLDER_POSTER_PATH, blob, { contentType: "image/webp", cacheControl: IMAGE_CACHE_SECONDS, upsert: false });
  // "Already exists" is fine: someone else (or the bulk script) uploaded it first.
  if (error && !/exist|duplicate/i.test(error.message)) throw new Error("Could not prepare the placeholder poster");
  return url;
}
