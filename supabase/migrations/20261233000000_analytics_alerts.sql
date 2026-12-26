-- Kumbida · site analytics and admin alerts.
--
-- 1. site_events: anonymous storefront analytics (page views, template demos, clicks). No IP address, no
--    cookies, no name or email is ever stored; a visitor is a random id kept on their own device.
--    Only the admin can read it; the public can only add rows through track_event(), which validates them.
-- 2. admin_alerts: one row whenever someone places an order, submits a payment, messages about an order
--    or writes through the contact form. The admin screens show them; a Supabase database webhook on
--    this table can also email them (see supabase/functions/notify-admin).
-- 3. analytics_summary(days): the numbers for the admin Analytics page (admin only).
-- Safe to run twice.

create table if not exists public.site_events (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  visitor   text not null,
  kind      text not null check (kind in ('view', 'demo', 'click')),
  path      text not null,
  template  text,
  label     text,
  ref       text,
  device    text
);
create index if not exists site_events_at_idx on public.site_events (at desc);
create index if not exists site_events_kind_idx on public.site_events (kind, at desc);
alter table public.site_events enable row level security;
drop policy if exists site_events_admin_read on public.site_events;
create policy site_events_admin_read on public.site_events for select using (public.is_admin());
revoke all on public.site_events from anon, authenticated;
grant select on public.site_events to authenticated;

