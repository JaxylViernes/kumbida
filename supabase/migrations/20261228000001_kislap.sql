-- ═══════════════════════════════════════════════════════════════════════════
--  Kumbida — add the "Kislap" design to the catalog
--  Safe to run more than once.
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.templates (slug, name, tagline, description, layout_key, tags, sort) values
  ('kislap', 'Kislap', 'A photobooth that prints your invitation',
   'Guests step into a photobooth. The curtain opens, the countdown ticks 3, 2, 1, the flash pops and your invitation prints out as a photo strip. Inside: a digicam countdown, a contact sheet of your story, a pile of prints, a film shown in a camera viewfinder, thermal-paper tickets, the day on a film negative, a yearbook page for the entourage, backdrop swatches for the dress code, an RSVP booth where guests can make their own photo strip, and a corkboard for the guestbook. For weddings, debuts and birthdays, in Cherry, Matcha or Ube.',
   'kislap', array['playful', 'modern', 'debut'], 11)
on conflict (slug) do nothing;
