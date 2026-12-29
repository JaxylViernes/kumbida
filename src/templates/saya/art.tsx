/**
 * Saya's pictures. Every layer of the opening is a swappable file in public/templates/saya/ (see docs/saya-assets.md).
 * Until a file arrives, each one is drawn here in code, in the same position and size, so the opening always works.
 * Colours come from CSS variables, so the four colorways change the drawings too.
 */
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

const BASE = import.meta.env.BASE_URL;
export type ArtName = 'garden-back' | 'bud-closed' | 'petal-back' | 'petal-side' | 'petal-front' | 'gown-skirt' | 'gown-train' | 'ribbon-bow' | 'debutante';
export const artSrc = (n: ArtName) => `${BASE}templates/saya/${n}.webp`;

/** The real picture if the file exists, otherwise the drawn stand-in. */
export function Pic({ name, fallback, className = '' }: { name: ArtName; fallback: ReactNode; className?: string }) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{fallback}</>;
  return <img className={className} src={artSrc(name)} alt="" draggable={false} decoding="async" onError={() => setBad(true)} />;
}

const rnd = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

/** One peony petal, tip at the top, base at the centre. */
const PETAL = 'M0 0 C-30 -24 -36 -74 -6 -98 C-2 -101 2 -101 6 -98 C36 -74 30 -24 0 0Z';
const VEIN = 'M0 -6 C-2 -40 -3 -64 0 -90 M-8 -20 C-16 -38 -18 -56 -14 -72 M8 -20 C16 -38 18 -56 14 -72';

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-a`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" style={{ stopColor: 'var(--sy-deep)' }} />
        <stop offset="0.55" style={{ stopColor: 'var(--sy-peony)' }} />
        <stop offset="1" style={{ stopColor: 'var(--sy-light)' }} />
      </linearGradient>
      <linearGradient id={`${id}-b`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" style={{ stopColor: 'var(--sy-peony)' }} />
        <stop offset="1" style={{ stopColor: 'var(--sy-blush)' }} />
      </linearGradient>
      <radialGradient id={`${id}-d`} cx="0.35" cy="0.3" r="0.7">
        <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
        <stop offset="0.4" stopColor="#fff" stopOpacity="0.25" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <filter id={`${id}-s`} x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#7a1f3d" floodOpacity="0.28" />
      </filter>
    </defs>
  );
}

/** A ring of petals. `open` bends them outward (1 = flat, 0.3 = cupped), `grad` picks the gradient. */
function Ring({ id, n, r = 1, rot0 = 0, spread = 1, grad = 'a', seed = 1, wid = 1, tipLight = 0 }: { id: string; n: number; r?: number; rot0?: number; spread?: number; grad?: 'a' | 'b'; seed?: number; wid?: number; tipLight?: number }) {
  const R = rnd(seed);
  return (
    <g filter={`url(#${id}-s)`}>
      {Array.from({ length: n }, (_, i) => {
        const a = rot0 + (i * 360) / n + (R() - 0.5) * 10 * spread;
        const s = r * (0.9 + R() * 0.2);
        return (
          <g key={i} transform={`rotate(${a}) scale(${s * wid} ${s})`}>
            <path d={PETAL} fill={`url(#${id}-${grad})`} />
            <path d={VEIN} fill="none" stroke="#fff" strokeOpacity="0.32" strokeWidth="0.9" />
            {tipLight > 0 && <ellipse cx="-8" cy="-80" rx="9" ry="16" fill="#fff" opacity={tipLight} transform="rotate(-12 -8 -80)" />}
          </g>
        );
      })}
    </g>
  );
}

const Dew = ({ id, at }: { id: string; at: [number, number, number][] }) => (
  <g>
    {at.map(([x, y, r], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r={r} fill="#fff" opacity="0.16" />
        <circle cx={x} cy={y} r={r} fill={`url(#${id}-d)`} />
        <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.22} fill="#fff" opacity="0.95" />
      </g>
    ))}
  </g>
);

