import { useState } from "react";
import { Link } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import FormSelect from "@/components/site/FormSelect";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/lib/createClient";
import departments from "@/const/departmentList";
import { contact } from "@/const/site";
import { ideaStages } from "@/const/ideas";

const departmentOptions = [...departments.map((d) => d.value), "Other"];
const years = ["1st year", "2nd year", "3rd year", "4th year", "PG", "Alumni"];

const required = (label) => z.string().trim().min(1, `${label} is required`);

const schema = z.object({
  name: required("Name").max(120),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{8,15}$/, "Enter a valid phone number"),
  department: required("Department"),
  year: required("Year"),
  team: z.string().trim().max(500).optional(),
  title: required("Idea title").max(140),
  problem: required("The problem").min(30, "Describe the problem in a few sentences (30+ characters)").max(2000),
  solution: required("Your solution").min(30, "Describe your solution in a few sentences (30+ characters)").max(2000),
  stage: z.enum(ideaStages.map((s) => s.value), { errorMap: () => ({ message: "Pick a stage" }) }),
  consent: z.literal(true, { errorMap: () => ({ message: "Please confirm to continue" }) }),
  website: z.string().max(0).optional(), // honeypot
});

function Field({ id, label, hint, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-sm text-ink-mute">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-signal">{error.message}</p>}
    </div>
  );
}

function Step({ n, title, children }) {
  return (
    <fieldset className="grid gap-8 border-t border-ink pt-6 md:grid-cols-12">
      <legend className="sr-only">{title}</legend>
      <div className="md:col-span-4" aria-hidden>
        <p className="font-mono text-sm text-moss">{n}</p>
        <p className="mt-2 font-display text-3xl leading-tight">{title}</p>
      </div>
      <div className="space-y-8 md:col-span-8">{children}</div>
    </fieldset>
  );
}

