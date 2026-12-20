-- Kumbida · Generose becomes a real customer, with her ₱300 GCash payment.
--
-- Until now her order (KMB-2027-GEN18) sat under the admin account at ₱0.
-- This creates her own customer record (no login: the family has no email
-- on file), moves the order to her, prices it at the agreed ₱300 and records
-- the payment as verified, so it shows in Customers, Payments and revenue.
--
-- Before running: set the payment date below (paid_on) if it was not today.
-- Run after 20261220000000_guest_board.sql. Safe to run twice.

do $$
declare
  -- ✏️ the day the family paid (YYYY-MM-DD)
  paid_on   date := date '2026-12-20';
  amount    numeric := 300;
  v_user    uuid;
  v_admin   uuid;
  v_order   public.orders;
begin
  select * into v_order from public.orders where order_no = 'KMB-2027-GEN18';
  if not found then
    raise exception 'Order KMB-2027-GEN18 not found. Run 20261220000000_guest_board.sql first.';
  end if;
  select id into v_admin from public.profiles where role = 'admin' order by created_at limit 1;

  -- 1 · her customer account (no email, so no sign-in until one is added)
  select id into v_user from auth.users where raw_user_meta_data ->> 'kumbida_client' = 'generose';
  if v_user is null then
    v_user := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated', null, '',
            '{"provider": "manual", "providers": ["manual"]}'::jsonb,
            '{"full_name": "Generose Guadiz Gamay", "kumbida_client": "generose"}'::jsonb,
            now(), now(), '', '', '', '');
  end if;
  -- the sign-up trigger made her profile; make sure it is complete
  insert into public.profiles (id, full_name, role)
  values (v_user, 'Generose Guadiz Gamay', 'customer')
  on conflict (id) do update set full_name = excluded.full_name;

  -- 2 · the order: hers, at the agreed price
  update public.orders
     set customer_id   = v_user,
         subtotal      = package_price,
         discount      = greatest(package_price - amount, 0),
         total         = amount,
         event_date    = date '2027-01-04',
         internal_notes = 'Generose Guadiz Gamay. Debut, 4 Jan 2027, 5:00 PM, The Avenue Event Center, Manaoag, Pangasinan. '
                       || 'Special family rate of ₱300, paid by GCash. Invitation content lives in src/invitations/clients.ts.'
   where id = v_order.id;

  -- 3 · the payment, verified
  if not exists (select 1 from public.payments where order_id = v_order.id and status = 'verified') then
    insert into public.payments (order_id, method, amount, reference_no, status, verified_by, verified_at, created_at)
    values (v_order.id, 'gcash', amount, null, 'verified', v_admin,
            paid_on::timestamptz + interval '12 hours', paid_on::timestamptz + interval '12 hours');
    insert into public.order_status_history (order_id, from_status, to_status, changed_by, note, created_at)
    values (v_order.id, v_order.status, v_order.status, v_admin, '₱300 received by GCash and verified.', paid_on::timestamptz + interval '12 hours');
  end if;
end $$;

-- check: one row with her name, ₱300 total and a verified GCash payment
select o.order_no, p.full_name, o.total, o.status, pay.method, pay.amount, pay.status as payment
  from public.orders o
  join public.profiles p on p.id = o.customer_id
  left join public.payments pay on pay.order_id = o.id
 where o.order_no = 'KMB-2027-GEN18';
