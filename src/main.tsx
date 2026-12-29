import React from 'react';
import ReactDOM from 'react-dom/client';
import { findTemplate } from './templates/registry';
import { deepMerge } from './lib/merge';
import { GREETING_PATH } from './greeting/path';
import './index.css';

/**
 * One build, two kinds of page:
 *  - invitations (`/demo/:template`, `/i/:slug`) load only the
 *    invitation's code, so guests get the lightest, fastest page;
 *  - everything else (home, designs, ordering, accounts) loads the Kumbida platform.
 */
const root = document.getElementById('root')!;
const base = import.meta.env.BASE_URL; // '/' locally, '/kumbida/' on GitHub Pages
const path = ('/' + window.location.pathname.slice(base.length)).replace(/\/+$/, '') || '/';
const demo = path.match(/^\/demo\/([\w-]+)$/);
const live = path.match(/^\/i\/([a-z0-9-]+)$/i);
const preview = path.match(/^\/preview\/([\w-]+)$/);

interface PublicInvitation {
  id: string;
  slug: string;
  template_slug: string;
  config: unknown;
  status: string;
  /** false when opened with a preview token (replies aren't saved) */
  live?: boolean;
  /** false while the order behind a preview hasn't been paid (the page is then watermarked) */
  paid?: boolean;
  guest: { name: string; seats: number } | null;
}

/** A soft, on-brand message when an invitation link isn't (or isn't yet) available. */
function showMissing(title: string, body: string) {
  root.innerHTML = `
    <main style="min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;background:#f3ede2;color:#3a3d33">
      <p style="font-family:'Pinyon Script',cursive;font-size:44px;line-height:1;color:#414638;margin:0">${title}</p>
      <p style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:19px;max-width:320px;margin:0">${body}</p>
    </main>`;
}

/** A couple's invitation, loaded from the database by its link. */
async function startLive(slug: string) {
  const params = new URLSearchParams(window.location.search);
  const guestToken = params.get('g');
  const [{ rpc }, { bootInvitation }] = await Promise.all([
    import('./lib/rest'),
    import('./invitation/boot'), // downloads while the database answers
  ]);
  let inv: PublicInvitation | null = null;
  let failed = false;
  try {
    inv = await rpc<PublicInvitation | null>('get_invitation', {
      p_slug: slug,
      p_preview: params.get('preview'),
      p_guest_token: guestToken,
    });
  } catch (e) {
    console.error('[invitation]', e);
    failed = true;
  }
  // content the team prepared in code (see src/invitations/clients.ts)
  const { CLIENTS } = await import('./invitations/clients');
  const client = CLIENTS[slug.toLowerCase()];
  if (!inv) {
    const t = client && findTemplate(client.template);
    if (client && t) return bootInvitation(root, deepMerge(t.sample, client.config), null, t.layout);
  }
  if (failed) return showMissing('Oh no…', 'We couldn’t open this invitation. Please check your connection and try again.');
  const template = inv && findTemplate(inv.template_slug);
  if (!inv || !template) {
    return showMissing('Kumbida', 'This invitation isn’t available yet. Please check the link with the couple.');
  }
  // a database row for a prepared invitation only switches on saving replies; the content stays in code
  const base = client && client.template === inv.template_slug ? deepMerge(template.sample, client.config) : template.sample;
  const config = deepMerge(base, inv.config);
  // drafts opened with a preview token stay in demo mode (replies aren't saved)
  if (inv.paid === false) (await import('./invitation/guard')).armPaymentGuard();
  const meta = (inv.live ?? inv.status === 'published') ? { id: inv.id, slug: inv.slug, guestToken, guest: inv.guest } : null;
  return bootInvitation(root, config, meta, template.layout);
}

/** The builder's live preview: content handed over by the builder in localStorage. */
async function startPreview(slug: string) {
  const template = findTemplate(slug);
  if (!template) return showMissing('Kumbida', 'Unknown design.');
  let config: unknown = null;
  try {
    const saved = JSON.parse(localStorage.getItem('kumbida-preview') || 'null');
    if (saved?.template === slug) config = saved.config;
    if (saved?.template === slug && saved.paid === false) (await import('./invitation/guard')).armPaymentGuard();
  } catch {
    /* fall back to the sample */
  }
  const { bootInvitation } = await import('./invitation/boot');
  return bootInvitation(root, deepMerge(template.sample, config), null, template.layout);
}

async function start() {
  // a private page: not in the catalog, the sitemap or the link previews (see src/greeting/config.ts)
  if (path === GREETING_PATH || path === GREETING_PATH + '.html') {
    const { default: Greeting } = await import('./greeting/Greeting');
    return ReactDOM.createRoot(root).render(<Greeting />);
  }
  if (live) return startLive(live[1].toLowerCase());
  if (preview) return startPreview(preview[1]);
  if (demo) {
    const template = findTemplate(demo[1]);
    if (template) {
      void import('./lib/track').then((m) => m.track('demo', path, { template: template.slug }));
      const { bootInvitation } = await import('./invitation/boot');
      return bootInvitation(root, template.sample, null, template.layout);
    }
  }
  // the storefront scrolls like a normal website (the invitation locks the page)
  document.documentElement.classList.add('site');
  const { default: PlatformApp } = await import('./app/PlatformApp');
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <PlatformApp />
    </React.StrictMode>,
  );
}

start();
