-- Kumbida · payment safeguards.
--
-- 1. A public invitation link only works for a PAID order (and only once the team has published it).
--    get_invitation now also says whether the order behind a preview is paid, so the page can mark
--    unpaid previews and never treat them as real. (Replies were already refused for previews.)
-- 2. The team cannot publish an unpaid invitation, even by mistake.
-- 3. Manual payments (GCash/bank screenshots): the amount must be a real, sensible number, the same
--    reference number can't be reused on another order. (review_payment already marks an order paid only
--    once the verified money covers the total; that is unchanged.)
-- Safe to run twice.
--
-- BEFORE running, check no live invitation sits on an order that isn't paid (it would go offline):
--   select i.slug, o.status from public.invitations i join public.orders o on o.id = i.order_id
--    where i.status = 'published' and o.status in ('pending_payment','payment_review','cancelled','refunded');
-- It should return no rows.

-- ── what counts as "money received" ────────────────────────────────────────
create or replace function public.order_is_paid(p_order_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select status in ('paid', 'in_review', 'changes_requested', 'published', 'completed')
                   from public.orders where id = p_order_id), false);
$$;
revoke all on function public.order_is_paid(uuid) from public, anon, authenticated;

-- ── 1. guests / previews ───────────────────────────────────────────────────
create or replace function public.get_invitation(p_slug text, p_preview text default null, p_guest_token text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i public.invitations; g public.guests; v_preview boolean; v_paid boolean;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  if not found then return null; end if;
  v_preview := p_preview is not null and p_preview = i.preview_token;
  v_paid := public.order_is_paid(i.order_id);
  -- the public link needs a paid order as well as a published invitation
  if not v_preview and not (public.invitation_live(i) and v_paid) then return null; end if;
  if p_guest_token is not null then
    select * into g from public.guests where token = p_guest_token and invitation_id = i.id;
  end if;
  return jsonb_build_object(
    'id', i.id, 'slug', i.slug, 'template_slug', i.template_slug,
    'config', case when v_preview then coalesce(i.draft_config, i.config) else i.config end,
    'status', i.status, 'live', not v_preview, 'paid', v_paid,
    'guest', case when g.id is null then null else jsonb_build_object('name', g.name, 'seats', g.seats) end
  );
end $$;
grant execute on function public.get_invitation(text, text, text) to anon, authenticated;

-- ── 2. publishing ──────────────────────────────────────────────────────────
create or replace function public.publish_invitation(p_invitation_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.invitations;
begin
  if not public.is_staff() then raise exception 'Staff only.'; end if;
  select * into i from public.invitations where id = p_invitation_id;
  if not found then raise exception 'Invitation not found.'; end if;
  if not public.order_is_paid(i.order_id) then raise exception 'This order is not paid yet, so it cannot be published.'; end if;
  update public.invitations
     set status = 'published', published_at = coalesce(published_at, now()),
         config = coalesce(draft_config, config)
   where id = i.id;
  update public.orders set status = 'published' where id = i.order_id and status not in ('completed');
end $$;

-- ── 3. manual payments ─────────────────────────────────────────────────────
-- one reference number, one order (rejected payments don't count, so a mistyped number can be retried)
-- (the PayMongo migration adds these columns too; adding them here keeps this file independent of it)
alter table public.payments
  add column if not exists provider            text,
  add column if not exists provider_payment_id text,
  add column if not exists provider_method     text;

do $$ begin
  create unique index if not exists payments_reference_once
    on public.payments (method, lower(btrim(reference_no)))
    where reference_no is not null and btrim(reference_no) <> '' and status <> 'rejected' and provider is null;
exception when unique_violation then
  raise notice 'Some existing payments share a reference number, so the one-reference-one-order rule was not added. Review them, then run this file again.';
end $$;

create or replace function public.submit_payment(
  p_order_id uuid, p_method public.payment_method, p_amount numeric, p_reference text, p_proof_path text
) returns uuid language plpgsql security definer set search_path = public as $$
declare o public.orders; v_id uuid;
begin
  select * into o from public.orders where id = p_order_id and customer_id = auth.uid();
  if not found then raise exception 'Order not found.'; end if;
  if o.status not in ('pending_payment', 'payment_review') then raise exception 'This order is not awaiting payment.'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > o.total * 2 then raise exception 'Please enter the amount you actually sent.'; end if;
  if p_proof_path is null or p_proof_path not like p_order_id::text || '/%' then raise exception 'Please attach your payment proof.'; end if;
  if (select count(*) from public.payments where order_id = o.id and status = 'pending') >= 5 then
    raise exception 'You already have several payments waiting for review. Please wait for our team.';
  end if;
  begin
    insert into public.payments (order_id, method, amount, reference_no, proof_path)
    values (o.id, p_method, p_amount, nullif(trim(p_reference), ''), p_proof_path) returning id into v_id;
  exception when unique_violation then
    raise exception 'That reference number was already used on another payment. Please check it.';
  end;
  update public.orders set status = 'payment_review' where id = o.id and status = 'pending_payment';
  return v_id;
end $$;
