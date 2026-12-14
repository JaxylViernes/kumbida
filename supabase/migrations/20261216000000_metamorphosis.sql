-- ═══════════════════════════════════════════════════════════════════════════
--  Kumbida — add the "Metamorphosis" debut design to the catalog
--  Safe to run more than once.
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.templates (slug, name, tagline, description, layout_key, tags, sort) values
  ('metamorphosis', 'Metamorphosis', 'A modern debut told as a butterfly’s becoming',
   'A contemporary fairytale in daylight and iridescent Morpho blue: a holographic invitation pass that opens into wings, a scroll-scrubbed chrysalis that unfolds into her name, her story as a butterfly specimen, a sideways journey through her years, an odometer countdown, all seven debut traditions as “The Eighteen”, an hour-by-hour program, a drawn route to the venue, wishes released as butterflies and an RSVP that ends in a burst of wings.',
   'metamorphosis', array['debut', 'modern', 'playful'], 8)
on conflict (slug) do nothing;
