-- Kumbida · emailed receipts.
--
-- A receipt is emailed for each verified payment (by the send-receipt function and the
-- PayMongo webhook). This column remembers which payments were already sent,
-- so a receipt never goes out twice. Safe to run twice.

alter table public.payments add column if not exists receipt_sent_at timestamptz;

-- payments that were verified before receipts existed are not re-sent
update public.payments set receipt_sent_at = coalesce(verified_at, created_at) where status = 'verified' and receipt_sent_at is null;
