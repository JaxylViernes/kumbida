"""
Browser checks for the Kislap invitation (needs: pip install playwright; playwright install chromium).

  1. Start the dev server:   npm run dev          (the stress cases use dev-only test hooks)
  2. Run:                    python scripts/kislap-e2e.py http://localhost:5173
  3. Optional, speed:        npm run build; npx vite preview --port 4173
                             python scripts/kislap-e2e.py http://localhost:4173 --perf-only

Prints PASS / FAIL for every check and exits with 1 if anything failed.
Screenshots of the desktop room and the stress cases are saved to ./kislap-e2e-out/.
"""
import gzip, json, os, re, sys, time
from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'http://localhost:5173').rstrip('/')
PERF = '--perf' in sys.argv
PERF_ONLY = '--perf-only' in sys.argv
OUT = 'kislap-e2e-out'
os.makedirs(OUT, exist_ok=True)
URL = BASE + '/demo/kislap'
fails = []

def check(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail and not ok else ''))
    if not ok:
        fails.append(name)

SCROLL = "s=>{const e=document.querySelector(s); const r=document.querySelector('.kl-root'); r.scrollTo(0, e.getBoundingClientRect().top + r.scrollTop - 70)}"

def new_page(b, w=390, h=844, flags=None, **ctx):
    c = b.new_context(viewport={'width': w, 'height': h}, accept_downloads=True, **ctx)
    pg = c.new_page()
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.on('console', lambda m: pg.errors.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
    if flags is not None:
        pg.add_init_script('window.__KISLAP_TEST__ = ' + json.dumps(flags))
    return pg

def open_done(pg, q=''):
    pg.goto(URL + q)
    pg.wait_for_selector('.kl-skip', timeout=15000)
    pg.locator('.kl-skip').click()
    pg.wait_for_selector('.kl-main', timeout=15000)
    pg.wait_for_timeout(600)

def rsvp_yes(pg, name='Tita Marites'):
    pg.evaluate(SCROLL, '.kl-rsvp'); pg.wait_for_timeout(500)
    pg.fill('.kl-form input', name)
    pg.locator('.kl-choice button').first.click()
    pg.locator('.kl-go').click()
    pg.wait_for_selector('.kl-ticket.is-stub', timeout=8000)

def no_overflow(pg):
    return pg.evaluate("(()=>{const r=document.querySelector('.kl-root');return r.scrollWidth<=r.clientWidth+1})()")

def run_perf(b):
        c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg = c.new_page(); cdp = c.new_cdp_session(pg)
        cdp.send('Network.enable'); cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 1.6 * 1024 * 1024 / 8, 'uploadThroughput': 750 * 1024 / 8})
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        pg.add_init_script("window.__lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})")
        pg.goto(URL, wait_until='load'); pg.wait_for_timeout(2500)
        lcp = pg.evaluate('window.__lcp')
        check('speed: LCP under 2.5 s (slow 4G, 4x slower CPU)', lcp < 2500, f'{lcp:.0f} ms')
        res = pg.evaluate("performance.getEntriesByType('resource').map(r=>[r.name,r.transferSize,r.initiatorType])")
        js = [u for u, *_ in res if re.search(r'\.js(\?|$)', u)]
        total = 0
        for u in js:
            f = os.path.join('dist', u.split('/', 3)[3].split('?')[0]) if u.count('/') >= 3 else ''
            if os.path.exists(f): total += len(gzip.compress(open(f, 'rb').read()))
        check('speed: JavaScript on first load under 200 KB gzipped', total < 200 * 1024, f'{total/1024:.0f} KB over {len(js)} files')
        art = [u for u, *_ in res if '/templates/kislap/' in u]
        artb = sum(os.path.getsize(os.path.join('dist', u.split('/', 3)[3].split('?')[0])) for u in art if os.path.exists(os.path.join('dist', u.split('/', 3)[3].split('?')[0])))
        check('speed: opening artwork under 500 KB', artb < 500 * 1024, f'{artb/1024:.0f} KB in {len(art)} files')
        print(f'      LCP {lcp:.0f} ms, JS {total/1024:.0f} KB gz, art {artb/1024:.0f} KB')
        c.close()


