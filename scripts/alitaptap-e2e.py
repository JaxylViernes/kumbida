"""Browser checks for Alitaptap. Run with the dev server up:  python scripts/alitaptap-e2e.py [base] [outdir]"""
import sys, os, struct
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5232'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.environ.get('TEMP', '.'), 'al-e2e')
os.makedirs(OUT, exist_ok=True)
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)

def open_page(b, q='', w=390, h=844, init=None, **kw):
    ctx = b.new_context(viewport={'width': w, 'height': h}, accept_downloads=True, has_touch=w < 700, **kw)
    if init: ctx.add_init_script(init)
    pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'{BASE}/demo/alitaptap?{q}'); pg.wait_for_timeout(800)
    return ctx, pg, errs

def to_sections(pg):
    sk = pg.query_selector('button.al-skip')
    if sk: sk.click()
    pg.wait_for_selector('.al-sections', timeout=15000); pg.wait_for_timeout(600)

def walk(pg):
    """Scroll the page top to bottom in steps so everything reveals."""
    h = pg.evaluate("document.querySelector('.al-root').scrollHeight")
    y = 0
    while y < h:
        y += 400; pg.evaluate(f"document.querySelector('.al-root').scrollTop={y}"); pg.wait_for_timeout(60)
    pg.wait_for_timeout(1500)

def goto_sel(pg, sel):
    pg.evaluate(f"document.querySelector('{sel}').scrollIntoView()"); pg.wait_for_timeout(1200)

