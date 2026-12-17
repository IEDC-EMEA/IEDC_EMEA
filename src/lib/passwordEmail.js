import { supabase } from "@/lib/createClient";

/**
 * Emails a link to set a new password: used for "Forgot password", for invites to new team members and for
 * "Send password link" on the Team page. The link opens /reset-password. Sent through Supabase Auth, so the
 * sender and the look of the email are set in Supabase (see supabase/EMAIL_SETUP.md).
 * Returns { error: string | null }. Unknown emails are not reported, so nobody can probe who has an account.
 */
export async function sendPasswordEmail(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (!error) return { error: null };
  const m = error.message || "";
  if (/rate limit|too many|seconds/i.test(m)) return { error: "Too many emails were sent. Wait a minute and try again." };
  if (/sending|smtp|mail/i.test(m)) return { error: "The email could not be sent. Check the email (SMTP) settings in Supabase." };
  return { error: m || "The email could not be sent." };
}
