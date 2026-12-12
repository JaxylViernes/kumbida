/**
 * The laser-cut paper scene inside the gatefold: a glowing sky, string lights,
 * layered paper trees, a lit garden pavilion with the couple in its doorway,
 * lantern-lined steps and a bed of baby's breath. Each layer is its own sheet,
 * so it can drift at its own depth.
 */
import { useMemo } from 'react';
import type { ReactNode } from 'react';

const W = 400;
const H = 620;

/** deterministic random numbers so every guest sees the same cut */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

interface Tree {
  branches: string;
  joints: { x: number; y: number; r: number }[];
  leaves: { x: number; y: number; r: number; a: number }[];
}

/** A paper-cut tree: tapered branches that fork, with leaf clusters at the tips. */
function growTree(
  seed: number,
  x0: number,
  y0: number,
  angle: number,
  len: number,
  width: number,
  depth: number,
  lean: number,
  /** where branches may grow — keeps the middle of the scene clear */
  reach: (x: number, y: number) => boolean = () => true,
): Tree {
  const r = rng(seed);
  const out: Tree = { branches: '', joints: [], leaves: [] };
  const grow = (x: number, y: number, a: number, l: number, w: number, d: number) => {
    const rad = (a * Math.PI) / 180;
    // a gentle curve in every branch
    const bend = (r() - 0.5) * 0.35;
    const x1 = x + Math.cos(rad + bend) * l;
    const y1 = y + Math.sin(rad + bend) * l;
    if (d < depth && !reach(x1, y1)) return;
    const w1 = Math.max(0.7, w * 0.64);
    const nx = -Math.sin(rad);
    const ny = Math.cos(rad);
    const mx = (x + x1) / 2 + nx * l * bend * 0.4;
    const my = (y + y1) / 2 + ny * l * bend * 0.4;
    out.branches +=
      `M${(x + (nx * w) / 2).toFixed(1)} ${(y + (ny * w) / 2).toFixed(1)}` +
      `Q${(mx + (nx * (w + w1)) / 4).toFixed(1)} ${(my + (ny * (w + w1)) / 4).toFixed(1)} ${(x1 + (nx * w1) / 2).toFixed(1)} ${(y1 + (ny * w1) / 2).toFixed(1)}` +
      `L${(x1 - (nx * w1) / 2).toFixed(1)} ${(y1 - (ny * w1) / 2).toFixed(1)}` +
      `Q${(mx - (nx * (w + w1)) / 4).toFixed(1)} ${(my - (ny * (w + w1)) / 4).toFixed(1)} ${(x - (nx * w) / 2).toFixed(1)} ${(y - (ny * w) / 2).toFixed(1)}Z`;
    out.joints.push({ x: x1, y: y1, r: w1 / 2 });
    if (d <= 0 || l < 7) {
      const n = 3 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) {
        out.leaves.push({ x: x1 + (r() - 0.5) * 16, y: y1 + (r() - 0.5) * 12, r: 1.6 + r() * 2.6, a: r() * 180 });
      }
      return;
    }
    if (d <= 2) {
      // leaves along the twigs too
      for (let i = 0; i < 3; i++) {
        const t = 0.3 + r() * 0.6;
        out.leaves.push({ x: x + (x1 - x) * t + (r() - 0.5) * 8, y: y + (y1 - y) * t + (r() - 0.5) * 8, r: 1.4 + r() * 2, a: r() * 180 });
      }
    }
    const kids = r() < 0.4 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const spread = (k - (kids - 1) / 2) * (26 + r() * 14);
      grow(x1, y1, a + spread + lean + (r() - 0.5) * 12, l * (0.68 + r() * 0.12), w1, d - 1);
    }
  };
  grow(x0, y0, angle, len, width, depth);
  return out;
}

