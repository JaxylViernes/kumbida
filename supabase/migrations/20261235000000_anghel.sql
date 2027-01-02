-- Kumbida · add the "Munting Anghel" (christening) design to the catalog.
-- Without this row nobody can order it. Safe to run more than once.

insert into public.templates (slug, name, tagline, description, layout_key, tags, sort) values
  ('anghel', 'Munting Anghel', 'A nursery-soft christening, with your baby on every page',
   'A christening invitation that feels like a nursery. Guests tap the blanket, the baby wakes, the clouds part and the baby''s name tumbles in on alphabet blocks. Then the baby''s portrait, a month-by-month photo album, little moments on a clothesline, a count of sleeps, the church and the party, parents and godparents, and a reply that sends a balloon up.',
   'anghel', array['christening', 'playful', 'cute'], 15)
on conflict (slug) do nothing;
