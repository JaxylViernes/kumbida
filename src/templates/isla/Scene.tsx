/**
 * The drawn pieces of Isla: palms grown leaflet by leaflet from a seed, the
 * message bottle, postcard stamps and a few small icons. Flat SVG with
 * gradients only — no filters — so it stays light on phones.
 */
import type { CSSProperties } from 'react';

/** A small seeded random generator, so every palm grows the same each visit. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n: number) => n.toFixed(1);

// ── Palms ───────────────────────────────────────────────────────────────────

interface PalmShape {
  trunk: string;
  fronds: string;
  nuts: [number, number][];
  crown: [number, number];
}

/** A coconut palm: a leaning ringed trunk and drooping, feathered fronds. */
function growPalm(seed: number, height: number, lean: number): PalmShape {
  const r = rng(seed);
  const bx = lean * 0.35;
  const top: [number, number] = [lean, -height];
  const at = (t: number): [number, number] => [2 * (1 - t) * t * bx + t * t * top[0], -height * t];
  // trunk: a tapering band with gentle rings
  const left: string[] = [];
  const right: string[] = [];
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const [x, y] = at(t);
    const w = 11 - 5.5 * t + (Math.round(t * 20) % 2 ? 0.9 : 0);
    left.push(`${f(x - w)} ${f(y)}`);
    right.unshift(`${f(x + w)} ${f(y)}`);
  }
  const trunk = `M${left.join(' L')} L${right.join(' L')} Z`;

  // long fronds arch out from the crown and hang under their own weight
  const parts: string[] = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (-168 + (i / (n - 1)) * 156 + (r() - 0.5) * 10) * (Math.PI / 180);
    const len = 175 + r() * 55;
    // fronds pointing sideways droop the most
    const droop = (0.75 + r() * 0.35) * (0.55 + Math.abs(Math.cos(a)) * 0.75);
    const p = (s: number): [number, number] => [top[0] + Math.cos(a) * len * s, top[1] + Math.sin(a) * len * s + droop * len * s * s];
    const rib: string[] = [];
    const back: string[] = [];
    for (let s = 0; s <= 1.0001; s += 0.08) {
      const [x, y] = p(s);
      const w = 2.4 * (1 - s) + 0.5;
      rib.push(`${f(x)} ${f(y - w)}`);
      back.unshift(`${f(x)} ${f(y + w)}`);
    }
    parts.push(`M${rib.join(' L')} L${back.join(' L')} Z`);
    // slender leaflets hanging from both sides of the rib
    for (let s = 0.08; s < 0.97; s += 0.045) {
      const [x0, y0] = p(s);
      const [x1, y1] = p(s + 0.03);
      const tx = x1 - x0;
      const ty = y1 - y0;
      const tl = Math.hypot(tx, ty) || 1;
      const ux = tx / tl;
      const uy = ty / tl;
      const ll = len * (0.13 + 0.15 * Math.sin(Math.PI * Math.min(1, s * 1.15))) * (0.85 + r() * 0.3);
      for (const side of [-1, 1]) {
        const nx = -uy * side;
        const ny = ux * side;
        const tipx = x0 + nx * ll * 0.55 + ux * ll * 0.7;
        const tipy = y0 + ny * ll * 0.55 + uy * ll * 0.7 + ll * 0.6;
        parts.push(`M${f(x0)} ${f(y0)} Q${f(x0 + nx * ll * 0.35 + ux * ll * 0.4)} ${f(y0 + ny * ll * 0.35 + uy * ll * 0.4 + ll * 0.15)} ${f(tipx)} ${f(tipy)} L${f(x1)} ${f(y1)} Z`);
      }
    }
  }
  const nuts: [number, number][] = [
    [top[0] - 7, top[1] + 9],
    [top[0] + 6, top[1] + 11],
    [top[0] - 1, top[1] + 16],
  ];
  return { trunk, fronds: parts.join(' '), nuts, crown: top };
}

const PALMS = [growPalm(7, 300, 70), growPalm(19, 250, -40), growPalm(31, 340, -80)];

