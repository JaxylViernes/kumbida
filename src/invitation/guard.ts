/**
 * Payment guard for previews.
 *
 * An invitation is only real once its order is paid and the team has published it. Until then the
 * customer can still SEE their design (preview link, builder), but every pixel carries a tiled
 * "PREVIEW · NOT PAID" mark, replies are never saved, printing is blanked and the page can't be
 * framed by other sites. A screenshot of an unpaid design is therefore useless as an invitation.
 *
 * The mark lives in a closed shadow root and is put back if it is removed or hidden; if someone keeps
 * stripping it, the page is replaced with a notice. This can't stop a determined developer (nothing
 * in a browser can), which is why the real protection is server-side: unpaid orders are never
 * served from the public link, can't collect replies, and can't be published (see the
 * 20261230000000_payment_safeguards migration).
 */

const LABEL = 'KUMBIDA PREVIEW · HINDI PA BAYAD · NOT PAID';
let armed = false;

function tile(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="470" height="210"><text x="235" y="105" transform="rotate(-24 235 105)" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="17" letter-spacing="2" fill="#ffffff" stroke="#000000" stroke-width="3" paint-order="stroke" opacity=".62">${LABEL}</text></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export function armPaymentGuard() {
  if (armed || typeof document === 'undefined') return;
  armed = true;

  // printing / "save as PDF" gives a blank page
  const print = document.createElement('style');
  print.textContent = '@media print{html,body{display:none!important}}';
  document.head.appendChild(print);

  let host: HTMLDivElement | null = null;
  let strikes = 0;

  const mount = () => {
    host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;display:block;opacity:1;visibility:visible';
    const sh = host.attachShadow({ mode: 'closed' });
    const mark = document.createElement('div');
    mark.style.cssText = `position:fixed;inset:0;pointer-events:none;background-image:${tile()};background-size:470px 210px;`;
    const badge = document.createElement('div');
    badge.textContent = 'PREVIEW · NOT PAID';
    badge.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);padding:7px 14px;border-radius:99px;background:#b3261a;color:#fff;font:700 12px/1 Arial,sans-serif;letter-spacing:.14em;pointer-events:none;white-space:nowrap';
    sh.append(mark, badge);
    document.documentElement.appendChild(host);
  };

  const intact = () => {
    if (!host || !host.isConnected) return false;
    const cs = getComputedStyle(host);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.9 && cs.position === 'fixed' && host.offsetWidth > 0;
  };

  const check = () => {
    if (intact()) return;
    strikes++;
    host?.remove();
    if (strikes > 4) {
      document.body.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;text-align:center;font:18px Georgia,serif;background:#f3ede2;color:#3a3d33">This preview is only available while it is marked as unpaid. Please reload the page.</main>';
      return;
    }
    mount();
  };

  mount();
  new MutationObserver(check).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
  window.setInterval(check, 1500);

  // no saving pictures out of an unpaid design, no frame by another site
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('dragstart', (e) => e.preventDefault());
  if (window.top !== window.self) {
    try {
      void window.top!.location.origin; // same origin (the builder) is fine
    } catch {
      window.top!.location.href = window.location.href;
    }
  }
}