export default function SubmitIdea() {
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { stage: "idea", department: "", year: "" } });

  const a11y = (name) => ({ "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `${name}-error` : undefined });

  const onSubmit = async (values) => {
    setServerError(null);
    const { name, email, phone, department, year, team, title, problem, solution, stage } = values;
    const idea = { name, email, phone, department, year, team: team || null, title, problem, solution, stage };
    const { error } = await supabase.from("ideas").insert([idea]);
    if (error) {
      console.error(error);
      setServerError("Your idea couldn’t be sent. Please try again in a moment.");
      return;
    }
    reset();
    setDone(true);
    window.scrollTo(0, 0);
  };

  if (done) {
    return (
      <section className="shell py-20 md:py-28" role="status">
        <p className="label text-moss">Received</p>
        <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[0.98] md:text-7xl">Your idea is with the team.</h1>
        <p className="mt-6 max-w-xl text-lg text-ink-soft">
          We read every submission. If it’s a fit, someone from IEDC EMEA will reach out on the email or phone you
          gave us, usually within two weeks.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/events" className="btn-moss">See upcoming events <ArrowRight size={15} aria-hidden /></Link>
          <button type="button" onClick={() => setDone(false)} className="btn-line">Submit another idea</button>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="shell grid gap-8 pb-12 pt-12 md:grid-cols-12 md:pb-16 md:pt-20">
        <div className="md:col-span-8">
          <p className="label">Idea box</p>
          <h1 className="mt-4 font-display text-5xl leading-[0.98] tracking-tight md:text-7xl">Submit an idea.</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            Half-formed is fine. Tell us the problem and how you’d solve it. We’ll help you test it, find a mentor,
            and point you to the right programme or grant.
          </p>
        </div>
        <ol className="space-y-3 self-end text-[15px] text-ink-soft md:col-span-4">
          <li><span className="font-mono text-moss">1.</span> You submit. Takes about 5 minutes.</li>
          <li><span className="font-mono text-moss">2.</span> The IEDC team reviews it.</li>
          <li><span className="font-mono text-moss">3.</span> We call you in to talk it through.</li>
        </ol>
      </section>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="shell space-y-16 pb-24">
        <Step n="01" title="About you">
          <div className="grid gap-8 sm:grid-cols-2">
            <Field id="name" label="Full name" error={errors.name}>
              <input id="name" className="field" autoComplete="name" {...register("name")} {...a11y("name")} />
            </Field>
            <Field id="email" label="Email" error={errors.email}>
              <input id="email" type="email" className="field" autoComplete="email" {...register("email")} {...a11y("email")} />
            </Field>
            <Field id="phone" label="Phone / WhatsApp" error={errors.phone}>
              <input id="phone" type="tel" className="field" autoComplete="tel" {...register("phone")} {...a11y("phone")} />
            </Field>
            <Field id="department" label="Department" error={errors.department}>
              <Controller
                name="department"
                control={control}
                render={({ field }) => (
                  <FormSelect
                    id="department"
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    options={departmentOptions}
                    placeholder="Choose your department"
                    invalid={Boolean(errors.department)}
                    describedBy={errors.department ? "department-error" : undefined}
                  />
                )}
              />
            </Field>
            <Field id="year" label="Year" error={errors.year}>
              <Controller
                name="year"
                control={control}
                render={({ field }) => (
                  <FormSelect
                    id="year"
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    options={years}
                    placeholder="Choose your year"
                    invalid={Boolean(errors.year)}
                    describedBy={errors.year ? "year-error" : undefined}
                  />
                )}
              />
            </Field>
            <Field id="team" label="Teammates (optional)" hint="Names and departments, if you’re working with others." error={errors.team}>
              <input id="team" className="field" {...register("team")} {...a11y("team")} />
            </Field>
          </div>
        </Step>

        <Step n="02" title="The idea">
          <Field id="title" label="Give it a working title" error={errors.title}>
            <input id="title" className="field text-xl" placeholder="e.g. Campus lost & found app" {...register("title")} {...a11y("title")} />
          </Field>
          <Field id="problem" label="What problem does it solve, and for whom?" error={errors.problem}>
            <textarea id="problem" rows={4} className="field resize-y" {...register("problem")} {...a11y("problem")} />
          </Field>
          <Field id="solution" label="How would you solve it?" hint="What would you build? What makes it different?" error={errors.solution}>
            <textarea id="solution" rows={4} className="field resize-y" {...register("solution")} {...a11y("solution")} />
          </Field>
          <div role="radiogroup" aria-labelledby="stage-label">
            <p id="stage-label" className="field-label">Where are you now?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ideaStages.map((s) => (
                <label key={s.value} className="cursor-pointer">
                  <input type="radio" value={s.value} className="peer sr-only" {...register("stage")} />
                  <span className="inline-block rounded-full border border-ink/25 px-4 py-2 text-sm transition-colors peer-checked:border-moss peer-checked:bg-moss peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-moss">
                    {s.label}
                  </span>
                </label>
              ))}
            </div>
            {errors.stage && <p className="mt-1.5 text-sm text-signal">{errors.stage.message}</p>}
          </div>
        </Step>

        <div className="grid gap-6 border-t border-ink pt-6 md:grid-cols-12">
          <div className="space-y-5 md:col-span-8 md:col-start-5">
            <label className="flex items-start gap-3 text-[15px] text-ink-soft">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-moss" {...register("consent")} {...a11y("consent")} />
              <span>I’m a student or alumnus of EMEA College, and IEDC EMEA may contact me about this idea. It stays private to the IEDC team.</span>
            </label>
            {errors.consent && <p id="consent-error" className="text-sm text-signal">{errors.consent.message}</p>}

            <div className="hidden" aria-hidden>
              <label htmlFor="website">Website</label>
              <input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
            </div>

            {serverError && (
              <p role="alert" className="border-l-2 border-signal pl-3 text-signal">
                {serverError} Or email <a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a>.
              </p>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-moss px-7 py-3 text-base">
              {isSubmitting ? "Sending…" : "Send my idea"} <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
