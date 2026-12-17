# Email setup (Gmail SMTP through Supabase Auth)

The dashboard sends one kind of email: **"set your password"**. It is used when you add a person
(**Add and send invite**), by **Send password link** on the Team page, and by **Forgot password?** on the
sign-in page. Supabase sends it, so you only configure the sender in Supabase. No code or secret goes in this repo.

Supabase's built-in mailer is only a test tool (a few emails an hour, limited recipients), so use your own SMTP.

## 1. A Gmail app password
Use the IEDC Gmail account.
1. 2-Step Verification must be on for that Google account.
2. Open https://myaccount.google.com/apppasswords, create one (name it "IEDC website") and copy the 16 characters.
   It is a secret. Paste it only into Supabase, never into chat, email or the repo. You can revoke it on the same page.

## 2. Supabase: SMTP
Supabase project → **Authentication → Emails → SMTP Settings** (the menu names move around; look for "SMTP").
Turn on **Enable custom SMTP** and fill in:

| Field | Value |
|---|---|
| Sender email | the IEDC Gmail address |
| Sender name | `IEDC EMEA` |
| Host | `smtp.gmail.com` |
| Port | `465` (or `587`) |
| Username | the same Gmail address |
| Password | the 16-character app password |

Gmail allows about 500 emails a day, which is plenty. Later you can switch to Brevo or the college mail server
by changing only these fields.

## 3. Supabase: redirect address
**Authentication → URL Configuration**
- **Site URL**: `https://iedc.emeacollege.ac.in`
- **Redirect URLs**: add `https://iedc.emeacollege.ac.in/reset-password`

Without the redirect entry the link opens the home page instead of the set-password page.

## 4. Supabase: the email itself
**Authentication → Emails → Templates → Reset Password**
- **Subject**: `Set your IEDC EMEA password`
- **Message body**: paste the whole of `supabase/email-templates/reset-password.html`.

Invites reuse this template, so there is nothing else to edit.

## 5. Link lifetime
**Authentication → Providers → Email** (or "Sign In / Providers") → **Email OTP Expiration**: set it to `86400`
(24 hours). The default is 1 hour, which is short for someone who opens an invite the next day.

## 6. Test
1. On the sign-in page choose **Forgot password?**, enter your own email, and open the email.
2. The button should open `/reset-password`. Choose a password and you land on the dashboard.
3. Then try **Team → Add a person** with a second address of yours.

## Troubleshooting
- "The email could not be sent. Check the email (SMTP) settings": the SMTP fields or the app password are wrong.
  Supabase → Logs → Auth shows the exact error.
- "Too many emails were sent": Supabase limits how often the same address can be emailed. Wait a minute.
- "This link has expired or was already used": ask for a new one. Some company mail scanners open links before
  the person does, which uses the link up. If that happens, use **I'll set a password and share it** instead.
- The email is in spam: expected with a Gmail sender at first. Mark it "Not spam". For better delivery, move to
  Brevo with a college address and the DNS records Brevo gives you.