function TreeShape({ t, fill, leaf, rim }: { t: Tree; fill: string; leaf: string; rim?: string }) {
  return (
    <g>
      <path d={t.branches} fill={fill} stroke={rim} strokeWidth={rim ? 0.6 : 0} strokeOpacity=".7" />
      {t.joints.map((j, i) => (
        <circle key={i} cx={j.x} cy={j.y} r={j.r} fill={fill} />
      ))}
      {t.leaves.map((l, i) => (
        <ellipse key={`l${i}`} cx={l.x} cy={l.y} rx={l.r} ry={l.r * 0.6} transform={`rotate(${l.a} ${l.x} ${l.y})`} fill={leaf} />
      ))}
    </g>
  );
}

/**
 * A canopy of laser-cut leaves massed along the top in an arch — hanging lower
 * at the corners — with tendrils trailing down the sides.
 */
function growCanopy(seed: number, density: number, reach: number) {
  const r = rng(seed);
  const leaves: { x: number; y: number; rx: number; a: number }[] = [];
  const twigs: string[] = [];
  const depthAt = (x: number) => 52 + reach * Math.pow(Math.abs(x - 200) / 200, 1.4);
  for (let i = 0; i < density; i++) {
    const x = r() * 420 - 10;
    const y = -6 + Math.pow(r(), 0.8) * depthAt(x);
    leaves.push({ x, y, rx: 2.4 + r() * 3.6, a: r() * 180 });
  }
  // tendrils down the sides
  for (const side of [0, 1]) {
    for (let k = 0; k < 5; k++) {
      let x = side ? 300 + r() * 95 : 5 + r() * 95;
      let y = depthAt(x) - 10;
      const len = 70 + r() * 150;
      let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
      for (let t = 0; t < len; t += 12) {
        x += (r() - 0.5) * 6 + (side ? 0.6 : -0.6);
        y += 12;
        d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
        if (r() < 0.85) leaves.push({ x: x + (r() - 0.5) * 6, y: y + (r() - 0.5) * 4, rx: 1.8 + r() * 2.4, a: r() * 180 });
      }
      twigs.push(d);
    }
  }
  // a few branches reaching in from the corners
  for (const side of [0, 1]) {
    for (let k = 0; k < 4; k++) {
      const x0 = side ? 420 : -20;
      const y0 = 40 + k * 26 + r() * 20;
      const x1 = side ? 250 - r() * 60 : 150 + r() * 60;
      const y1 = 30 + r() * 26;
      const cx = side ? 330 : 70;
      twigs.push(`M${x0} ${y0.toFixed(1)} Q${cx} ${(y0 - 10).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`);
    }
  }
  return { leaves, twigs };
}

function Canopy({ c, leaf, twig }: { c: ReturnType<typeof growCanopy>; leaf: string; twig: string }) {
  return (
    <g>
      {c.twigs.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={twig} strokeWidth={i % 3 ? 0.9 : 1.8} strokeLinecap="round" />
      ))}
      {c.leaves.map((l, i) => (
        <ellipse key={i} cx={l.x.toFixed(1)} cy={l.y.toFixed(1)} rx={l.rx.toFixed(1)} ry={(l.rx * 0.55).toFixed(1)} transform={`rotate(${l.a.toFixed(0)} ${l.x.toFixed(1)} ${l.y.toFixed(1)})`} fill={leaf} />
      ))}
    </g>
  );
}

