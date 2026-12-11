import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <section className="shell flex min-h-[60vh] flex-col justify-center py-20">
      <p className="label">Error 404</p>
      <h1 className="mt-4 max-w-3xl font-display text-6xl font-bold leading-[0.95] md:text-8xl">
        This page didn’t <span className="mark">make it</span> past the prototype.
      </h1>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link to="/" className="btn-moss">
          <ArrowLeft size={15} aria-hidden /> Back home
        </Link>
        <Link to="/events" className="btn-line">See events</Link>
      </div>
    </section>
  );
}
