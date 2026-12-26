/** What every Alitaptap part needs to know, worked out once: the settings, the names, the date, the guest. */
import { getInvitationMeta } from '../../invitation/config/invitation';
import { guest, invitation as inv, phase as dayPhase } from '../../invitation/kit';
import { resolveAlitaptap, type AlitaptapConfig } from './sample';

export { inv, guest, dayPhase };

export const A: AlitaptapConfig = resolveAlitaptap((inv as unknown as { alitaptap?: unknown }).alitaptap);

export const isDemo = () => getInvitationMeta() === null;
export const slug = () => getInvitationMeta()?.slug ?? 'demo';

/** "{name}" style fill-ins */
export const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

/**
 * The names, as the lines the firefly writes. Two short names share one line ("Luna & Elias"); long ones
 * take two. One celebrant is one line (or two if it has several words and is long).
 */
export function nameLines(): string[] {
  // dev server only: ?testname=Maria%20Cristina%20de%20los%20Santos tries an awkward name
  const t = import.meta.env.DEV ? new URLSearchParams(location.search).get('testname') : null;
  const a = (t ?? inv.couple.one.first).trim();
  const b = t !== null ? '' : inv.couple.two.first.trim();
  if (!b) {
    const words = a.split(/\s+/).filter(Boolean);
    if (a.length <= 12 || words.length < 2) return [a];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  if (a.length + b.length + 3 <= 14) return [`${a} & ${b}`];
  return [a, `& ${b}`];
}

export function dateParts() {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(inv.wedding.iso);
  const hh = m ? +m[4] : 16;
  const mm = m ? m[5] : '00';
  const when = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)) : null;
  const fmtDate = (loc: string) => (when ? new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(when) : `${inv.wedding.month} ${inv.wedding.day}, ${inv.wedding.year}`);
  return {
    tl: fmtDate('fil-PH'),
    en: fmtDate('en-PH'),
    time: `${((hh + 11) % 12) + 1}:${mm} ${hh >= 12 ? 'PM' : 'AM'}`,
    evening: hh >= 16,
  };
}

export const up = (s: string) => s.toLocaleUpperCase('fil-PH');

// ── small persisted stores: the colour the guest picked, the creatures found, their own firefly ──
function store<T>(key: string, init: T) {
  const full = `alitaptap:${key}:${slug()}`;
  const listeners = new Set<(v: T) => void>();
  let cur: T = (() => {
    try {
      const raw = localStorage.getItem(full);
      return raw === null ? init : (JSON.parse(raw) as T);
    } catch {
      return init;
    }
  })();
  return {
    get: () => cur,
    set(v: T) {
      cur = v;
      try {
        localStorage.setItem(full, JSON.stringify(v));
      } catch {
        /* private mode */
      }
      listeners.forEach((f) => f(v));
    },
    subscribe(f: (v: T) => void) {
      listeners.add(f);
      return () => {
        listeners.delete(f);
      };
    },
  };
}
/** the dress-code colour the guest tapped (tints the flowers) */
export const petalTint = store<string | null>('petal', null);
/** which hidden creatures were found */
export const foundCreatures = store<number[]>('creatures', []);
/** the guest's own firefly: set once they've said yes */
export const myFirefly = store<{ shuffle: number } | null>('mine', null);

/** A small stable number from a name, so a guest keeps the same firefly. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

import { useSyncExternalStore } from 'react';
/** Read a persisted store in a component. */
export function useStore<T>(s: { get: () => T; subscribe: (f: (v: T) => void) => () => void }): T {
  return useSyncExternalStore((cb) => s.subscribe(() => cb()), s.get, s.get);
}
