// Builds and emails a payment receipt. Shared by `send-receipt` (team actions) and
// `paymongo-webhook` (online payments).
//
// Secrets (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY   from resend.com (the same account used for sign-in emails)
//   SITE_URL         https://kumbidainvitations.com
//   RECEIPT_FROM     optional, default "Kumbida <hello@kumbidainvitations.com>"
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const peso = (n: number) => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Manila' });

const METHOD: Record<string, string> = { gcash: 'GCash', maya: 'Maya', bank_transfer: 'Bank transfer', online: 'Online payment', other: 'Other' };

interface Addon { name: string; price: number }

/** Email a receipt for every verified payment of this order that hasn't had one. Returns how many were sent. */
export async function sendReceiptsForOrder(db: SupabaseClient, orderId: string): Promise<number> {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) throw new Error('RESEND_API_KEY is not set');
  const site = (Deno.env.get('SITE_URL') ?? 'https://kumbidainvitations.com').replace(/\/$/, '');
  const from = Deno.env.get('RECEIPT_FROM') ?? 'Kumbida <hello@kumbidainvitations.com>';

  const { data: order } = await db.from('orders').select('*').eq('id', orderId).single();
  if (!order) throw new Error('Order not found');
  const { data: customer } = await db.from('profiles').select('email, full_name').eq('id', order.customer_id).single();
  if (!customer?.email) throw new Error('The customer has no email address');

  const { data: payments } = await db.from('payments').select('*').eq('order_id', orderId).eq('status', 'verified').order('created_at');
  let sent = 0;

  for (const p of payments ?? []) {
    if (p.receipt_sent_at) continue;
    // claim it first, so two overlapping calls can't both send
    const { data: claimed } = await db.from('payments').update({ receipt_sent_at: new Date().toISOString() }).eq('id', p.id).is('receipt_sent_at', null).select('id');
    if (!claimed?.length) continue;

    // balance after this payment (payments up to and including it)
    const upTo = (payments ?? []).filter((x) => x.created_at <= p.created_at).reduce((s, x) => s + Number(x.amount), 0);
    const balance = Math.max(0, Number(order.total) - upTo);
    const no = `R-${order.order_no}-${String(p.id).slice(0, 4).toUpperCase()}`;
    const addons: Addon[] = Array.isArray(order.addons) ? order.addons : [];
    const method = p.provider_method ? `${METHOD[p.method] ?? p.method} · ${String(p.provider_method).toUpperCase()}` : (METHOD[p.method] ?? p.method);
    const name = customer.full_name?.trim() || 'there';
    const link = `${site}/dashboard/orders/${order.id}`;

    const rows: [string, string][] = [
      [`${order.template_name} · ${order.package_name}`, peso(order.package_price)],
      ...addons.map((a): [string, string] => [a.name, peso(a.price)]),
    ];
    if (Number(order.discount) > 0) rows.push([`Discount${order.coupon_code ? ` (${order.coupon_code})` : ''}`, '− ' + peso(order.discount)]);

    const line = (l: string, r: string, strong = false) =>
      `<tr><td style="padding:7px 0;font:${strong ? '600 ' : ''}16px Georgia,serif;color:#414638;">${esc(l)}</td><td align="right" style="padding:7px 0;font:${strong ? '600 ' : ''}16px Georgia,serif;color:#414638;white-space:nowrap;">${esc(r)}</td></tr>`;
    const meta = (l: string, r: string) =>
      `<tr><td style="padding:3px 0;font:13px Arial,sans-serif;color:#8a8c80;">${esc(l)}</td><td align="right" style="padding:3px 0;font:13px Arial,sans-serif;color:#414638;">${esc(r)}</td></tr>`;

    const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f3ede2;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3ede2;padding:32px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:#faf7f0;border:1px solid #e6dcc4;border-radius:6px;">
<tr><td align="center" style="padding:30px 32px 0;"><img src="${site}/brand/kumbida-email.png" width="230" alt="Kumbida" style="display:block;border:0;height:auto;max-width:100%;font:30px Georgia,serif;color:#414638;"/></td></tr>
<tr><td align="center" style="padding:18px 36px 0;font-family:Georgia,serif;color:#414638;">
<p style="margin:0;font:12px Arial,sans-serif;letter-spacing:3px;text-transform:uppercase;color:#a8853f;">Payment receipt</p>
<h1 style="margin:8px 0 0;font-size:26px;font-weight:normal;">Thank you, ${esc(name)}</h1>
<p style="margin:10px 0 0;font-size:16px;line-height:1.6;color:#5a5d50;">We’ve received your payment of <b>${esc(peso(p.amount))}</b>. Keep this email as your receipt.</p></td></tr>
<tr><td style="padding:22px 36px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">
${meta('Receipt no.', no)}${meta('Order no.', order.order_no)}${meta('Date', day(p.verified_at ?? p.created_at))}${meta('Paid via', method)}${p.reference_no ? meta('Reference', p.reference_no) : ''}
</table></td></tr>
<tr><td style="padding:16px 36px 0;"><div style="height:1px;background:#e6dcc4;"></div></td></tr>
<tr><td style="padding:10px 36px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">
${rows.map(([l, r]) => line(l, r)).join('')}
<tr><td colspan="2"><div style="height:1px;background:#e6dcc4;margin:6px 0;"></div></td></tr>
${line('Order total', peso(order.total))}${line('This payment', peso(p.amount), true)}${line(balance > 0 ? 'Balance remaining' : 'Status', balance > 0 ? peso(balance) : 'Paid in full')}
</table></td></tr>
<tr><td align="center" style="padding:26px 36px 8px;"><a href="${link}" style="display:inline-block;background:#414638;color:#faf7f0;text-decoration:none;font:13px Arial,sans-serif;letter-spacing:2.5px;text-transform:uppercase;padding:15px 30px;border-radius:4px;">View my order</a></td></tr>
<tr><td align="center" style="padding:14px 36px 32px;font:12px/1.7 Arial,sans-serif;color:#8a8c80;">Questions? Just reply to this email.<br/>Kumbida · Digital wedding &amp; debut invitations · Philippines</td></tr>
</table></td></tr></table></body></html>`;

    const text = [
      `Kumbida — payment receipt`, ``, `Thank you, ${name}. We received your payment of ${peso(p.amount)}.`, ``,
      `Receipt no.: ${no}`, `Order no.: ${order.order_no}`, `Date: ${day(p.verified_at ?? p.created_at)}`, `Paid via: ${method}`,
      ...(p.reference_no ? [`Reference: ${p.reference_no}`] : []), ``,
      ...rows.map(([l, r]) => `${l}: ${r}`), `Order total: ${peso(order.total)}`, `This payment: ${peso(p.amount)}`,
      balance > 0 ? `Balance remaining: ${peso(balance)}` : `Status: Paid in full`, ``, `View your order: ${link}`,
    ].join('\n');

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [customer.email], reply_to: from.match(/<(.+)>/)?.[1] ?? from, subject: `Your Kumbida receipt · ${order.order_no}`, html, text }),
    });
    if (!res.ok) {
      // let a later attempt retry this one
      await db.from('payments').update({ receipt_sent_at: null }).eq('id', p.id);
      throw new Error(`Email failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
    }
    sent++;
  }
  return sent;
}