export function Palm({ kind = 0, className, style, flip }: { kind?: number; className?: string; style?: CSSProperties; flip?: boolean }) {
  const p = PALMS[kind % PALMS.length];
  return (
    <svg viewBox="-340 -560 680 570" className={className} style={style} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <g transform={flip ? 'scale(-1 1)' : undefined}>
        <path d={p.trunk} className="il-palm-trunk" />
        <g className="il-palm-crown" style={{ transformOrigin: `${p.crown[0]}px ${p.crown[1]}px` }}>
          <path d={p.fronds} className="il-palm-fronds" />
          {p.nuts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="6.5" className="il-palm-nut" />
          ))}
        </g>
      </g>
    </svg>
  );
}

// ── The message bottle ──────────────────────────────────────────────────────

export function Bottle() {
  return (
    <svg viewBox="0 0 320 150" className="il-bottle-art" aria-hidden="true">
      <defs>
        <linearGradient id="il-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CBEDE2" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#7DC3B1" stopOpacity="0.55" />
          <stop offset="1" stopColor="#2F7D72" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id="il-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6E2" />
          <stop offset="0.5" stopColor="#F1DFBC" />
          <stop offset="1" stopColor="#C9AE80" />
        </linearGradient>
        <linearGradient id="il-cork" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D9A877" />
          <stop offset="1" stopColor="#8E5E36" />
        </linearGradient>
        <radialGradient id="il-shadow">
          <stop offset="0" stopColor="#7A5A35" stopOpacity="0.38" />
          <stop offset="1" stopColor="#7A5A35" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy="128" rx="150" ry="16" fill="url(#il-shadow)" />
      {/* the rolled letter, inside: it slides out through the neck */}
      <g className="il-bottle-roll">
        <rect x="58" y="60" width="150" height="26" rx="13" fill="url(#il-paper)" />
        <path d="M70 60 V86 M196 60 V86" stroke="#B7976A" strokeWidth="1" opacity="0.6" />
        <rect x="126" y="58" width="9" height="30" rx="2" fill="#C75B43" />
      </g>
      {/* a little sand that got in */}
      <path d="M28 104 Q70 92 120 100 T198 102 L198 112 Q110 118 30 112 Z" fill="#E9D3B0" opacity="0.85" />
      {/* the glass */}
      <path
        d="M34 38 Q20 38 20 56 V96 Q20 116 40 116 H186 Q204 116 220 100 Q236 88 254 86 H280 Q286 86 286 80 V66 Q286 60 280 60 H254 Q236 58 220 46 Q204 34 186 34 H40 Q34 34 34 38 Z"
        fill="url(#il-glass)"
        stroke="#2F6E66"
        strokeWidth="2"
        strokeOpacity="0.55"
      />
      <path d="M40 44 Q90 38 180 42" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.7" fill="none" />
      <path d="M226 54 Q240 62 270 64" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.6" fill="none" />
      <path d="M28 66 V92" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      <rect x="276" y="58" width="8" height="30" rx="3" fill="#9FD3C7" opacity="0.8" />
      {/* twine around the neck */}
      <path d="M262 60 Q266 74 262 87 M268 60 Q272 74 268 87" stroke="#B88A55" strokeWidth="2.4" fill="none" />
      {/* the cork */}
      <g className="il-cork">
        <path d="M284 62 H306 Q312 62 312 68 V78 Q312 84 306 84 H284 Z" fill="url(#il-cork)" />
        <path d="M290 66 h2 M298 72 h2 M292 78 h2 M304 68 h1.5 M303 79 h2" stroke="#6E4524" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** A tiny bottle, for wishes cast out to sea. */
export function MiniBottle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 30" className={className} aria-hidden="true">
      <path d="M6 8 Q2 8 2 13 V19 Q2 24 7 24 H34 Q38 24 42 20 Q45 18 49 18 H55 V12 H49 Q45 12 42 10 Q38 6 34 6 H7 Z" fill="#8FD0BF" fillOpacity="0.8" stroke="#2F6E66" strokeWidth="1.2" />
      <rect x="10" y="11" width="24" height="8" rx="4" fill="#F4E4C3" />
      <rect x="55" y="12" width="4" height="6" rx="1" fill="#A97448" />
      <path d="M8 10 Q20 8 32 9" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" fill="none" />
    </svg>
  );
}

// ── Postcard stamps (80 × 96) ───────────────────────────────────────────────

