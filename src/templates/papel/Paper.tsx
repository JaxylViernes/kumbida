/**
 * The cut-paper art for Papel. Everything is drawn as flat SVG "paper" with a
 * baked offset shadow under each piece (no SVG or CSS filters, so it stays
 * smooth on phones) and, on some pieces, a white torn-fibre edge peeking out.
 */
import type { CSSProperties, ReactNode } from 'react';

// ── Paper colours ───────────────────────────────────────────────────────────

export const P = {
  cream: '#FFF7EA',
  fibre: '#FFFDF7',
  kraft: '#D9B98F',
  coral: '#EE6A4F',
  tomato: '#D9412F',
  blush: '#F6B9A8',
  butter: '#F6C453',
  mint: '#A8D5C2',
  sky: '#CFE6EE',
  teal: '#3E8E7E',
  pine: '#1F5A4E',
  plum: '#2B1E2F',
};

// ── Shapes ──────────────────────────────────────────────────────────────────

/** A small seeded random generator, so the hand-cut wobble is the same every visit. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);

interface Ridge {
  /** height of the ridge at x */
  y: (x: number) => number;
  /** the cut piece */
  d: string;
  /** the same piece torn by hand, a little taller: the white fibres behind it */
  torn: string;
}

/** A line of rolling hills cut across a 400 × 520 panel. */
export function ridge(seed: number, base: number, amp: number, waves: number, w = 400, h = 520): Ridge {
  const r = rng(seed);
  const p = [r() * 6.28, r() * 6.28, r() * 6.28];
  const y = (x: number) => {
    const t = (x / w) * Math.PI * waves;
    return base - amp * (0.62 * Math.sin(t + p[0]) + 0.28 * Math.sin(t * 2.3 + p[1]) + 0.1 * Math.sin(t * 5.1 + p[2]));
  };
  const line = (step: number, lift: number, jag: number) => {
    const pts: string[] = [];
    for (let x = -12; x <= w + 12; x += step) pts.push(`${f(x)} ${f(y(x) - lift + (jag ? (r() - 0.5) * jag : 0))}`);
    return `M-12 ${h + 12} L${pts.join(' L')} L${w + 12} ${h + 12} Z`;
  };
  return { y, d: line(8, 0, 0), torn: line(4.5, 3.2, 3.6) };
}

/** A rectangle with deckled, hand-torn edges. */
export function tornRect(seed: number, w: number, h: number, jag = 3, step = 7) {
  const r = rng(seed);
  const j = () => (r() - 0.5) * jag;
  const pts: string[] = [];
  for (let x = 0; x < w; x += step) pts.push(`${f(x)} ${f(j())}`);
  for (let y = 0; y < h; y += step) pts.push(`${f(w + j())} ${f(y)}`);
  for (let x = w; x > 0; x -= step) pts.push(`${f(x)} ${f(h + j())}`);
  for (let y = h; y > 0; y -= step) pts.push(`${f(j())} ${f(y)}`);
  return `M${pts.join(' L')} Z`;
}

/** An arch (a window with a round top) standing on y = b, centred on x = c. */
export const arch = (c: number, b: number, w: number, h: number) => {
  const r = w / 2;
  return `M${f(c - r)} ${f(b)} V${f(b - h + r)} A${f(r)} ${f(r)} 0 0 1 ${f(c + r)} ${f(b - h + r)} V${f(b)} Z`;
};

