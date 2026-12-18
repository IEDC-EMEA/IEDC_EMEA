import { useState } from "react";

/**
 * An image that does not pop in. A soft pulsing block holds its place until the picture has loaded,
 * then the picture fades in. For a picture with no frame of its own, pass `reserve` (an aspect class such
 * as "aspect-[4/5]") so the block takes that shape until the real size is known: the page below it
 * stays put instead of jumping. Inside a fixed-size frame, pass wrapClass="h-full w-full".
 */
export default function FadeImg({ className = "", wrapClass = "", reserve = "", alt = "", ...rest }) {
  const [done, setDone] = useState(false);
  return (
    <span className={`relative block ${done ? "" : reserve} ${wrapClass}`}>
      {!done && <span aria-hidden className="absolute inset-0 animate-pulse bg-ink/10" />}
      <img
        ref={(el) => { if (el?.complete && el.naturalWidth > 0) setDone(true); }}
        alt={alt}
        onLoad={() => setDone(true)}
        onError={() => setDone(true)}
        className={`${className} transition-opacity duration-500 ${done ? "opacity-100" : "opacity-0"}`}
        {...rest}
      />
    </span>
  );
}
