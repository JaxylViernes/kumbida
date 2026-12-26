-- Kumbida · Saya "Magtahi ng bulaklak" (sew a flower).
--
-- A guest who has said yes can sew one flower onto the debutante's gown. We keep only a first name, a flower (0-7)
-- and a colour (0-5). Guests cannot read or write the table directly (row level security, no policies); they go
-- through two functions. sew_flower only accepts a first name that matches someone who replied "attending", and
-- never more flowers than there are attending replies. get_flowers returns the flowers for a live invitation and
-- hides first names unless the host switched names on (config.saya.showNames). Safe to run twice.

create table if not exists public.saya_flowers (
  id             uuid primary key default gen_random_uuid(),
  invitation_id  uuid not null references public.invitations (id) on delete cascade,
  first_name     text not null check (char_length(first_name) between 1 and 40),
  name_key       text not null,
  flower         smallint not null check (flower between 0 and 7),
  color          smallint not null check (color between 0 and 5),
  created_at     timestamptz not null default now(),
  unique (invitation_id, name_key)
);
alter table public.saya_flowers enable row level security;

create or replace function public.sew_flower(p_slug text, p_first text, p_flower integer, p_color integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  i public.invitations;
  k text := lower(regexp_replace(trim(coalesce(p_first, '')), '\s+.*$', ''));
  yes integer;
  have integer;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  if not found or not (i.status = 'published' or (i.published_at is not null and i.status in ('draft', 'in_review'))) then
    raise exception 'Invitation not found.';
  end if;
  if char_length(k) < 1 or char_length(k) > 40 or p_flower not between 0 and 7 or p_color not between 0 and 5 then
    raise exception 'That flower is not valid.';
  end if;
  select count(*) into yes from public.rsvps where invitation_id = i.id and attending;
  select count(*) into have from public.saya_flowers where invitation_id = i.id;
  -- the first name must belong to someone who said yes, and there can never be more flowers than yeses
  if not exists (select 1 from public.rsvps where invitation_id = i.id and attending and (name_key = k or name_key like k || ' %')) then
    raise exception 'Please send your reply first.';
  end if;
  if have >= yes then raise exception 'The gown is full for now.'; end if;
  insert into public.saya_flowers (invitation_id, first_name, name_key, flower, color)
  values (i.id, initcap(k), k, p_flower, p_color)
  on conflict (invitation_id, name_key) do update set flower = excluded.flower, color = excluded.color;
  return true;
end;
$$;

create or replace function public.get_flowers(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  i public.invitations;
  names boolean;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  if not found or not (i.status = 'published' or (i.published_at is not null and i.status in ('draft', 'in_review'))) then return null; end if;
  names := coalesce(i.config -> 'saya' ->> 'showNames', 'false') = 'true';
  return coalesce((
    select jsonb_agg(jsonb_build_object('n', case when names then first_name else null end, 'f', flower, 'c', color) order by created_at)
    from (select * from public.saya_flowers where invitation_id = i.id order by created_at limit 300) f
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.sew_flower(text, text, integer, integer) from public;
revoke all on function public.get_flowers(text) from public;
grant execute on function public.sew_flower(text, text, integer, integer) to anon, authenticated;
grant execute on function public.get_flowers(text) to anon, authenticated;