const circle = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)} a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0 a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0 Z`;

/** A puffy cloud built from overlapping circles. */
const cloud = (x: number, y: number, s: number) =>
  [circle(x, y, 16 * s), circle(x + 20 * s, y - 9 * s, 20 * s), circle(x + 42 * s, y - 2 * s, 15 * s), circle(x + 13 * s, y + 5 * s, 12 * s), circle(x + 30 * s, y + 5 * s, 12 * s)].join(' ');

/** A heart centred on (x, y). */
export const heart = (x: number, y: number, s: number) =>
  `M${f(x)} ${f(y + 13 * s)} C${f(x - 19 * s)} ${f(y)} ${f(x - 17 * s)} ${f(y - 15 * s)} ${f(x - 7 * s)} ${f(y - 15 * s)} C${f(x - 2 * s)} ${f(y - 15 * s)} ${f(x)} ${f(y - 11 * s)} ${f(x)} ${f(y - 9 * s)} C${f(x)} ${f(y - 11 * s)} ${f(x + 2 * s)} ${f(y - 15 * s)} ${f(x + 7 * s)} ${f(y - 15 * s)} C${f(x + 17 * s)} ${f(y - 15 * s)} ${f(x + 19 * s)} ${f(y)} ${f(x)} ${f(y + 13 * s)} Z`;

/** A tulip on a stem, its base on (x, y). */
const tulip = (x: number, y: number, s: number, lean: number) => ({
  stem: `M${f(x - 1.4 * s)} ${f(y)} Q${f(x + lean * 0.5)} ${f(y - 30 * s)} ${f(x + lean - 1.4 * s)} ${f(y - 58 * s)} H${f(x + lean + 1.4 * s)} Q${f(x + lean * 0.5 + 2.8 * s)} ${f(y - 30 * s)} ${f(x + 1.4 * s)} ${f(y)} Z`,
  leaf: `M${f(x)} ${f(y - 4 * s)} C${f(x - 16 * s)} ${f(y - 16 * s)} ${f(x - 20 * s)} ${f(y - 30 * s)} ${f(x - 14 * s)} ${f(y - 40 * s)} C${f(x - 8 * s)} ${f(y - 26 * s)} ${f(x - 2 * s)} ${f(y - 16 * s)} ${f(x)} ${f(y - 4 * s)} Z`,
  head: ((hx: number, hy: number) =>
    `M${f(hx - 9 * s)} ${f(hy)} C${f(hx - 10 * s)} ${f(hy - 10 * s)} ${f(hx - 8 * s)} ${f(hy - 16 * s)} ${f(hx - 6.5 * s)} ${f(hy - 19 * s)} L${f(hx - 3 * s)} ${f(hy - 12 * s)} L${f(hx)} ${f(hy - 20 * s)} L${f(hx + 3 * s)} ${f(hy - 12 * s)} L${f(hx + 6.5 * s)} ${f(hy - 19 * s)} C${f(hx + 8 * s)} ${f(hy - 16 * s)} ${f(hx + 10 * s)} ${f(hy - 10 * s)} ${f(hx + 9 * s)} ${f(hy)} Q${f(hx)} ${f(hy + 7 * s)} ${f(hx - 9 * s)} ${f(hy)} Z`)(x + lean, y - 56 * s),
});

/** A daisy: petals around a button centre. */
const daisy = (x: number, y: number, r: number, n = 9) => {
  const petals: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    petals.push(circle(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42));
  }
  return { petals: petals.join(' '), eye: circle(x, y, r * 0.36) };
};

/** A lollipop tree on a hill. */
const tree = (x: number, y: number, s: number) => ({
  trunk: `M${f(x - 2 * s)} ${f(y + 2)} V${f(y - 22 * s)} H${f(x + 2 * s)} V${f(y + 2)} Z`,
  crown: circle(x, y - 30 * s, 13 * s),
});

// ── A piece of cut paper ────────────────────────────────────────────────────

interface CutProps {
  d: string;
  fill: string;
  /** how far the shadow falls (its height above what's behind it) */
  lift?: number;
  /** white fibres of a hand-torn edge behind the piece */
  torn?: string;
  className?: string;
  style?: CSSProperties;
  rule?: 'evenodd';
}

export function Cut({ d, fill, lift = 4, torn, className, style, rule }: CutProps) {
  return (
    <g className={className} style={style}>
      {lift > 0 && <path d={torn ?? d} transform={`translate(${f(lift * 0.45)} ${f(lift)})`} className="pp-shade" fillRule={rule} />}
      {torn && <path d={torn} fill={P.fibre} />}
      <path d={d} fill={fill} fillRule={rule} />
    </g>
  );
}

// ── The pop-up scene ────────────────────────────────────────────────────────

const FAR = ridge(3, 318, 34, 1.5);
const MID = ridge(11, 372, 30, 2.1);
const NEAR = ridge(23, 430, 24, 1.3);
const FRONT = ridge(41, 488, 10, 3.4);

const TREES = [52, 104, 300, 352].map((x, i) => ({ ...tree(x, MID.y(x) + 4, [1, 0.8, 0.9, 1.1][i]), fill: [P.butter, P.mint, P.coral, P.butter][i] }));
const TULIPS = [
  [34, 1.05, -6, P.coral],
  [70, 0.85, 4, P.butter],
  [328, 0.95, -4, P.blush],
  [366, 1.1, 6, P.coral],
].map(([x, s, l, c]) => ({ ...tulip(x as number, 504, s as number, l as number), fill: c as string }));
const DAISIES = [
  [112, 470, 11],
  [288, 474, 12],
  [140, 486, 8],
  [258, 490, 8],
].map(([x, y, r]) => daisy(x, y, r));

export interface Layer {
  /** depth above the back panel, in px */
  z: number;
  /** how much it drifts as you scroll, for parallax */
  drift: number;
  art: ReactNode;
  /** an HTML piece standing in this layer (the names banner) */
  html?: ReactNode;
}

const sun = (
  <g className="pp-sun">
    <g className="pp-rays">
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d="M-5 -50 L0 -74 L5 -50 Z" transform={`rotate(${(i * 360) / 14})`} fill={P.butter} />
      ))}
    </g>
    <Cut d={circle(0, 0, 44)} fill={P.butter} lift={3} />
    <Cut d={circle(0, 0, 32)} fill="#F9D67F" lift={2} />
  </g>
);

const birds = (
  <g className="pp-birds">
    {[
      [96, 118, 1],
      [124, 104, 0.75],
      [70, 96, 0.6],
    ].map(([x, y, s], i) => (
      <g key={i} transform={`translate(${x} ${y}) scale(${s})`} className="pp-bird" style={{ ['--k' as string]: i }}>
        <Cut d="M-14 -4 Q-6 -10 0 0 Q6 -10 14 -4 Q6 -4 0 4 Q-6 -4 -14 -4 Z" fill={P.plum} lift={3} />
      </g>
    ))}
  </g>
);

/**
 * Back to front: the sky panel, three hill lines with trees, the names banner,
 * and a fringe of flowers. Each is its own sheet that stands up when opened.
 */
export function sceneLayers(banner: ReactNode): Layer[] {
  return [
    {
      z: 0,
      drift: 0,
      art: (
        <>
          <rect x="0" y="0" width="400" height="520" fill={P.cream} />
          <path d={tornRect(5, 400, 520, 0)} fill={P.sky} opacity="0.55" />
          <g transform="translate(300 128)">{sun}</g>
          {birds}
          <Cut d={cloud(36, 190, 1)} fill={P.fibre} lift={4} className="pp-cloud" />
          <Cut d={cloud(250, 232, 0.8)} fill={P.fibre} lift={4} className="pp-cloud is-b" />
        </>
      ),
    },
    { z: 26, drift: 10, art: <Cut d={FAR.d} torn={FAR.torn} fill={P.mint} lift={6} /> },
    {
      z: 56,
      drift: 22,
      art: (
        <>
          {TREES.map((t, i) => (
            <g key={i}>
              <Cut d={t.trunk} fill={P.plum} lift={3} />
              <Cut d={t.crown} fill={t.fill} lift={4} />
            </g>
          ))}
          <Cut d={MID.d} fill={P.teal} lift={7} />
        </>
      ),
    },
    { z: 82, drift: 30, art: null, html: banner },
    { z: 108, drift: 42, art: <Cut d={NEAR.d} torn={NEAR.torn} fill={P.pine} lift={8} /> },
    {
      z: 142,
      drift: 58,
      art: (
        <>
          {TULIPS.map((t, i) => (
            <g key={i}>
              <Cut d={t.leaf} fill={P.teal} lift={3} />
              <Cut d={t.stem} fill={P.pine} lift={2} />
              <Cut d={t.head} fill={t.fill} lift={4} />
            </g>
          ))}
          {DAISIES.map((d, i) => (
            <g key={i}>
              <Cut d={d.petals} fill={P.fibre} lift={3} />
              <Cut d={d.eye} fill={P.butter} lift={1.5} />
            </g>
          ))}
          <Cut d={FRONT.d} torn={FRONT.torn} fill={P.coral} lift={6} />
        </>
      ),
    },
  ];
}

/** A pop-up: a back panel, a floor, and sheets that stand up from the fold. */
export function PopUp({ layers, className, style }: { layers: Layer[]; className?: string; style?: CSSProperties }) {
  return (
    <div className={`pp-book ${className ?? ''}`} style={style}>
      <div className="pp-floor" aria-hidden="true" />
      {layers.map((l, i) => (
        <div key={i} className="pp-layer" style={{ ['--z' as string]: l.z, ['--d' as string]: l.drift, ['--i' as string]: i }}>
          <div className={`pp-pop${i === 0 ? ' is-back' : ''}`}>
            {l.art && (
              <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
                {l.art}
              </svg>
            )}
            {l.html}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── The cover: a layered shadow-box arch ────────────────────────────────────

const FRAMES = [P.cream, P.blush, P.butter, P.mint, P.teal, P.pine];

export function CoverArt({ initials }: { initials: [string, string] }) {
  const arches = FRAMES.map((_, k) => arch(200, 470 - k * 12, 300 - k * 40, 384 - k * 40));
  // deepest first, so each frame's shadow falls onto the one inside it
  return (
    <svg viewBox="0 0 400 520" aria-hidden="true" className="pp-cover-art">
      <rect x="0" y="0" width="400" height="520" fill={P.coral} />
      {FRAMES.map((_, i) => {
        const k = FRAMES.length - 1 - i;
        const d = k === FRAMES.length - 1 ? arches[k] : `${arches[k]} ${arches[k + 1]}`;
        return <Cut key={k} d={d} fill={FRAMES[k]} lift={7 - k * 0.6} rule="evenodd" />;
      })}
      <Cut d={heart(200, 300, 2.2)} fill={P.coral} lift={5} />
      <text x="200" y="306" className="pp-cover-initials" textAnchor="middle">
        {initials[0]}
        <tspan className="pp-cover-amp">&amp;</tspan>
        {initials[1]}
      </text>
      {[
        [64, 92, 1],
        [340, 70, 0.7],
        [352, 168, 0.5],
        [46, 200, 0.55],
      ].map(([x, y, s], i) => (
        <Cut key={i} d={`M${x} ${y - 12 * s} L${x + 3.5 * s} ${y - 3.5 * s} L${x + 12 * s} ${y} L${x + 3.5 * s} ${y + 3.5 * s} L${x} ${y + 12 * s} L${x - 3.5 * s} ${y + 3.5 * s} L${x - 12 * s} ${y} L${x - 3.5 * s} ${y - 3.5 * s} Z`} fill={P.butter} lift={3} className="pp-twinkle" style={{ ['--k' as string]: i }} />
      ))}
    </svg>
  );
}

// ── Story vignettes (200 × 150) ─────────────────────────────────────────────

const ground = ridge(7, 132, 6, 1.2, 200, 150);

function Meet() {
  return (
    <>
      <Cut d={tornRect(2, 168, 96, 3)} fill={P.blush} lift={3} style={{ transform: 'translate(16px, 20px)' }} />
      <Cut d="M40 70 H86 V108 Q86 122 72 122 H54 Q40 122 40 108 Z" fill={P.cream} lift={4} />
      <Cut d="M86 80 Q100 80 100 92 Q100 104 86 104 V97 Q93 97 93 92 Q93 87 86 87 Z" fill={P.cream} lift={3} />
      <Cut d="M112 70 H158 V108 Q158 122 144 122 H126 Q112 122 112 108 Z" fill={P.butter} lift={4} />
      <Cut d="M112 80 Q98 80 98 92 Q98 104 112 104 V97 Q105 97 105 92 Q105 87 112 87 Z" fill={P.butter} lift={3} />
      <Cut d={heart(100, 44, 1.2)} fill={P.coral} lift={4} className="pp-float" />
      <path d="M62 62 q-5 -7 0 -14 q5 -7 0 -14 M136 62 q5 -7 0 -14 q-5 -7 0 -14" fill="none" stroke={P.fibre} strokeWidth="3" strokeLinecap="round" opacity="0.9" />
      <Cut d={`M28 132 H172 V138 H28 Z`} fill={P.plum} lift={2} />
    </>
  );
}

function Balloon() {
  return (
    <>
      <Cut d={ground.d} fill={P.mint} lift={3} />
      <Cut d={cloud(18, 54, 0.7)} fill={P.fibre} lift={3} />
      <Cut d={cloud(140, 82, 0.55)} fill={P.fibre} lift={3} />
      <g className="pp-float">
        <Cut d="M100 18 C134 18 146 46 134 70 C126 86 112 92 106 100 H94 C88 92 74 86 66 70 C54 46 66 18 100 18 Z" fill={P.coral} lift={5} />
        <Cut d="M100 18 C114 18 120 46 114 70 C110 86 104 92 103 100 H97 C96 92 90 86 86 70 C80 46 86 18 100 18 Z" fill={P.butter} lift={2} />
        <path d="M95 100 L92 112 M105 100 L108 112" stroke={P.plum} strokeWidth="1.4" />
        <Cut d="M90 112 H110 L107 126 H93 Z" fill={P.kraft} lift={3} />
      </g>
    </>
  );
}

function Ring() {
  return (
    <>
      <Cut d={tornRect(9, 150, 110, 3)} fill={P.mint} lift={3} style={{ transform: 'translate(25px, 24px)' }} />
      <Cut d={`${circle(100, 92, 34)} ${circle(100, 92, 25)}`} fill={P.butter} lift={5} rule="evenodd" />
      <Cut d="M86 56 L92 46 H108 L114 56 L100 70 Z" fill={P.sky} lift={4} />
      <Cut d="M92 46 L100 56 L108 46 Z M86 56 H114 L100 70 Z" fill={P.fibre} lift={0} />
      {[
        [56, 44],
        [146, 56],
        [140, 128],
      ].map(([x, y], i) => (
        <Cut key={i} d={`M${x} ${y - 8} L${x + 2.4} ${y - 2.4} L${x + 8} ${y} L${x + 2.4} ${y + 2.4} L${x} ${y + 8} L${x - 2.4} ${y + 2.4} L${x - 8} ${y} L${x - 2.4} ${y - 2.4} Z`} fill={P.coral} lift={2} className="pp-twinkle" style={{ ['--k' as string]: i }} />
      ))}
    </>
  );
}

function Home() {
  return (
    <>
      <Cut d={ground.d} fill={P.teal} lift={3} />
      <Cut d="M62 130 V78 L100 44 L138 78 V130 Z" fill={P.cream} lift={5} />
      <Cut d="M54 82 L100 38 L146 82 L140 88 L100 50 L60 88 Z" fill={P.coral} lift={4} />
      <Cut d="M90 130 V104 Q90 96 100 96 Q110 96 110 104 V130 Z" fill={P.plum} lift={2} />
      <Cut d={heart(100, 74, 0.75)} fill={P.coral} lift={2} />
      <Cut d="M120 54 V40 H130 V62 Z" fill={P.kraft} lift={3} />
      <Cut d={tree(30, 132, 0.9).crown} fill={P.butter} lift={3} />
      <Cut d={tree(30, 132, 0.9).trunk} fill={P.plum} lift={2} />
      <Cut d={tree(172, 132, 0.7).crown} fill={P.mint} lift={3} />
      <Cut d={tree(172, 132, 0.7).trunk} fill={P.plum} lift={2} />
    </>
  );
}

const VIGNETTES: Record<string, () => JSX.Element> = { meet: Meet, date: Balloon, proposal: Ring, forever: Home };
const ORDER = [Meet, Balloon, Ring, Home];

export function Vignette({ kind, index }: { kind?: string; index: number }) {
  const V = (kind && VIGNETTES[kind]) || ORDER[index % ORDER.length];
  return (
    <svg viewBox="0 0 200 150" className="pp-vignette" aria-hidden="true">
      <V />
    </svg>
  );
}

// ── Little icons ────────────────────────────────────────────────────────────

export function ChapelIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <Cut d="M18 72 V36 L40 16 L62 36 V72 Z" fill={P.cream} lift={3} />
      <Cut d="M12 40 L40 12 L68 40 L64 44 L40 20 L16 44 Z" fill={P.coral} lift={3} />
      <Cut d="M38 2 H42 V14 H38 Z M34 6 H46 V9 H34 Z" fill={P.butter} lift={2} />
      <Cut d={arch(40, 72, 14, 22)} fill={P.plum} lift={1.5} />
      <Cut d={circle(40, 38, 5)} fill={P.sky} lift={1.5} />
    </svg>
  );
}

export function TentIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <Cut d="M8 34 Q24 44 40 34 Q56 44 72 34 L40 10 Z" fill={P.butter} lift={3} />
      <Cut d="M14 36 V72 H66 V36 Q56 44 40 36 Q24 44 14 36 Z" fill={P.cream} lift={3} />
      <Cut d="M32 72 V52 Q40 44 48 52 V72 Z" fill={P.teal} lift={1.5} />
      <Cut d="M38 2 H42 V12 H38 Z" fill={P.plum} lift={1} />
      <Cut d="M42 2 L54 6 L42 10 Z" fill={P.coral} lift={1.5} />
    </svg>
  );
}

export function Plane({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true">
      <Cut d="M2 20 L62 2 L30 24 Z" fill={P.fibre} lift={3} />
      <Cut d="M30 24 L62 2 L40 36 Z" fill="#EADFCB" lift={2} />
      <Cut d="M30 24 L34 34 L40 36 Z" fill="#D7C9AE" lift={1} />
    </svg>
  );
}

export function Scissors({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 36" className={className} aria-hidden="true">
      <path d="M24 18 L58 6 Q60 8 57 10 L28 21 Z" fill="#C9CED6" stroke={P.plum} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M24 18 L58 30 Q60 28 57 26 L28 15 Z" fill="#E3E7EC" stroke={P.plum} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="12" cy="9" r="7" fill="none" stroke={P.coral} strokeWidth="4.5" />
      <circle cx="12" cy="27" r="7" fill="none" stroke={P.coral} strokeWidth="4.5" />
      <path d="M18 12 L26 17 M18 24 L26 19" stroke={P.coral} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="26" cy="18" r="2" fill={P.butter} stroke={P.plum} strokeWidth="1" />
    </svg>
  );
}