const SKY = (
  <>
    <defs>
      <linearGradient id="il-stamp-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F49A7B" />
        <stop offset="0.6" stopColor="#F8C88E" />
        <stop offset="0.6" stopColor="#3B9AA3" />
        <stop offset="1" stopColor="#1C6E80" />
      </linearGradient>
    </defs>
    <rect width="80" height="96" fill="url(#il-stamp-sky)" />
  </>
);

function Coconuts() {
  return (
    <>
      {SKY}
      <circle cx="40" cy="56" r="14" fill="#FBE3A6" opacity="0.9" />
      <path d="M8 96 V74 Q40 66 72 74 V96 Z" fill="#E9D3B0" />
      <circle cx="28" cy="66" r="11" fill="#7A5232" />
      <circle cx="52" cy="66" r="11" fill="#8B5E3A" />
      <path d="M22 60 L36 38 M46 60 L40 36" stroke="#F27A5E" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M36 38 l4 -3 M40 36 l-4 -3" stroke="#F27A5E" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 24 c-4 -5 -11 -2 -8 4 c2 4 8 7 8 7 s6 -3 8 -7 c3 -6 -4 -9 -8 -4 z" fill="#F27A5E" />
    </>
  );
}

function Sailboat() {
  return (
    <>
      {SKY}
      <circle cx="56" cy="50" r="12" fill="#FBE3A6" />
      <path d="M38 16 V62 H14 Z" fill="#FFFBF4" />
      <path d="M42 22 V62 H62 Z" fill="#F6C177" />
      <path d="M10 64 H70 L62 74 H18 Z" fill="#8B5E3A" />
      <path d="M0 80 Q10 76 20 80 T40 80 T60 80 T80 80" stroke="#BDE6DD" strokeWidth="2" fill="none" />
    </>
  );
}

function ShellRing() {
  return (
    <>
      {SKY}
      <path d="M14 76 Q12 44 40 34 Q68 44 66 76 Q40 86 14 76 Z" fill="#F7D9C4" />
      <path d="M40 34 V82 M28 38 L22 78 M52 38 L58 78 M34 35 L30 80 M46 35 L50 80" stroke="#E2A98C" strokeWidth="1.4" />
      <circle cx="40" cy="58" r="9" fill="none" stroke="#F6C177" strokeWidth="3.4" />
      <path d="M36 48 L40 43 L44 48 L40 52 Z" fill="#E8F6FF" stroke="#9FD3C7" strokeWidth="0.8" />
      <path d="M18 22 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2 z M62 18 l1.5 3 3 1.5 -3 1.5 -1.5 3 -1.5 -3 -3 -1.5 3 -1.5 z" fill="#FFFBF4" />
    </>
  );
}

function Hut() {
  return (
    <>
      {SKY}
      <circle cx="40" cy="58" r="16" fill="#FBE3A6" opacity="0.85" />
      <path d="M0 96 V72 Q40 64 80 72 V96 Z" fill="#E9D3B0" />
      <path d="M22 72 V54 H58 V72 Z" fill="#C79A6A" />
      <path d="M14 56 L40 36 L66 56 Z" fill="#8B5E3A" />
      <path d="M18 56 L40 39 L62 56" stroke="#D9B47E" strokeWidth="1.6" fill="none" />
      <path d="M35 72 V62 H45 V72 Z" fill="#5C3A22" />
      <path d="M38 50 c-2 -3 -6 -1 -4 2 l4 3 4 -3 c2 -3 -2 -5 -4 -2 z" fill="#F27A5E" />
    </>
  );
}

const STAMPS: Record<string, () => JSX.Element> = { meet: Coconuts, date: Sailboat, proposal: ShellRing, forever: Hut };
const STAMP_ORDER = [Coconuts, Sailboat, ShellRing, Hut];

export function Stamp({ kind, index }: { kind?: string; index: number }) {
  const S = (kind && STAMPS[kind]) || STAMP_ORDER[index % STAMP_ORDER.length];
  return (
    <span className="il-stamp">
      <svg viewBox="0 0 80 96" aria-hidden="true">
        <S />
      </svg>
    </span>
  );
}

// ── Icons ───────────────────────────────────────────────────────────────────

export function ChapelIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="il-icon">
      <path d="M16 58 V30 L32 16 L48 30 V58 Z M27 58 V46 Q32 40 37 46 V58 M32 4 V14 M28 8 H36 M8 58 H56 M32 26 a4 4 0 1 0 0.1 0" />
    </svg>
  );
}