/** points along a quadratic curve — for the string lights */
const quad = (p0: number[], c: number[], p1: number[], t: number) => [
  (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p1[0],
  (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p1[1],
];

const STRANDS: [number[], number[], number[]][] = [
  [[18, 96], [200, 200], [382, 102]],
  [[40, 150], [200, 238], [360, 146]],
];

/** One sheet of paper in the stack. `depth` sets how far it drifts with the parallax. */
function Sheet({ depth, children, className = '' }: { depth: number; children: ReactNode; className?: string }) {
  return (
    <div className={`lm-sheet ${className}`} style={{ ['--d' as string]: depth }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {children}
      </svg>
    </div>
  );
}

export function Scene() {
  const trees = useMemo(
    () => ({
      // warm trees behind the pavilion, kept below the names
      farL: growTree(11, 64, 560, -84, 90, 9, 6, 3, (x, y) => x < 150 && y > 250 && (y > 330 || x < 110)),
      farR: growTree(23, 336, 560, -96, 90, 9, 6, -3, (x, y) => x > 250 && y > 250 && (y > 330 || x > 290)),
      // dark trees hug the sides and arch over the top corners
      nearL: growTree(7, 6, 660, -84, 175, 20, 7, 2, (x, y) => (y < 80 && x < 205) || x < (y < 300 ? 96 : 86)),
      nearR: growTree(41, 394, 660, -96, 175, 20, 7, -2, (x, y) => (y < 80 && x > 195) || x > 400 - (y < 300 ? 96 : 86)),
      // boughs reaching in from the sides to make the canopy over the top corners
      canopyFar: growCanopy(31, 1000, 150),
      canopyNear: growCanopy(47, 1500, 120),
    }),
    [],
  );

  const bulbs = useMemo(
    () =>
      STRANDS.flatMap(([a, c, b], s) =>
        Array.from({ length: 15 }, (_, i) => {
          const [x, y] = quad(a, c, b, 0.04 + (i / 14) * 0.92);
          return { x, y, k: s * 15 + i };
        }),
      ),
    [],
  );

  const breath = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 90 }, () => {
      const left = r() < 0.5;
      const x = left ? r() * 150 : 250 + r() * 150;
      return { x, y: 575 + r() * 40 - (left ? (150 - x) * 0.3 : (x - 250) * 0.3), r: 1 + r() * 1.6 };
    });
  }, []);

  return (
    <div className="lm-scene">
      {/* sky: dusk at the top, melting into candle-warm light */}
      <Sheet depth={0} className="lm-sky">
        <defs>
          <linearGradient id="lm-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#151b3a" />
            <stop offset=".07" stopColor="#4a3a55" />
            <stop offset=".17" stopColor="#c99c70" />
            <stop offset=".28" stopColor="#f3dcae" />
            <stop offset=".5" stopColor="#fcefcf" />
            <stop offset=".7" stopColor="#f2cd93" />
            <stop offset="1" stopColor="#d49b5a" />
          </linearGradient>
          <radialGradient id="lm-halo" cx="50%" cy="58%" r="55%">
            <stop offset="0" stopColor="#fff4d4" stopOpacity="1" />
            <stop offset=".4" stopColor="#ffd890" stopOpacity=".55" />
            <stop offset="1" stopColor="#ffd890" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#lm-sky)" />
        <rect width={W} height={H} fill="url(#lm-halo)" className="lm-halo" />
        {/* a few early stars */}
        {[
          [60, 30],
          [130, 18],
          [250, 26],
          [330, 40],
          [300, 70],
          [90, 64],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r=".9" fill="#fff" className="lm-star" style={{ ['--k' as string]: i }} />
        ))}
      </Sheet>

      {/* the far trees catch the light */}
      <Sheet depth={0.25} className="lm-far">
        <TreeShape t={trees.farL} fill="#8c6a48" leaf="#b48b5a" />
        <TreeShape t={trees.farR} fill="#8c6a48" leaf="#b48b5a" />
        <Canopy c={trees.canopyFar} leaf="#a27a4c" twig="#8c6a48" />
      </Sheet>

      {/* string lights hang between the trees */}
      <Sheet depth={0.35} className="lm-lights">
        <defs>
          <radialGradient id="lm-bulb">
            <stop offset="0" stopColor="#fffbe8" />
            <stop offset=".35" stopColor="#ffe2a0" stopOpacity=".9" />
            <stop offset="1" stopColor="#ffc860" stopOpacity="0" />
          </radialGradient>
        </defs>
        {STRANDS.map(([a, c, b], i) => (
          <path key={i} d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} fill="none" stroke="#3b2c22" strokeWidth=".7" />
        ))}
        {bulbs.map((b) => (
          <g key={b.k} className="lm-bulb" style={{ ['--k' as string]: b.k }}>
            <circle cx={b.x} cy={b.y + 3} r="9" fill="url(#lm-bulb)" />
            <circle cx={b.x} cy={b.y + 3} r="1.8" fill="#fffaf0" />
            <line x1={b.x} y1={b.y} x2={b.x} y2={b.y + 2} stroke="#3b2c22" strokeWidth=".8" />
          </g>
        ))}
      </Sheet>

      {/* the pavilion */}
      <Sheet depth={0.5} className="lm-pavilion">
        <g transform="translate(200 82) scale(.78) translate(-200 0)">
        <defs>
          <linearGradient id="lm-stone" x1="0" x2="1">
            <stop offset="0" stopColor="#b68f5f" />
            <stop offset=".5" stopColor="#f0d5a6" />
            <stop offset="1" stopColor="#b68f5f" />
          </linearGradient>
          <radialGradient id="lm-door" cx="50%" cy="80%" r="80%">
            <stop offset="0" stopColor="#fffdf3" />
            <stop offset=".5" stopColor="#fff0c4" />
            <stop offset="1" stopColor="#f4c873" />
          </radialGradient>
          <linearGradient id="lm-step" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e9c995" />
            <stop offset="1" stopColor="#a67e50" />
          </linearGradient>
        </defs>
        {/* wings */}
        <rect x="100" y="372" width="62" height="150" fill="url(#lm-stone)" stroke="#8a6234" strokeWidth=".6" />
        <rect x="238" y="372" width="62" height="150" fill="url(#lm-stone)" stroke="#8a6234" strokeWidth=".6" />
        <rect x="96" y="364" width="70" height="9" fill="#e2c08b" stroke="#8a6234" strokeWidth=".6" />
        <rect x="234" y="364" width="70" height="9" fill="#e2c08b" stroke="#8a6234" strokeWidth=".6" />
        {/* balustrade on the wings */}
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i}>
            <rect x={102 + i * 9.4} y="352" width="3.4" height="12" rx="1.5" fill="#d9b67e" />
            <rect x={240 + i * 9.4} y="352" width="3.4" height="12" rx="1.5" fill="#d9b67e" />
          </g>
        ))}
        <rect x="98" y="348" width="66" height="4" fill="#e2c08b" />
        <rect x="236" y="348" width="66" height="4" fill="#e2c08b" />
        {/* centre bay with its arch */}
        <path d="M156 522 V318 A44 44 0 0 1 244 318 V522 Z" fill="url(#lm-stone)" stroke="#8a6234" strokeWidth=".7" />
        <path d="M150 318 A50 50 0 0 1 250 318" fill="none" stroke="#e8c995" strokeWidth="5" />
        <path d="M150 318 A50 50 0 0 1 250 318" fill="none" stroke="#8a6234" strokeWidth=".6" />
        <path d="M196 268 h8 v-10 h-8 z M200 252 v-10 M195 247 h10" stroke="#8a6234" strokeWidth="1.4" fill="#e8c995" />
        {/* oculus */}
        <circle cx="200" cy="336" r="10" fill="url(#lm-door)" className="lm-glow" stroke="#8a6234" strokeWidth=".8" />
        <path d="M200 326 v20 M190 336 h20" stroke="#c9a45c" strokeWidth=".6" />
        {/* pilasters */}
        {[158, 234].map((x) => (
          <rect key={x} x={x} y="360" width="8" height="162" fill="#f3dcb1" stroke="#8a6234" strokeWidth=".5" />
        ))}
        {/* the great door, open and blazing */}
        <path d="M176 522 V400 A24 24 0 0 1 224 400 V522 Z" fill="url(#lm-door)" className="lm-glow" />
        <path d="M176 522 V400 A24 24 0 0 1 224 400 V522" fill="none" stroke="#8a6234" strokeWidth="1" />
        {/* side windows */}
        {[
          [118, 406],
          [258, 406],
        ].map(([x, y]) => (
          <g key={x}>
            <path d={`M${x} ${y + 60} V${y} A13 13 0 0 1 ${x + 26} ${y} V${y + 60} Z`} fill="url(#lm-door)" className="lm-glow" stroke="#8a6234" strokeWidth=".8" />
            <path d={`M${x + 13} ${y - 13} V${y + 60} M${x} ${y + 22} H${x + 26}`} stroke="#9a7240" strokeWidth=".9" />
          </g>
        ))}
        {/* the couple in the doorway */}
        <g className="lm-couple" fill="#2a1c12">
          {/* bride: veil, gown */}
          <path d="M192 474 c-2 -4 -1 -8 2 -9 c3 -1 6 1 6 5 c0 3 -2 5 -4 5 z" />
          <path d="M193 479 c-10 6 -14 22 -18 40 c-1 3 2 4 5 4 h28 c-2 -16 -6 -30 -9 -40 c-1 -3 -3 -5 -6 -4 z" />
          <path d="M191 471 c-6 4 -12 18 -16 34 c4 -10 9 -18 15 -22 z" opacity=".55" />
          {/* groom */}
          <path d="M207 468 c0 -4 3 -6 6 -5 c3 1 4 4 3 7 c-1 3 -4 4 -6 3 c-2 -1 -3 -3 -3 -5 z" />
          <path d="M205 477 c3 -4 10 -5 14 -1 c3 3 4 12 4 20 l-1 26 h-6 l-2 -24 l-2 24 h-6 l-1 -26 c-2 -2 -3 -8 -3 -12 c0 -3 1 -5 3 -7 z" />
          <path d="M204 482 c-3 1 -5 2 -7 1" stroke="#2a1c12" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
        {/* steps */}
        <path d="M128 522 h144 l6 8 h-156 z" fill="url(#lm-step)" stroke="#8a6234" strokeWidth=".5" />
        <path d="M120 530 h160 l8 9 h-176 z" fill="url(#lm-step)" stroke="#8a6234" strokeWidth=".5" />
        <path d="M110 539 h180 l10 10 h-200 z" fill="url(#lm-step)" stroke="#8a6234" strokeWidth=".5" />
        {/* candles along the steps */}
        {[132, 150, 250, 268].map((x, i) => (
          <g key={x} className="lm-flame" style={{ ['--k' as string]: i }}>
            <circle cx={x} cy={526 + (i % 2) * 9} r="6" fill="#ffd890" opacity=".45" />
            <rect x={x - 1.2} y={523 + (i % 2) * 9} width="2.4" height="5" fill="#fff4dc" />
            <circle cx={x} cy={522 + (i % 2) * 9} r="1.4" fill="#ffefb8" />
          </g>
        ))}
        {/* lantern posts */}
        {[96, 304].map((x) => (
          <g key={x}>
            <rect x={x - 1.5} y="486" width="3" height="64" fill="#3b2c22" />
            <circle cx={x} cy="482" r="14" fill="#ffd890" opacity=".35" className="lm-glow" />
            <path d={`M${x - 6} 476 h12 l-2 14 h-8 z`} fill="#fff1c9" stroke="#3b2c22" strokeWidth="1" />
            <path d={`M${x - 7} 476 l7 -6 l7 6`} fill="#3b2c22" />
          </g>
        ))}
        </g>
      </Sheet>

      {/* near trees, cut from dark card with a gilded edge */}
      <Sheet depth={0.8} className="lm-near">
        <TreeShape t={trees.nearL} fill="#1d1a26" leaf="#2b2533" rim="#c9a45c" />
        <TreeShape t={trees.nearR} fill="#1d1a26" leaf="#2b2533" rim="#c9a45c" />
        <Canopy c={trees.canopyNear} leaf="#221d2b" twig="#1d1a26" />
      </Sheet>

      {/* the ground: a cream sheet with a hedge edge, where the date is printed */}
      <Sheet depth={1} className="lm-ground">
        <defs>
          <linearGradient id="lm-paper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f2e2c2" />
            <stop offset="1" stopColor="#e6d0a8" />
          </linearGradient>
        </defs>
        <path
          d={`M0 ${H} V502 ${Array.from({ length: 21 }, (_, i) => `Q${i * 20 + 10} ${493 - (i % 3) * 3} ${i * 20 + 20} 502`).join(' ')} V${H} Z`}
          fill="url(#lm-paper)"
          stroke="#c9a45c"
          strokeWidth=".8"
        />
      </Sheet>

      {/* foreground: baby's breath catching the light */}
      <Sheet depth={1.3} className="lm-fore">
        {breath.map((b, i) => (
          <g key={i}>
            <line x1={b.x} y1={b.y} x2={b.x + (b.x < 200 ? 6 : -6)} y2={b.y + 26} stroke="#6f7a5a" strokeWidth=".4" opacity=".7" />
            <circle cx={b.x} cy={b.y} r={b.r} fill="#fff8e6" opacity=".9" />
          </g>
        ))}
      </Sheet>
    </div>
  );
}

