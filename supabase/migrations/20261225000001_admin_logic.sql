-- Kumbida · tighter admin logic for payments.
--
--  • review_payment only acts on payments still waiting for a check, and
--    marks an order paid only once its verified payments cover the total
--    (a partial deposit keeps it in "payment review").
--  • record_payment: staff record money received outside the site (GCash,
--    Maya, bank or cash sent straight to the team). It is saved as verified,
--    and the order moves to paid when the total is covered.
--  • order_paid_total(): how much has been verified for an order.
--
-- Run after the earlier migrations. Safe to run twice.

create or replace function public.order_paid_total(p_order_id uuid)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0) from public.payments where order_id = p_order_id and status = 'verified';
$$;
revoke all on function public.order_paid_total(uuid) from public;
grant execute on function public.order_paid_total(uuid) to authenticated;

-- move an order forward once it is fully paid (never moves it backwards)
create or replace function public.settle_order(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then return; end if;
  if o.status in ('pending_payment', 'payment_review') then
    if public.order_paid_total(o.id) >= o.total then
      update public.orders set status = 'paid' where id = o.id;
    elsif exists (select 1 from public.payments where order_id = o.id and status in ('pending', 'verified')) then
      update public.orders set status = 'payment_review' where id = o.id and status <> 'payment_review';
    else
      update public.orders set status = 'pending_payment' where id = o.id and status <> 'pending_payment';
    end if;
  end if;
end $$;
revoke all on function public.settle_order(uuid) from public;

create or replace function public.review_payment(p_payment_id uuid, p_approve boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare pay public.payments;
begin
  if not public.is_staff() then raise exception 'Staff only.'; end if;
  select * into pay from public.payments where id = p_payment_id for update;
  if not found then raise exception 'Payment not found.'; end if;
  if pay.status <> 'pending' then raise exception 'This payment was already %.', pay.status; end if;
  if not p_approve and coalesce(trim(p_reason), '') = '' then raise exception 'Please give the customer a reason.'; end if;
  update public.payments
     set status = case when p_approve then 'verified'::public.payment_status else 'rejected'::public.payment_status end,
         reject_reason = case when p_approve then null else trim(p_reason) end,
         verified_by = auth.uid(), verified_at = now()
   where id = pay.id;
  perform set_config('kumbida.status_note',
    case when p_approve then 'Payment of ₱' || pay.amount || ' verified.' else 'Payment rejected: ' || trim(p_reason) end, true);
  perform public.settle_order(pay.order_id);
end $$;

create or replace function public.record_payment(
  p_order_id uuid,
  p_method public.payment_method,
  p_amount numeric,
  p_reference text default null,
  p_paid_at timestamptz default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare o public.orders; v_id uuid; v_at timestamptz := coalesce(p_paid_at, now());
begin
  if not public.is_staff() then raise exception 'Staff only.'; end if;
  select * into o from public.orders where id = p_order_id;
  if not found then raise exception 'Order not found.'; end if;
  if o.status in ('cancelled', 'refunded') then raise exception 'This order is %.', o.status; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Enter the amount received.'; end if;
  if v_at > now() + interval '1 day' then raise exception 'The payment date is in the future.'; end if;
  insert into public.payments (order_id, method, amount, reference_no, status, verified_by, verified_at, created_at)
  values (o.id, p_method, round(p_amount, 2), nullif(trim(p_reference), ''), 'verified', auth.uid(), v_at, v_at)
  returning id into v_id;
  perform set_config('kumbida.status_note', 'Payment of ₱' || round(p_amount, 2) || ' recorded by the team.', true);
  perform public.settle_order(o.id);
  return v_id;
end $$;
revoke all on function public.record_payment(uuid, public.payment_method, numeric, text, timestamptz) from public;
grant execute on function public.record_payment(uuid, public.payment_method, numeric, text, timestamptz) to authenticated;
