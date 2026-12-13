# PayMongo setup

Online payments (GCash, Maya, QR Ph, cards) through PayMongo's hosted checkout.
Manual payments keep working alongside it.

How it works: the customer clicks **Pay online**, the `paymongo-checkout` function
creates a PayMongo checkout and sends them there, and when they pay, PayMongo calls
the `paymongo-webhook` function, which marks the order **paid**. No receipt to check.

Keys never go in this repo or the `.env` files — only in Supabase secrets.

## 1. PayMongo account
1. Sign up at https://dashboard.paymongo.com. Test mode works right away.
2. Developers → API keys: you'll use the **secret key** (`sk_test_...`).
3. For real money, activate the account (DTI/SEC papers, valid ID, payout bank account),
   then use the live key (`sk_live_...`).

## 2. Database
Run `supabase/migrations/20261214000000_paymongo.sql` in the Supabase SQL editor
(after the earlier migrations).

## 3. Deploy the functions
From the project folder (find the project ref in Supabase → Project Settings):

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy paymongo-checkout
npx supabase functions deploy paymongo-webhook --no-verify-jwt
```

## 4. Create the webhook
PayMongo dashboard → Developers → Webhooks → add:

- URL: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/paymongo-webhook`
- Event: `checkout_session.payment.paid`

If the dashboard doesn't offer webhooks, create it with the API instead:

```sh
curl https://api.paymongo.com/v1/webhooks -u "sk_test_YOUR_KEY:" \
  -H "Content-Type: application/json" \
  -d '{"data":{"attributes":{"url":"https://YOUR_PROJECT_REF.supabase.co/functions/v1/paymongo-webhook","events":["checkout_session.payment.paid"]}}}'
```

Copy the webhook's **secret key** (`whsk_...`).

## 5. Secrets
```sh
npx supabase secrets set PAYMONGO_SECRET_KEY=sk_test_... PAYMONGO_WEBHOOK_SECRET=whsk_... SITE_URL=https://your-site
```

Optional: `PAYMONGO_METHODS=gcash,paymaya,qrph,card` (the default). Add `grab_pay`,
`shopee_pay`, `dob` (online banking) or `billease` once PayMongo enables them on your account —
a method that isn't enabled makes checkout fail.

## 6. Turn it on
Admin → Settings → **Online payment (PayMongo)** → tick, Save.

## 7. Test (test mode)
Place an order, click **Pay online**:
- GCash / Maya: the test page lets you choose *Authorize* or *Fail*.
- Card: `4343 4343 4343 4345`, any future expiry, any CVC.

Within a few seconds the order page should switch to **Paid**, the payment shows
"via Online · GCash", and the timeline says "Paid online via PayMongo".
If it doesn't: Supabase → Edge Functions → paymongo-webhook → Logs.

## 8. Go live
Once PayMongo activates your account: create a **live** webhook (same URL and event),
then update both secrets with the live values:

```sh
npx supabase secrets set PAYMONGO_SECRET_KEY=sk_live_... PAYMONGO_WEBHOOK_SECRET=whsk_...
```
