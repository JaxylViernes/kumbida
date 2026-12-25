# Hiyawan artwork

The six original PNGs live in `art-source/hiyawan/` (git-ignored; never put them in `public/`):

| File | Used for |
| --- | --- |
| `ticket-blank.png` | The foil ticket in the opening (landscape art, rotated upright and cut at the perforation into main + stub) |
| `arena-dark.png` | The arena behind the hero |
| `stage-truss.png` | The truss and moving heads over the hero (the beams start at the heads) |
| `led-wall.png` | The LED wall frame, hero and the short-film section |
| `crowd-front.png` | The silhouetted front rows, hero and film section |
| `light-stick.png` | The crowd's light sticks and the merch booth (tinted on a canvas) |

After changing any of them run:

    python scripts/hiyawan-assets.py

It writes optimised WebP (1x and @2x) to `public/templates/hiyawan/` and regenerates
`src/templates/hiyawan/assets.ts` (sizes and the ticket geometry). The opening's art totals about
130 KB at 1x and 360 KB at 2x (budget 500 KB). Commit the WebP and `assets.ts`, not the PNGs.

Colorways (Bughaw, Rosas) reuse the same art: the arena is greyscaled and tinted with CSS and the
front crowd is hue-rotated, so only one set of files is shipped.

## Checks

With the dev server running: `python scripts/hiyawan-e2e.py http://localhost:5230 <output folder>`
(layouts at 360–1440 px, 44 px targets, the RSVP and light-stick flow, the 1080×1920 share card,
decline / failed / already-replied states and reduced motion).

## Backend

`supabase/migrations/20261229000000_hiyawan_crowd.sql` adds `crowd_count(slug)`, the rounded
"mga N" figure. Without it the count simply doesn't show; everything else works.
