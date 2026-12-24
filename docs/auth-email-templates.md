# Sign-in email (Supabase Auth)

Supabase sends the sign-in link. To brand it, edit it in the Supabase dashboard:
**Authentication → Emails → Templates**. On the free plan the templates stay locked until you set up
custom SMTP (see "Sender name and address" below), so do that first.

Use the HTML in `docs/auth-email-magic-link.html` for **Magic Link** (this is the one customers get when
they sign in or sign up). Set the subject to:

    Your Kumbida sign-in link

A brand-new customer gets **Confirm signup** instead of Magic Link, so paste
`docs/auth-email-confirm-signup.html` into that template too (subject: `Welcome to Kumbida — confirm your email`). Keep `{{ .ConfirmationURL }}`
exactly as written: Supabase fills in the real link.

## Sender name and address

Supabase's built-in mailer sends from `noreply@mail.app.supabase.io` and is limited to a handful of emails
per hour, so it is only meant for testing. For real customers use your own SMTP:

1. Create an account at an email service (Resend, Brevo or Postmark all work; Resend is the simplest).
2. Add `kumbidainvitations.com` there and add the DNS records it shows (SPF, DKIM) in Cloudflare → DNS.
   Set them to **DNS only** (grey cloud).
3. Supabase → **Authentication → Emails → SMTP Settings** → turn on *Custom SMTP* and fill in:
   - Sender email: `hello@kumbidainvitations.com`
   - Sender name: `Kumbida`
   - Host, port, username and password from the email service.
4. To read replies sent to `hello@`, turn on Cloudflare **Email Routing** and forward it to your Gmail.

The logo in the template is `public/brand/kumbida-email.png`, served from
`https://kumbidainvitations.com/brand/kumbida-email.png` once the site is deployed.
