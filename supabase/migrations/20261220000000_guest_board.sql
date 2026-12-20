-- Kumbida · the live guest board, and Generose's debut in the database.
--
--  • get_board(slug): who replied (name, coming or not, seats) and the wishes
--    guests chose to share. Answers ONLY for a published invitation whose
--    config has board.public = true, so no other customer's replies are
--    ever visible. RSVP messages stay private.
--  • Generose's invitation (/i/generose) gets a database row so replies and
--    wishes are saved for everyone instead of on each guest's phone. Its
--    content still lives in src/invitations/clients.ts; the row only holds
--    { board: { public: true } }.
--
-- Run after the earlier migrations (20261215 Enchanted Eighteenth first).
-- Sign in to Kumbida once with your admin account before running it: the
-- order is placed under the first admin profile. Safe to run twice.

create or replace function public.get_board(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i public.invitations;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  -- same rule as invitation_live(), written out so this works whether or not that helper exists
  if not found or not (i.status = 'published' or (i.published_at is not null and i.status in ('draft', 'in_review'))) then return null; end if;
  if coalesce(i.config -> 'board' ->> 'public', 'false') <> 'true' then return null; end if;
  return jsonb_build_object(
    'rsvps', coalesce((
      select jsonb_agg(jsonb_build_object('name', r.name, 'attending', r.attending, 'guests', r.guests) order by r.created_at)
      from public.rsvps r where r.invitation_id = i.id), '[]'::jsonb),
    'wishes', coalesce((
      select jsonb_agg(jsonb_build_object('name', g.name, 'message', g.message, 'at', g.created_at) order by g.created_at desc)
      from public.guestbook g where g.invitation_id = i.id and g.shareable), '[]'::jsonb)
  );
end $$;

revoke all on function public.get_board(text) from public;
grant execute on function public.get_board(text) to anon, authenticated;

do $$
declare
  v_admin uuid;
  v_tpl public.templates;
  v_pkg public.packages;
  v_order uuid;
begin
  if exists (select 1 from public.invitations where slug = 'generose') then
    update public.invitations
       set config = jsonb_set(config, '{board}', '{"public": true}'::jsonb, true)
     where slug = 'generose';
    return;
  end if;

  select id into v_admin from public.profiles where role = 'admin' order by created_at limit 1;
  if v_admin is null then
    raise exception 'No admin account found. Sign in to Kumbida once with your admin account, then run this again.';
  end if;
  select * into v_tpl from public.templates where slug = 'enchanted-eighteenth';
  if v_tpl.id is null then
    raise exception 'The Enchanted Eighteenth template is missing. Run migration 20261215000000_enchanted_eighteenth.sql first.';
  end if;
  select * into v_pkg from public.packages where active order by sort limit 1;
  if v_pkg.id is null then
    raise exception 'No active package found.';
  end if;

  -- a team-prepared order: no charge recorded, so it doesn't count as revenue
  insert into public.orders (order_no, customer_id, template_id, package_id, template_name, package_name,
                             package_price, subtotal, discount, total, status, event_date, internal_notes)
  values ('KMB-2027-GEN18', v_admin, v_tpl.id, v_pkg.id, v_tpl.name, v_pkg.name,
          0, 0, 0, 0, 'published', date '2027-01-04',
          'Generose Guadiz Gamay. Prepared by the team; content lives in src/invitations/clients.ts.')
  returning id into v_order;

  insert into public.invitations (order_id, slug, template_slug, config, status, published_at)
  values (v_order, 'generose', 'enchanted-eighteenth', '{"board": {"public": true}}'::jsonb, 'published', now());
end $$;
