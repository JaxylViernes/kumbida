"""
Turn the Alitaptap artwork (art-source/alitaptap/*.png, kept out of the build) into optimised WebP files for
the site (public/templates/alitaptap/).

  forest-back, forest-middle, forest-front   portrait 9:16 scenes (middle and front have transparent centres)
  moon, jar, jar-lid, orchid                 cut-outs with transparency

Run after changing any source file:   python scripts/alitaptap-assets.py
Only the WebP files are committed; the PNGs stay in art-source/ (git-ignored).
"""
from pathlib import Path
from PIL import Image

SRC = Path('art-source/alitaptap')
OUT = Path('public/templates/alitaptap')
# name: (max width in px, quality)
JOBS = {
    'forest-back': (941, 78),
    'forest-middle': (800, 66),
    'forest-front': (800, 66),
    'moon': (560, 80),
    'jar': (520, 82),
    'jar-lid': (520, 82),
    'orchid': (440, 82),
}

OUT.mkdir(parents=True, exist_ok=True)
total = 0
for name, (maxw, q) in JOBS.items():
    src = SRC / f'{name}.png'
    if not src.exists():
        print('missing', src)
        continue
    im = Image.open(src)
    im = im.convert('RGBA' if 'A' in im.mode or im.mode == 'P' else 'RGB')
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    dst = OUT / f'{name}.webp'
    im.save(dst, 'WEBP', quality=q, method=6, alpha_quality=92)
    kb = dst.stat().st_size / 1024
    total += kb
    print(f'{name:14s} {im.width}x{im.height}  {kb:6.0f} KB')
print(f'total {total:.0f} KB')