export function CabanaIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="il-icon">
      <path d="M6 30 L32 12 L58 30 Z M12 30 V58 M52 30 V58 M6 58 H58 M20 30 Q22 40 18 46 M44 30 Q42 40 46 46 M26 50 h12" />
    </svg>
  );
}

export function Boat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <path d="M19 4 V28 H6 Z" fill="#FFFBF4" stroke="#0D3B4F" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M22 8 V28 H33 Z" fill="#F27A5E" />
      <path d="M4 30 H36 L31 36 H9 Z" fill="#0D3B4F" />
    </svg>
  );
}

export function Shell({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 32" aria-hidden="true" className={className}>
      <path d="M4 26 Q2 8 20 4 Q38 8 36 26 Q20 32 4 26 Z" fill="currentColor" opacity="0.9" />
      <path d="M20 5 V29 M12 8 L9 27 M28 8 L31 27 M16 6 L14 28 M24 6 L26 28" stroke="#FFFBF4" strokeWidth="1.2" opacity="0.8" />
      <path d="M15 28 h10 l-2 3 h-6 z" fill="currentColor" />
    </svg>
  );
}

/** A hand-drawn wave line that draws itself in. */
export function WaveRule() {
  return (
    <svg viewBox="0 0 160 14" className="il-rule" aria-hidden="true">
      <path d="M2 7 Q12 1 22 7 T42 7 T62 7 T82 7 T102 7 T122 7 T142 7 T158 7" pathLength={1} />
    </svg>
  );
}

// ── Sky & sea pieces ────────────────────────────────────────────────────────

