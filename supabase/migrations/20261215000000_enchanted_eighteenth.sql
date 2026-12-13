-- ═══════════════════════════════════════════════════════════════════════════
--  Kumbida — add "The Enchanted Eighteenth" debut design to the catalog
--  Safe to run more than once.
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.templates (slug, name, tagline, description, layout_key, tags, sort) values
  ('enchanted-eighteenth', 'The Enchanted Eighteenth', 'A fairytale in flight — a butterfly debut invitation',
   'A sealed envelope opens onto a lavender fairytale: her portrait framed by wings, a timeline she flies through, and all seven debut traditions — 18 roses, white roses, candles, balloons, blue bills, bills and toasts — each with its own interactive chapter. With program, gallery, venue, dress code, a wish tree and a four-step RSVP.',
   'debut', array['debut', 'luxe', 'romantic'], 7)
on conflict (slug) do nothing;