// ── The gatefold doors ──────────────────────────────────────────────────────

/*
 * The seam between the doors, in card units (400 x 620). It weaves gently
 * either side of the centre line and crosses it exactly at the monograms'
 * height and at the seal, so the closed card reads as balanced.
 */
type Pt = [number, number];
const SEAM: [Pt, Pt, Pt, Pt][] = [
  [[200, 0], [216, 60], [216, 130], [200, 190]],
  [[200, 190], [184, 250], [184, 318], [200, 378]],
  [[200, 378], [216, 438], [226, 540], [200, 620]],
];
/** door svgs: the left spans card x 0–250, the right card x 150–400 */
const ORIGIN = { l: 0, r: 150 } as const;
/** x of a point pushed `o` units into the door, in that door's svg units */
const into = (side: 'l' | 'r', x: number, o: number) => (side === 'l' ? x - o : x + o - ORIGIN.r);

function seamPath(side: 'l' | 'r', o: number, move = true) {
  const f = (p: Pt) => `${into(side, p[0], o).toFixed(1)} ${p[1]}`;
  return (move ? `M${f(SEAM[0][0])}` : `L${f(SEAM[0][0])}`) + SEAM.map((g) => ` C ${f(g[1])}, ${f(g[2])}, ${f(g[3])}`).join('');
}
const EDGE = (side: 'l' | 'r', o: number) => seamPath(side, o);
const DOOR = {
  l: `M0 0 ${seamPath('l', -3, false)} H0 Z`,
  r: `M250 0 ${seamPath('r', 0, false)} H250 Z`,
};