/** A long, flat sunset cloud, lit pink from below. */
export function Cloud({ kind = 0, className, style }: { kind?: number; className?: string; style?: CSSProperties }) {
  const d = [
    'M10 40 Q30 22 60 30 Q78 10 112 20 Q140 6 168 22 Q200 16 214 34 Q236 34 246 44 L10 44 Z',
    'M6 34 Q26 20 50 26 Q70 12 98 20 Q128 14 150 30 Q170 28 180 38 L6 38 Z',
    'M12 30 Q40 16 76 22 Q104 8 140 18 Q176 12 200 26 Q226 24 240 34 Q160 40 12 34 Z',
  ][kind % 3];
  return (
    <svg viewBox="0 0 250 46" className={className} style={style} aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`il-cloud-${kind}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE3CF" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#F7A7A0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#E07A8A" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <path d={d} fill={`url(#il-cloud-${kind})`} />
    </svg>
  );
}

export function Fish({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 60 26" className={className} style={style} aria-hidden="true">
      <path d="M4 13 Q16 0 36 6 Q44 9 48 13 Q44 17 36 20 Q16 26 4 13 Z M46 13 L58 4 L55 13 L58 22 Z" />
      <circle cx="12" cy="11" r="1.6" fill="#0A3552" />
    </svg>
  );
}

export function Seaweed({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 160" className={className} style={style} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <path d="M20 160 Q8 130 20 104 Q32 78 18 52 Q8 32 20 4 Q26 30 28 52 Q40 80 26 106 Q16 130 26 160 Z" />
    </svg>
  );
}

export function Starfish({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="-20 -20 40 40" className={className} style={style} aria-hidden="true">
      <path d="M0 -17 Q3 -6 5 -4 Q15 -6 16 -5 Q9 1 7 3 Q11 13 10 15 Q2 9 0 8 Q-2 9 -10 15 Q-11 13 -7 3 Q-9 1 -16 -5 Q-15 -6 -5 -4 Q-3 -6 0 -17 Z" fill="#F08A6C" />
      <g fill="#FFD9C4">
        <circle cx="0" cy="-8" r="1.1" />
        <circle cx="7" cy="-3" r="1.1" />
        <circle cx="4" cy="6" r="1.1" />
        <circle cx="-4" cy="6" r="1.1" />
        <circle cx="-7" cy="-3" r="1.1" />
      </g>
    </svg>
  );
}

/** Footprints walking up the sand to the bottle. */
export function Footprints({ className }: { className?: string }) {
  const steps = [
    [30, 300, -12],
    [62, 270, 8],
    [86, 230, -6],
    [122, 205, 14],
    [140, 160, -2],
    [178, 140, 18],
  ];
  return (
    <svg viewBox="0 0 220 320" className={className} aria-hidden="true">
      {steps.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r + 20})`}>
          <ellipse cx="0" cy="0" rx="6" ry="10" />
          <ellipse cx="0" cy="-14" rx="4.6" ry="4" />
        </g>
      ))}
    </svg>
  );
}

// ── The treasure map ────────────────────────────────────────────────────────

const ROUTE = 'M96 142 C 132 214, 214 196, 210 132 S 250 64, 262 82';

export function TreasureMap({ labels }: { labels: [string, string] }) {
  return (
    <svg viewBox="0 0 340 230" className="il-map-art" role="img" aria-label={`${labels[0]} and ${labels[1]} on a map`}>
      <defs>
        <mask id="il-route-mask">
          <path d={ROUTE} stroke="#fff" strokeWidth="8" fill="none" pathLength={1} className="il-map-draw" />
        </mask>
      </defs>
      {/* the sea, drawn in little waves */}
      <g className="il-map-sea">
        {[
          [24, 34],
          [150, 30],
          [286, 160],
          [40, 200],
          [150, 100],
          [290, 30],
          [230, 214],
          [20, 110],
        ].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y} q4 -4 8 0 t8 0 M${x + 6} ${y + 7} q4 -4 8 0 t8 0`} />
        ))}
      </g>
      {/* two islands with a hand-inked coast */}
      <g className="il-map-land">
        <path d="M44 150 Q40 120 70 112 Q92 96 120 112 Q148 118 140 146 Q150 172 118 178 Q88 192 64 176 Q40 172 44 150 Z" />
        <path d="M214 86 Q206 60 236 52 Q262 36 290 54 Q318 64 306 92 Q312 118 280 118 Q252 128 232 114 Q210 108 214 86 Z" />
      </g>
      <g className="il-map-coast">
        <path d="M36 152 Q32 116 66 106 Q92 88 124 106 Q156 114 148 146 Q158 178 120 186 Q86 200 60 184 Q32 178 36 152 Z" />
        <path d="M206 86 Q198 54 232 44 Q262 28 294 48 Q326 60 314 92 Q320 124 282 126 Q250 136 228 120 Q202 112 206 86 Z" />
      </g>
      {/* palms on the islands */}
      <g className="il-map-ink">
        <path d="M74 132 q2 -14 8 -22 M82 110 q-8 -4 -14 2 M82 110 q8 -6 14 -2 M82 110 q-4 -8 -10 -8 M82 110 q4 -9 10 -8" />
        <path d="M286 76 q-2 -12 -8 -20 M278 56 q-8 -3 -13 3 M278 56 q8 -5 13 -1 M278 56 q-3 -8 -9 -8 M278 56 q4 -8 10 -7" />
      </g>
      {/* compass rose */}
      <g className="il-map-compass" transform="translate(300 182)">
        <circle r="18" />
        <path d="M0 -24 L4 0 L0 24 L-4 0 Z M-24 0 L0 -4 L24 0 L0 4 Z" />
        <text y="-28" textAnchor="middle">N</text>
      </g>
      {/* a whale, because maps have whales */}
      <path className="il-map-ink" d="M168 64 q10 -10 22 -2 q-6 2 -8 8 q-10 0 -14 -6 Z M190 62 q6 -8 10 -4 q-2 4 -6 5" />
      {/* the route, drawing itself in */}
      <path d={ROUTE} className="il-map-route" pathLength={1} mask="url(#il-route-mask)" />
      <g className="il-map-boat">
        <path d="M-7 0 H7 L4 4 H-4 Z M0 0 V-12 L7 -2 H0" />
        <animateMotion dur="7s" repeatCount="indefinite" keyPoints="0;1;1;0;0" keyTimes="0;0.42;0.5;0.92;1" calcMode="linear" path={ROUTE} />
      </g>
      {/* pins */}
      {[
        [96, 142, labels[0]],
        [262, 82, labels[1]],
      ].map(([x, y, label], i) => (
        <g key={i} transform={`translate(${x} ${y})`} className="il-map-pin">
          <path d="M0 0 C -9 -12 -10 -16 -10 -20 A10 10 0 1 1 10 -20 C10 -16 9 -12 0 0 Z" />
          <circle cy="-20" r="3.6" fill="#FFF8EC" />
          <text y="16" textAnchor="middle">{label as string}</text>
        </g>
      ))}
    </svg>
  );
}
