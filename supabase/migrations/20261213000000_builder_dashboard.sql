-- ═══════════════════════════════════════════════════════════════════════════
--  Kumbida — builder, customer dashboard and admin panel
--
--  • Invitations get a working copy (`draft_config`). The builder only ever
--    writes the working copy; publishing copies it to `config`, which is what
--    guests see. So a couple (or the team) can edit a live invitation without
--    guests seeing half-finished changes.
--  • A published invitation stays online while it is being revised. Only
--    "archived" (unpublished by the team) takes it offline.
--  • Customers spend a revision to reopen a published invitation for edits.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.invitations add column if not exists draft_config jsonb;

-- live = guests can open it and reply
create or replace function public.invitation_live(i public.invitations)
returns boolean language sql immutable as $$
  select i.status = 'published' or (i.published_at is not null and i.status in ('draft', 'in_review'));
$$;

-- customers edit only the working copy of a draft; the live copy, status and
-- counters change only through the functions below or by staff
create or replace function public.guard_invitation_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() and coalesce(current_setting('kumbida.trusted', true), '') <> 'on' then
    if new.status is distinct from old.status
       or new.order_id is distinct from old.order_id
       or new.template_slug is distinct from old.template_slug
       or new.preview_token is distinct from old.preview_token
       or new.revisions_used is distinct from old.revisions_used
       or new.published_at is distinct from old.published_at
       or new.config is distinct from old.config then
      raise exception 'not allowed';
    end if;
    if old.status <> 'draft' then
      raise exception 'This invitation is locked while it is reviewed or published.';
    end if;
    if new.slug is distinct from old.slug and old.published_at is not null then
      raise exception 'The link can''t change after the invitation has been shared.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- how many revisions an order allows (package + extra-revision add-ons)
