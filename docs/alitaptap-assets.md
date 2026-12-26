# Alitaptap artwork

The seven original PNGs live in `art-source/alitaptap/` (git-ignored; never put them in `public/`):

| File | Used for |
| --- | --- |
| `forest-back.png` | The distant forest, mist and the lit bahay kubo (opaque, 9:16) |
| `forest-middle.png` | Balete trunks and ferns framing the sides; transparent centre. It parts when the guest says "Tabi-tabi po" |
| `forest-front.png` | Dark foreground leaves at the edges; also parts |
| `moon.png` | The moon, with its own soft glow. It "opens" like an eye |
| `jar.png`, `jar-lid.png` | The jar and the brass lid the guest turns |
| `orchid.png` | Waling-waling orchids; they glow as the firefly passes |

After changing any of them run:

    python scripts/alitaptap-assets.py

It writes optimised WebP to `public/templates/alitaptap/` (about 0.9 MB in all). Commit the WebP, not the PNGs.

The three forest scenes are portrait. On a phone they cover the screen; on a wide screen they are repeated and
mirrored so the edges meet, which makes a wide forest rather than a stretched phone picture. Keep each scene's
left and right edges visually quiet so the mirror seam doesn't show.

If a file is missing, a drawn stand-in takes its place (`src/templates/alitaptap/art.tsx`).
Lid and jar geometry (`--lid-bottom`, the jar's width) are CSS variables in `alitaptap.css`.

## What is in the page (Steps B to E)

- **Opening:** ask, answer, jar, free, write, awake (see `AlitaptapApp.tsx`). Skip, or any later visit, goes straight to the hero. On the event day the forest opens already awake.
- **The guide** is one canvas firefly (`Fireflies.ts`). After the opening it follows the nearest `[data-guide]` anchor, hurries when you scroll fast, circles when tapped, sleeps after 20 s. With reduced motion it is replaced by a static glow beside each anchor.
- **Sections** (`Parts.tsx`, `Rsvp.tsx`, lazy-loaded as `Sections`): moon countdown, trail, hollow, pool, two houses, order, keepers, what the forest wears, river (RSVP), whispers, clearing. A section with nothing to show does not render.
- **Secrets** (`Secrets.tsx`): hold on the dark for an orchid, five hidden creatures unlock the host note (only if a note exists), draw a circle and the fireflies follow.
- **Sound** (`sound.ts`) is synthesised in the browser (no audio files, nothing to license) and off by default.
- **Share card** (`share.ts`) is drawn on the guest's device at 1080 x 1920 and never uploaded.
- **Count:** `supabase/migrations/20261231000000_alitaptap_count.sql` adds `firefly_count(p_slug)`. Not run yet; until it is, the rounded count simply stays hidden.
- **Tests:** `python scripts/alitaptap-e2e.py` (dev server on :5232). The dev-only `window.__ALITAPTAP_TEST__` hook feeds in 60 people, 30 photos, no photos, a failing or slow send, a closed RSVP.
