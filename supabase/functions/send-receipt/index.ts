// Emails receipts for an order's verified payments. Called by the admin screens right
// after the team verifies or records a payment. Team members only.
//
// Deploy:  npx supabase functions deploy send-receipt
// Secrets: RESEND_API_KEY, SITE_URL (and optionally RECEIPT_FROM) — see _shared/receipt.ts
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { sendReceiptsForOrder } from '../_shared/receipt.ts';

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

  // who is calling? only signed-in team members may send receipts
  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: staff } = await asCaller.rpc('is_staff');
  if (staff !== true) return reply({ error: 'Team only.' }, 403);

  const { order_id } = await req.json().catch(() => ({}));
  if (typeof order_id !== 'string') return reply({ error: 'order_id is required' }, 400);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  try {
    return reply({ sent: await sendReceiptsForOrder(db, order_id) });
  } catch (e) {
    console.error('send-receipt', e);
    return reply({ error: String((e as Error).message ?? e) }, 500);
  }
});