create or replace function public.revision_limit(p_order_id uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(p.revision_limit, 0)
       + coalesce((select count(*)::int from jsonb_array_elements(o.addons) a where a ->> 'slug' = 'extra-revision'), 0)
  from public.orders o left join public.packages p on p.id = o.package_id
  where o.id = p_order_id;
$$;

-- Customer reopens a published invitation for edits (uses one revision).
create or replace function public.start_revision(p_invitation_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.invitations; o public.orders;
begin
  select * into i from public.invitations where id = p_invitation_id;
  select * into o from public.orders where id = i.order_id;
  if not found or o.customer_id <> auth.uid() then raise exception 'Invitation not found.'; end if;
  if i.status <> 'published' then raise exception 'Only a published invitation can be revised.'; end if;
  if o.status in ('cancelled', 'refunded') then raise exception 'This order is closed.'; end if;
  if i.revisions_used >= public.revision_limit(o.id) then
    raise exception 'You have used all your revisions. Add an extra revision by messaging us.';
  end if;
  perform set_config('kumbida.trusted', 'on', true);
  update public.invitations
     set status = 'draft', revisions_used = revisions_used + 1, draft_config = coalesce(draft_config, config)
   where id = i.id;
  perform set_config('kumbida.trusted', 'off', true);
end $$;

create or replace function public.submit_invitation(p_invitation_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.invitations; o public.orders;
begin
  select * into i from public.invitations where id = p_invitation_id;
  select * into o from public.orders where id = i.order_id;
  if not found or o.customer_id <> auth.uid() then raise exception 'Invitation not found.'; end if;
  if o.status not in ('paid', 'changes_requested', 'published', 'completed') then
    raise exception 'Your payment needs to be verified before submitting.';
  end if;
  if i.status <> 'draft' then raise exception 'This invitation was already submitted.'; end if;
  if i.draft_config is null then raise exception 'Please fill in your details first.'; end if;
  perform set_config('kumbida.trusted', 'on', true);
  update public.invitations set status = 'in_review' where id = i.id;
  perform set_config('kumbida.trusted', 'off', true);
  update public.orders set status = 'in_review' where id = o.id;
end $$;

create or replace function public.publish_invitation(p_invitation_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.invitations;
begin
  if not public.is_staff() then raise exception 'Staff only.'; end if;
  select * into i from public.invitations where id = p_invitation_id;
  if not found then raise exception 'Invitation not found.'; end if;
  update public.invitations
     set status = 'published', published_at = coalesce(published_at, now()),
         config = coalesce(draft_config, config)
   where id = i.id;
  update public.orders set status = 'published' where id = i.order_id and status not in ('completed');
end $$;

-- Staff takes an invitation offline (publish_invitation puts it back).
create or replace function public.unpublish_invitation(p_invitation_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Staff only.'; end if;
  update public.invitations set status = 'archived' where id = p_invitation_id;
end $$;

-- Guests see the live copy; a preview token shows the working copy.
create or replace function public.get_invitation(p_slug text, p_preview text default null, p_guest_token text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i public.invitations; g public.guests; v_preview boolean;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  if not found then return null; end if;
  v_preview := p_preview is not null and p_preview = i.preview_token;
  if not v_preview and not public.invitation_live(i) then return null; end if;
  if p_guest_token is not null then
    select * into g from public.guests where token = p_guest_token and invitation_id = i.id;
  end if;
  return jsonb_build_object(
    'id', i.id, 'slug', i.slug, 'template_slug', i.template_slug,
    'config', case when v_preview then coalesce(i.draft_config, i.config) else i.config end,
    'status', i.status, 'live', not v_preview,
    'guest', case when g.id is null then null else jsonb_build_object('name', g.name, 'seats', g.seats) end
  );
end $$;

create or replace function public.submit_rsvp(
  p_slug text, p_guest_token text, p_name text, p_attending boolean, p_guests int, p_message text
) returns void language plpgsql security definer set search_path = public as $$
declare i public.invitations; g public.guests; v_max int; v_key text;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  if not found or not public.invitation_live(i) then raise exception 'Invitation not found.'; end if;
  if p_guest_token is not null then
    select * into g from public.guests where token = p_guest_token and invitation_id = i.id;
  end if;
  v_max := coalesce(g.seats, (i.config -> 'rsvp' ->> 'maxGuests')::int, 2);
  if p_attending and (p_guests < 1 or p_guests > v_max) then raise exception 'Please choose between 1 and % guests.', v_max; end if;
  v_key := public.name_key(p_name);
  if v_key = '' then raise exception 'Please write your full name.'; end if;
  insert into public.rsvps (invitation_id, guest_id, name, name_key, attending, guests, message)
  values (i.id, g.id, trim(p_name), v_key, p_attending, case when p_attending then p_guests else 0 end, nullif(trim(p_message), ''));
end $$;

create or replace function public.sign_guestbook(p_slug text, p_name text, p_message text, p_shareable boolean)
returns void language plpgsql security definer set search_path = public as $$
declare i public.invitations;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  if not found or not public.invitation_live(i) then raise exception 'Invitation not found.'; end if;
  if p_message ~* '(https?://|www\.)' then raise exception 'Links aren''t allowed in the guestbook.'; end if;
  insert into public.guestbook (invitation_id, name, message, shareable)
  values (i.id, trim(p_name), trim(p_message), coalesce(p_shareable, false));
end $$;

-- Staff: the names of everyone on an order thread. Customers: only "the team".
create or replace function public.order_thread(p_order_id uuid)
returns table (id bigint, body text, created_at timestamptz, mine boolean, staff boolean, sender text)
language sql stable security definer set search_path = public as $$
  select m.id, m.body, m.created_at, m.sender_id = auth.uid(),
         p.role in ('staff', 'admin'),
         case when public.is_staff() or m.sender_id = auth.uid() then coalesce(p.full_name, p.email) else 'Kumbida team' end
  from public.order_messages m join public.profiles p on p.id = m.sender_id
  where m.order_id = p_order_id and (public.owns_order(p_order_id::text) or public.is_staff())
  order by m.created_at;
$$;

-- permissions
revoke all on function public.start_revision(uuid) from public, anon;
grant execute on function public.start_revision(uuid) to authenticated;
revoke all on function public.unpublish_invitation(uuid) from public, anon;
grant execute on function public.unpublish_invitation(uuid) to authenticated;
revoke all on function public.order_thread(uuid) from public, anon;
grant execute on function public.order_thread(uuid) to authenticated;
grant execute on function public.revision_limit(uuid) to authenticated;
grant execute on function public.invitation_live(public.invitations) to anon, authenticated;
