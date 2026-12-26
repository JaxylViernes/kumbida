-- Kumbida · Alitaptap firefly count.
--
-- Alitaptap can show guests a rounded count of how many fireflies are on their way ("mga 40 na alitaptap ang nag-aabang").
-- It is only returned when the host has switched it on in the builder (config.alitaptap.showCount),
-- only once five or more have said yes, and always rounded to the nearest 5, so it never exposes
-- individual replies. It returns no names. Safe to run twice.

create or replace function public.firefly_count(p_slug text)
returns integer language plpgsql stable security definer set search_path = public as $$
declare
  i public.invitations;
  n integer;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  -- same rule as invitation_live(), written out so this works whether or not that helper exists
  if not found or not (i.status = 'published' or (i.published_at is not null and i.status in ('draft', 'in_review'))) then return null; end if;
  if coalesce(i.config -> 'alitaptap' ->> 'showCount', 'false') <> 'true' then return null; end if;
  select coalesce(sum(greatest(guests, 1)), 0) into n from public.rsvps where invitation_id = i.id and attending;
  if n < 5 then return null; end if;
  return ((n + 2) / 5) * 5;
end;
$$;
revoke all on function public.firefly_count(text) from public;
grant execute on function public.firefly_count(text) to anon, authenticated;
