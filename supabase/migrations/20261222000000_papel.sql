-- ═══════════════════════════════════════════════════════════════════════════
--  Kumbida — add the "Papel" design to the catalog
--  Safe to run more than once.
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.templates (slug, name, tagline, description, layout_key, tags, sort) values
  ('papel', 'Papel', 'A hand-cut pop-up card, like a stop-motion papercraft film',
   'Made entirely of cut paper. A layered shadow-box card on a cutting mat is held shut with washi tape; pull it and the scene inside stands up sheet by sheet: sky, hills, trees, the couple''s names on a paper ribbon and a fringe of tulips. Inside: stop-motion cut-paper lettering, a story in pop-up vignettes, taped snapshots, a paint-chip dress code, a sticker-sealed RSVP and wishes sent as paper planes.',
   'papel', array['playful', 'romantic', 'garden'], 9)
on conflict (slug) do nothing;
