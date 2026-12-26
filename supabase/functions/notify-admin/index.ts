// Emails the admin when a new row lands in public.admin_alerts (a new order, a payment to verify,
// a customer message or a contact-form message).
//
// It is called by a Supabase Database Webhook, not by the browser:
//   Dashboard → Database → Webhooks → Create: table admin_alerts, event Insert,
//   type "Supabase Edge Functions" → notify-admin, and add the HTTP header
//   x-webhook-secret: <the same value as NOTIFY_SECRET below>
//
// Deploy:  npx supabase functions deploy notify-admin --no-verify-jwt
// Secrets: RESEND_API_KEY (already set for receipts), NOTIFY_SECRET (any long random string),
//          SITE_URL, ADMIN_PATH (the admin's address, e.g. /admin), and optionally
//          NOTIFY_EMAIL (default: the admin account's email) and NOTIFY_FROM.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });

// compare without leaking where the strings differ
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  const secret = Deno.env.get('NOTIFY_SECRET') ?? '';
  if (!secret || !same(req.headers.get('x-webhook-secret') ?? '', secret)) return json({ error: 'Not allowed' }, 401);

  const payload = await req.json().catch(() => null);
  const a = payload?.record;
  if (payload?.type !== 'INSERT' || !a?.title) return json({ ok: true, skipped: true });

  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) return json({ error: 'RESEND_API_KEY is not set' }, 500);
  const site = (Deno.env.get('SITE_URL') ?? 'https://kumbidainvitations.com').replace(/\/$/, '');
  const admin = (Deno.env.get('ADMIN_PATH') ?? '/admin').replace(/\/$/, '');
  const from = Deno.env.get('NOTIFY_FROM') ?? 'Kumbida <hello@kumbidainvitations.com>';

  let to = Deno.env.get('NOTIFY_EMAIL');
  if (!to) {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data } = await db.from('profiles').select('email').eq('role', 'admin').limit(1).maybeSingle();
    to = data?.email ?? undefined;
  }
  if (!to) return json({ error: 'No admin email to send to' }, 500);

  const link = `${site}${admin}/${a.link ?? 'alerts'}`;
  const html = `<div style="font-family:Georgia,serif;color:#3a3d33;max-width:480px">
    <p style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#8a7440;margin:0 0 6px">Kumbida</p>
    <h2 style="font-weight:500;margin:0 0 8px">${esc(a.title)}</h2>
    <p style="margin:0 0 18px;font-style:italic">${esc(a.body)}</p>
    <a href="${esc(link)}" style="background:#414638;color:#fff;text-decoration:none;padding:10px 18px;border-radius:999px;font-size:14px">Open in admin</a></div>`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject: a.title, html, text: `${a.title}\n${a.body ?? ''}\n\n${link}` }),
  });
  if (!res.ok) return json({ error: `Email failed (${res.status})` }, 502);
  return json({ ok: true });
});
