// Starts a PayMongo checkout for one of the signed-in customer's orders and
// returns the hosted checkout URL. Nothing is stored here: the payment is only
// recorded once PayMongo confirms it through the `paymongo-webhook` function.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   PAYMONGO_SECRET_KEY   sk_test_... or sk_live_...
//   SITE_URL              https://your-domain (where customers return to)
//   PAYMONGO_METHODS      optional, comma list; default gcash,paymaya,qrph,card
import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

  const key = Deno.env.get('PAYMONGO_SECRET_KEY');
  const site = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '');
  if (!key || !site) return reply({ error: 'Online payment is not set up yet.' }, 503);

  // Act as the caller so row-level security decides which orders they can see.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: auth } = await db.auth.getUser();
  if (!auth?.user) return reply({ error: 'Please sign in again.' }, 401);

  const { order_id } = await req.json().catch(() => ({}));
  if (typeof order_id !== 'string') return reply({ error: 'Missing order.' }, 400);

  const { data: order } = await db
    .from('orders')
    .select('id, order_no, total, status, customer_id')
    .eq('id', order_id)
    .eq('customer_id', auth.user.id)
    .maybeSingle();
  if (!order) return reply({ error: 'Order not found.' }, 404);
  if (!['pending_payment', 'payment_review'].includes(order.status)) return reply({ error: 'This order is not awaiting payment.' }, 409);

  const { data: settings } = await db.from('settings').select('value').eq('key', 'payment').maybeSingle();
  if (!settings?.value?.online) return reply({ error: 'Online payment is turned off.' }, 403);

  // already received: verified payments plus confirmed online part-payments
  const { data: paid } = await db
    .from('payments')
    .select('amount')
    .eq('order_id', order.id)
    .or('status.eq.verified,and(provider.eq.paymongo,status.eq.pending)');
  const due = Number(order.total) - (paid ?? []).reduce((s, p) => s + Number(p.amount), 0);
  const centavos = Math.round(due * 100);
  if (centavos < 2000) return reply({ error: 'Nothing left to pay on this order.' }, 409); // PayMongo minimum is ₱20

  const methods = (Deno.env.get('PAYMONGO_METHODS') ?? 'gcash,paymaya,qrph,card')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const back = `${site}/dashboard/orders/${order.id}`;

  const res = await fetch('https://api.paymongo.com/v1/checkout_sessions', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(key + ':'), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      data: {
        attributes: {
          line_items: [{ name: `Kumbida invitation · ${order.order_no}`, amount: centavos, currency: 'PHP', quantity: 1 }],
          payment_method_types: methods,
          description: `Order ${order.order_no}`,
          reference_number: order.order_no,
          billing: auth.user.email ? { email: auth.user.email } : undefined,
          send_email_receipt: true,
          show_description: true,
          show_line_items: true,
          success_url: `${back}?paid=1`,
          cancel_url: back,
          metadata: { order_id: order.id },
        },
      },
    }),
  });
  const out = await res.json().catch(() => null);
  if (!res.ok) {
    console.error('PayMongo error', res.status, JSON.stringify(out));
    return reply({ error: out?.errors?.[0]?.detail ?? 'Could not start the payment. Please try again.' }, 502);
  }
  return reply({ url: out.data.attributes.checkout_url });
});
