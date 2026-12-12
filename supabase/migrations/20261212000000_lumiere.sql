-- ═══════════════════════════════════════════════════════════════════════════
--  Kumbida — add the "Lumière" design to the catalog
--  Safe to run more than once.
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.templates (slug, name, tagline, description, layout_key, tags, sort) values
  ('lumiere', 'Lumière', 'A laser-cut gatefold that opens onto a glowing garden',
   'Navy gatefold doors gilded with foliage and the couple''s initials, held shut by a gold wax seal. Break the seal and the doors open onto a layered paper-cut garden with string lights, a lit pavilion and the couple in its doorway.',
   'lumiere', array['luxe', 'night', 'garden'], 6)
on conflict (slug) do nothing;
