-- ═══════════════════════════════════════════════════════════════════════════
--  Kumbida — add the "Isla" design to the catalog
--  Safe to run more than once.
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.templates (slug, name, tagline, description, layout_key, tags, sort) values
  ('isla', 'Isla', 'A message in a bottle, and a sunset that turns to starlight',
   'A barefoot beach wedding, from golden hour to starlight. Guests tap the cork of a bottle washed up on the sand and a rolled letter unrolls; then a striped sun hangs over a glittering sea framed by palms, and as they scroll the sky passes from sunset to dusk to a starry night. Inside: the story as airmail postcards, photos in sunset arches, a film in a brass porthole, a sailing route between venues, the day timed by the sun, a sea-glass palette, an RSVP written in the sand and wishes cast out to sea in bottles.',
   'isla', array['romantic', 'luxe', 'destination'], 10)
on conflict (slug) do nothing;
