// Receives PayMongo webhooks and records paid checkouts.
// Deploy with JWT verification off (PayMongo can't send a Supabase token):
//   supabase functions deploy paymongo-webhook --no-verify-jwt
//
// Secrets:
//   PAYMONGO_WEBHOOK_SECRET   whsk_... (shown when you create the webhook)
//   PAYMONGO_SECRET_KEY       optional here: when it starts with sk_live, TEST-mode events are refused,
//                             so play-money payments can never mark a real order paid
//   RESEND_API_KEY            for the receipt email (see _shared/receipt.ts)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { sendReceiptsForOrder } from '../_shared/receipt.ts';

const enc = new TextEncoder();

async function hmacHex(secret: string, msg: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = Deno.env.get('PAYMONGO_WEBHOOK_SECRET');
  if (!secret) return new Response('Not configured', { status: 503 });

  const raw = await req.text();
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response('Bad JSON', { status: 400 });
  }

  // Paymongo-Signature: t=<timestamp>,te=<test signature>,li=<live signature>
  const parts = Object.fromEntries(
    (req.headers.get('Paymongo-Signature') ?? '').split(',').map((kv) => kv.split('=') as [string, string]),
  );
  const live = event?.data?.attributes?.livemode === true;
  const given = live ? parts.li : parts.te;
  if (!parts.t || !given || !safeEqual(await hmacHex(secret, `${parts.t}.${raw}`), given)) {
    return new Response('Invalid signature', { status: 401 });
  }
  // a live account only accepts live money
  if ((Deno.env.get('PAYMONGO_SECRET_KEY') ?? '').startsWith('sk_live') && !live) return new Response('test event ignored', { status: 200 });
  // Ignore replays older than 10 minutes.
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 600) return new Response('Stale', { status: 400 });

  const type = event.data.attributes.type;
  if (type !== 'checkout_session.payment.paid') return new Response('ignored', { status: 200 });

  const session = event.data.attributes.data;
  const orderId = session?.attributes?.metadata?.order_id;
  const payment = session?.attributes?.payments?.[0];
  if (!orderId || !payment) return new Response('ignored: no order', { status: 200 });
  // only a payment PayMongo marks as paid, in pesos, counts
  if (payment.attributes?.status !== 'paid' || (payment.attributes?.currency ?? 'PHP') !== 'PHP') return new Response('ignored: not a paid PHP payment', { status: 200 });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { data, error } = await db.rpc('record_paymongo_payment', {
    p_order_id: orderId,
    p_payment_id: payment.id,
    p_amount: Number(payment.attributes.amount) / 100,
    p_method: session.attributes.payment_method_used ?? payment.attributes.source?.type ?? null,
    p_reference: session.attributes.reference_number ?? null,
  });
  if (error) {
    console.error('record_paymongo_payment failed', error);
    return new Response('error', { status: 500 }); // PayMongo will retry
  }
  // email the customer their receipt; a mail problem must never make PayMongo retry the payment
  if (data === 'paid') {
    try {
      await sendReceiptsForOrder(db, orderId);
    } catch (e) {
      console.error('receipt email failed', e);
    }
  }
  return new Response(String(data), { status: 200 });
});
