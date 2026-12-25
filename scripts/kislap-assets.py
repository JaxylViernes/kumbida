#!/usr/bin/env python3
"""
Turn the Kislap artwork (art-source/kislap/*.png, kept out of the build) into
optimised WebP files for the site (public/templates/kislap/), 1x and 2x, and
write src/templates/kislap/assets.ts with their sizes and measured geometry.

What it does to every picture
  - cleans the alpha: nearly-opaque pixels (AI cutouts stop at 252–254) become fully
    opaque, near-invisible fringe pixels become transparent
  - crops the transparent padding (except the booth, whose front and interior
    must stay registered 1:1 on the same canvas)
  - exports  <name>.webp (1x) and <name>@2x.webp (2x), lossy with alpha

Run after changing any source file:   python scripts/kislap-assets.py
Needs: pip install pillow numpy
"""
from __future__ import annotations

import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

SRC = Path('art-source/kislap')
OUT = Path('public/templates/kislap')
TS = Path('src/templates/kislap/assets.ts')

# name: (2x width px, quality, crop)
#   crop: 'bbox' trims transparent padding, 'none' keeps the canvas, or a (x0,y0,x1,y1) box in canvas fractions
SPECS: dict[str, tuple[int, int, object]] = {
    # ── the opening (preloaded) ──
    'booth-front': (941, 80, 'none'),
    'booth-interior': (560, 62, (0.22, 0.18, 0.78, 0.90)),
    'ring-light-on': (440, 76, 'bbox'),
    'curtain-closed-left': (420, 74, 'bbox'),
    'curtain-open-left': (190, 74, 'bbox'),
    'photo-strip-blank': (460, 78, 'bbox'),
    'st-bubble': (320, 78, 'bbox'),
    'st-burst': (320, 78, 'bbox'),
    # ── everything else (loaded when its section is near) ──
    'st-ribbon': (420, 78, 'bbox'),
    'st-shades': (420, 78, 'bbox'),
    'st-cake': (320, 78, 'bbox'),
    'st-crown': (320, 78, 'bbox'),
    'st-discoball': (320, 78, 'bbox'),
    'st-fan': (320, 78, 'bbox'),
    'st-jeepney': (320, 78, 'bbox'),
    'st-lumpia': (320, 78, 'bbox'),
    'st-parol': (320, 78, 'bbox'),
    'st-sampaguita': (320, 78, 'bbox'),
    'coin': (260, 78, 'bbox'),
    'cd-player': (300, 76, 'bbox'),
    'loupe': (480, 76, 'bbox'),
    'digicam': (540, 76, 'bbox'),
    'ticket-blank': (520, 76, 'bbox'),
    'backdrop-rail': (800, 72, 'bbox'),
    'corkboard': (780, 60, 'none'),
    'table-top': (780, 60, 'none'),
    'booth-room': (1600, 58, 'none'),
}
OPENING = ['booth-front', 'booth-interior', 'ring-light-on', 'curtain-closed-left', 'curtain-open-left', 'photo-strip-blank', 'st-bubble', 'st-burst']


def clean_alpha(im: Image.Image) -> Image.Image:
    a = np.array(im.convert('RGBA'))
    al = a[:, :, 3]
    al[al < 12] = 0
    al[al >= 244] = 255
    a[:, :, 3] = al
    a[al == 0, :3] = 0
    return Image.fromarray(a, 'RGBA')


def bbox(im: Image.Image, thr=24):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > thr)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def components(mask: np.ndarray):
    h, w = mask.shape
    lab = np.zeros((h, w), int)
    n = 0
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not lab[y, x]:
                n += 1
                q = deque([(y, x)])
                lab[y, x] = n
                while q:
                    cy, cx = q.popleft()
                    for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n
                            q.append((ny, nx))
    return lab, n


def holes(im: Image.Image, minfrac: float, scale=0.15):
    """Transparent regions fully enclosed by the picture (windows, doorways), as fractions of the image."""
    w, h = im.size
    a = np.array(im.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.BILINEAR))[:, :, 3]
    hh, ww = a.shape
    lab, n = components(a < 8)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    out = []
    for i in range(1, n + 1):
        if i in border:
            continue
        ys, xs = np.where(lab == i)
        if len(ys) >= minfrac * ww * hh:
            out.append((xs.min() / ww, ys.min() / hh, (xs.max() + 1) / ww, (ys.max() + 1) / hh))
    return sorted(out, key=lambda r: (round(r[1], 2), r[0]))


def save(im: Image.Image, path: Path, q: int, alpha: bool):
    if alpha:
        im.save(path, 'WEBP', quality=q, alpha_quality=85, method=6)
    else:
        im.convert('RGB').save(path, 'WEBP', quality=q, method=6)


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    meta: dict[str, dict] = {}
    geo: dict[str, object] = {}
    total = {'1x': 0, '2x': 0}
    for name, (w2, q, crop) in SPECS.items():
        src = SRC / f'{name}.png'
        if not src.exists():
            print(f'  missing {src}', file=sys.stderr)
            continue
        im = Image.open(src)
        alpha = im.mode in ('RGBA', 'LA', 'P') and name not in ('corkboard', 'table-top', 'booth-room', 'booth-interior')
        im = clean_alpha(im) if alpha else im.convert('RGB')
        W, H = im.size
        box = (0, 0, W, H)
        if crop == 'bbox':
            box = bbox(im)
        elif isinstance(crop, tuple):
            box = (int(crop[0] * W), int(crop[1] * H), int(crop[2] * W), int(crop[3] * H))
        im = im.crop(box)
        if name == 'booth-front':
            r = holes(clean_alpha(Image.open(src)), 0.01)
            geo['boothOpening'] = [round(v, 4) for v in r[0]] if r else None
        if name == 'photo-strip-blank':
            geo['stripWindows'] = [[round(v, 4) for v in r] for r in holes(im, 0.01)]
        if name == 'booth-interior':
            geo['interiorBox'] = [round(c, 4) for c in crop]  # fractions of the booth canvas
        if name == 'curtain-closed-left':
            # keep only the left 56 % of the panel: the halves meet in the middle of the opening
            keep = int(im.width * 0.56)
            im = im.crop((0, 0, keep, im.height))
        w2 = min(w2, im.width)
        h2 = round(im.height * w2 / im.width)
        w1, h1 = round(w2 / 2), round(h2 / 2)
        for label, (w, h), suffix in (('2x', (w2, h2), '@2x'), ('1x', (w1, h1), '')):
            f = OUT / f'{name}{suffix}.webp'
            save(im.resize((w, h), Image.LANCZOS), f, q, alpha)
            total[label] += f.stat().st_size if name in OPENING else 0
        meta[name] = {'w': w1, 'h': h1, 'src': [W, H], 'box': list(box)}
        print(f'{name:22s} {w1:4d}x{h1:<4d} 1x {(OUT / (name + ".webp")).stat().st_size // 1024:4d} KB   2x {(OUT / (name + "@2x.webp")).stat().st_size // 1024:4d} KB')
    print(f"\nOpening assets total:  1x {total['1x'] // 1024} KB   2x {total['2x'] // 1024} KB   (budget 500 KB)")

    TS.write_text(
        '/* Generated by scripts/kislap-assets.py. Do not edit by hand. */\n'
        f'export const ART = {json.dumps(meta, indent=2)} as const;\n\n'
        f'export const OPENING_ART = {json.dumps(OPENING)} as const;\n\n'
        f'export const GEO = {json.dumps(geo, indent=2)} as const;\n',
        encoding='utf8',
    )
    return 0


if __name__ == '__main__':
    sys.exit(main())
