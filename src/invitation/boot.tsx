import React from 'react';
import ReactDOM from 'react-dom/client';
import { setInvitation, type InvitationConfig, type InvitationMeta } from './config/invitation';
import { applyTheme } from './lib/theme';
import type { LayoutKey } from '../templates/registry';

/** Each layout is its own bundle, so guests only download the one they're shown. */
const LAYOUTS: Record<LayoutKey, () => Promise<{ default: React.ComponentType }>> = {
  garden: () => import('./InvitationApp'),
  capiz: () => import('../templates/capiz/CapizApp'),
  starlight: () => import('../templates/starlight/StarlightApp'),
  editorial: () => import('../templates/the-edit/EditApp'),
  patisserie: () => import('../templates/patisserie/PatisserieApp'),
  lumiere: () => import('../templates/lumiere/LumiereApp'),
  debut: () => import('../templates/enchanted-eighteenth/EighteenthApp'),
  metamorphosis: () => import('../templates/metamorphosis/MetamorphosisApp'),
  papel: () => import('../templates/papel/PapelApp'),
  isla: () => import('../templates/isla/IslaApp'),
  kislap: () => import('../templates/kislap/KislapApp'),
  hiyawan: () => import('../templates/hiyawan/HiyawanApp'),
  saya: () => import('../templates/saya/SayaApp'),
  alitaptap: () => import('../templates/alitaptap/AlitaptapApp'),
  anghel: () => import('../templates/anghel/AnghelApp'),
};

/** Device hints used by the CSS to keep phones smooth, plus the ?fps=1 debug meter. */
function deviceHints() {
  const root = document.documentElement;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  if (cores <= 4 || mem <= 3 || window.matchMedia('(prefers-reduced-data: reduce)').matches) root.classList.add('lite');
  if (window.matchMedia('(pointer: coarse)').matches) root.classList.add('touch');

  if (!new URLSearchParams(window.location.search).has('fps')) return;
  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;left:6px;top:6px;z-index:9999;font:12px monospace;background:#000a;color:#0f0;padding:2px 6px;border-radius:4px;pointer-events:none';
  document.body.appendChild(el);
  let frames = 0;
  let last = performance.now();
  let worst = 0;
  let prev = last;
  const tick = (now: number) => {
    frames++;
    worst = Math.max(worst, now - prev);
    prev = now;
    if (now - last >= 1000) {
      el.textContent = `${frames} fps · worst ${Math.round(worst)}ms`;
      frames = 0;
      worst = 0;
      last = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/**
 * Show one invitation full-screen. The config is set *before* the invitation's
 * code loads, so everything it computes on load sees the right couple.
 */
export async function bootInvitation(
  root: HTMLElement,
  config: InvitationConfig,
  meta: InvitationMeta | null = null,
  layout: LayoutKey = 'garden',
) {
  setInvitation(config, meta);
  applyTheme();
  deviceHints();
  document.documentElement.dataset.layout = layout;
  const { default: InvitationApp } = await LAYOUTS[layout]();
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <InvitationApp />
    </React.StrictMode>,
  );
}
