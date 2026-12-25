-- Kumbida · Kislap photo strips.
--
-- A guest who has RSVP'd "yes" may send the host their photo strip. The host sees it in their
-- dashboard; it is only shown to other guests after the host approves it.
-- The picture is a small JPEG/PNG/WebP (made on the guest's device) kept as a data URL, so
-- there is no storage bucket or public upload permission to manage. The size and file type are
-- checked here on the server, not just in the browser. Safe to run twice.

create table if not exists public.rsvp_strips (
  id             uuid primary key default gen_random_uuid(),
  invitation_id  uuid not null references public.invitations (id) on delete cascade,
  name_key       text not null,
  name           text not null check (char_length(name) between 2 and 80),
  image          text not null check (char_length(image) <= 700000),
  approved       boolean not null default false,
  created_at     timestamptz not null default now(),
  unique (invitation_id, name_key)
);

alter table public.rsvp_strips enable row level security;

drop policy if exists rsvp_strips_read on public.rsvp_strips;
create policy rsvp_strips_read on public.rsvp_strips for select
  using (approved or public.owns_invitation(invitation_id::text) or public.is_staff());

drop policy if exists rsvp_strips_update on public.rsvp_strips;
create policy rsvp_strips_update on public.rsvp_strips for update
  using (public.owns_invitation(invitation_id::text) or public.is_staff())
  with check (public.owns_invitation(invitation_id::text) or public.is_staff());

drop policy if exists rsvp_strips_delete on public.rsvp_strips;
create policy rsvp_strips_delete on public.rsvp_strips for delete
  using (public.owns_invitation(invitation_id::text) or public.is_staff());

-- Guests cannot write the table directly: only through this function.
create or replace function public.submit_rsvp_strip(p_slug text, p_guest_token text, p_name text, p_image text)
returns void language plpgsql security definer set search_path = public as $$
declare
  i public.invitations;
  v_key text := public.name_key(p_name);
  v_head bytea;
  v_ok boolean;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  -- same rule as invitation_live(), written out so this works whether or not that helper exists
  if not found or not (i.status = 'published' or (i.published_at is not null and i.status in ('draft', 'in_review'))) then raise exception 'Invitation not found.'; end if;
  if v_key = '' then raise exception 'Please write your full name.'; end if;

  -- only a guest who said yes can send a strip
  if not exists (select 1 from public.rsvps where invitation_id = i.id and name_key = v_key and attending) then
    raise exception 'Please send your RSVP first.';
  end if;

  -- type and size, checked on the server
  if p_image is null or char_length(p_image) > 700000 then raise exception 'That picture is too big.'; end if;
  if p_image !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$' then raise exception 'Only JPEG, PNG or WebP pictures are allowed.'; end if;

  -- and the bytes must really be that kind of picture, whatever the label says
  v_head := decode(substr(split_part(p_image, ',', 2), 1, 24), 'base64');
  v_ok := (p_image like 'data:image/jpeg;%' and substring(v_head from 1 for 3) = '\xffd8ff'::bytea)
       or (p_image like 'data:image/png;%'  and substring(v_head from 1 for 4) = '\x89504e47'::bytea)
       or (p_image like 'data:image/webp;%' and substring(v_head from 1 for 4) = '\x52494646'::bytea);
  if not v_ok then raise exception 'That file is not a real picture.'; end if;

  insert into public.rsvp_strips (invitation_id, name_key, name, image)
  values (i.id, v_key, trim(p_name), p_image)
  on conflict (invitation_id, name_key) do update set image = excluded.image, approved = false, created_at = now();
end $$;

revoke all on function public.submit_rsvp_strip(text, text, text, text) from public;
grant execute on function public.submit_rsvp_strip(text, text, text, text) to anon, authenticated;

-- The strips the host has approved, for the guestbook corkboard (anyone with the link can see these).
create or replace function public.approved_strips(p_slug text)
returns table (name text, image text) language sql stable security definer set search_path = public as $$
  select s.name, s.image
  from public.rsvp_strips s join public.invitations i on i.id = s.invitation_id
  where i.slug = lower(p_slug) and s.approved
    and (i.status = 'published' or (i.published_at is not null and i.status in ('draft', 'in_review')))
  order by s.created_at desc limit 24;
$$;
revoke all on function public.approved_strips(text) from public;
grant execute on function public.approved_strips(text) to anon, authenticated;
