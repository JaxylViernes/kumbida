/**
 * What every Hiyawan part needs to know, worked out once: the settings, the names, the date, the guest,
 * and the colour the guest picked for their light sticks.
 */
import { getInvitationMeta } from '../../invitation/config/invitation';
import { guest, invitation as inv, phase as dayPhase } from '../../invitation/kit';
import { resolveHiyawan, type HiyawanConfig } from './sample';

export { inv, guest, dayPhase };

export const H: HiyawanConfig = resolveHiyawan((inv as unknown as { hiyawan?: unknown }).hiyawan);

export const isDemo = () => getInvitationMeta() === null;
export const slug = () => getInvitationMeta()?.slug ?? 'demo';

export const up = (s: string) => s.toLocaleUpperCase('fil-PH');

/** Break words into lines of about `max` characters (never splits a word). */
export function wrap(text: string, max: number, maxLines = 3): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && (last + ' ' + w).length <= max && !(lines.length >= maxLines)) lines[lines.length - 1] = last + ' ' + w;
    else lines.push(w);
  }
  return lines;
}
export const longest = (lines: string[]) => lines.reduce((m, l) => Math.max(m, l.length), 1);

/** The headliner's name on the wall: one celebrant, or two names for a wedding. */
export function headliner(): string[] {
  // dev server only: ?testname=Maria%20Cristina%20de%20los%20Santos tries an awkward name
  const t = import.meta.env.DEV ? new URLSearchParams(location.search).get('testname') : null;
  if (t !== null) return wrap(up(t), 9);
  const a = inv.couple.one.first.trim();
  const b = inv.couple.two.first.trim();
  if (!b) return wrap(up(a), 9);
  return [...wrap(up(a), 9, 1), ...wrap('& ' + up(b), 9, 1)];
}
export const fullName = () => [inv.couple.one.first, inv.couple.two.first].filter(Boolean).join(' & ');

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export function dateParts() {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(inv.wedding.iso);
  const hh = m ? +m[4] : 18;
  const mm = m ? m[5] : '00';
  return {
    short: m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : up(`${inv.wedding.day} ${inv.wedding.month.slice(0, 3)} ${inv.wedding.year}`),
    time: `${((hh + 11) % 12) + 1}:${mm} ${hh >= 12 ? 'PM' : 'AM'}`,
    evening: hh >= 16,
  };
}

/** "Hi {name}" style fill-ins: {n}, {deadline}, {name} */
export const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

/** Seats on the guest's pass, as words: "ADMIT TWO". */
export const admitText = () => {
  const seats = guest.name ? Math.max(1, Math.min(guest.seats, 10)) : 1;
  return `ADMIT ${(H.words.admit[seats] || String(seats)).toUpperCase()}`;
};

// ── the colour the guest picked for their light sticks (merch booth, RSVP) ──
const KEY = `hiyawan:stick:${slug()}`;
const listeners = new Set<(hex: string | null) => void>();
let current: string | null = (() => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
})();
export const stickColor = {
  get: () => current,
  set(hex: string | null) {
    current = hex;
    try {
      if (hex) localStorage.setItem(KEY, hex);
      else localStorage.removeItem(KEY);
    } catch {
      /* private mode */
    }
    listeners.forEach((f) => f(hex));
  },
  subscribe(f: (hex: string | null) => void) {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  },
};
