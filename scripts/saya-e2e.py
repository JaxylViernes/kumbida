"""Browser checks for Saya. Run with the dev server up:  python scripts/saya-e2e.py [base] [outdir]"""
import sys, os, struct
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5233'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.environ.get('TEMP', '.'), 'sy-e2e')
os.makedirs(OUT, exist_ok=True)
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)

def open_page(b, q='', w=390, h=844, init=None, **kw):
    ctx = b.new_context(viewport={'width': w, 'height': h}, accept_downloads=True, has_touch=w < 700, **kw)
    if init: ctx.add_init_script(init)
    pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text and '404' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'{BASE}/demo/saya?{q}'); pg.wait_for_timeout(700)
    return ctx, pg, errs

def to_sections(pg):
    sk = pg.query_selector('button.sy-skip')
    if sk: sk.click()
    pg.wait_for_selector('.sy-sections', timeout=15000); pg.wait_for_timeout(600)

def walk(pg):
    h = pg.evaluate("document.querySelector('.sy-root').scrollHeight"); y = 0
    while y < h:
        y += 450; pg.evaluate(f"document.querySelector('.sy-root').scrollTop={y}"); pg.wait_for_timeout(50)
    pg.wait_for_timeout(1200)

def goto_sel(pg, sel):
    pg.evaluate(f"document.querySelector('{sel}').scrollIntoView()"); pg.wait_for_timeout(900)

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in [(360, 640), (390, 844), (430, 932), (820, 1180), (1440, 900)]:
        ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', w, h); to_sections(pg); walk(pg)
        ov = pg.evaluate("(()=>{const r=document.querySelector('.sy-root');return r.scrollWidth-r.clientWidth})()")
        small = pg.evaluate("""()=>[...document.querySelectorAll('.sy-sections button, .sy-sections a.sy-btn, .sy-sections input:not([type=radio]):not([type=range]), .sy-sections textarea')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<44||r.width<44)}).map(e=>(e.className||e.tagName)).slice(0,5)""")
        check(ov <= 0, f'{w}px: no sideways scroll ({ov})'); check(not small, f'{w}px: targets >=44px {small}'); check(not errs, f'{w}px: no errors {errs[:2]}')
        pg.screenshot(path=f'{OUT}/walk-{w}.png'); ctx.close()
    # the opening: pull the ribbon, hold to bloom, name written, done
    ctx, pg, errs = open_page(b, 'fresh=1')
    bx = pg.query_selector('.sy-bowhit').bounding_box(); cx, cy = bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 70, cy + 90, steps=6); pg.mouse.up()
    pg.wait_for_selector('.sy-root[data-ph=pulled]', timeout=3000); pg.wait_for_timeout(2600)
    z = pg.query_selector('.sy-holdzone').bounding_box(); pg.mouse.move(z['x'] + 200, z['y'] + 300); pg.mouse.down()
    pg.wait_for_selector('.sy-root[data-ph=reveal]', timeout=8000); pg.mouse.up()
    pg.wait_for_selector('.sy-root[data-ph=done]', timeout=12000); check(True, 'opening: ribbon -> hold -> bloom -> done'); check(not errs, f'opening: no errors {errs[:2]}'); ctx.close()
    # tap completes the bloom
    ctx, pg, errs = open_page(b, 'fresh=1'); pg.click('.sy-bowhit'); pg.wait_for_timeout(2700); pg.click('.sy-holdzone'); pg.wait_for_selector('.sy-root[data-ph=done]', timeout=14000); check(True, 'opening: a tap also completes it'); ctx.close()
    # RSVP yes -> pick flower -> sew -> highlighted on the gown -> share card
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); to_sections(pg); walk(pg); goto_sel(pg, '#sy-rsvp')
    pg.click('.sy-choice label:nth-of-type(1)'); pg.fill('.sy-rsvp textarea', 'Excited na!'); pg.click('.sy-rsvp button[type=submit]'); pg.wait_for_selector('.sy-sewing', timeout=8000)
    pg.click('.sy-kinds li:nth-child(6) button'); pg.click('.sy-colors li:nth-child(2) button'); pg.screenshot(path=f'{OUT}/rsvp-pick.png')
    n0 = pg.evaluate("document.querySelectorAll('.sy-rsvp .sy-gown g.is-mine').length")
    pg.click('.sy-sewing .sy-btn'); pg.wait_for_selector('.sy-sharebox', timeout=8000); pg.wait_for_timeout(600)
    check(pg.evaluate("document.querySelectorAll('.sy-rsvp .sy-gown g.is-mine').length") == 1 and n0 == 0, 'sewn: her flower is on the gown, highlighted')
    goto_sel(pg, '.sy-sharebox'); pg.screenshot(path=f'{OUT}/rsvp-sewn.png')
    with pg.expect_download() as d: pg.click('.sy-sharebox .sy-actions button:nth-child(1)')
    path = f'{OUT}/card.png'; d.value.save_as(path); w, h = struct.unpack('>II', open(path, 'rb').read()[16:24]); check((w, h) == (1080, 1920), f'share card {w}x{h}')
    # twirl: a swipe moves the flowers
    box = pg.query_selector('.sy-rsvp .sy-gown').bounding_box(); before = pg.evaluate("document.querySelector('.sy-rsvp .sy-gown g[transform]:not(.is-mine)').getAttribute('transform')")
    pg.mouse.move(box['x'] + 100, box['y'] + 300); pg.mouse.down(); pg.mouse.move(box['x'] + 220, box['y'] + 300, steps=8); pg.mouse.up(); pg.wait_for_timeout(300)
    after = pg.evaluate("document.querySelector('.sy-rsvp .sy-gown g[transform]:not(.is-mine)').getAttribute('transform')"); check(before != after, 'swipe twirls the skirt')
    check(not errs, f'rsvp flow: no errors {errs[:2]}')
    pg.reload(); pg.wait_for_timeout(900); to_sections(pg); walk(pg); goto_sel(pg, '#sy-rsvp'); check(pg.query_selector('.sy-done') is not None and 'Tita Marites' in pg.inner_text('.sy-done'), 'reload: already replied, flower remembered'); ctx.close()
    # decline
    ctx, pg, errs = open_page(b, 'to=Tito%20Ben&seats=1'); to_sections(pg); walk(pg); goto_sel(pg, '#sy-rsvp')
    pg.click('.sy-choice label:nth-of-type(2)'); pg.click('.sy-rsvp button[type=submit]'); pg.wait_for_selector('.sy-done', timeout=8000)
    check('Magtatabi pa rin kami ng bulaklak' in pg.inner_text('.sy-done'), 'decline: warm message'); check(pg.query_selector('.sy-sewing') is None, 'decline: no flower picker'); ctx.close()
    # failed / slow / closed / no link
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', init="window.__SAYA_TEST__={sendMode:'fail'}"); to_sections(pg); walk(pg); goto_sel(pg, '#sy-rsvp')
    pg.click('.sy-choice label:nth-of-type(1)'); pg.click('.sy-rsvp button[type=submit]'); pg.wait_for_selector('.sy-rsvp .sy-err[role=alert]', timeout=5000)
    check('subukan ulit' in pg.inner_text('.sy-rsvp button[type=submit]').lower() and pg.is_checked('.sy-choice label:nth-of-type(1) input'), 'failed: retry offered, answer kept'); ctx.close()
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', init="window.__SAYA_TEST__={sendMode:'slow'}"); to_sections(pg); walk(pg); goto_sel(pg, '#sy-rsvp')
    pg.click('.sy-choice label:nth-of-type(1)'); pg.click('.sy-rsvp button[type=submit]'); pg.wait_for_timeout(5200); check('mabagal' in pg.inner_text('.sy-rsvp'), 'slow: message shown'); ctx.close()
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2', init="window.__SAYA_TEST__={rsvpClosed:true}"); to_sections(pg); walk(pg); goto_sel(pg, '#sy-rsvp'); check(pg.query_selector('.sy-rsvp form') is None and 'Sarado' in pg.inner_text('.sy-rsvp'), 'closed: no form'); ctx.close()
    ctx, pg, errs = open_page(b, ''); to_sections(pg); walk(pg); goto_sel(pg, '#sy-rsvp'); check(pg.query_selector('#sy-nolink') is not None, 'no personal link: asks for the full name'); ctx.close()
    # the gown at 0, 46 and 200 replies
    for n in (0, 200):
        ctx, pg, errs = open_page(b, f'replies={n}&to=Tita%20Marites&seats=2'); to_sections(pg); walk(pg); goto_sel(pg, '.sy-gownbox'); pg.screenshot(path=f'{OUT}/gown-{n}.png')
        t0 = pg.evaluate("performance.now()"); pg.mouse.move(100, 300); check(not errs, f'gown with {n} replies: no errors'); ctx.close()
    # eighteen taps on the bud: the host's secret
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); to_sections(pg); walk(pg); pg.evaluate("document.querySelector('.sy-bud').scrollIntoView({block:'center'})"); pg.wait_for_timeout(500)
    for i in range(18): pg.click('.sy-bud', force=True)
    pg.wait_for_selector('.sy-dialog.is-note', timeout=3000); check('Amara' in pg.inner_text('.sy-dialog.is-note'), '18 taps -> secret message'); pg.keyboard.press('Escape'); ctx.close()
    # a person's flower opens close up, with arrows
    ctx, pg, errs = open_page(b, 'to=Tita%20Marites&seats=2'); to_sections(pg); walk(pg); goto_sel(pg, '.sy-eight')
    pg.click('.sy-flowerbtn >> nth=0'); pg.wait_for_selector('.sy-dialog.is-person'); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(200); check('2/' in pg.inner_text('.sy-dialog.is-person'), 'eighteens: arrows move between people'); pg.keyboard.press('Escape')
    pg.click('.sy-toggle >> nth=0'); check(pg.query_selector('.sy-plain') is not None, 'eighteens: plain list view'); ctx.close()
    # stress: 30 photos, long and one-word names
    for name, flags, q in [('30 photos', "{photos:30}", ''), ('long name', "{}", 'testname=Maria%20Cristina%20Esperanza%20de%20los%20Santos-Villanueva'), ('one word', "{}", 'testname=Li')]:
        for w in (360, 1440):
            ctx, pg, errs = open_page(b, q, w, 800 if w < 700 else 900, init=f"window.__SAYA_TEST__={flags}"); to_sections(pg); walk(pg)
            ov = pg.evaluate("(()=>{const r=document.querySelector('.sy-root');return r.scrollWidth-r.clientWidth})()"); check(ov <= 0 and not errs, f'{name} @{w}: no overflow, no errors ({ov}, {errs[:1]})'); ctx.close()
    # reduced motion
    ctx, pg, errs = open_page(b, 'fresh=1', reduced_motion='reduce'); pg.click('.sy-openstill'); pg.wait_for_selector('.sy-root[data-ph=done]', timeout=5000); check(not errs, 'reduced motion: single button opens it'); ctx.close()
    # colorways, language
    for q in ['colorway=sampaguita', 'colorway=bougainvillea', 'colorway=asul', 'lang=en']:
        ctx, pg, errs = open_page(b, q + '&preview=day'); to_sections(pg); walk(pg); check(not errs, f'{q}: renders {errs[:1]}'); pg.screenshot(path=f'{OUT}/v-{q.split("=")[1]}.png'); ctx.close()
    b.close()
print('\nFAILED:' if fails else '\nALL PASSED', *fails, sep='\n')
sys.exit(1 if fails else 0)
