/**
 * Artwork for The Enchanted Eighteenth — all inline SVG so it stays crisp,
 * tiny and themeable. Animation is CSS (see eighteenth.css).
 *
 * One drawing language throughout: papercut silhouettes for scenery, fine
 * gold line-work for ornament, soft iridescence only on living things
 * (butterflies, petals, flames).
 */
import { useId } from 'react';
import type { CSSProperties, ReactNode } from 'react';

// ── Typography helper ───────────────────────────────────────────────────────

/** "The Girl Behind the Fairytale" → the last word set in italic. */
export function Emph({ children }: { children: string }) {
  const t = children.trim();
  const at = t.lastIndexOf(' ');
  if (at < 0) return <>{t}</>;
  return (
    <>
      {t.slice(0, at)} <em>{t.slice(at + 1)}</em>
    </>
  );
}

/** A soft starfield (two twinkling layers) with an optional moon. */
export const Sky = ({ moon = false }: { moon?: boolean }) => (
  <div className="ee-sky" aria-hidden="true">
    <span className="ee-stars" />
    <span className="ee-stars is-b" />
    {moon && <span className="ee-moon" />}
  </div>
);

// ── Butterfly ───────────────────────────────────────────────────────────────

const UPPER = 'M60 48 C53 31 38 11 18 11 C5 11 2 27 11 38 C19 47 39 52 60 50 Z';
const UPPER_IN = 'M57 46.5 C50 34 38 21 23 20 C14 20 13 29 19 35 C27 42 43 46 57 47.5 Z';
const LOWER = 'M60 52 C47 53 30 61 27 75 C25 87 37 93 46 85 C54 77 58 65 60 54 Z';
const LOWER_IN = 'M57.5 55 C48 57 36 64 34 74 C33 82 40 85 45 80 C51 74 55 65 57.5 56 Z';

export type Tone = 'lavender' | 'blush' | 'gold' | 'blue' | 'pearl' | 'ember';

/**
 * An elegant butterfly. `tone` picks the iridescent fill; wings flap with
 * `flap` (or when an ancestor has `.is-flying`).
 */
export function Butterfly({ tone = 'lavender', flap = false, className = '', style, title }: { tone?: Tone; flap?: boolean; className?: string; style?: CSSProperties; title?: string }) {
  const id = useId().replace(/:/g, '');
  const stops: Record<Tone, [string, string, string]> = {
    lavender: ['#FBF8FF', '#CDBDEC', '#9FB6E6'],
    blush: ['#FFF7F9', '#EBCBD8', '#C3A6DF'],
    gold: ['#FFF8E6', '#E9D4A7', '#B98F55'],
    blue: ['#F5FAFF', '#A8C4E8', '#7C8FD6'],
    pearl: ['#FFFFFF', '#EFE9F8', '#D6CDE8'],
    ember: ['#FFF3DC', '#F2C27B', '#D98E4A'],
  };
  const [a, b, c] = stops[tone];
  const wing = (
    <>
      <path d={UPPER} fill={`url(#${id}u)`} />
      <path d={UPPER_IN} fill="#fff" opacity=".24" />
      <path d={LOWER} fill={`url(#${id}l)`} />
      <path d={LOWER_IN} fill="#fff" opacity=".18" />
      <path d={UPPER} className="ee-bf-line" />
      <path d={LOWER} className="ee-bf-line" />
      <path d="M58 48 C46 40 32 28 20 22 M58 49 C44 46 28 40 14 36 M58 54 C48 60 40 68 36 78" className="ee-bf-vein" />
      <circle cx="22" cy="20" r="1.6" className="ee-bf-spot" />
      <circle cx="16" cy="28" r="1.1" className="ee-bf-spot" />
    </>
  );
  return (
    <svg viewBox="0 0 120 100" className={`ee-bf ${flap ? 'is-flapping' : ''} ${className}`} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`${id}u`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset=".55" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={c} />
          <stop offset="1" stopColor={a} />
        </linearGradient>
      </defs>
      <g className="ee-bf-wl">{wing}</g>
      <g className="ee-bf-wr">
        <g transform="translate(120 0) scale(-1 1)">{wing}</g>
      </g>
      <ellipse cx="60" cy="52" rx="1.7" ry="13" className="ee-bf-body" />
      <path d="M60 40 C58 33 55 29 51 26 M60 40 C62 33 65 29 69 26" className="ee-bf-ant" />
      <circle cx="51" cy="26" r="1.1" className="ee-bf-body" />
      <circle cx="69" cy="26" r="1.1" className="ee-bf-body" />
    </svg>
  );
}

