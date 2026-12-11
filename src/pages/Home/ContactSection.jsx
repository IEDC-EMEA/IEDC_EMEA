import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/createClient";
import { SectionHead } from "@/components/site/Layout";
import { contact } from "@/const/site";

const empty = { email: "", message: "", website: "" };

export default function ContactSection() {
  const [form, setForm] = useState(empty);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    // Honeypot: real people never fill the hidden "website" field.
    if (form.website) return setSent(true);

    const email = form.email.trim();
    const message = form.message.trim();
    if (!email || !message) return toast.error("Add your contact details and a message.");
    if (message.length > 2000) return toast.error("Please keep the message under 2000 characters.");

    setSending(true);
    const { error } = await supabase.from("contacts").insert([{ email, message, created_at: new Date().toISOString() }]);
    setSending(false);

    if (error) {
      console.error(error);
      return toast.error("Message not sent. Please try again or email us directly.");
    }
    setForm(empty);
    setSent(true);
  };

  return (
    <section id="contact" className="scroll-mt-24 bg-moss text-paper">
      <div className="shell py-20 md:py-28">
        <SectionHead index="07" kicker="Contact" tone="dark" />
        <div className="mt-10 grid gap-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-4xl leading-[1.05] md:text-5xl">Questions, collaborations, sponsorships: write to us.</p>
            <dl className="mt-10 space-y-5 text-[15px]">
              <div>
                <dt className="label text-paper/60">Email</dt>
                <dd className="mt-1"><a href={`mailto:${contact.email}`} className="underline decoration-paper/40 underline-offset-4 hover:decoration-paper">{contact.email}</a></dd>
              </div>
              <div>
                <dt className="label text-paper/60">Phone</dt>
                <dd className="mt-1"><a href={contact.phoneHref} className="underline decoration-paper/40 underline-offset-4 hover:decoration-paper">{contact.phone}</a></dd>
              </div>
              <div>
                <dt className="label text-paper/60">Find us</dt>
                <dd className="mt-1">{contact.address.map((l) => <span key={l} className="block">{l}</span>)}</dd>
              </div>
            </dl>
          </div>

          <div className="md:col-span-6 md:col-start-7">
            {sent ? (
              <div className="border border-paper/30 p-8" role="status">
                <p className="font-display text-3xl">Thanks, message received.</p>
                <p className="mt-2 text-paper/75">Someone from the team will get back to you.</p>
                <button type="button" onClick={() => setSent(false)} className="btn mt-6 border border-paper/40 hover:border-paper">
                  Send another
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-8 [&_.field]:border-paper/35 [&_.field]:text-paper [&_.field]:placeholder:text-paper/45 [&_.field:focus]:border-paper [&_.field-label]:text-paper/70" noValidate>
                <div>
                  <label htmlFor="c-email" className="field-label">Email or phone</label>
                  <input id="c-email" name="email" value={form.email} onChange={update} className="field" placeholder="So we can reply" autoComplete="email" required disabled={sending} />
                </div>
                <div>
                  <label htmlFor="c-message" className="field-label">Message</label>
                  <textarea id="c-message" name="message" value={form.message} onChange={update} rows={4} maxLength={2000} className="field resize-none" placeholder="What’s on your mind?" required disabled={sending} />
                </div>
                <div className="hidden" aria-hidden>
                  <label htmlFor="c-website">Website</label>
                  <input id="c-website" name="website" value={form.website} onChange={update} tabIndex={-1} autoComplete="off" />
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <button type="submit" disabled={sending} className="btn bg-paper text-ink hover:bg-moss-tint">
                    {sending ? "Sending…" : "Send message"} <ArrowRight size={15} aria-hidden />
                  </button>
                  <p className="text-sm text-paper/70">
                    Got a startup idea? <Link to="/submit-idea" className="underline underline-offset-4">Use the idea form</Link>.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
