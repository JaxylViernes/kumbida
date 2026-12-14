-- The Enchanted Eighteenth was redesigned in torn paper: refresh its catalog wording.
update public.templates
   set tagline = 'Torn paper, painted keepsakes and an 18 you can look through',
       description = 'A debut told in layers of coloured paper. A wax seal joins two torn sheets; break it and they part to a huge die-cut 18 with her moonlit kingdom behind it. Each page lays itself over the last: her story, eighteen years of growing wings, the night, and all seven traditions, each on its own stock, from a dance card for the 18 roses to coupes along a bar for the 18 toasts.'
 where slug = 'enchanted-eighteenth';