/** A fine-line butterfly outline (loader, footer, ornaments). */
export function ButterflyOutline({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const half = (
    <>
      <path d={UPPER} pathLength={1} />
      <path d={LOWER} pathLength={1} />
      <path d="M58 48 C46 40 32 28 20 22 M58 54 C48 60 40 68 36 78" pathLength={1} opacity=".55" />
    </>
  );
  return (
    <svg viewBox="0 0 120 100" className={className} style={style} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
      {half}
      <g transform="translate(120 0) scale(-1 1)">{half}</g>
      <path d="M60 39 V65 M60 40 C58 33 55 29 51 26 M60 40 C62 33 65 29 69 26" pathLength={1} />
    </svg>
  );
}

// ── Ornament ────────────────────────────────────────────────────────────────

/** A gold hairline divider with scrolls and a diamond star. */
export const Flourish = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 240 24" className={`ee-flourish ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
    <path d="M6 12 H84" strokeWidth=".8" />
    <path d="M84 12 C92 12 95 5 102 5 C107 5 108 10 104.5 11.5 C102 12.5 100 10.5 101.5 9" strokeWidth=".9" />
    <path d="M234 12 H156" strokeWidth=".8" />
    <path d="M156 12 C148 12 145 19 138 19 C133 19 132 14 135.5 12.5 C138 11.5 140 13.5 138.5 15" strokeWidth=".9" />
    <path d="M120 3 L125 12 L120 21 L115 12 Z" strokeWidth=".9" />
    <circle cx="120" cy="12" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="110" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="130" cy="12" r="1" fill="currentColor" stroke="none" />
  </svg>
);

/** One gilded corner flourish; the frame rotates it into all four corners. */
export const Corner = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={`ee-corner ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
    <path d="M2 62 V22 C2 11 11 2 22 2 H62" strokeWidth=".9" />
    <path d="M9 62 V27 C9 17 17 9 27 9 H62" strokeWidth=".6" opacity=".7" />
    <path d="M17 17 C23 11 32 12 33 19 C34 25 27 28 23 24 C20 21 23 17 26 19" strokeWidth=".9" />
    <path d="M17 17 C11 23 12 32 19 33" strokeWidth=".9" />
    <circle cx="17" cy="17" r="1.8" fill="currentColor" stroke="none" />
  </svg>
);

/** A gilded frame: four corner flourishes plus a double rule (CSS). */
export function Frame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`ee-frame ${className}`}>
      <span className="ee-frame-rule" aria-hidden="true" />
      <Corner className="tl" />
      <Corner className="tr" />
      <Corner className="bl" />
      <Corner className="br" />
      {children}
    </div>
  );
}

/** A laurel wreath of fine gold leaves, open at the top. */
export function Wreath({ className = '', children }: { className?: string; children?: ReactNode }) {
  const leaves: ReactNode[] = [];
  const R = 84;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      // from the bottom (90°) up each side to about 330° / 210°
      const deg = 90 + side * (14 + k * 15.5);
      const a = (deg * Math.PI) / 180;
      const x = 100 + R * Math.cos(a);
      const y = 100 + R * Math.sin(a);
      const tangent = deg + side * 90 + 180;
      const s = 1 - k * 0.045;
      leaves.push(
        <g key={`${side}${k}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tangent.toFixed(1)})`}>
          <path d={`M0 0 C${5 * s} ${-6 * s} ${5 * s} ${-15 * s} 0 ${-21 * s} C${-5 * s} ${-15 * s} ${-5 * s} ${-6 * s} 0 0 Z`} transform="rotate(-38)" />
          <path d={`M0 0 C${5 * s} ${-6 * s} ${5 * s} ${-15 * s} 0 ${-21 * s} C${-5 * s} ${-15 * s} ${-5 * s} ${-6 * s} 0 0 Z`} transform="rotate(38)" />
        </g>,
      );
    }
  }
  return (
    <svg viewBox="0 0 200 200" className={`ee-wreath ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round">
      <path d="M100 186 C58 184 20 150 17 104 C15 70 32 40 56 26" />
      <path d="M100 186 C142 184 180 150 183 104 C185 70 168 40 144 26" />
      {leaves}
      <path d="M92 182 C96 190 104 190 108 182 M100 186 L92 196 M100 186 L108 196" />
      {children}
    </svg>
  );
}

// ── The metamorphosis (timeline medallions) ─────────────────────────────────

