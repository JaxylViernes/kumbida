#!/usr/bin/env python3
"""
Make a PDF copy of an invitation — the "digital keepsake" a client receives.

It opens the real invitation in a headless phone-sized browser, gets past the
envelope / loading screen, then captures it screen by screen (scrolling designs
are scrolled, page-turning designs are flipped with the arrow key) and binds
the screens into one PDF. Because it captures the live page, the PDF always
matches exactly what guests see: fonts, paintings, colours and all.

Setup (once):
    pip install playwright pillow
    playwright install chromium

Usage:
    python scripts/invitation-pdf.py generose
    python scripts/invitation-pdf.py generose --base https://kumbidainvitations.com
    python scripts/invitation-pdf.py demo/lumiere --out lumiere.pdf
    python scripts/invitation-pdf.py "generose-guests?g=TOKEN" --width 430 --height 932

With no --base it expects the dev server (npm run dev) on http://localhost:5173.
The argument is a client slug (opens /i/<slug>) or a path such as demo/<template>.
"""
from __future__ import annotations

import argparse
import io
import re
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import Page, sync_playwright

# Buttons that get a guest past the gate, tried in order, each at most once.
GATES = [
    r"^\s*skip",
    r"break the seal",
    r"tap to open|open (the )?(invitation|envelope|invite)|^open$",
    r"envelope|wax seal|tap (to|the)|press (to|the)",
    r"enter",
]

# Floating controls that would repeat on every page of the PDF.
HIDE_CSS = """
[class*="music" i], [class*="sound" i], [class*="toast" i], [aria-label*="music" i],
[aria-label*="sound" i], [aria-label*="mute" i], [class*="hint" i], [class*="cursor" i] { visibility: hidden !important; }
"""

# Finds the element that scrolls the invitation (or the page itself).
FIND_SCROLLER = """
() => {
  let best = null, bestRoom = 40;
  for (const e of document.querySelectorAll('*')) {
    const s = getComputedStyle(e);
    if (s.overflowY !== 'auto' && s.overflowY !== 'scroll') continue;
    const room = e.scrollHeight - e.clientHeight;
    if (room > bestRoom && e.clientWidth > innerWidth * 0.6) { best = e; bestRoom = room; }
  }
  if (best) { best.setAttribute('data-pdf-scroll', '1'); return true; }
  const d = document.scrollingElement;
  if (d.scrollHeight - d.clientHeight > 40) { d.setAttribute('data-pdf-scroll', '1'); return true; }
  return false;
}
"""


def click_gates(page: Page, log) -> None:
    done: set[str] = set()
    for _ in range(3):  # a gate can lead to another gate
        for pattern in GATES:
            if pattern in done:
                continue
            loc = page.get_by_role("button", name=re.compile(pattern, re.I))
            if not loc.count():
                loc = page.get_by_text(re.compile(pattern, re.I))
            for i in range(min(loc.count(), 3)):
                el = loc.nth(i)
                try:
                    if el.is_visible():
                        el.click(timeout=4000, force=True)
                        done.add(pattern)
                        log(f"  opened: {pattern}")
                        page.wait_for_timeout(3500)
                        break
                except Exception:
                    continue


# Hides floating chrome (nav bars, logos, buttons pinned to the screen) so it
# doesn't repeat on every page. Full-screen layers (backgrounds) are kept.
HIDE_FIXED = """
() => {
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e);
    if (s.position !== 'fixed' && s.position !== 'sticky') continue;
    const r = e.getBoundingClientRect();
    const big = r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.6;
    if (!big) e.style.setProperty('visibility', 'hidden', 'important');
  }
}
"""


def shot(page: Page) -> Image.Image:
    page.evaluate(HIDE_FIXED)
    return Image.open(io.BytesIO(page.screenshot(type="png"))).convert("RGB")


def same(a: Image.Image, b: Image.Image) -> bool:
    # tolerant: drifting petals and dust move between frames, a page turn changes far more
    small = (48, 96)
    d = ImageChops.difference(a.convert("L").resize(small), b.convert("L").resize(small))
    return ImageStat.Stat(d).mean[0] < 1.5