/** a point on the door's curved edge, inset by `o` */
function edgeAt(side: 'l' | 'r', t: number, o: number): Pt {
  const k = Math.min(SEAM.length - 1, Math.floor(t * SEAM.length));
  const u = t * SEAM.length - k;
  const p = SEAM[k];
  const b = (i: 0 | 1) => (1 - u) ** 3 * p[0][i] + 3 * (1 - u) ** 2 * u * p[1][i] + 3 * (1 - u) * u ** 2 * p[2][i] + u ** 3 * p[3][i];
  return [into(side, b(0), o), b(1)];
}

/** gold-foil foliage climbing the door's edge */
function Vine({ seed, side }: { seed: number; side: 'l' | 'r' }) {
  const leaves = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 30 }, (_, i) => {
      const t = 0.03 + (i / 29) * 0.94;
      const [x, y] = edgeAt(side, t, 26 + Math.sin(i * 0.9) * 6);
      const lean = i % 2 ? 1 : -1;
      const a = lean * (30 + r() * 30) - 90 + (t - 0.5) * 30;
      return { x, y, a: side === 'l' ? a : 180 - a, s: 0.7 + r() * 0.6 };
    });
  }, [seed, side]);
  const stem = useMemo(() => {
    let d = '';
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const [x, y] = edgeAt(side, t, 26 + Math.sin(i * 0.9 * (29 / 40)) * 6);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  }, [side]);
  return (
    <g className="lm-vine">
      <path d={stem} fill="none" stroke="url(#lm-foil)" strokeWidth=".9" />
      {leaves.map((l, i) => (
        <g key={i} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.a.toFixed(0)}) scale(${l.s.toFixed(2)})`}>
          <path d="M0 0 C 4 -3, 10 -3, 14 0 C 10 3, 4 3, 0 0 Z" fill="none" stroke="url(#lm-foil)" strokeWidth=".8" />
          <path d="M0 0 H12" stroke="url(#lm-foil)" strokeWidth=".4" />
        </g>
      ))}
    </g>
  );
}

/** a gilded sprig of leaves for the door's corners */
function Sprig({ x, y, a, s = 1 }: { x: number; y: number; a: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} fill="none" stroke="url(#lm-foil)" strokeWidth=".8">
      <path d="M0 0 C 20 -6, 40 -6, 70 0" />
      {[10, 22, 34, 46, 58].map((p, i) => (
        <g key={p}>
          <path d={`M${p} -1 C ${p + 3} ${-8 - i}, ${p + 8} ${-10 - i}, ${p + 12} ${-9 - i} C ${p + 9} -4, ${p + 4} -2, ${p} -1 Z`} />
          <path d={`M${p + 4} 0 C ${p + 7} ${7 + i * 0.6}, ${p + 12} ${9 + i * 0.6}, ${p + 15} ${8 + i * 0.6} C ${p + 12} 3, ${p + 8} 1, ${p + 4} 0 Z`} />
        </g>
      ))}
      <circle cx="72" cy="0" r="1.4" fill="url(#lm-foil)" stroke="none" />
    </g>
  );
}

export function Door({ side, initial }: { side: 'l' | 'r'; initial: string }) {
  const mirror = side === 'r' ? 'translate(250 0) scale(-1 1)' : undefined;
  const clip = `lm-door-clip-${side}`;
  return (
    <svg viewBox="0 0 250 620" preserveAspectRatio="none" className={`lm-door-svg is-${side}`} aria-hidden="true">
      <defs>
        <linearGradient id={`lm-foil`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a8823c" />
          <stop offset=".3" stopColor="#f3dc9e" />
          <stop offset=".5" stopColor="#c9a45c" />
          <stop offset=".72" stopColor="#f6e2ac" />
          <stop offset="1" stopColor="#9c7634" />
        </linearGradient>
        <linearGradient id={`lm-navy-${side}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={side === 'l' ? '#121a33' : '#1c2647'} />
          <stop offset="1" stopColor={side === 'l' ? '#1c2647' : '#121a33'} />
        </linearGradient>
        <pattern id={`lm-linen-${side}`} width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 .5 H4 M.5 0 V4" stroke="#fff" strokeOpacity=".035" strokeWidth=".6" />
        </pattern>
        <clipPath id={clip}>
          <path d={DOOR[side]} />
        </clipPath>
        <linearGradient id={`lm-sheen-${side}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".09" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="250" height="620" fill={`url(#lm-navy-${side})`} />
        <rect width="250" height="620" fill={`url(#lm-linen-${side})`} />
        {/* gilded double rule along the cut edge, and a vine climbing it */}
        <path d={EDGE(side, 5)} fill="none" stroke="url(#lm-foil)" strokeWidth="1.6" />
        <path d={EDGE(side, 10)} fill="none" stroke="url(#lm-foil)" strokeWidth=".6" />
        <Vine seed={side === 'l' ? 3 : 8} side={side} />
        <g transform={mirror}>
          {/* gilded double rule along the cut edge, and a frame round the outside */}
          <path d="M9 9 H192 M9 611 H190 M9 9 V611" fill="none" stroke="url(#lm-foil)" strokeWidth=".7" />
          <path d="M14 14 H187 M14 606 H185 M14 14 V606" fill="none" stroke="url(#lm-foil)" strokeWidth=".35" />
          <Sprig x={22} y={70} a={-35} s={1.1} />
          <Sprig x={24} y={560} a={30} s={1.2} />
          <Sprig x={30} y={200} a={-10} s={0.7} />
          <Sprig x={34} y={470} a={12} s={0.8} />
          {[
            [60, 120],
            [140, 90],
            [90, 250],
            [160, 420],
            [70, 520],
            [130, 560],
          ].map(([x, y], i) => (
            <path key={i} transform={`translate(${x} ${y}) scale(${i % 2 ? 0.8 : 1.1})`} d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z" fill="url(#lm-foil)" className="lm-glint" style={{ ['--k' as string]: i }} />
          ))}
        </g>
        {/* the initial, stamped in foil */}
        <text x={side === 'l' ? 126 : 124} y="196" textAnchor="middle" className="lm-initial">
          {initial}
        </text>
        <rect className="lm-sheen" x="-250" y="0" width="200" height="620" fill={`url(#lm-sheen-${side})`} />
      </g>
    </svg>
  );
}

/** The gold wax seal — a little orchard tree pressed into it. */
export function Seal() {
  const edge = useMemo(() => {
    const r = rng(19);
    let d = '';
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const rad = 46 + (r() - 0.5) * 5 + (i % 6 === 0 ? 3 : 0);
      d += `${i ? 'L' : 'M'}${(Math.cos(a) * rad).toFixed(1)} ${(Math.sin(a) * rad).toFixed(1)}`;
    }
    return d + 'Z';
  }, []);
  return (
    <svg viewBox="-56 -56 112 112" className="lm-seal-svg" aria-hidden="true">
      <defs>
        <radialGradient id="lm-wax" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#fff0c2" />
          <stop offset=".3" stopColor="#e7c983" />
          <stop offset=".7" stopColor="#c09544" />
          <stop offset="1" stopColor="#7e5c22" />
        </radialGradient>
        <radialGradient id="lm-wax-in" cx="60%" cy="65%" r="70%">
          <stop offset="0" stopColor="#f1d590" />
          <stop offset="1" stopColor="#a47a34" />
        </radialGradient>
      </defs>
      <path d={edge} fill="url(#lm-wax)" />
      <circle r="33" fill="url(#lm-wax-in)" />
      <circle r="33" fill="none" stroke="#7e5c22" strokeOpacity=".55" strokeWidth="1.2" />
      <circle r="31" fill="none" stroke="#fff3cf" strokeOpacity=".55" strokeWidth=".8" />
      {/* the orchard tree, pressed in (dark low edge, light high edge) */}
      <g fill="none" strokeLinecap="round">
        <g stroke="#7e5c22" strokeOpacity=".7" transform="translate(.8 .9)">
          <path d="M0 24 V2 M0 10 L-9 1 M0 6 L8 -3 M0 14 L7 8 M0 18 L-6 13" strokeWidth="2" />
          <path d="M-10 -6 a7 7 0 1 1 6 -10 a8 8 0 0 1 12 2 a7 7 0 1 1 3 11 a6 6 0 0 1 -9 6 a7 7 0 0 1 -12 -9 z" strokeWidth="1.3" />
          <path d="M-14 25 H14" strokeWidth="1.4" />
        </g>
        <g stroke="#fff3cf" strokeOpacity=".75">
          <path d="M0 24 V2 M0 10 L-9 1 M0 6 L8 -3 M0 14 L7 8 M0 18 L-6 13" strokeWidth="1.6" />
          <path d="M-10 -6 a7 7 0 1 1 6 -10 a8 8 0 0 1 12 2 a7 7 0 1 1 3 11 a6 6 0 0 1 -9 6 a7 7 0 0 1 -12 -9 z" strokeWidth="1" />
          <path d="M-14 25 H14" strokeWidth="1" />
        </g>
      </g>
      <path d="M-30 -24 A38 38 0 0 1 10 -38" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