create or replace function public.track_event(
  p_visitor text, p_kind text, p_path text, p_template text default null,
  p_label text default null, p_ref text default null, p_device text default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kind not in ('view', 'demo', 'click') or coalesce(length(p_visitor), 0) not between 8 and 64 or coalesce(length(p_path), 0) = 0 then return; end if;
  -- one device can't flood the table
  if (select count(*) from public.site_events where visitor = p_visitor and at > now() - interval '1 hour') >= 400 then return; end if;
  insert into public.site_events (visitor, kind, path, template, label, ref, device)
  values (p_visitor, p_kind, left(p_path, 200), left(p_template, 60), left(p_label, 80), left(p_ref, 80), left(p_device, 20));
end $$;
revoke all on function public.track_event(text, text, text, text, text, text, text) from public;
grant execute on function public.track_event(text, text, text, text, text, text, text) to anon, authenticated;

-- ── alerts ──────────────────────────────────────────────────────────────────

create table if not exists public.admin_alerts (
  id     bigint generated always as identity primary key,
  at     timestamptz not null default now(),
  kind   text not null check (kind in ('checkout', 'payment', 'message', 'contact')),
  title  text not null,
  body   text,
  link   text,                      -- path inside the admin, e.g. orders/<id>/messages
  read   boolean not null default false
);
create index if not exists admin_alerts_idx on public.admin_alerts (read, at desc);
alter table public.admin_alerts enable row level security;
drop policy if exists admin_alerts_admin on public.admin_alerts;
create policy admin_alerts_admin on public.admin_alerts for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.admin_alerts from anon, authenticated;
grant select, update on public.admin_alerts to authenticated;

-- a failing alert must never block the order, payment or message it describes
create or replace function public.alert_new_order() returns trigger language plpgsql security definer set search_path = public as $$
declare who text;
begin
  select coalesce(nullif(full_name, ''), email) into who from public.profiles where id = new.customer_id;
  insert into public.admin_alerts (kind, title, body, link)
  values ('checkout', 'New order ' || new.order_no, coalesce(who, 'Someone') || ' · ' || new.template_name || ' · ₱' || to_char(new.total, 'FM999,999,990'), 'orders/' || new.id);
  return new;
exception when others then return new;
end $$;
drop trigger if exists alert_new_order on public.orders;
create trigger alert_new_order after insert on public.orders for each row execute function public.alert_new_order();

create or replace function public.alert_new_payment() returns trigger language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  if new.status <> 'pending' then return new; end if;
  select * into o from public.orders where id = new.order_id;
  insert into public.admin_alerts (kind, title, body, link)
  values ('payment', 'Payment to verify · ' || coalesce(o.order_no, ''), '₱' || to_char(new.amount, 'FM999,999,990') || ' via ' || new.method::text, 'payments');
  return new;
exception when others then return new;
end $$;
drop trigger if exists alert_new_payment on public.payments;
create trigger alert_new_payment after insert on public.payments for each row execute function public.alert_new_payment();

create or replace function public.alert_new_message() returns trigger language plpgsql security definer set search_path = public as $$
declare o public.orders; who text; team boolean;
begin
  select exists (select 1 from public.profiles where id = new.sender_id and role in ('staff', 'admin')) into team;
  if team then return new; end if;     -- only customers' messages
  select * into o from public.orders where id = new.order_id;
  select coalesce(nullif(full_name, ''), email) into who from public.profiles where id = new.sender_id;
  insert into public.admin_alerts (kind, title, body, link)
  values ('message', 'Message from ' || coalesce(who, 'a customer') || ' · ' || coalesce(o.order_no, ''), left(new.body, 200), 'orders/' || new.order_id || '/messages');
  return new;
exception when others then return new;
end $$;
drop trigger if exists alert_new_message on public.order_messages;
create trigger alert_new_message after insert on public.order_messages for each row execute function public.alert_new_message();

create or replace function public.alert_new_contact() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.admin_alerts (kind, title, body, link)
  values ('contact', 'Contact form · ' || new.name, left(new.message, 200), 'inbox');
  return new;
exception when others then return new;
end $$;
drop trigger if exists alert_new_contact on public.contact_messages;
create trigger alert_new_contact after insert on public.contact_messages for each row execute function public.alert_new_contact();

-- ── the numbers ─────────────────────────────────────────────────────────────

create or replace function public.analytics_summary(p_days integer default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  d integer := least(greatest(coalesce(p_days, 30), 1), 365);
  since timestamptz;
  r jsonb;
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  since := date_trunc('day', now() at time zone 'Asia/Manila') at time zone 'Asia/Manila' - make_interval(days => d - 1);
  select jsonb_build_object(
    'visitors',  (select count(distinct visitor) from site_events where at >= since),
    'views',     (select count(*) from site_events where kind = 'view' and at >= since),
    'demos',     (select count(*) from site_events where kind = 'demo' and at >= since),
    'clicks',    (select count(*) from site_events where kind = 'click' and at >= since),
    'funnel', jsonb_build_object(
      'visitors', (select count(distinct visitor) from site_events where at >= since),
      'saw_demo', (select count(distinct visitor) from site_events where kind = 'demo' and at >= since),
      'opened_order', (select count(distinct visitor) from site_events where kind = 'view' and path like '/order/%' and at >= since),
      'orders', (select count(*) from orders where created_at >= since),
      'paid', (select count(*) from orders where created_at >= since and status not in ('pending_payment', 'cancelled'))
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('d', to_char(g.day, 'YYYY-MM-DD'), 'visitors', coalesce(x.v, 0), 'views', coalesce(x.w, 0)) order by g.day)
      from (select (since at time zone 'Asia/Manila')::date + n as day from generate_series(0, d - 1) n) g
      left join (select (at at time zone 'Asia/Manila')::date as day, count(distinct visitor) v, count(*) filter (where kind in ('view', 'demo')) w
                 from site_events where at >= since group by 1) x on x.day = g.day
    ), '[]'::jsonb),
    'templates', coalesce((
      select jsonb_agg(t order by t.visitors desc, t.demos desc) from (
        select e.template as slug, coalesce(max(tp.name), e.template) as name,
               count(distinct e.visitor) filter (where e.kind = 'demo') as visitors,
               count(*) filter (where e.kind = 'demo') as demos,
               count(distinct e.visitor) filter (where e.kind = 'view' and e.path like '/templates/%') as detail,
               count(distinct e.visitor) filter (where e.kind = 'view' and e.path like '/order/%') as order_page,
               (select count(*) from orders o join templates t2 on t2.id = o.template_id where t2.slug = e.template and o.created_at >= since) as orders
        from site_events e left join templates tp on tp.slug = e.template
        where e.at >= since and e.template is not null group by e.template limit 30
      ) t), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(p order by p.n desc) from (select path, count(*) n, count(distinct visitor) v from site_events where kind = 'view' and at >= since group by path order by n desc limit 12) p), '[]'::jsonb),
    'clicks_top', coalesce((select jsonb_agg(c order by c.n desc) from (select label, path, count(*) n from site_events where kind = 'click' and at >= since and label is not null group by label, path order by n desc limit 12) c), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(s order by s.n desc) from (select coalesce(ref, 'Direct') as source, count(distinct visitor) n from site_events where at >= since group by 1 order by n desc limit 8) s), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(v order by v.n desc) from (select coalesce(device, 'unknown') as device, count(distinct visitor) n from site_events where at >= since group by 1) v), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.analytics_summary(integer) from public;
grant execute on function public.analytics_summary(integer) to authenticated;

-- old events are of no use after a year
create or replace function public.prune_site_events() returns void language sql security definer set search_path = public as $$
  delete from public.site_events where at < now() - interval '400 days';
$$;
revoke all on function public.prune_site_events() from public;