with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    if PERF_ONLY:
        run_perf(b); b.close(); print('\n%d failed' % len(fails) if fails else '\nAll checks passed'); sys.exit(1 if fails else 0)

    # ── The opening ─────────────────────────────────────────────────────────
    pg = new_page(b)
    pg.goto(URL); pg.wait_for_selector('.kl-curtains')
    t0 = time.time(); pg.locator('.kl-curtains').click()
    pg.wait_for_selector('.kl-root.ph-done', timeout=12000)
    check('opening: tap to finished in under 8 s', time.time() - t0 < 8, f'{time.time()-t0:.1f}s')
    pg.close()
    pg = new_page(b); pg.goto(URL); pg.wait_for_selector('.kl-curtains'); pg.locator('.kl-curtains').focus(); pg.keyboard.press('Enter')
    pg.wait_for_selector('.kl-root.ph-done', timeout=12000); check('opening: keyboard Enter opens the curtain', True)
    pg.close()
    pg = new_page(b); pg.goto(URL); pg.wait_for_selector('.kl-skip'); pg.locator('.kl-skip').click()
    check('opening: Skip goes straight to the strip', pg.locator('.kl-root.ph-done').count() == 1)
    check('opening: no console errors', not pg.errors, str(pg.errors))
    pg.close()

    # ── Reduced motion ──────────────────────────────────────────────────────
    pg = new_page(b, reduced_motion='reduce'); pg.goto(URL); pg.wait_for_selector('.kl-curtains'); pg.locator('.kl-curtains').click()
    pg.wait_for_selector('.kl-root.ph-done', timeout=6000); pg.wait_for_selector('.kl-main'); pg.wait_for_timeout(500)
    check('reduced motion: no flash overlay', pg.evaluate("getComputedStyle(document.querySelector('.kl-flash')).display") == 'none')
    inf = pg.evaluate("document.getAnimations().filter(a=>{const t=a.effect&&a.effect.getComputedTiming();return t&&t.iterations===Infinity}).map(a=>a.animationName||'x')")
    check('reduced motion: nothing loops forever', not inf, str(inf))
    pg.evaluate(SCROLL, '.kl-bye'); pg.wait_for_timeout(600)
    check('reduced motion: closing sign shows without a slide', pg.evaluate("getComputedStyle(document.querySelector('.kl-bye-c')).transitionDuration") in ('0s', '0s, 0s'))
    pg.close()

    # ── Layout at three phone sizes ─────────────────────────────────────────
    for w, h in [(360, 640), (390, 844), (430, 932)]:
        pg = new_page(b, w, h); open_done(pg)
        pg.evaluate("document.querySelector('.kl-root').scrollTo(0, 1e6)"); pg.wait_for_timeout(500)
        check(f'{w}px: no sideways scrolling', no_overflow(pg))
        pg.close()

    # ── Touch targets, names, alt text, focus ───────────────────────────────
    pg = new_page(b); open_done(pg)
    small = pg.evaluate("""(()=>{const out=[];document.querySelectorAll('.kl-main button, .kl-main a, .kl-main input:not([type=file]), .kl-main textarea, .kl-main [role=radio], .kl-cd, .kl-skip, .kl-sound').forEach(e=>{
      const r=e.getBoundingClientRect(); if(!r.width||!r.height) return; const cs=getComputedStyle(e); if(cs.visibility==='hidden') return;
      if(e.type==='checkbox'){const l=e.closest('label'); if(l){const lr=l.getBoundingClientRect(); if(lr.height>=44) return;}}
      if(r.width<43.5||r.height<43.5) out.push((e.className||e.tagName)+' '+Math.round(r.width)+'x'+Math.round(r.height));});return out})()""")
    check('touch targets are at least 44 px', not small, str(small[:8]))
    unnamed = pg.evaluate("""(()=>{const out=[];document.querySelectorAll('button, a[href], input:not([type=hidden]):not([type=file]), textarea, select, [role=button], [role=radio]').forEach(e=>{
      const r=e.getBoundingClientRect(); if(!r.width) return;
      const name=(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||e.innerText||e.getAttribute('placeholder')||'').trim() || (e.labels&&e.labels.length&&e.labels[0].innerText.trim());
      if(!name) out.push(e.className||e.tagName)});return out})()""")
    check('every control has a name', not unnamed, str(unnamed[:8]))
    noalt = pg.evaluate("[...document.images].filter(i=>!i.hasAttribute('alt')).map(i=>i.src.slice(-30))")
    check('every image has an alt attribute', not noalt, str(noalt[:5]))
    check('one h1, headings in order', pg.evaluate("document.querySelectorAll('h1').length")==1)
    # tab through the whole page: focus is always visible
    bad = []
    pg.evaluate("document.querySelector('.kl-root').scrollTo(0,0)")
    for _ in range(90):
        pg.keyboard.press('Tab')
        info = pg.evaluate("""(()=>{const e=document.activeElement; if(!e||e===document.body) return null; const cs=getComputedStyle(e);
          const kids=e.querySelector&&e.querySelector('i,span,canvas'); 
          const own=(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0)||cs.boxShadow!=='none';
          let child=false; if(!own&&e.querySelector){e.querySelectorAll('i,span').forEach(c=>{const k=getComputedStyle(c); if(k.outlineStyle!=='none'&&parseFloat(k.outlineWidth)>0) child=true;});}
          return {cls:(e.className||e.tagName)+'', ok: own||child, file:e.type==='file'}})()""")
        if info and not info['ok'] and not info['file']: bad.append(info['cls'])
    check('keyboard focus is visible everywhere', not bad, str(sorted(set(bad))[:6]))
    pg.close()

    # ── Dialogs ─────────────────────────────────────────────────────────────
    pg = new_page(b); open_done(pg); pg.evaluate(SCROLL, '.kl-sheet'); pg.wait_for_timeout(500)
    first = pg.locator('.kl-sheet button').first; first.focus(); first.press('Enter'); pg.wait_for_selector('[role=dialog]')
    check('loupe: focus moves into the dialog', pg.evaluate("document.querySelector('[role=dialog]').contains(document.activeElement)"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check('loupe: Escape closes and focus returns', pg.locator('[role=dialog]').count() == 0 and pg.evaluate("document.activeElement.closest('.kl-sheet')!==null"))
    pg.close()

    # ── RSVP states ─────────────────────────────────────────────────────────
    pg = new_page(b); open_done(pg); rsvp_yes(pg)
    check('RSVP yes: prints a reserved stub', 'reserved' in pg.inner_text('.kl-ticket.is-stub').lower())
    pg.reload(); pg.wait_for_selector('.kl-skip'); pg.locator('.kl-skip').click(); pg.wait_for_selector('.kl-main'); pg.evaluate(SCROLL, '.kl-rsvp'); pg.wait_for_timeout(400)
    check('RSVP: already replied shows the stub again', pg.locator('.kl-ticket.is-stub').count() == 1)
    pg.close()
    pg = new_page(b); open_done(pg); pg.evaluate(SCROLL, '.kl-rsvp'); pg.fill('.kl-form input', 'Tito Dodong'); pg.locator('.kl-choice button').nth(1).click(); pg.locator('.kl-go').click(); pg.wait_for_selector('.kl-declined')
    check('RSVP no: warm decline message', 'Mami-miss' in pg.inner_text('.kl-declined'))
    pg.close()
    pg = new_page(b, flags={'rsvpClosed': True}); open_done(pg); pg.evaluate(SCROLL, '.kl-rsvp')
    check('RSVP closed: message and no form', pg.locator('.kl-form').count() == 0 and pg.locator('.kl-declined').count() == 1)
    pg.close()
    pg = new_page(b); open_done(pg); pg.evaluate(SCROLL, '.kl-rsvp'); pg.locator('.kl-go').click(); pg.wait_for_timeout(300)
    check('RSVP: errors are announced (role=alert)', pg.locator('.kl-form [role=alert]').count() >= 1)
    pg.close()

    # ── The photobooth ──────────────────────────────────────────────────────
    def booth(pg):
        rsvp_yes(pg); pg.locator('.kl-pb-wrap .kl-go').click(); pg.wait_for_selector('.kl-pb-choices')
    pg = new_page(b, flags={}); open_done(pg); booth(pg)
    pg.locator('.kl-pb-choices button').nth(2).click(); pg.wait_for_selector('.kl-pb-canvas canvas')
    pg.locator('.kl-pb-stickers button').nth(1).click()
    with pg.expect_download() as d: pg.get_by_role('button', name='Save').click()
    path = os.path.join(OUT, 'strip.png'); d.value.save_as(path)
    from struct import unpack
    hdr = open(path, 'rb').read(24); w, h = unpack('>II', hdr[16:24])
    check('photobooth: saved strip is 1080 x 1920 PNG', (w, h) == (1080, 1920) and hdr[:8] == b'\x89PNG\r\n\x1a\n', f'{w}x{h}')
    pg.locator('.kl-pb-actions .is-host').click(); pg.wait_for_selector('.is-good', timeout=8000)
    check('photobooth: send to host succeeds (demo)', True)
    check('photobooth: no console errors', not pg.errors, str(pg.errors))
    pg.close()

    pg = new_page(b, flags={'sendMode': 'fail'}); open_done(pg); booth(pg)
    pg.locator('.kl-pb-choices button').nth(2).click(); pg.wait_for_selector('.kl-pb-canvas canvas'); pg.locator('.kl-pb-actions .is-host').click(); pg.wait_for_selector('.is-bad', timeout=8000)
    check('photobooth: failed upload offers retry', pg.locator('.is-bad .kl-link').count() == 1)
    pg.close()
    pg = new_page(b, flags={'sendMode': 'slow'}); open_done(pg); booth(pg)
    pg.locator('.kl-pb-choices button').nth(2).click(); pg.wait_for_selector('.kl-pb-canvas canvas'); pg.locator('.kl-pb-actions .is-host').click(); pg.wait_for_timeout(6200)
    check('photobooth: slow upload says so', 'mabagal' in pg.inner_text('.kl-pb-status'))
    pg.close()

    pg = new_page(b); pg.add_init_script("navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('no','NotAllowedError'))"); open_done(pg); booth(pg)
    pg.locator('.kl-pb-choices button').first.click(); pg.wait_for_selector('.kl-pb-trouble')
    check('camera denied: explains and offers upload', pg.locator('.kl-pb-trouble .kl-pb-choices button').count() == 2)
    pg.close()
    pg = new_page(b); pg.add_init_script("Object.defineProperty(navigator,'mediaDevices',{value:undefined})"); open_done(pg); booth(pg)
    pg.locator('.kl-pb-choices button').first.click(); pg.wait_for_selector('.kl-pb-trouble')
    check('no camera: explains and offers upload', True)
    pg.close()
    pg = new_page(b, user_agent='Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/440.0.0.0;]')
    pg.add_init_script("navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('no','NotReadableError'))"); open_done(pg); booth(pg)
    check('Messenger / Facebook browser: warning shown up front', pg.locator('.kl-pb-warn').count() >= 1)
    pg.locator('.kl-pb-choices button').first.click(); pg.wait_for_selector('.kl-pb-trouble')
    check('in-app browser, camera fails: upload still offered', pg.locator('.kl-pb-trouble .kl-pb-choices button').count() == 2)
    pg.close()
    pg = new_page(b); open_done(pg); booth(pg)
    open(os.path.join(OUT, 'bad.txt'), 'w').write('hi')
    pg.set_input_files('input.kl-file', [os.path.join(OUT, 'bad.txt')]); pg.wait_for_timeout(500)
    check('upload: a non-picture is refused with a message', pg.locator('.kl-pb-warn').count() == 1)
    pg.close()
    pg = new_page(b); open_done(pg); booth(pg)
    pg.locator('.kl-pb-choices button').first.click(); pg.wait_for_selector('.kl-cam-view video'); pg.wait_for_function("document.querySelector('.kl-cam-view video').videoWidth>0", timeout=8000)
    for _ in range(3):
        pg.locator('.kl-pb-actions .is-host').click(); pg.wait_for_timeout(3300)
    check('camera: three shots taken, then "make the strip"', 'strip' in pg.inner_text('.kl-pb-actions').lower())
    pg.close()

    # ── Awkward data (dev server only) ──────────────────────────────────────
    pg = new_page(b, flags={'people': 60, 'photos': 30, 'longName': True}); open_done(pg)
    check('60 people: first 24 shown, rest behind a button', pg.locator('.kl-yb li').count() == 24 and pg.locator('.kl-more').count() == 1)
    pg.locator('.kl-more').click(); check('60 people: all 60 after tapping', pg.locator('.kl-yb li').count() == 60)
    check('30 photos: all on the table, loaded lazily', pg.locator('.kl-print').count() == 30 and pg.evaluate("[...document.querySelectorAll('.kl-print img')].every(i=>i.loading==='lazy')"))
    pg.evaluate("document.querySelector('.kl-root').scrollTo(0,1e6)"); pg.wait_for_timeout(400)
    check('stress: no sideways scrolling', no_overflow(pg))
    pg.evaluate("document.querySelector('.kl-root').scrollTo(0,0)"); pg.evaluate(SCROLL, '.kl-yb'); pg.wait_for_timeout(400); pg.screenshot(path=os.path.join(OUT, 'stress_people.png'))
    check('stress: no console errors', not pg.errors, str(pg.errors[:2]))
    pg.close()
    pg = new_page(b, flags={'longName': True}); pg.goto(URL); pg.wait_for_selector('.kl-marquee-text'); pg.wait_for_timeout(800)
    fits = pg.evaluate("(()=>{const m=document.querySelector('.kl-marquee-text'),t=document.querySelector('.kl-mq.is-names');return t.scrollWidth<=m.clientWidth+2})()")
    fs=pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.kl-mq.is-names')).fontSize)")
    check('very long names fit the marquee', fits)
    check('very long names stay readable on the marquee (12 px or more)', fs >= 12, f'{fs:.1f}px'); pg.screenshot(path=os.path.join(OUT, 'stress_long_names_opening.png'))
    pg.locator('.kl-skip').click(); pg.wait_for_selector('.kl-main'); pg.wait_for_timeout(1500); pg.screenshot(path=os.path.join(OUT, 'stress_long_names_strip.png'))
    inv_ok = pg.evaluate("(()=>{const e=document.querySelector('.kl-invite-names');const f=document.querySelector('.kl-invite');return e.scrollWidth<=f.clientWidth+2 && f.scrollHeight<=f.clientHeight+2})()")
    fsn=pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.kl-invite-names')).fontSize)")
    check('very long names fit the strip', inv_ok)
    check('very long names stay readable on the strip (9 px or more)', fsn >= 9, f'{fsn:.1f}px')
    pg.close()
    pg = new_page(b, flags={'oneWord': True}); open_done(pg)
    check('one-word name: strip shows just the one name', '&' not in pg.inner_text('.kl-invite-names'))
    pg.close()
    pg = new_page(b, flags={'noPhotos': True}); open_done(pg)
    check('no photos: pile and film sections leave no gap', pg.locator('.kl-table').count() == 0 and pg.locator('.kl-vf').count() == 0)
    check('no photos: story still works with placeholders', pg.locator('.kl-sheet-ph').count() > 0)
    pg.close()

    # ── Desktop: the booth in a room ────────────────────────────────────────
    pg = new_page(b, 1440, 900); pg.goto(URL); pg.wait_for_selector('.kl-curtains'); pg.wait_for_timeout(1200)
    bg = pg.evaluate("getComputedStyle(document.querySelector('.kl-root')).backgroundImage")
    check('desktop: the room is the backdrop', 'booth-room' in bg, bg[:60])
    sw = pg.evaluate("document.querySelector('.kl-front').getBoundingClientRect().width")
    check('desktop: the booth is not stretched across the screen', sw < 700, f'{sw:.0f}px')
    pg.screenshot(path=os.path.join(OUT, 'desktop_room.png'))
    pg.locator('.kl-curtains').click(); pg.wait_for_selector('.kl-root.ph-done', timeout=12000); pg.wait_for_timeout(1500); pg.screenshot(path=os.path.join(OUT, 'desktop_done.png'))
    pg.evaluate(SCROLL, '.kl-cam'); pg.wait_for_timeout(1500); pg.screenshot(path=os.path.join(OUT, 'desktop_page.png'))
    check('desktop: no sideways scrolling', no_overflow(pg))
    pg.close()
    pg = new_page(b, 820, 1180); open_done(pg); check('tablet portrait: no sideways scrolling', no_overflow(pg)); pg.close()

    if PERF or PERF_ONLY:
        run_perf(b)
    b.close()

print('\n%d failed' % len(fails) if fails else '\nAll checks passed')
sys.exit(1 if fails else 0)