const STAGES: ReactNode[] = [
  // 0 · an egg on a leaf
  <g key="0">
    <path d="M18 74 C26 38 62 22 86 24 C82 48 58 80 18 74 Z" />
    <path d="M18 74 C42 60 64 42 86 24" opacity=".6" />
    <path d="M34 64 L30 54 M46 55 L42 43 M58 46 L55 35 M40 61 L50 63 M52 51 L63 53" opacity=".45" />
    <circle cx="56" cy="58" r="3.4" />
    <circle cx="63.5" cy="54" r="3.4" />
    <circle cx="62" cy="62.5" r="3.4" />
  </g>,
  // 1 · a caterpillar on a leaf
  <g key="1">
    <path d="M10 82 C30 60 70 58 92 70 C70 86 34 92 10 82 Z" />
    <path d="M10 82 C40 76 66 72 92 70" opacity=".6" />
    {[24, 32, 40, 48, 56, 63].map((x, i) => (
      <circle key={x} cx={x} cy={60 - Math.sin(i * 0.9) * 5} r={i === 5 ? 5 : 4.2} />
    ))}
    <path d="M65 54 C66 48 70 46 72 44 M62 54 C61 48 63 45 64 42" />
    <circle cx="72" cy="43.5" r="1" fill="currentColor" />
    <circle cx="64" cy="41.5" r="1" fill="currentColor" />
  </g>,
  // 2 · the chrysalis
  <g key="2">
    <path d="M8 18 C36 14 64 22 92 16" />
    <path d="M50 19 V24" />
    <path d="M50 24 C62 34 63 58 50 82 C37 58 38 34 50 24 Z" />
    <path d="M50 30 C55 44 55 62 50 76 M44 40 C48 44 52 44 56 40 M43 52 C48 56 52 56 57 52 M45 64 C48 67 52 67 55 64" opacity=".6" />
    <circle cx="50" cy="35" r="1.2" fill="currentColor" />
  </g>,
  // 3 · wings unfolding
  <g key="3">
    <path d="M8 16 C36 12 64 20 92 14" />
    <path d="M50 17 V22 M50 22 C58 28 59 40 54 50 M50 22 C42 28 41 40 46 50" opacity=".55" />
    <path d="M50 52 C42 44 26 40 20 50 C14 62 30 70 48 62 Z" />
    <path d="M50 52 C58 44 74 40 80 50 C86 62 70 70 52 62 Z" />
    <path d="M48 62 C40 66 34 76 38 84 C42 90 50 82 50 70 M52 62 C60 66 66 76 62 84 C58 90 50 82 50 70" />
    <path d="M50 50 V74" />
  </g>,
  // 4 · resting on a flower
  <g key="4">
    <path d="M50 96 C48 84 50 74 50 66" />
    <path d="M50 84 C40 80 32 82 28 88 C36 92 44 90 50 84 Z" opacity=".7" />
    {[0, 72, 144, 216, 288].map((r) => (
      <path key={r} d="M50 66 C44 60 44 52 50 50 C56 52 56 60 50 66 Z" transform={`rotate(${r} 50 62)`} />
    ))}
    <circle cx="50" cy="62" r="2.6" fill="currentColor" />
    <path d="M50 48 C46 36 40 22 30 16 C26 26 32 40 50 48 Z M50 48 C54 36 60 22 70 16 C74 26 68 40 50 48 Z" />
    <path d="M50 48 C44 42 36 40 32 44 C34 50 42 52 50 48 Z M50 48 C56 42 64 40 68 44 C66 50 58 52 50 48 Z" opacity=".7" />
  </g>,
  // 5 · in flight
  <g key="5">
    <path d="M50 46 C44 32 32 16 18 16 C8 16 6 28 13 36 C20 43 34 46 50 47 Z" />
    <path d="M50 46 C56 32 68 16 82 16 C92 16 94 28 87 36 C80 43 66 46 50 47 Z" />
    <path d="M50 49 C40 50 28 56 26 66 C25 74 34 78 40 72 C46 66 49 58 50 51 Z" />
    <path d="M50 49 C60 50 72 56 74 66 C75 74 66 78 60 72 C54 66 51 58 50 51 Z" />
    <path d="M50 38 V60 M50 39 C48 33 46 30 43 28 M50 39 C52 33 54 30 57 28" />
    <path d="M10 90 C24 84 30 86 38 80" strokeDasharray="1 5" />
  </g>,
];

