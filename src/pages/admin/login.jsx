import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/lib/createClient";
import { useAuth, isAdmin } from "@/lib/useAuth";
import logo from "@/assets/logo/wordmark.webp";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

function messageFor(error) {
  const m = error?.message || "";
  if (m.includes("Invalid login credentials")) return "Email or password is incorrect.";
  if (m.includes("Email not confirmed")) return "Confirm your email address before signing in.";
  if (/too many|rate limit/i.test(m)) return "Too many attempts. Wait a minute and try again.";
  return "Couldn’t sign in. Check your connection and try again.";
}

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, loading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(params.get("denied") ? "This account doesn’t have admin access." : null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  // Already signed in as admin: go straight to the dashboard.
  if (!loading && isAdmin(user)) return <Navigate to="/dashboard" replace />;

  const onSubmit = async ({ email, password }) => {
    setError(null);
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) return setError(messageFor(authError));
    if (!isAdmin(data.user)) {
      await supabase.auth.signOut();
      return setError("This account doesn’t have admin access.");
    }
    navigate("/dashboard", { replace: true });
  };

  return (
    <div className="grid min-h-screen bg-paper text-ink lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between bg-moss-deep p-12 text-paper lg:flex">
        <Link to="/" className="label inline-flex items-center gap-2 text-paper/60 hover:text-paper">
          <ArrowLeft size={14} aria-hidden /> Back to site
        </Link>
        <div>
          <p className="label text-paper/50">IEDC EMEA · Admin</p>
          <p className="mt-5 max-w-md font-display text-6xl font-bold leading-[0.95]">
            Keep the board <span className="text-sun">up to date.</span>
          </p>
          <p className="mt-6 max-w-sm text-paper/65">
            Publish events and programmes, review submitted ideas, and keep the team, reports and accounts current.
          </p>
        </div>
        <p className="text-sm text-paper/40">EMEA College of Arts and Science, Kondotty</p>
      </aside>

      <main className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" aria-label="IEDC EMEA home">
            <img src={logo} alt="IEDC EMEA" className="h-9 w-auto" />
          </Link>
          <h1 className="mt-10 font-display text-4xl">Sign in</h1>
          <p className="mt-2 text-ink-soft">Admin access for the IEDC EMEA team.</p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-10 space-y-7">
            <div>
              <label htmlFor="email" className="field-label">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className="field"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
                disabled={isSubmitting}
                {...register("email")}
              />
              {errors.email && <p id="email-error" className="mt-1.5 text-sm text-signal">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="field pr-10"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  disabled={isSubmitting}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-ink-mute hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p id="password-error" className="mt-1.5 text-sm text-signal">{errors.password.message}</p>}
            </div>

            {error && (
              <p role="alert" className="border-l-2 border-signal pl-3 text-sm text-signal">{error}</p>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-moss w-full py-3 text-base">
              {isSubmitting ? "Signing in…" : "Sign in"} <ArrowRight size={16} aria-hidden />
            </button>
          </form>

          <p className="mt-8 text-sm text-ink-mute">
            Forgot your password? Ask the IEDC site administrator to reset it.
          </p>
          <Link to="/" className="label mt-10 inline-flex items-center gap-2 hover:text-ink lg:hidden">
            <ArrowLeft size={14} aria-hidden /> Back to site
          </Link>
        </div>
      </main>
    </div>
  );
}
