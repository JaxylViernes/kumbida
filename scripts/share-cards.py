"""
Make the 1200x630 link-preview cards (Messenger, Viber, Facebook) for the storefront and the older demos.
Each card: the template's name and tagline on the left, a phone showing its opening screen on the right.

Needs the dev server running (npx vite --port 5240) and Playwright:   python scripts/share-cards.py
Writes public/previews/<slug>-envelope.jpg and public/previews/site-card.jpg.
Newer templates (kislap, hiyawan, alitaptap, saya) have hand-made cards and are left alone.
"""
import re, sys, io, base64
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'previews'
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5240'
SKIP = {'kislap', 'hiyawan', 'alitaptap', 'saya'}

reg = (ROOT / 'src/templates/registry.ts').read_text(encoding='utf8')
T = []
for m in re.finditer(r"slug: '([\w-]+)',\s*name: '([^']+)',[^{}]{0,200}?tagline: '((?:[^'\\]|\\.)*)'", reg):
    T.append(dict(slug=m[1], name=m[2], tag=m[3].replace("\\'", "’")))

def lum(c): return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255
def uri(im, q=88):
    b = io.BytesIO(); im.convert('RGB').save(b, 'JPEG', quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

CSS = """*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;font-family:Georgia,'Times New Roman',serif}
.card{position:relative;width:1200px;height:630px;overflow:hidden}
.brand{position:absolute;left:72px;top:56px;font:600 22px/1 Georgia,serif;letter-spacing:.34em;text-transform:uppercase;opacity:.8}
.copy{position:absolute;left:72px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center}
h1{font-weight:500;font-size:92px;line-height:1;letter-spacing:-.01em}
h1.long{font-size:70px}
p{margin-top:26px;font-size:34px;line-height:1.3;font-style:italic;opacity:.82;max-width:560px}
.cta{position:absolute;left:72px;bottom:54px;font:600 19px/1 Georgia,serif;letter-spacing:.22em;text-transform:uppercase;opacity:.65}
.phone{position:absolute;right:92px;top:58px;width:330px;height:660px;border-radius:44px;padding:10px;background:#1c1c1c;box-shadow:0 40px 80px -20px rgba(0,0,0,.5),0 0 0 2px rgba(255,255,255,.12) inset;transform:rotate(3deg)}
.phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:36px;display:block}
"""

def card(t, shot, bg, fg):
    long = ' long' if len(t['name']) > 14 else ''
    return f"""<style>{CSS}</style><div class="card" style="background:{bg};color:{fg}">
<div class="brand">Kumbida</div>
<div class="copy"><h1 class="{long.strip()}">{t['name']}</h1><p>{t['tag']}</p></div>
<div class="cta">Tap to open the invitation</div>
<div class="phone"><img src="{uri(shot)}"></div></div>"""

def site_card(shots):
    fan = ''
    for i, s in enumerate(shots):
        x = 600 + i * 128; rot = (i - 1.5) * 7; y = 70 + abs(i - 1.5) * 18
        fan += f'<div style="position:absolute;left:{x}px;top:{y}px;width:210px;height:430px;border-radius:30px;padding:7px;background:#1c1c1c;transform:rotate({rot}deg);box-shadow:0 30px 60px -18px rgba(0,0,0,.55)"><img src="{uri(s)}" style="width:100%;height:100%;object-fit:cover;object-position:top;border-radius:24px;display:block"></div>'
    return f"""<style>{CSS}h1{{font-size:76px}}p{{font-size:30px}}</style><div class="card" style="background:linear-gradient(135deg,#414638,#2c2f26);color:#f3ede2">
<div class="brand" style="color:#d9c07a;opacity:1">Kumbida</div>
<div class="copy" style="width:480px"><h1>Digital invitations</h1><p>For weddings and debuts, with RSVPs, wishes and maps.</p></div>
<div class="cta" style="opacity:.7">kumbidainvitations.com</div>{fan}</div>"""

with sync_playwright() as pw:
    b = pw.chromium.launch()
    shots = {}
    for t in T:
        ctx = b.new_context(viewport={'width': 390, 'height': 780}, device_scale_factor=2, user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148')
        pg = ctx.new_page()
        pg.goto(f"{BASE}/demo/{t['slug']}?fresh=1", wait_until='load')
        pg.wait_for_timeout(4500)
        shots[t['slug']] = Image.open(io.BytesIO(pg.screenshot()))
        ctx.close()
    r = b.new_context(viewport={'width': 1200, 'height': 630}).new_page()
    for t in T:
        if t['slug'] in SKIP: continue
        im = shots[t['slug']]
        px = im.convert('RGB').resize((1, 1), Image.LANCZOS).getpixel((0, 0))
        edge = im.convert('RGB').crop((0, 0, im.width, 40)).resize((1, 1), Image.LANCZOS).getpixel((0, 0))
        dark = lum(edge) < .45
        # a soft backdrop drawn from the invitation's own colours
        bg = f"linear-gradient(135deg, rgb{edge}, rgb{tuple(int(c*.82) for c in px)})" if dark else f"linear-gradient(135deg, rgb{tuple(min(255,int(c*1.04)) for c in edge)}, rgb{tuple(int(c*.9) for c in px)})"
        fg = '#f6efe2' if lum(tuple(int((a+b)/2) for a, b in zip(edge, px))) < .5 else '#2e2a22'
        r.set_content(card(t, im, bg, fg)); r.wait_for_timeout(150)
        r.screenshot(path=str(OUT / f"{t['slug']}-envelope.jpg"), type='jpeg', quality=86)
        print('card', t['slug'])
    pick = [shots[s] for s in ('capiz', 'isla', 'enchanted-garden', 'the-edit') if s in shots]
    r.set_content(site_card(pick)); r.wait_for_timeout(150)
    r.screenshot(path=str(OUT / 'site-card.jpg'), type='jpeg', quality=86)
    b.close()
