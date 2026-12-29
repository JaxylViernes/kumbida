"""
Turn the Saya artwork (art-source/saya/*.png, kept out of the build) into optimised WebP files for the site
(public/templates/saya/). Opening images must stay under about 700 KB in total.

Each is a full-frame layer; any that is missing is drawn in code (src/templates/saya/art.tsx).
Run:   python scripts/saya-assets.py
"""
from pathlib import Path
from PIL import Image

SRC = Path('art-source/saya')
OUT = Path('public/templates/saya')
# name: (max width in px, quality)
JOBS = {'garden-back': (900, 70), 'bud-closed': (700, 78), 'petal-back': (900, 74), 'petal-side': (900, 74), 'petal-front': (900, 74),
        'gown-skirt': (900, 72), 'gown-train': (700, 70), 'ribbon-bow': (600, 80), 'debutante': (700, 80)}
OUT.mkdir(parents=True, exist_ok=True)
total = 0
for name, (maxw, q) in JOBS.items():
    src = SRC / f'{name}.png'
    if not src.exists():
        print('missing', src); continue
    im = Image.open(src); im = im.convert('RGBA' if 'A' in im.mode or im.mode == 'P' else 'RGB')
    if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    dst = OUT / f'{name}.webp'; im.save(dst, 'WEBP', quality=q, method=6, alpha_quality=92)
    kb = dst.stat().st_size / 1024; total += kb; print(f'{name}: {kb:.0f} KB')
print(f'total {total:.0f} KB')
