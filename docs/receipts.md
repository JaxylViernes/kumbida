# Emailed receipts

When a payment is confirmed, the customer is emailed a receipt (receipt no., order no., date, method,
reference, items, order total, this payment, balance remaining) from `hello@kumbidainvitations.com`.

It happens in three cases:
- the team **verifies** a payment on an order (Admin → order → Payments),
- the team **records** a payment received outside the site,
- an **online (PayMongo)** payment is confirmed by the webhook.

Rejected and still-pending payments get no receipt. Each payment is emailed once.

## Setup (once)
1. Run `supabase/migrations/20261227000000_receipts.sql` in the SQL Editor. Payments verified before this
   are marked as already sent, so old orders aren't emailed.
2. Resend must be set up with your domain (the same account used for sign-in emails).
3. Supabase → Edge Functions → Secrets: add `RESEND_API_KEY` (a Resend API key). `SITE_URL` is already set
   for PayMongo. Optional: `RECEIPT_FROM` (default `Kumbida <hello@kumbidainvitations.com>`).
4. Deploy the functions:
   ```sh
   npx supabase functions deploy send-receipt
   npx supabase functions deploy paymongo-webhook --no-verify-jwt
   ```

If a receipt can't be sent, the payment is still saved; the admin screen shows a message and nothing is
marked as sent. The unsent receipt goes out with the next payment confirmed on that order. (There is no
"resend" button yet.)
