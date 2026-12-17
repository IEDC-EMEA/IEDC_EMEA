import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/createClient";
import { useAuth } from "@/lib/useAuth";
import logo from "@/assets/logo/wordmark.webp";

// The link in the email comes back here signed in (a "recovery" session). Errors such as an expired link
// arrive in the URL hash: #error=access_denied&error_code=otp_expired.
const linkFailed = () => /error_code=|error=/.test(window.location.hash);

/** Where the email link lands: choose a new password. */
export default function ResetPassword() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [waited, setWaited] = useState(false);

  // The session from the link is read asynchronously; give it a moment before saying the link is invalid.
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 1500);
    return () => clearTimeout(t);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) return setError("Use at least 8 characters.");
    if (pw !== again) return setError("The two passwords don’t match.");
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (err) return setError(/same|different/i.test(err.message) ? "Choose a password you haven’t used before." : err.message);
    toast.success("Password saved. You’re signed in.");
    navigate("/dashboard", { replace: true });
  };

  const ready = !loading && user;
  const invalid = linkFailed() || (!loading && !user && waited);

  return (
    <main className="flex min-h-screen flex-col justify-center bg-paper px-6 py-12 text-ink">
      <div className="mx-auto w-full max-w-sm">
        <Link to="/" aria-label="IEDC EMEA home"><img src={logo} alt="IEDC EMEA" className="h-9 w-auto" /></Link>
        <h1 className="mt-10 font-display text-4xl">Set your password</h1>

        {invalid ? (
          <>
            <p role="alert" className="mt-4 border-l-2 border-signal pl-3 text-sm text-signal">
              This link has expired or was already used. Links work once, and for a limited time.
            </p>
            <p className="mt-4 text-ink-soft">Ask for a new one with “Forgot password?” on the sign-in page.</p>
            <Link to="/signin" className="btn-moss mt-8 inline-flex">Back to sign in</Link>
          </>
        ) : !ready ? (
          <p className="mt-4 text-ink-soft" role="status">Checking your link…</p>
        ) : (
          <>
            <p className="mt-2 text-ink-soft">Signing in as {user.email}. Choose a password you’ll use from now on.</p>
            <form onSubmit={submit} noValidate className="mt-8 space-y-6">
              <div>
                <label htmlFor="rp-new" className="field-label">New password</label>
                <div className="relative">
                  <input id="rp-new" type={show ? "text" : "password"} autoComplete="new-password" className="field pr-10" value={pw} onChange={(e) => setPw(e.target.value)} disabled={busy} />
                  <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-ink-mute hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="rp-again" className="field-label">Type it again</label>
                <input id="rp-again" type={show ? "text" : "password"} autoComplete="new-password" className="field" value={again} onChange={(e) => setAgain(e.target.value)} disabled={busy} />
              </div>
              {error && <p role="alert" className="border-l-2 border-signal pl-3 text-sm text-signal">{error}</p>}
              <button type="submit" disabled={busy} className="btn-moss w-full py-3 text-base">{busy ? "Saving…" : "Save password"}</button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
