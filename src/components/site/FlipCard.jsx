import { useState } from "react";

/**
 * A card that turns over to show `back`. Hover turns it on a mouse, a tap turns it on touch,
 * and keyboard focus turns it too. Without reduced motion it rotates; with it, it just swaps.
 * Give it a size with `className`, for example "aspect-[4/5]".
 */
export default function FlipCard({ front, back, label, className = "" }) {
  const [open, setOpen] = useState(false);
  const face = "absolute inset-0 overflow-hidden rounded-2xl [backface-visibility:hidden]";
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={label}
      onClick={() => setOpen((o) => !o)}
      onBlur={() => setOpen(false)}
      className={`group block w-full rounded-2xl text-left [perspective:1000px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-moss focus-visible:ring-offset-2 focus-visible:ring-offset-paper ${className}`}
    >
      <span
        className={`relative block h-full w-full transition-transform duration-500 ease-out [transform-style:preserve-3d] motion-reduce:transition-none [@media(hover:hover)]:group-hover:[transform:rotateY(180deg)] group-focus-visible:[transform:rotateY(180deg)] ${open ? "[transform:rotateY(180deg)]" : ""}`}
      >
        <span className={face}>{front}</span>
        <span className={`${face} [transform:rotateY(180deg)]`}>{back}</span>
      </span>
    </button>
  );
}
