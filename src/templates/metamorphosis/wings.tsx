/**
 * Vector art for Metamorphosis. Every butterfly is drawn in code: one wing
 * shape, mirrored, filled with an iridescent gradient. Each wing is its own
 * HTML layer, so a wingbeat is a composited transform rather than a repaint,
 * which keeps dozens of butterflies smooth on phones. No raster images.
 */
import type { CSSProperties } from 'react';

export type Tone = 'morpho' | 'roses' | 'pearl' | 'amber' | 'sky' | 'gold' | 'champagne' | 'lilac' | 'blush';

/** Iridescent fills, darkest at the body and paling toward the wing edge. */
const GRADIENTS: Record<Tone, string[]> = {
  morpho: ['#1A1FD8', '#2F4BFF', '#3E8BFF', '#5CE1FF', '#D7F7FF'],
  roses: ['#6E0F33', '#B8255A', '#E8538A', '#FF9EC4', '#FFE1EC'],
  pearl: ['#B9B3E6', '#D6D2F4', '#ECE8FF', '#FFFFFF', '#FFFFFF'],
  amber: ['#B8460B', '#F07B1C', '#FFB547', '#FFE08A', '#FFF7D6'],
  sky: ['#3E5BD8', '#6FA8FF', '#9FD6FF', '#D9CCFF', '#F4EEFF'],
  gold: ['#7A4E12', '#B68534', '#E2B65A', '#F6DA95', '#FFF6DC'],
  champagne: ['#B4554A', '#E58C7A', '#F7C6A8', '#FFE4CF', '#FFF7EE'],
  lilac: ['#3B1FB8', '#6B4DFF', '#B79CFF', '#FFC9E6', '#FFF0F8'],
  blush: ['#A8184F', '#FF6FA8', '#FF9EC4', '#FFD3E5', '#FFF2F7'],
};

