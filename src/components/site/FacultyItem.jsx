/** One faculty member: portrait (colour on hover), role, name and department. Used on Home and Team. */
export default function FacultyItem({ f }) {
  return (
    <li className="group flex gap-5">
      <img src={f.image} alt={f.name} draggable={false} className="h-36 w-28 shrink-0 rounded-xl object-cover grayscale transition duration-500 group-hover:grayscale-0" />
      <div className="flex flex-col justify-end">
        <p className="label text-moss">{f.role}</p>
        <p className="mt-1 font-display text-2xl leading-tight">{f.name}</p>
        {f.dept && <p className="mt-1 text-sm text-ink-soft">{f.dept}</p>}
      </div>
    </li>
  );
}