const box = (children: ReactNode, vb = '-100 -100 200 200') => (
  <svg className="sy-svg" viewBox={vb} preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

// ── the drawn stand-ins ───────────────────────────────────────────────────

export function GardenBack() {
  const R = rnd(7);
  return (
    <svg className="sy-svg is-cover" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--sy-sky1)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--sy-light)' }} />
          <stop offset="1" style={{ stopColor: 'var(--sy-sky2)' }} />
        </linearGradient>
        <filter id="gbl"><feGaussianBlur stdDeviation="9" /></filter>
      </defs>
      <rect width="400" height="800" fill="url(#gb)" />
      <g filter="url(#gbl)" opacity="0.75">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={R() * 400} cy={R() * 800} r={40 + R() * 70} style={{ fill: i % 3 === 0 ? 'var(--sy-pistachio)' : 'var(--sy-peony)' }} opacity={0.35 + R() * 0.3} />
        ))}
      </g>
      {/* giant out-of-focus leaves */}
      <path d="M-20 120 C60 40 120 60 150 140 C90 150 30 150 -20 120Z" style={{ fill: 'var(--sy-pistachio)' }} opacity="0.7" filter="url(#gbl)" />
      <path d="M420 560 C340 500 290 520 260 600 C330 610 380 600 420 560Z" style={{ fill: 'var(--sy-pistachio)' }} opacity="0.6" filter="url(#gbl)" />
    </svg>
  );
}

export function BudClosed() {
  return box(
    <>
      <Defs id="bd" />
      {/* the green cup the bud sits in */}
      <g style={{ fill: 'var(--sy-stem)' }} opacity="0.9">
        <path d="M-34 52 C-44 70 -30 92 0 98 C30 92 44 70 34 52 C16 62 -16 62 -34 52Z" />
        <path d="M-40 46 C-62 56 -66 78 -50 90 C-44 74 -40 60 -40 46Z" />
        <path d="M40 46 C62 56 66 78 50 90 C44 74 40 60 40 46Z" />
      </g>
      {/* three wraps of petals, tips folded in over the top */}
      <g filter="url(#bd-s)">
        <path d="M-46 56 C-70 10 -50 -52 0 -84 C50 -52 70 10 46 56 C20 68 -20 68 -46 56Z" fill="url(#bd-a)" />
        <path d="M-30 58 C-52 8 -34 -58 6 -86 C-6 -50 -10 6 -2 62Z" fill="url(#bd-b)" opacity="0.95" />
        <path d="M30 58 C52 8 34 -58 -6 -86 C6 -50 10 6 2 62Z" fill="url(#bd-a)" opacity="0.95" />
        <path d="M-16 62 C-34 6 -12 -54 0 -82 C12 -54 34 6 16 62Z" fill="url(#bd-b)" />
        <path d="M0 -84 C-4 -40 -6 6 0 62" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.2" fill="none" />
      </g>
      <Dew id="bd" at={[[-26, -20, 7], [20, -38, 5.5], [34, 8, 6.5], [-8, 22, 5], [-40, 20, 4.5]]} />
    </>,
  );
}
export const PetalBack = () => box(<><Defs id="pb" /><Ring id="pb" n={9} r={1.0} rot0={10} seed={3} grad="a" /></>);
export const PetalSide = () => box(<><Defs id="ps" /><Ring id="ps" n={8} r={0.84} rot0={32} seed={5} grad="b" wid={1.05} tipLight={0.18} /></>);
export const PetalFront = () => box(<><Defs id="pf" /><Ring id="pf" n={6} r={0.66} rot0={8} seed={9} grad="b" wid={1.1} tipLight={0.3} /><Dew id="pf" at={[[-18, -52, 6], [22, -38, 5], [4, -70, 4.5]]} /></>);

