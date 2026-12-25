# Kislap artwork

The booth, curtains, ring light and strip are real pictures. Everything else (names, dates, labels,
stickers on the guest's strip) is live text or drawn in code, never baked into a picture.

## How the pictures get into the site

1. Put the original PNGs in `art-source/kislap/` (this folder is git-ignored, so the big files never reach the site).
2. Run `python scripts/kislap-assets.py` (needs Pillow).
3. It cleans the transparency, crops each picture to its content, and writes `<name>.webp` (1x) and
   `<name>@2x.webp` (2x) into `public/templates/kislap/`, plus `src/templates/kislap/assets.ts`
   (sizes and the measured geometry the layout uses). Commit the WebP files and `assets.ts`.

Only the **opening** pictures are preloaded; they come to about 100 KB at 1x and 250 KB at 2x:
`booth-front`, `booth-interior`, `ring-light-on`, `curtain-closed-left`, `curtain-open-left`,
`photo-strip-blank`, `st-bubble`, `st-burst`. The rest load only when needed. If a picture fails to
load, a plain CSS shape stands in for it.

## Layer order in the opening

`booth-interior` → `ring-light-on` → curtains (the left one, mirrored for the right) → `booth-front` → stickers.
`booth-front` and `booth-interior` are both 941 × 1672 and must stay registered 1:1.

## Colorways (Matcha and Ube)

The page colours already change. The pictures do not: filters make velvet look fake, so these need
new versions, drawn to the same size and position as the cherry ones:

| Picture | Needed for each colorway |
|---|---|
| `curtain-closed-left` and `curtain-open-left` | one pair per colorway |
| `booth-interior` | one per colorway (it has red glow on its sides) |
| `st-burst` | one per colorway |
| `corkboard` frame and the catalog thumbnail | one per colorway |

Everything else is colour-neutral.

## Wording and occasions

All wording lives in `src/templates/kislap/sample.ts` (`WORDS_TL` Taglish, `WORDS_EN` English,
`OCCASION_WORDS` for debut and birthday). Any line can be overridden in the invitation's `kislap.words`.
On `/demo/kislap` you can preview versions with `?lang=en&occasion=debut&colorway=matcha`, and the day of
the event with `?preview=day`.
