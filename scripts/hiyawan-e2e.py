"""Browser checks for Hiyawan. Run with the dev server up:  python scripts/hiyawan-e2e.py [base] [outdir]"""
import sys, os, struct
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5230'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.environ.get('TEMP', '.'), 'hy-e2e')
os.makedirs(OUT, exist_ok=True)
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)

def open_page(b, q='', w=390, h=844, **kw):
    ctx = b.new_context(viewport={'width': w, 'height': h}, accept_downloads=True, **kw)
    pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'{BASE}/demo/hiyawan?{q}'); pg.wait_for_timeout(1200)
    return ctx, pg, errs

def to_sections(pg):
    sk = pg.query_selector('button:has-text("Laktawan"), button:has-text("Skip")')
    if sk: sk.click()
    pg.wait_for_selector('.hy-sections', timeout=15000); pg.wait_for_timeout(500)

with sync_playwright() as p:
    b = p.chromium.launch()
    # 1. layout at several widths, no sideways overflow, 44px targets
    for w, h in [(360, 640), (390, 844), (430, 932), (820, 1180), (1440, 900)]:
        ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', w, h); to_sections(pg)
        ov = pg.evaluate("(()=>{const r=document.querySelector('.hy-root');return r.scrollWidth-r.clientWidth})()")
        small = pg.evaluate("""()=>[...document.querySelectorAll('.hy-sections button, .hy-sections a.hy-btn-big, .hy-sections input:not([type=checkbox]), .hy-sections textarea')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<44||r.width<44)&&!e.closest('.hy-rail')}).map(e=>e.className||e.tagName).slice(0,5)""")
        check(ov <= 0, f'{w}px: no sideways scroll ({ov})'); check(not small, f'{w}px: targets >=44px {small}'); check(not errs, f'{w}px: no console errors {errs[:2]}')
        ctx.close()
    # 2. RSVP yes -> release -> light stick -> share card
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); to_sections(pg)
    pg.evaluate("document.querySelector('#rsvp').scrollIntoView()")
    pg.click('.hy-choice button:nth-of-type(1)'); pg.fill('.hy-field textarea', 'Excited na!'); pg.screenshot(path=f'{OUT}/rsvp-form.png')
    pg.click('button[type=submit].hy-btn-big'); pg.wait_for_selector('.hy-reward', timeout=8000)
    check(True, 'yes -> reward panel'); pg.wait_for_timeout(600)
    pg.click('.hy-toppers button:nth-child(5)'); pg.click('.hy-swatches button:nth-child(3)')
    pg.evaluate("document.querySelector('.hy-reward').scrollIntoView()"); pg.screenshot(path=f'{OUT}/rsvp-pick.png')
    pg.click('.hy-reward > .hy-btn-big'); pg.wait_for_selector('.hy-after', timeout=8000); pg.wait_for_timeout(500)
    pg.screenshot(path=f'{OUT}/rsvp-released.png')
    pg.click('.hy-after > .hy-btn-big'); pg.wait_for_selector('.hy-lm'); pg.wait_for_timeout(500); pg.screenshot(path=f'{OUT}/lightstick.png')
    for m in ('pulse', 'wave'):
        pg.click(f'.hy-lm-bar button:nth-child({2 if m=="pulse" else 3})')
    dur = pg.evaluate("getComputedStyle(document.querySelector('.hy-lm-light'),null).animationDuration")
    pg.click('.hy-lm-bar button:nth-child(2)')
    dur = pg.evaluate("getComputedStyle(document.querySelector('.hy-lm-light')).animationDuration")
    check(float(dur.replace('s', '')) >= 2.4, f'pulse period {dur} (>=2.4s)')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check(pg.query_selector('.hy-lm') is None, 'Escape closes the light stick')
    with pg.expect_download() as d: pg.click('.hy-cardbtns button:first-child')
    path = f'{OUT}/card.png'; d.value.save_as(path)
    w, h = struct.unpack('>II', open(path, 'rb').read()[16:24]); check((w, h) == (1080, 1920), f'share card {w}x{h}')
    check(not errs, f'flow: no console errors {errs[:2]}')
    # reload: already replied, light remembered
    pg.reload(); pg.wait_for_timeout(1000); to_sections(pg)
    pg.wait_for_timeout(500); pg.screenshot(path=f'{OUT}/reload.png')
    check(pg.query_selector('.hy-already') is not None and pg.query_selector('#rsvp .hy-form') is None, 'reload shows already-replied, no form')
    ctx.close()
    # 3. decline
    ctx, pg, errs = open_page(b, 'to=Tito%20Boy&seats=1'); to_sections(pg)
    pg.click('.hy-choice button:nth-of-type(2)'); pg.click('button[type=submit].hy-btn-big'); pg.wait_for_selector('.hy-panel .hy-big')
    check('Sayang' in pg.text_content('.hy-panel .hy-big'), 'decline message'); ctx.close()
    # 4. closed, failed + retry
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); pg.evaluate("window.__HIYAWAN_TEST__={rsvpClosed:true}"); ctx.close()
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); to_sections(pg)
    pg.evaluate("window.__HIYAWAN_TEST__={...(window.__HIYAWAN_TEST__||{}),sendMode:'fail'}")
    pg.click('.hy-choice button:nth-of-type(1)'); pg.click('button[type=submit].hy-btn-big'); pg.wait_for_selector('.hy-note.is-bad')
    check(pg.input_value('.hy-field textarea') == '' and pg.input_value('.hy-field input') != '', 'failed send keeps inputs, shows retry')
    ctx.close()
    # 5. no personal link
    ctx, pg, errs = open_page(b, ''); to_sections(pg)
    check(pg.query_selector('.hy-field small') is not None, 'no-link hint shown'); ctx.close()
    # 6. reduced motion: sections visible, nothing animating forever
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', reduced_motion='reduce'); to_sections(pg)
    n = pg.evaluate("document.getAnimations().filter(a=>a.effect&&a.effect.getTiming().iterations===Infinity&&a.playState==='running').length")
    check(n == 0, f'reduced motion: {n} infinite animations'); ctx.close()
    b.close()
print('\nFAILED:' if fails else '\nALL PASSED', fails)
sys.exit(1 if fails else 0)
