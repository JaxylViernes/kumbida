/**
 * Anonymous storefront analytics: which pages and template demos are opened, and what is clicked.
 * No cookies, no IP address, no names: a visitor is a random id kept on their own device.
 * Respects "Do Not Track". Never runs in development, in the admin, or on customers' own invitations.
 */
import { rpc, supabaseConfigured } from './rest';

const KEY = 'kumbida:visitor';
let visitor = '';

function id(): string {
  if (visitor) return visitor;
  try {
    visitor = localStorage.getItem(KEY) || '';
    if (!visitor) {
      visitor = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(KEY, visitor);
    }
  } catch {
    visitor = visitor || 'tmp' + Math.random().toString(36).slice(2, 12);
  }
  return visitor;
}

const enabled = () => supabaseConfigured && !import.meta.env.DEV && navigator.doNotTrack !== '1';

/** Where they came from: another site, or the Messenger/Facebook app that opened the link. */
function source(): string | undefined {
  const ua = navigator.userAgent;
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook app';
  if (/Messenger/i.test(ua)) return 'Messenger app';
  try {
    const host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '';
    if (host && host !== location.hostname.replace(/^www\./, '')) return host;
  } catch {
    /* no referrer */
  }
  return undefined;
}

const device = () => (innerWidth < 640 ? 'phone' : innerWidth < 1024 ? 'tablet' : 'desktop');

// the first event of a visit carries where they came from; later ones don't repeat it
let sentRef = false;

export function track(kind: 'view' | 'demo' | 'click', path: string, extra: { template?: string; label?: string } = {}) {
  if (!enabled()) return;
  const ref = sentRef ? undefined : source();
  sentRef = true;
  rpc('track_event', {
    p_visitor: id(),
    p_kind: kind,
    p_path: path,
    p_template: extra.template ?? null,
    p_label: extra.label ?? null,
    p_ref: ref ?? null,
    p_device: device(),
  }).catch(() => {
    /* analytics must never get in anyone's way */
  });
}

/** The template a storefront path is about, if any (/templates/x, /order/x, /demo/x). */
export const templateOf = (path: string) => path.match(/^\/(?:templates|order|demo)\/([\w-]+)/)?.[1];
