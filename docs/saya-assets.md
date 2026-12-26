# Saya: artwork and structure

Saya draws every layer of its opening in code (`src/templates/saya/art.tsx`) until a real file arrives. To swap one in,
put a full-frame image in `art-source/saya/` using these names (all share the same square frame, centred on the flower),
then run `python scripts/saya-assets.py`. Only WebP goes in `public/templates/saya/`; the originals stay out of git.

| file | what it is |
| --- | --- |
| garden-back | the pink morning garden behind everything (portrait, covers the screen) |
| bud-closed | the closed peony bud, centred, with dew |
| petal-back / petal-side / petal-front | three rings of petals that open layer by layer, front ring flies past the camera |
| gown-skirt | the floral skirt, waist at the top edge, running off the bottom |
| gown-train | the train (reserved for the continuous gown) |
| ribbon-bow | the cherry ribbon tied round the bud (transparent PNG) |
| debutante | the demo debutante (transparent PNG). Hosts use their own cutout in the editor |

The debutante picture is never altered. Four cases: full-body cutout, waist-up cutout, ordinary portrait inside the
open flower, or none (a headless couture mannequin). The host sets the waistline and scale in the editor.

## How the page is built
- Opening: pull the ribbon (drag or tap), hold to bloom (or tap), the camera pulls back, the ribbon writes her name.
- The page below is the train of the gown: buttons, lining, lookbook, mirror, hem map, fitting tape, the Eighteens,
  swatch book, sewing table (RSVP), pockets, the ball. Empty sections disappear.
- Guests who say yes sew a flower onto the gown. `supabase/migrations/20261232000000_saya_flowers.sql` stores them
  (first name, flower, colour). Not run yet: until it is, the live gown simply shows no guest flowers.
- Tests: `python scripts/saya-e2e.py` (dev server on :5233). Dev-only hook `window.__SAYA_TEST__` pushes in failures,
  a closed RSVP, 30 photos.
