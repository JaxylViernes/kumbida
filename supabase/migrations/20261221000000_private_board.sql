-- Kumbida · the guest board becomes private to the family.
--
-- get_board now needs the invitation's secret key (its preview_token, which
-- exists only in the database and is never in the code). The family's link is
--   https://kumbida.onrender.com/i/generose-replies/?k=<preview_token>
-- Anyone without the key gets nothing back.
--
-- Run after 20261220000000_guest_board.sql. Safe to run twice.
-- The last statement prints Generose's private link: copy it from the result.

drop function if exists public.get_board(text);

create or replace function public.get_board(p_slug text, p_key text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i public.invitations;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  if not found or not public.invitation_live(i) then return null; end if;
  if coalesce(i.config -> 'board' ->> 'public', 'false') <> 'true' then return null; end if;
  if p_key is null or length(p_key) < 16 or p_key <> i.preview_token then return null; end if;
  return jsonb_build_object(
    'rsvps', coalesce((
      select jsonb_agg(jsonb_build_object('name', r.name, 'attending', r.attending, 'guests', r.guests) order by r.created_at)
      from public.rsvps r where r.invitation_id = i.id), '[]'::jsonb),
    'wishes', coalesce((
      select jsonb_agg(jsonb_build_object('name', g.name, 'message', g.message, 'at', g.created_at) order by g.created_at desc)
      from public.guestbook g where g.invitation_id = i.id and g.shareable), '[]'::jsonb)
  );
end $$;

revoke all on function public.get_board(text, text) from public;
grant execute on function public.get_board(text, text) to anon, authenticated;

-- Generose's private replies link
select 'https://kumbida.onrender.com/i/generose-replies/?k=' || preview_token as family_link
  from public.invitations where slug = 'generose';