with sync_playwright() as p:
    b = p.chromium.launch()
    # 1. layout at several widths: no sideways scroll, 44px targets, no errors
    for w, h in [(360, 640), (390, 844), (430, 932), (820, 1180), (1440, 900)]:
        ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', w, h); to_sections(pg); walk(pg)
        ov = pg.evaluate("(()=>{const r=document.querySelector('.al-root');return r.scrollWidth-r.clientWidth})()")
        small = pg.evaluate("""()=>[...document.querySelectorAll('.al-sections button, .al-sections a.al-btn, .al-sections input:not([type=radio]), .al-sections textarea, .al-sound, .al-ghit')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<44||r.width<44)}).map(e=>e.className||e.tagName).slice(0,5)""")
        check(ov <= 0, f'{w}px: no sideways scroll ({ov})'); check(not small, f'{w}px: targets >=44px {small}'); check(not errs, f'{w}px: no console errors {errs[:2]}')
        pg.screenshot(path=f'{OUT}/walk-{w}.png'); ctx.close()
    # 2. the opening plays through and ends on the hero (fresh)
    ctx, pg, errs = open_page(b, 'fresh=1'); 
    pg.click('.al-ask button'); pg.wait_for_selector('.al-root[data-ph=jar]', timeout=8000)
    pg.click('.al-freewrap button'); pg.wait_for_selector('.al-root[data-ph=done]', timeout=25000)
    check(True, 'opening: ask -> jar -> free -> done'); check(not errs, f'opening: no errors {errs[:2]}'); ctx.close()
    # 3. RSVP yes -> firefly crosses -> share card 1080x1920
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); to_sections(pg); walk(pg)
    goto_sel(pg, '#al-rsvp')
    pg.click('.al-choice label:nth-of-type(1)'); pg.fill('.al-rsvp textarea', 'Excited na!'); pg.screenshot(path=f'{OUT}/rsvp-form.png')
    pg.click('.al-rsvp button[type=submit]'); pg.wait_for_selector('.al-done', timeout=8000); pg.wait_for_timeout(5200)
    check(pg.query_selector('.al-fdot.is-mine') is not None, 'yes: own firefly on the river'); check(pg.query_selector('.al-crowd') is not None, 'yes: rounded count shown')
    goto_sel(pg, '.al-sharebox'); pg.screenshot(path=f'{OUT}/rsvp-done.png')
    with pg.expect_download() as d: pg.click('.al-sharebox .al-actions button:nth-child(1)')
    path = f'{OUT}/card.png'; d.value.save_as(path)
    w, h = struct.unpack('>II', open(path, 'rb').read()[16:24]); check((w, h) == (1080, 1920), f'share card {w}x{h}')
    n1 = pg.inner_text('.al-fly b'); pg.click('.al-sharebox .al-actions button:nth-child(3)'); pg.wait_for_timeout(200)
    check(pg.inner_text('.al-fly b') != n1, 'shuffle picks another firefly')
    check(not errs, f'rsvp flow: no errors {errs[:2]}')
    pg.reload(); pg.wait_for_timeout(1000); to_sections(pg); walk(pg); goto_sel(pg, '#al-rsvp')
    check(pg.query_selector('.al-done') is not None and 'Tita Marites' in pg.inner_text('.al-done'), 'reload: already replied state'); ctx.close()
    # 4. decline text
    ctx, pg, errs = open_page(b, 'to=Tito%20Ben&seats=1'); to_sections(pg); walk(pg); goto_sel(pg, '#al-rsvp')
    pg.click('.al-choice label:nth-of-type(2)'); pg.click('.al-rsvp button[type=submit]'); pg.wait_for_selector('.al-done', timeout=8000)
    check('Naiintindihan ng gubat' in pg.inner_text('.al-done'), 'decline: gentle message'); check(pg.query_selector('.al-sharebox') is None, 'decline: no share card'); ctx.close()
    # 5. failed send keeps the answer and offers retry; slow send explains itself
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', init="window.__ALITAPTAP_TEST__={sendMode:'fail'}"); to_sections(pg); walk(pg); goto_sel(pg, '#al-rsvp')
    pg.click('.al-choice label:nth-of-type(1)'); pg.click('.al-rsvp button[type=submit]'); pg.wait_for_selector('.al-rsvp .al-err[role=alert]', timeout=5000)
    check('Subukan ulit' in pg.inner_text('.al-rsvp button[type=submit]'), 'failed: retry button'); check(pg.is_checked('.al-choice label:nth-of-type(1) input'), 'failed: answer kept'); ctx.close()
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', init="window.__ALITAPTAP_TEST__={sendMode:'slow'}"); to_sections(pg); walk(pg); goto_sel(pg, '#al-rsvp')
    pg.click('.al-choice label:nth-of-type(1)'); pg.click('.al-rsvp button[type=submit]'); pg.wait_for_timeout(5200)
    check('mabagal' in pg.inner_text('.al-rsvp'), 'slow: message shown'); ctx.close()
    # 6. closed RSVP, and no personal link
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', init="window.__ALITAPTAP_TEST__={rsvpClosed:true}"); to_sections(pg); walk(pg); goto_sel(pg, '#al-rsvp')
    check(pg.query_selector('.al-rsvp form') is None and 'Sarado' in pg.inner_text('.al-rsvp'), 'closed: no form, clear message'); ctx.close()
    ctx, pg, errs = open_page(b, ''); to_sections(pg); walk(pg); goto_sel(pg, '#al-rsvp')
    check(pg.query_selector('#al-nolink') is not None, 'no personal link: asks for the full name'); ctx.close()
    # 7. secrets: five creatures unlock the note; hold on the dark blooms an orchid
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); to_sections(pg); walk(pg)
    for k in range(5):
        pg.evaluate(f"document.querySelector('.al-hid.k{k}').scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(500); pg.click(f'.al-hid.k{k}', force=True); pg.wait_for_timeout(300)
    pg.wait_for_selector('.al-dialog.is-note', timeout=3000); check('Luna at Elias' in pg.inner_text('.al-dialog.is-note'), 'five creatures -> host note'); pg.screenshot(path=f'{OUT}/note.png')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300); check(pg.query_selector('.al-dialog') is None, 'Escape closes the note')
    pg.mouse.move(40, 300); pg.mouse.down(); pg.wait_for_timeout(1300); pg.mouse.up()
    check(pg.query_selector('.al-bloomup') is not None, 'hold on the dark -> orchid blooms'); ctx.close()
    # 8. lightbox with keyboard
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); to_sections(pg); walk(pg); goto_sel(pg, '.al-hollow')
    pg.click('.al-drop >> nth=0'); pg.wait_for_selector('.al-dialog.is-photo'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(200)
    check('2' in pg.inner_text('.al-lb-nav span'), 'lightbox: arrow key moves on'); pg.keyboard.press('Escape'); ctx.close()
    # 9. stress: 60 people, 30 photos, no photos, one-word and very long names
    for name, flags, q in [('60 people', "{people:60}", ''), ('30 photos', "{photos:30}", ''), ('no photos', "{noPhotos:true,noFilm:true}", ''), ('long name', "{}", 'testname=Maria%20Cristina%20Esperanza%20de%20los%20Santos-Villanueva'), ('one word', "{}", 'testname=Ligaya')]:
        for w in (360, 1440):
            ctx, pg, errs = open_page(b, q, w, 800 if w < 700 else 900, init=f"window.__ALITAPTAP_TEST__={flags}"); to_sections(pg); walk(pg)
            ov = pg.evaluate("(()=>{const r=document.querySelector('.al-root');return r.scrollWidth-r.clientWidth})()")
            check(ov <= 0 and not errs, f'{name} @{w}: no overflow, no errors ({ov}, {errs[:1]})')
            if w == 360: pg.screenshot(path=f'{OUT}/stress-{name.replace(" ", "-")}.png')
            ctx.close()
    # 10. reduced motion: the page still works, no canvas guide, a static glow instead
    ctx, pg, errs = open_page(b, 'fresh=1', reduced_motion='reduce'); 
    pg.click('.al-ask button'); pg.wait_for_selector('.al-root[data-ph=jar]', timeout=8000); pg.click('.al-freewrap button'); pg.wait_for_selector('.al-root[data-ph=done]', timeout=15000)
    check(pg.query_selector('.al-ghit') is None, 'reduced motion: no chasing guide'); check(not errs, f'reduced motion: no errors {errs[:2]}'); ctx.close()
    # 11. occasions and colorways render
    for q in ['occasion=debut', 'occasion=birthday', 'colorway=liwayway', 'colorway=buwan', 'lang=en']:
        ctx, pg, errs = open_page(b, q); to_sections(pg); walk(pg); check(not errs, f'{q}: renders, no errors {errs[:1]}'); pg.screenshot(path=f'{OUT}/v-{q.split("=")[1]}.png'); ctx.close()
    b.close()
print('\nFAILED:' if fails else '\nALL PASSED', *fails, sep='\n')
sys.exit(1 if fails else 0)
