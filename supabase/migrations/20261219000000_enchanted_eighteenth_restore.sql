-- The Enchanted Eighteenth was rolled back to its painted-watercolour version:
-- restore its original catalog wording. Safe to run more than once.
update public.templates
   set tagline = 'A fairytale in flight — a butterfly debut invitation',
       description = 'A sealed envelope opens onto a lavender fairytale: her portrait framed by wings, a timeline she flies through, and all seven debut traditions — 18 roses, white roses, candles, balloons, blue bills, bills and toasts — each with its own interactive chapter. With program, gallery, venue, dress code, a wish tree and a four-step RSVP.'
 where slug = 'enchanted-eighteenth';