/** The n-th of `count` milestones drawn as a stage of metamorphosis. */
export function Metamorphosis({ i, count, className = '' }: { i: number; count: number; className?: string }) {
  const stage = count <= 1 ? 5 : Math.round((i / (count - 1)) * (STAGES.length - 1));
  return (
    <svg viewBox="0 0 100 100" className={`ee-meta ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
      {STAGES[stage]}
    </svg>
  );
}

// ── Scenery (hero, gate, finale) ────────────────────────────────────────────

/** A fir tree silhouette: tiered, with a short trunk. */
function fir(x: number, base: number, h: number) {
  const s = h * 0.26;
  const R: [number, number][] = [
    [0.5, 0.67],
    [0.24, 0.64],
    [0.78, 0.37],
    [0.44, 0.34],
    [1, 0.07],
    [0.12, 0.07],
    [0.12, 0],
  ];
  const right = R.map(([dx, dy]) => `${(x + dx * s).toFixed(1)} ${(base - dy * h).toFixed(1)}`);
  const left = [...R].reverse().map(([dx, dy]) => `${(x - dx * s).toFixed(1)} ${(base - dy * h).toFixed(1)}`);
  return `M${x} ${base - h} L${right.join(' L')} L${left.join(' L')} Z`;
}

const FOREST: [number, number][] = [
  [26, 290], [92, 236], [150, 320], [214, 214], [276, 262], [330, 184], [392, 222], [446, 158], [500, 132], [548, 104],
  [1414, 300], [1350, 232], [1292, 316], [1228, 220], [1166, 270], [1110, 190], [1050, 226], [994, 160], [940, 130], [892, 100],
];

/** Layered papercut night: far ridge, castle on its hill, forest, foreground. */
export function Scene({ className = '', sunrise = false }: { className?: string; sunrise?: boolean }) {
  const id = useId().replace(/:/g, '');
  const forest = FOREST.map(([x, h]) => fir(x, 486 - Math.abs(720 - x) * 0.012, h)).join(' ');
  return (
    <div className={`ee-scene ${sunrise ? 'is-sunrise' : ''} ${className}`} aria-hidden="true">
      <svg className="ee-layer l1" viewBox="0 0 1440 500" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="s-ridge-top" />
            <stop offset="1" className="s-ridge-bot" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${id}a)`}
          d="M0 500 V318 C70 300 120 262 190 268 C260 274 300 320 372 306 C450 290 486 236 560 240 C630 244 662 292 720 294 C786 296 820 236 900 232 C978 228 1012 286 1090 296 C1166 306 1210 262 1282 258 C1350 254 1394 290 1440 300 V500 Z"
        />
      </svg>
      <svg className="ee-layer l2" viewBox="0 0 1440 500" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="s-castle-top" />
            <stop offset="1" className="s-castle-bot" />
          </linearGradient>
        </defs>
        <g fill={`url(#${id}b)`}>
          <path d="M0 500 V444 C200 434 420 424 560 404 C640 384 690 370 720 370 C756 370 806 384 880 404 C1020 424 1240 434 1440 440 V500 Z" />
          {/* outer towers */}
          <path d="M604 376 V322 H624 V376 Z M600 322 L614 286 L628 322 Z" />
          <path d="M816 376 V318 H836 V376 Z M812 318 L826 280 L840 318 Z" />
          {/* curtain wall with battlements */}
          <path d="M620 376 V334 H628 V328 H636 V334 H646 V328 H654 V334 H786 V328 H794 V334 H804 V328 H812 V334 H820 V376 Z" />
          {/* flanking towers */}
          <path d="M638 376 V286 H668 V376 Z M632 286 L653 222 L674 286 Z" />
          <path d="M772 376 V276 H802 V376 Z M766 276 L787 208 L808 276 Z" />
          {/* the keep */}
          <path d="M688 376 V252 H752 V376 Z M682 252 L720 162 L758 252 Z" />
          <path d="M720 162 V138" stroke="currentColor" strokeWidth="1.4" className="s-flagpole" />
          <path d="M720 140 C728 137 734 143 742 140 L742 148 C734 151 728 145 720 148 Z" className="ee-flag" />
          {/* little turrets */}
          <path d="M700 252 V236 H708 V252 Z M696 236 L704 222 L712 236 Z M732 252 V236 H740 V252 Z M728 236 L736 222 L744 236 Z" />
        </g>
        <g className="ee-win">
          <path d="M714 300 a6 6 0 0 1 12 0 v14 h-12 Z" />
          <path d="M701 274 a3.5 3.5 0 0 1 7 0 v8 h-7 Z M732 274 a3.5 3.5 0 0 1 7 0 v8 h-7 Z" />
          <path d="M649 300 a4 4 0 0 1 8 0 v10 h-8 Z M783 292 a4 4 0 0 1 8 0 v10 h-8 Z" />
          <path d="M610 336 h8 v8 h-8 Z M822 330 h8 v8 h-8 Z" />
          <path d="M712 352 a8 8 0 0 1 16 0 v24 h-16 Z" className="is-door" />
        </g>
      </svg>
      <div className="ee-mist" />
      <svg className="ee-layer l3" viewBox="0 0 1440 500" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="s-forest-top" />
            <stop offset="1" className="s-forest-bot" />
          </linearGradient>
        </defs>
        <g fill={`url(#${id}c)`}>
          <path d={forest} />
          <path d="M0 500 V480 C360 470 1080 470 1440 480 V500 Z" />
        </g>
      </svg>
      <svg className="ee-layer l4" viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice">
        <g className="s-ground">
          <path d="M0 200 V128 C160 100 330 112 500 134 C660 154 820 156 980 132 C1150 106 1320 108 1440 122 V200 Z" />
          {/* grasses and fern fronds */}
          <path d="M60 120 C64 90 70 70 82 52 C76 76 74 98 76 124 Z M96 118 C96 96 104 80 118 70 C110 88 108 104 110 124 Z M1380 112 C1376 84 1368 64 1354 48 C1362 74 1366 96 1364 118 Z M1344 114 C1342 92 1334 78 1320 68 C1328 86 1330 102 1330 120 Z" />
          <path d="M150 132 C152 116 160 104 172 98 C166 110 164 122 166 136 Z M1270 126 C1268 110 1260 98 1248 92 C1254 104 1256 116 1254 130 Z" />
          <path d="M420 136 V112 M424 136 C426 120 432 110 440 104 M1004 132 V108 M1000 132 C998 116 992 106 984 100" stroke="currentColor" strokeWidth="1.4" fill="none" />
        </g>
        <g className="ee-blooms">
          <circle cx="420" cy="110" r="3" />
          <circle cx="440" cy="103" r="2.4" />
          <circle cx="1004" cy="106" r="3" />
          <circle cx="984" cy="99" r="2.4" />
        </g>
      </svg>
    </div>
  );
}

