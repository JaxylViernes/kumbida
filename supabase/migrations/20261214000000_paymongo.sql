-- PayMongo online payments.
-- The checkout session is created by the `paymongo-checkout` Edge Function; PayMongo
-- then calls the `paymongo-webhook` Edge Function, which records the payment here.
-- Nothing is written until PayMongo confirms the payment, so abandoned checkouts
-- never show up in the admin payments queue.

alter type public.payment_method add value if not exists 'online';

alter table public.payments
  add column if not exists provider            text,   -- 'paymongo'
  add column if not exists provider_payment_id text,   -- PayMongo pay_... id
  add column if not exists provider_method     text;   -- gcash, paymaya, card, qrph, ...
create unique index if not exists payments_provider_payment_idx
  on public.payments (provider, provider_payment_id) where provider_payment_id is not null;

-- Called only by the webhook (service role). Idempotent: PayMongo retries webhooks.
-- A payment that covers the order total is verified and the order becomes paid;
-- anything short of that is left pending for staff to look at.
create or replace function public.record_paymongo_payment(
  p_order_id uuid, p_payment_id text, p_amount numeric, p_method text, p_reference text
) returns text language plpgsql security definer set search_path = public as $$
declare o public.orders; v_paid numeric; v_full boolean;
begin
  if exists (select 1 from public.payments where provider = 'paymongo' and provider_payment_id = p_payment_id) then
    return 'duplicate';
  end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order % not found', p_order_id; end if;

  -- money already received: verified payments plus earlier confirmed online part-payments
  select coalesce(sum(amount), 0) into v_paid from public.payments
   where order_id = o.id and (status = 'verified' or (provider = 'paymongo' and status = 'pending'));
  v_full := v_paid + p_amount >= o.total;

  insert into public.payments (order_id, method, amount, reference_no, status, provider, provider_payment_id, provider_method, verified_at)
  values (o.id, 'online', p_amount, p_reference,
          case when v_full then 'verified'::public.payment_status else 'pending'::public.payment_status end,
          'paymongo', p_payment_id, p_method, case when v_full then now() end);

  if v_full then
    update public.payments set status = 'verified', verified_at = now()
     where order_id = o.id and provider = 'paymongo' and status = 'pending';
    perform set_config('kumbida.status_note', 'Paid online via PayMongo', true);
    update public.orders set status = 'paid' where id = o.id and status in ('pending_payment', 'payment_review');
  else
    update public.orders set status = 'payment_review' where id = o.id and status = 'pending_payment';
  end if;
  return case when v_full then 'paid' else 'partial' end;
end $$;

revoke all on function public.record_paymongo_payment(uuid, text, numeric, text, text) from public, anon, authenticated;
grant execute on function public.record_paymongo_payment(uuid, text, numeric, text, text) to service_role;
