/** What every Saya part needs to know, worked out once. */
import { getInvitationMeta } from '../../invitation/config/invitation';
import { guest, invitation as inv, phase as dayPhase } from '../../invitation/kit';
import { deepMerge } from '../../lib/merge';
import { SAYA_DEFAULTS, WORDS_EN, WORDS_TL, type SayaColorway, type SayaConfig, type SayaLang } from './sample';

export { inv, guest, dayPhase };

function resolve(raw: unknown): SayaConfig {
  const r = { ...((raw ?? {}) as Partial<SayaConfig>) };
  // demo page only: ?colorway=asul&lang=en previews the other versions
  if (typeof window !== 'undefined' && !getInvitationMeta()) {
    const q = new URLSearchParams(window.location.search);
    if (q.get('colorway')) r.colorway = q.get('colorway') as SayaColorway;
    if (q.get('lang')) r.lang = q.get('lang') as SayaLang;
  }
  const lang: SayaLang = r.lang === 'en' ? 'en' : 'tl';
  const cw = (['peony', 'sampaguita', 'bougainvillea', 'asul'] as const).find((c) => c === r.colorway) ?? 'peony';
  // a line the host left blank in the editor keeps its default
  const typed = Object.fromEntries(Object.entries((r.words ?? {}) as Record<string, unknown>).filter(([, v]) => typeof v !== 'string' || v.trim() !== ''));
  const words = deepMerge(lang === 'en' ? WORDS_EN : WORDS_TL, typed);
  return { ...SAYA_DEFAULTS, ...r, lang, colorway: cw, words };
}
export const S: SayaConfig = resolve((inv as unknown as { saya?: unknown }).saya);

export const isDemo = () => getInvitationMeta() === null;
export const slug = () => getInvitationMeta()?.slug ?? 'demo';
export const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
export const up = (s: string) => s.toLocaleUpperCase('fil-PH');

export const celebrant = () => {
  // dev server only: ?testname=Maria%20Cristina%20de%20los%20Santos tries an awkward name
  const t = import.meta.env.DEV ? new URLSearchParams(location.search).get('testname') : null;
  return (t ?? inv.couple.one.first).trim() || 'Amara';
};

export function dateParts() {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(inv.wedding.iso);
  const hh = m ? +m[4] : 18;
  const when = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)) : null;
  const f = (loc: string) => (when ? new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(when) : `${inv.wedding.month} ${inv.wedding.day}, ${inv.wedding.year}`);
  return { tl: f('fil-PH'), en: f('en-PH'), evening: hh >= 16 };
}

import { sayaSample } from './sample';
import type { DebutConfig } from '../enchanted-eighteenth/sample';
/** The debut content (milestones, program, the 18s…), the host's edits over the sample. */
export const D: DebutConfig = deepMerge(sayaSample.debut, (inv as unknown as { debut?: unknown }).debut);

/** The flowers the guest chose for themselves, remembered on this device. */
import { useSyncExternalStore } from 'react';
type Mine = { f: number; c: number } | null;
const mineKey = () => `saya:mine:${slug()}`;
let mineVal: Mine | undefined;
const mineSubs = new Set<() => void>();
const readMine = (): Mine => {
  if (mineVal === undefined) {
    try {
      mineVal = JSON.parse(localStorage.getItem(mineKey()) || 'null');
    } catch {
      mineVal = null;
    }
  }
  return mineVal ?? null;
};
export const mineFlower = {
  get: readMine,
  set(v: Mine) {
    mineVal = v;
    try {
      localStorage.setItem(mineKey(), JSON.stringify(v));
    } catch {
      /* private mode */
    }
    mineSubs.forEach((f) => f());
  },
};
export const useMine = () =>
  useSyncExternalStore(
    (cb) => (mineSubs.add(cb), () => void mineSubs.delete(cb)),
    readMine,
    readMine,
  );