/** The castle again, drawn in fine gold line (venue page). */
export const CastleLine = ({ className = '' }: { className?: string }) => (
  <svg viewBox="560 120 320 280" className={`ee-castleline ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
    <path d="M572 392 C640 384 690 372 720 372 C752 372 800 384 868 392" opacity=".6" />
    <path d="M604 376 V322 H624 V376 M600 322 L614 286 L628 322 Z" />
    <path d="M816 376 V318 H836 V376 M812 318 L826 280 L840 318 Z" />
    <path d="M624 376 V334 H628 V328 H636 V334 H646 V328 H654 V334 H638 M802 334 H786 V328 H794 V334 H804 V328 H812 V334 H816" />
    <path d="M638 376 V286 H668 V376 M632 286 L653 222 L674 286 Z" />
    <path d="M772 376 V276 H802 V376 M766 276 L787 208 L808 276 Z" />
    <path d="M668 334 H688 M752 334 H772" />
    <path d="M688 376 V252 H752 V376 M682 252 L720 162 L758 252 Z" />
    <path d="M720 162 V138 M720 140 C728 137 734 143 742 140 L742 148 C734 151 728 145 720 148" />
    <path d="M714 300 a6 6 0 0 1 12 0 v14 h-12 Z M649 300 a4 4 0 0 1 8 0 v10 h-8 Z M783 292 a4 4 0 0 1 8 0 v10 h-8 Z M712 376 V352 a8 8 0 0 1 16 0 V376" />
    <path d="M604 376 H836" />
  </svg>
);

// ── Roses ───────────────────────────────────────────────────────────────────

const PETAL = 'M100 98 C72 92 60 62 76 42 C87 29 113 29 124 42 C140 62 128 92 100 98 Z';

/** A rose that blooms ring by ring when `.is-in` is added to an ancestor. */
export function Rose({ white = false, className = '' }: { white?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '');
  const c = white
    ? { outer: ['#FFFFFF', '#E6E0EE'], mid: ['#FFFFFF', '#D9D1E5'], inner: ['#FFFDF9', '#CBC1DB'], edge: '#B9AFCB', leaf: ['#A3B5A8', '#5E7466'] }
    : { outer: ['#C24F69', '#661B31'], mid: ['#D56780', '#82253C'], inner: ['#E48899', '#9B3852'], edge: '#55122A', leaf: ['#82A083', '#3F5A45'] };
  const ring = (n: number, scale: number, offset: number, fill: string, cls: string) => (
    <g className={`ee-rose-ring ${cls}`}>
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          d={PETAL}
          fill={`url(#${id}${fill})`}
          stroke={c.edge}
          strokeOpacity=".35"
          strokeWidth=".8"
          transform={`rotate(${offset + (360 / n) * i} 100 96) translate(100 96) scale(${scale}) translate(-100 -96)`}
        />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 200 260" className={`ee-rose ${white ? 'is-white' : ''} ${className}`} aria-hidden="true">
      <defs>
        {(['outer', 'mid', 'inner'] as const).map((k) => (
          <radialGradient key={k} id={`${id}${k}`} cx=".5" cy=".75" r=".8">
            <stop offset="0" stopColor={c[k][1]} />
            <stop offset="1" stopColor={c[k][0]} />
          </radialGradient>
        ))}
        <linearGradient id={`${id}leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.leaf[0]} />
          <stop offset="1" stopColor={c.leaf[1]} />
        </linearGradient>
      </defs>
      <g className="ee-rose-stem">
        <path d="M100 150 C98 186 104 214 100 258" stroke={c.leaf[1]} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M101 196 C118 182 140 182 150 192 C136 204 116 206 101 196 Z" fill={`url(#${id}leaf)`} />
        <path d="M99 222 C84 208 62 208 52 218 C66 230 86 232 99 222 Z" fill={`url(#${id}leaf)`} />
      </g>
      <g className="ee-rose-head">
        {ring(5, 1, 0, 'outer', 'r1')}
        {ring(5, 0.74, 36, 'mid', 'r2')}
        {ring(4, 0.5, 10, 'inner', 'r3')}
        <g className="ee-rose-ring r4">
          <path d="M92 92 C90 80 104 74 110 84 C114 92 104 100 98 94" fill="none" stroke={c.edge} strokeOpacity=".5" strokeWidth="1.4" />
          <path d="M96 88 C98 82 106 84 104 90" fill="none" stroke={c.edge} strokeOpacity=".5" strokeWidth="1.2" />
        </g>
      </g>
    </svg>
  );
}

/** A fine-line rose (cards and ornaments). */
export const RoseLine = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 60 80" className={`ee-roseline ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M30 34 C22 34 16 28 17 20 C18 12 26 8 30 12 C34 8 42 12 43 20 C44 28 38 34 30 34 Z" />
    <path d="M30 12 C26 16 26 22 30 24 C34 22 34 16 30 12 M24 18 C24 24 27 28 31 28 M36 18 C36 24 33 28 29 28" />
    <path d="M30 34 C29 48 31 60 30 78" />
    <path d="M30 52 C36 46 44 46 48 50 C44 56 36 56 30 52 Z M30 62 C24 56 16 56 12 60 C16 66 24 66 30 62 Z" />
  </svg>
);

/** Tiny rose-petal ornament for names. */
export const Petal = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 20 20" className={`ee-petal ${className}`} aria-hidden="true">
    <path d="M10 18 C3 14 2 6 7 3 C9 2 11 2 13 3 C18 6 17 14 10 18 Z" />
  </svg>
);

// ── Candle ──────────────────────────────────────────────────────────────────

/** A slender taper in a little gilded holder. */
export function Candle({ lit, height = 1 }: { lit: boolean; height?: number }) {
  const id = useId().replace(/:/g, '');
  const top = 34 + (1 - height) * 34;
  return (
    <svg viewBox="0 0 40 120" className={`ee-candle ${lit ? 'is-lit' : ''}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" x2="1">
          <stop offset="0" stopColor="#E4D6C2" />
          <stop offset=".4" stopColor="#FFFAF0" />
          <stop offset=".75" stopColor="#F1E6D4" />
          <stop offset="1" stopColor="#C8B596" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" x2="1">
          <stop offset="0" stopColor="#9C7A45" />
          <stop offset=".45" stopColor="#F2DDAA" />
          <stop offset="1" stopColor="#8E6C3A" />
        </linearGradient>
        <radialGradient id={`${id}f`} cx=".5" cy=".72" r=".62">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".35" stopColor="#FFF1C2" />
          <stop offset=".7" stopColor="#FFC768" />
          <stop offset="1" stopColor="#E88A3A" />
        </radialGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#FFD58A" stopOpacity=".75" />
          <stop offset=".45" stopColor="#FFC56E" stopOpacity=".22" />
          <stop offset="1" stopColor="#FFC56E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="20" cy={top - 10} r="24" fill={`url(#${id}g)`} className="ee-candle-glow" />
      <path d={`M14 ${top + 2} C14 ${top} 26 ${top} 26 ${top + 2} V104 H14 Z`} fill={`url(#${id}w)`} />
      <path d={`M15 ${top + 3} C16 ${top + 7} 18 ${top + 8} 18 ${top + 13} C18 ${top + 16} 21 ${top + 16} 21 ${top + 12} C21 ${top + 7} 24 ${top + 6} 25 ${top + 3}`} fill="#FFFCF5" opacity=".9" />
      <path d={`M20 ${top} V${top - 5}`} stroke="#3A2A1F" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M8 104 H32 C32 108 26 110 20 110 C14 110 8 108 8 104 Z" fill={`url(#${id}h)`} />
      <path d="M17 110 H23 L25 116 H15 Z" fill={`url(#${id}h)`} />
      <ellipse cx="20" cy="117" rx="9" ry="2" fill={`url(#${id}h)`} />
      <g className="ee-candle-flame">
        <path d={`M20 ${top - 26} C25 ${top - 17} 26 ${top - 11} 20 ${top - 4} C14 ${top - 11} 15 ${top - 17} 20 ${top - 26} Z`} fill={`url(#${id}f)`} />
        <path d={`M20 ${top - 11} C22 ${top - 9} 22 ${top - 6} 20 ${top - 5} C18 ${top - 6} 18 ${top - 9} 20 ${top - 11} Z`} fill="#9FB6F0" opacity=".55" />
      </g>
    </svg>
  );
}

// ── Balloon ─────────────────────────────────────────────────────────────────

export function Balloon({ hue = 0 }: { hue?: number }) {
  const id = useId().replace(/:/g, '');
  const tints = [
    ['#F7F0FF', '#CBB9EC', '#8C79C2'],
    ['#FFF3F6', '#EBCBD8', '#BF8FA7'],
    ['#F1F7FF', '#A8C4E8', '#7593C6'],
    ['#FFFCF3', '#EFE2C6', '#C3A774'],
  ][hue % 4];
  return (
    <svg viewBox="0 0 60 120" className="ee-balloon" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}b`} cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor={tints[0]} />
          <stop offset=".55" stopColor={tints[1]} />
          <stop offset="1" stopColor={tints[2]} />
        </radialGradient>
      </defs>
      <path className="ee-balloon-string" d="M30 70 C25 82 35 92 29 104 C26 110 31 114 30 119" fill="none" stroke="#D4B886" strokeOpacity=".7" strokeWidth=".8" />
      <path d="M30 4 C46 4 56 18 56 32 C56 50 42 63 31 67 L33 71 H27 L29 67 C18 63 4 50 4 32 C4 18 14 4 30 4 Z" fill={`url(#${id}b)`} />
      <ellipse cx="20" cy="22" rx="6" ry="10" fill="#fff" opacity=".5" transform="rotate(24 20 22)" />
      <path d="M44 16 C49 22 50 30 48 36" stroke="#fff" strokeOpacity=".4" strokeWidth="1.4" fill="none" />
      <path d="M26 71 C22 74 22 77 26 76 M34 71 C38 74 38 77 34 76" stroke="#D4B886" strokeWidth=".9" fill="none" />
    </svg>
  );
}

// ── Envelopes, keepsakes, glasses ───────────────────────────────────────────

/** A sapphire envelope with a gold seal; opens with `.is-open`. */
export function Envelope({ no }: { no: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 90" className="ee-env" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3F62B0" />
          <stop offset="1" stopColor="#1B2B5E" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F4E3B8" />
          <stop offset="1" stopColor="#B48C4E" />
        </linearGradient>
      </defs>
      <rect x="4" y="16" width="112" height="70" rx="2.5" fill={`url(#${id}e)`} />
      <g className="ee-env-card">
        <rect x="14" y="20" width="92" height="56" rx="1.5" fill="#FFFDF9" />
        <path d="M34 40 H86 M40 50 H80" stroke="#D4B886" strokeWidth="1" />
      </g>
      <path d="M4 16 L54 54 L4 86 Z M116 16 L66 54 L116 86 Z" fill={`url(#${id}e)`} />
      <path d="M4 86 L60 50 L116 86 Z" fill={`url(#${id}e)`} stroke="#D4B886" strokeOpacity=".35" strokeWidth=".6" />
      <g className="ee-env-flap">
        <path d="M4 16 L60 56 L116 16 Z" fill={`url(#${id}e)`} stroke="#D4B886" strokeOpacity=".7" strokeWidth=".8" />
      </g>
      <rect x="6.5" y="18.5" width="107" height="65" rx="1.5" fill="none" stroke="#D4B886" strokeOpacity=".6" strokeWidth=".6" />
      <g className="ee-env-seal">
        <circle cx="60" cy="56" r="10" fill={`url(#${id}s)`} />
        <circle cx="60" cy="56" r="7.6" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth=".6" />
        <text x="60" y="59.4" textAnchor="middle" fontSize="8.5" fill="#5A4220" fontFamily="Bodoni Moda, serif">
          {no}
        </text>
      </g>
    </svg>
  );
}

/** A golden keepsake envelope tied with a satin ribbon; unties with `.is-open`. */
export function GiftCard({ no }: { no: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 100 120" className="ee-gift" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FCF3DE" />
          <stop offset=".5" stopColor="#EBD3A0" />
          <stop offset="1" stopColor="#B88F52" />
        </linearGradient>
      </defs>
      <rect x="6" y="8" width="88" height="106" rx="2" fill={`url(#${id}g)`} />
      <rect x="11" y="13" width="78" height="96" rx="1" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth=".7" />
      <path d="M11 13 L50 44 L89 13" fill="none" stroke="#8E6C3A" strokeOpacity=".35" strokeWidth=".7" />
      <text x="60" y="92" textAnchor="middle" fontSize="22" fill="#7A5A2A" fontFamily="Bodoni Moda, serif">
        {String(no).padStart(2, '0')}
      </text>
      <g className="ee-gift-ribbon">
        <rect x="24" y="8" width="6" height="106" fill="#B9A3D6" />
        <rect x="6" y="28" width="88" height="6" fill="#B9A3D6" />
        <g transform="translate(-23 -13)">
          <path d="M50 44 C38 30 28 34 32 42 C35 48 44 46 50 44 Z M50 44 C62 30 72 34 68 42 C65 48 56 46 50 44 Z" fill="#CDBCE6" stroke="#8E76B8" strokeWidth=".6" />
          <path d="M48 46 L42 60 M52 46 L58 60" stroke="#B9A3D6" strokeWidth="3" strokeLinecap="round" />
          <circle cx="50" cy="44" r="2.6" fill="#8E76B8" />
        </g>
      </g>
    </svg>
  );
}

/** A crystal coupe that catches the light with `.is-lit`. */
export function Glass() {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 60 120" className="ee-glass" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}c`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".06" />
          <stop offset=".8" stopColor="#fff" stopOpacity=".22" />
          <stop offset="1" stopColor="#fff" stopOpacity=".05" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7E6BA" />
          <stop offset="1" stopColor="#C9A46A" />
        </linearGradient>
      </defs>
      <path className="ee-glass-liquid" d="M11 24 C12 42 21 53 30 54 C39 53 48 42 49 24 Z" fill={`url(#${id}l)`} opacity=".8" />
      <g className="ee-glass-fizz" fill="#FFF8E6">
        <circle cx="26" cy="44" r=".9" />
        <circle cx="33" cy="38" r=".7" />
        <circle cx="29" cy="32" r=".6" />
      </g>
      <path d="M8 12 C8 42 19 56 30 57 C41 56 52 42 52 12 Z" fill={`url(#${id}c)`} stroke="#F4ECFF" strokeOpacity=".75" strokeWidth=".9" />
      <ellipse cx="30" cy="12" rx="22" ry="3" fill="none" stroke="#F4ECFF" strokeOpacity=".8" strokeWidth=".8" />
      <path d="M30 57 V100" stroke="#F4ECFF" strokeOpacity=".75" strokeWidth="1.4" />
      <ellipse cx="30" cy="104" rx="15" ry="3.2" fill="#fff" fillOpacity=".1" stroke="#F4ECFF" strokeOpacity=".7" strokeWidth=".8" />
      <path className="ee-glass-glint" d="M15 18 C16 32 20 42 25 48" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

// ── Wish tree ───────────────────────────────────────────────────────────────

/** Branch tips where wishes (butterflies of light) settle. */
export const TREE_TIPS: [number, number][] = [
  [62, 92], [262, 88], [98, 54], [222, 50], [160, 30], [40, 138], [284, 134], [126, 80], [196, 76], [76, 118], [246, 114], [160, 58],
];

export function WishTree({ lit }: { lit: number }) {
  return (
    <svg viewBox="0 0 320 300" className="ee-tree" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path d="M160 300 C156 250 162 214 160 176" strokeWidth="5" />
        <path d="M160 190 C130 160 96 140 62 92 M160 186 C190 158 226 136 262 88 M158 176 C140 120 112 92 98 54 M162 172 C182 118 208 90 222 50 M160 176 C158 120 162 70 160 30" strokeWidth="2" />
        <path d="M120 150 C96 144 64 146 40 138 M202 148 C226 142 258 142 284 134 M134 112 C130 100 128 90 126 80 M186 110 C190 98 194 88 196 76 M98 128 C90 124 82 122 76 118 M224 124 C232 120 240 118 246 114 M160 96 C160 80 160 70 160 58" strokeWidth="1.1" />
        <path d="M130 300 C140 292 152 290 160 292 C168 290 180 292 190 300" strokeWidth="1.2" opacity=".6" />
      </g>
      {TREE_TIPS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i < lit ? 4.5 : 1.8} className={`ee-tree-tip ${i < lit ? 'is-lit' : ''}`} />
      ))}
    </svg>
  );
}

/** Butterfly monogram used for the favicon. */
export const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><rect width="120" height="100" rx="22" fill="#1B1530"/><g fill="#CDBDEC" stroke="#D4B886" stroke-width="1.5"><path d="${UPPER}"/><path d="${LOWER}"/><g transform="translate(120 0) scale(-1 1)"><path d="${UPPER}"/><path d="${LOWER}"/></g></g><ellipse cx="60" cy="52" rx="2" ry="13" fill="#D4B886"/></svg>`,
)}`;