def capture_scroll(page: Page, settle: int, log) -> list[Image.Image]:
    shots: list[Image.Image] = []
    total = page.evaluate("() => document.querySelector('[data-pdf-scroll]').scrollHeight")
    view = page.evaluate("() => document.querySelector('[data-pdf-scroll]').clientHeight")
    pos = 0
    while True:
        # walk down in small steps so every "reveal on scroll" animation fires
        cur = page.evaluate("() => document.querySelector('[data-pdf-scroll]').scrollTop")
        for k in range(1, 5):
            page.evaluate("y => document.querySelector('[data-pdf-scroll]').scrollTo(0, y)", cur + (pos - cur) * k / 4)
            page.wait_for_timeout(120)
        page.wait_for_timeout(settle)  # let the reveal animations finish
        shots.append(shot(page))
        log(f"  screen {len(shots)} ({min(pos + view, total)}/{total}px)")
        if pos + view >= total - 2 or len(shots) >= 80:
            break
        pos = min(pos + view, total - view)
    return shots


def capture_pages(page: Page, settle: int, log) -> list[Image.Image]:
    shots = [shot(page)]
    for _ in range(40):
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(settle + 700)  # page-turn animation
        img = shot(page)
        if same(img, shots[-1]):
            break
        shots.append(img)
        log(f"  page {len(shots)}")
    return shots


def main() -> int:
    ap = argparse.ArgumentParser(description="Make a PDF copy of an invitation.")
    ap.add_argument("target", help="client slug (e.g. generose) or a path (e.g. demo/lumiere)")
    ap.add_argument("--base", default="http://localhost:5173", help="site address (default: local dev server)")
    ap.add_argument("--out", help="output file (default: <slug>.pdf)")
    ap.add_argument("--width", type=int, default=390)
    ap.add_argument("--height", type=int, default=844)
    ap.add_argument("--scale", type=float, default=2.0, help="pixel density; 2 is crisp on phones")
    ap.add_argument("--settle", type=int, default=1300, help="ms to wait on each screen")
    ap.add_argument("--keep-controls", action="store_true", help="don't hide the music button etc.")
    a = ap.parse_args()

    target = a.target.strip("/")
    path = target if re.match(r"^(i|demo|preview)/", target) else f"i/{target}"
    name = re.sub(r"[^a-z0-9-]+", "-", target.split("?")[0].split("/")[-1].lower()).strip("-") or "invitation"
    out = Path(a.out or f"{name}.pdf")
    log = lambda m: print(m, flush=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(
            viewport={"width": a.width, "height": a.height},
            device_scale_factor=a.scale,
            is_mobile=True,
            has_touch=True,
            reduced_motion="no-preference",
        )
        page = ctx.new_page()
        url = f"{a.base.rstrip('/')}/{path}"
        log(f"Opening {url}")
        page.goto(url, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(2500)
        click_gates(page, log)
        if not a.keep_controls:
            page.add_style_tag(content=HIDE_CSS)
        page.wait_for_timeout(1500)

        if page.evaluate(FIND_SCROLLER):
            log("Capturing a scrolling invitation…")
            shots = capture_scroll(page, a.settle, log)
        else:
            log("Capturing a page-turning invitation…")
            shots = capture_pages(page, a.settle, log)
        browser.close()

    if not shots:
        print("Nothing was captured.", file=sys.stderr)
        return 1
    # drop screens that came out as empty background (long gaps between sections)
    kept = [im for i, im in enumerate(shots) if i == 0 or ImageStat.Stat(im.convert("L").resize((96, 192))).stddev[0] > 7]
    if len(kept) < len(shots):
        log(f"  skipped {len(shots) - len(kept)} blank screens")
    shots = kept
    # one PDF page per screen, sized like the phone screen (px → pt at 96 dpi)
    first = shots[0]
    first.save(out, "PDF", save_all=True, append_images=shots[1:], resolution=96 * a.scale)
    log(f"Saved {out} · {len(shots)} pages · {out.stat().st_size / 1e6:.1f} MB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
