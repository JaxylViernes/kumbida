-- Kumbida · Generose's replies page opens without a key.
--
-- The family asked for a plain link: https://kumbida.onrender.com/i/generose-replies/
-- get_board now answers for 'generose' with no key. Every other invitation
-- still needs its secret key (?k=<preview_token>).
-- Note: anyone who has this link can see the replies, guest notes and wishes.
-- Run after 20261221000000_private_board.sql. Safe to run twice.

create or replace function public.get_board(p_slug text, p_key text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i public.invitations;
begin
  select * into i from public.invitations where slug = lower(p_slug);
  -- same rule as invitation_live(), written out so this works whether or not that helper exists
  if not found or not (i.status = 'published' or (i.published_at is not null and i.status in ('draft', 'in_review'))) then return null; end if;
  if coalesce(i.config -> 'board' ->> 'public', 'false') <> 'true' then return null; end if;
  -- open boards: no key needed
  if i.slug not in ('generose') then
    if p_key is null or length(p_key) < 16 or p_key <> i.preview_token then return null; end if;
  end if;
  return jsonb_build_object(
    'rsvps', coalesce((
      select jsonb_agg(jsonb_build_object('name', r.name, 'attending', r.attending, 'guests', r.guests, 'message', r.message, 'at', r.created_at) order by r.created_at desc)
      from public.rsvps r where r.invitation_id = i.id), '[]'::jsonb),
    'wishes', coalesce((
      select jsonb_agg(jsonb_build_object('name', g.name, 'message', g.message, 'at', g.created_at, 'shareable', g.shareable) order by g.created_at desc)
      from public.guestbook g where g.invitation_id = i.id), '[]'::jsonb)
  );
end $$;

revoke all on function public.get_board(text, text) from public;
grant execute on function public.get_board(text, text) to anon, authenticated;

-- make sure the board is switched on for Generose
update public.invitations
   set config = jsonb_set(coalesce(config, '{}'::jsonb), '{board}', coalesce(config -> 'board', '{}'::jsonb) || '{"public": true}'::jsonb)
 where slug = 'generose';

-- check: should show a number of replies, not null
select jsonb_array_length(public.get_board('generose', null) -> 'rsvps') as replies_found;