/** The gown's skirt: rows of overlapping petal-ruffles that widen to a bell and run off the bottom of the screen. */
export function GownSkirt() {
  const R = rnd(11);
  const rows = 17;
  return (
    <svg className="sy-svg is-skirt" viewBox="-300 0 600 900" preserveAspectRatio="xMidYMin meet" aria-hidden="true" focusable="false">
      <Defs id="sk" />
      <g filter="url(#sk-s)">
        {Array.from({ length: rows }, (_, row) => {
          const t = row / (rows - 1);
          const y = 14 + t * 830;
          const half = 30 + Math.pow(t, 0.9) * 285;
          const size = 0.42 + t * 0.78;
          const n = Math.ceil((half * 2) / (26 * size));
          return (
            <g key={row}>
              {Array.from({ length: n }, (_, i) => {
                const u = (i + 0.5) / n;
                const x = -half + u * half * 2 + (R() - 0.5) * 6;
                const tilt = (x / half) * 24 + (R() - 0.5) * 10;
                return (
                  <g key={i} transform={`translate(${x} ${y + (R() - 0.5) * 10}) rotate(${180 + tilt}) scale(${size * (0.92 + R() * 0.24)})`}>
                    <path d={PETAL} fill={`url(#sk-${(row + i) % 3 ? 'a' : 'b'})`} />
                    <path d={VEIN} fill="none" stroke="#fff" strokeOpacity="0.26" strokeWidth="1" />
                  </g>
                );
              })}
            </g>
          );
        })}
      </g>
      <Dew id="sk" at={[[-60, 200, 7], [90, 330, 8], [-130, 480, 9], [20, 620, 8], [150, 700, 7]]} />
    </svg>
  );
}

/** Case d: a headless couture mannequin wearing the bodice (neck stub, shoulders, cinched waist). */
export function Mannequin() {
  return (
    <svg className="sy-svg is-man" viewBox="0 0 200 240" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mq" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--sy-blush)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--sy-light)' }} />
          <stop offset="1" style={{ stopColor: 'var(--sy-blush)' }} />
        </linearGradient>
      </defs>
      <path d="M89 6 H111 L114 42 H86Z" fill="url(#mq)" />
      <ellipse cx="100" cy="6" rx="11" ry="3" style={{ fill: 'var(--sy-deep)' }} />
      <path d="M86 38 C60 44 34 52 28 72 C26 96 52 110 62 150 C66 190 64 232 62 240 H138 C136 232 134 190 138 150 C148 110 174 96 172 72 C166 52 140 44 114 38 C108 48 92 48 86 38Z" fill="url(#mq)" />
      <path d="M100 46 V240 M62 150 C80 160 120 160 138 150 M70 110 C90 124 110 124 130 110" fill="none" stroke="#B9152F" strokeOpacity="0.45" strokeWidth="1.1" />
      
    </svg>
  );
}

/** The cherry ribbon tied round the bud: the band, a bow with real loops, and two tails to pull. */
export function RibbonBow() {
  return (
    <svg className="sy-svg is-ribbon" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="rb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E23552" />
          <stop offset="0.5" stopColor="#B9152F" />
          <stop offset="1" stopColor="#7E0C20" />
        </linearGradient>
        <filter id="rb-s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#4a0714" floodOpacity="0.45" /></filter>
      </defs>
      <g filter="url(#rb-s)">
        <path className="sy-band" d="M-52 30 C-26 44 26 44 52 30 L53 42 C26 58 -26 58 -53 42Z" fill="url(#rb)" />
        <g className="sy-bow">
          <path className="sy-loop l" d="M0 38 C-18 14 -52 18 -50 40 C-48 58 -16 52 0 44Z" fill="url(#rb)" />
          <path className="sy-loop r" d="M0 38 C18 14 52 18 50 40 C48 58 16 52 0 44Z" fill="url(#rb)" />
          <path className="sy-tail t1" d="M-3 44 C-10 70 -22 88 -34 112 L-18 118 C-8 94 2 70 4 46Z" fill="url(#rb)" />
          <path className="sy-tail t2" d="M3 44 C10 72 24 90 40 108 L52 98 C34 82 22 66 8 44Z" fill="url(#rb)" />
          <ellipse cx="0" cy="41" rx="9" ry="8" fill="url(#rb)" />
          <path d="M-40 36 C-28 28 -14 30 -6 38" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.3" fill="none" />
        </g>
      </g>
    </svg>
  );
}

export const standIn = { GardenBack, BudClosed, PetalBack, PetalSide, PetalFront, GownSkirt, Mannequin, RibbonBow };
export type Css = CSSProperties;
