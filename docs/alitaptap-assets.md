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