/** Shared definitions, rendered once per page: wing shapes and every gradient. */
export function WingDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {(Object.keys(GRADIENTS) as Tone[]).map((t) => (
          <linearGradient key={t} id={`mm-g-${t}`} x1="0" y1="0.55" x2="1" y2="0.2">
            {GRADIENTS[t].map((c, i, a) => (
              <stop key={i} offset={i / (a.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id="mm-sheen" cx="0.62" cy="0.3" r="0.55">
          <stop offset="0" stopColor="#fff" stopOpacity=".75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mm-jade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1F8A6E" />
          <stop offset=".55" stopColor="#5FCDA9" />
          <stop offset="1" stopColor="#C9F2E3" />
        </linearGradient>
        {/* the right-hand wing pair; the left is the same drawing, mirrored */}
        <symbol id="mm-wing" viewBox="0 0 100 100">
          <path d="M3 45 C10 20 38 1 69 3 C92 5 100 18 93 31 C85 45 50 52 3 50 Z" />
          <path d="M3 53 C30 55 61 62 67 79 C71 93 55 100 41 93 C24 85 9 71 3 57 Z" />
        </symbol>
        <symbol id="mm-veins" viewBox="0 0 100 100">
          <path d="M4 47 C28 38 52 22 78 9 M4 48 C34 44 60 36 88 30 M4 48 C24 30 40 18 58 8 M4 55 C24 62 40 72 52 88 M4 55 C32 60 50 66 62 78" />
        </symbol>
        <symbol id="mm-spots" viewBox="0 0 100 100">
          <circle cx="86" cy="12" r="1.9" />
          <circle cx="92" cy="21" r="1.6" />
          <circle cx="78" cy="7" r="1.4" />
          <circle cx="89" cy="31" r="1.2" />
          <circle cx="58" cy="92" r="1.5" />
          <circle cx="66" cy="84" r="1.3" />
        </symbol>
      </defs>
    </svg>
  );
}

const Wing = ({ tone }: { tone: Tone }) => (
  <svg viewBox="0 0 100 100" className="mm-wing-svg" aria-hidden="true">
    <use href="#mm-wing" fill={`url(#mm-g-${tone})`} stroke="#191326" strokeWidth="2.6" strokeLinejoin="round" />
    <use href="#mm-wing" fill="url(#mm-sheen)" />
    <use href="#mm-veins" fill="none" stroke="#fff" strokeOpacity=".42" strokeWidth=".9" strokeLinecap="round" />
    <use href="#mm-spots" fill="#fff" />
  </svg>
);

/**
 * A butterfly. The wings unfold with `--open` (0 → 1, for scroll scenes) and
 * beat with `flap`. Size it with a class; it keeps its own aspect ratio.
 */
export function Butterfly({ tone = 'morpho', flap = false, className = '', style }: { tone?: Tone; flap?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <span className={`mm-bf ${flap ? 'is-flapping' : ''} ${className}`} style={style} aria-hidden="true">
      <span className="mm-bf-w is-l">
        <span className="mm-bf-beat">
          <Wing tone={tone} />
        </span>
      </span>
      <span className="mm-bf-w is-r">
        <span className="mm-bf-beat">
          <Wing tone={tone} />
        </span>
      </span>
      <span className="mm-bf-body" />
    </span>
  );
}

/** A fine-line butterfly, for ornaments and placeholders. */
export const ButterflyLine = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 120 100" className={`mm-bfline ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M60 48 C53 31 38 11 18 11 C5 11 2 27 11 38 C19 47 39 52 60 50 Z M60 52 C47 53 30 61 27 75 C25 87 37 93 46 85 C54 77 58 65 60 54 Z" />
    <path d="M60 48 C67 31 82 11 102 11 C115 11 118 27 109 38 C101 47 81 52 60 50 Z M60 52 C73 53 90 61 93 75 C95 87 83 93 74 85 C66 77 62 65 60 54 Z" />
    <path d="M60 39 V65 M60 40 C58 33 55 29 51 26 M60 40 C62 33 65 29 69 26" />
  </svg>
);

/** The chrysalis: jade, flecked with gold, made of two halves that part. */
export function Chrysalis({ className = '' }: { className?: string }) {
  const dots = (
    <g fill="#E8C066">
      <circle cx="50" cy="40" r="1.6" />
      <circle cx="44" cy="44" r="1.1" />
      <circle cx="56" cy="44" r="1.1" />
      <circle cx="50" cy="96" r="1.4" />
    </g>
  );
  return (
    <span className={`mm-chrys ${className}`} aria-hidden="true">
      <i className="mm-chrys-silk" />
      <span className="mm-chrys-half is-l">
        <svg viewBox="0 0 100 140">
          <path d="M50 16 C30 30 24 70 32 98 C38 118 46 128 50 132 Z" fill="url(#mm-jade)" />
          <path d="M50 30 C40 50 38 80 44 108" stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" fill="none" />
          {dots}
        </svg>
      </span>
      <span className="mm-chrys-half is-r">
        <svg viewBox="0 0 100 140">
          <path d="M50 16 C70 30 76 70 68 98 C62 118 54 128 50 132 Z" fill="url(#mm-jade)" />
          <path d="M50 30 C60 50 62 80 56 108" stroke="#0b3b2e" strokeOpacity=".2" strokeWidth="1.2" fill="none" />
          {dots}
        </svg>
      </span>
    </span>
  );
}

// ── line icons for the seven traditions ─────────────────────────────────────

const Icon = ({ d, className = '' }: { d: string; className?: string }) => (
  <svg viewBox="0 0 40 40" className={`mm-icon ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export const ICONS: Record<string, (p: { className?: string }) => JSX.Element> = {
  roses: (p) => <Icon {...p} d="M20 18 C14 18 11 13 13 9 C15 6 18 7 20 9 C22 7 25 6 27 9 C29 13 26 18 20 18 Z M20 18 V36 M20 27 C24 23 29 23 31 26 C28 29 23 29 20 27 Z M20 31 C16 28 11 28 9 30 C12 33 17 33 20 31 Z" />,
  whiteRoses: (p) => <Icon {...p} d="M20 17 C15 17 12 13 14 9 C16 6 19 8 20 10 C21 8 24 6 26 9 C28 13 25 17 20 17 Z M17 12 C18 15 22 15 23 12 M20 17 V36 M20 28 C24 24 29 24 31 27 C28 30 23 30 20 28 Z" />,
  candles: (p) => <Icon {...p} d="M20 4 C23 8 23 11 20 13 C17 11 17 8 20 4 Z M16 16 H24 V34 H16 Z M12 36 H28" />,
  balloons: (p) => <Icon {...p} d="M20 4 C27 4 31 10 30 16 C29 22 24 26 20 27 C16 26 11 22 10 16 C9 10 13 4 20 4 Z M18 27 H22 L20 30 Z M20 30 C17 33 23 35 20 38" />,
  blueBills: (p) => <Icon {...p} d="M5 11 H35 V31 H5 Z M5 11 L20 23 L35 11 M5 31 L16 21 M35 31 L24 21" />,
  bills: (p) => <Icon {...p} d="M8 9 H32 V35 H8 Z M20 9 V35 M8 18 H32 M20 18 C16 12 11 13 13 17 C14 19 18 18 20 18 C22 18 26 19 27 17 C29 13 24 12 20 18 Z" />,
  toasts: (p) => <Icon {...p} d="M11 5 H29 C29 14 25 19 20 19 C15 19 11 14 11 5 Z M12 10 H28 M20 19 V33 M14 35 H26" />,
};
