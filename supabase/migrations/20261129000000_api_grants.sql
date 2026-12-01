-- ═══════════════════════════════════════════════════════════════════════════
--  Kumbida — table access for the website (Data API grants) + more designs
--
--  Newer Supabase projects don't give the `anon` (visitors) and `authenticated`
--  (signed-in) roles any table access by default. These grants open exactly the
--  operations the website uses; row-level security (from the previous
--  migration) still decides *which rows* each person can see or change.
-- ═══════════════════════════════════════════════════════════════════════════

grant usage on schema public to anon, authenticated;

-- catalog: everyone reads; admins manage (RLS checks is_admin)
grant select on public.templates, public.packages, public.addons, public.settings to anon, authenticated;
grant insert, update, delete on public.templates, public.packages, public.addons, public.settings to authenticated;
grant select, insert, update, delete on public.coupons to authenticated;

-- accounts
grant select, update on public.profiles to authenticated;

-- orders & payments (created through server functions; staff update)
grant select, update on public.orders to authenticated;
grant select on public.order_status_history to authenticated;
grant select, update on public.payments to authenticated;

-- invitations and what guests send
grant select, update on public.invitations to authenticated;
grant select, insert, update, delete on public.guests to authenticated;
grant select, delete on public.rsvps, public.guestbook to authenticated;

-- messages
grant select, insert on public.order_messages to authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.contact_messages to authenticated;

-- identity columns used by direct inserts
do $$
declare s text;
begin
  for s in
    select pg_get_serial_sequence('public.' || t, 'id')
    from unnest(array['contact_messages', 'order_messages', 'guests']) t
  loop
    if s is not null then
      execute format('grant usage, select on sequence %s to authenticated', s);
    end if;
  end loop;
  s := pg_get_serial_sequence('public.contact_messages', 'id');
  if s is not null then execute format('grant usage, select on sequence %s to anon', s); end if;
end $$;

-- ── More designs (each its own layout) ─────────────────────────────────────
insert into public.templates (slug, name, tagline, description, layout_key, tags, sort) values
  ('capiz', 'Capiz', 'Carved shutters, pearly capiz panes and piña cloth',
   'A Filipino heritage invitation: capiz-shell shutters swing open onto piña-cloth pages, with wording in Filipino and English.',
   'capiz', array['filipiniana', 'heritage', 'church'], 2),
  ('starlight', 'Starlight', 'A constellation, moon phases and a midnight sky',
   'A night-sky invitation: a constellation opening, the real moon on your wedding night, your story in moon phases.',
   'starlight', array['night', 'modern', 'romantic'], 3),
  ('the-edit', 'The Edit', 'Your wedding as a fashion magazine cover story',
   'A magazine invitation: a cover that opens into an editorial, interview, What to Wear page, credits and reply card.',
   'editorial', array['modern', 'minimal', 'playful'], 4),
  ('patisserie', 'Patisserie', 'A ribbon-tied cake box with a cake that builds itself',
   'A cake-box invitation: untie the satin bow, the lid lifts and a three-tier cake builds itself; recipe-card story, dessert-menu schedule, macaron palette and an RSVP that plates a slice.',
   'patisserie', array['playful', 'romantic', 'garden'], 5)
on conflict (slug) do nothing;

-- earlier palette-only variants are retired
update public.templates set active = false where slug in ('blush-rose', 'dusty-blue', 'terracotta');
