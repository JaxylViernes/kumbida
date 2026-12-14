/**
 * Artwork for The Enchanted Eighteenth. The painted pieces (butterflies,
 * the castle scene, the envelope, the treasures) are watercolour WebPs in
 * public/templates/enchanted-eighteenth/art; fine gold line-work (frames,
 * flourishes, the metamorphosis medallions) stays inline SVG. Painted pieces
 * sit inside the same SVG boxes the old drawings used, so every size and
 * animation in eighteenth.css still applies. Animation is CSS.
 */
import { useId } from 'react';
import type { CSSProperties, ReactNode } from 'react';

/** URL of a painted asset (respects the deploy base path). */
export const art = (name: string) => `${import.meta.env.BASE_URL}templates/enchanted-eighteenth/art/${name}.webp`;

/** The pieces the first screens need, so they can be fetched before the gate shows. */
export const FIRST_ART = ['sky-night', 'moon', 'castle-1-mountains', 'castle-2-castle', 'castle-3-forest-left', 'castle-4-forest-right', 'castle-5-foreground', 'envelope-pocket', 'envelope-flap', 'envelope-liner', 'wax-seal', 'butterfly-01', 'butterfly-03'];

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
  <div className={`ee-sky ${moon ? 'is-painted' : ''}`} aria-hidden="true">
    <span className="ee-stars" />
    <span className="ee-stars is-b" />
    {moon && <span className="ee-sparkles" />}
    {moon && <img className="ee-moon" src={art('moon')} alt="" decoding="async" />}
  </div>
);

// ── Butterfly ───────────────────────────────────────────────────────────────

const UPPER = 'M60 48 C53 31 38 11 18 11 C5 11 2 27 11 38 C19 47 39 52 60 50 Z';
const LOWER = 'M60 52 C47 53 30 61 27 75 C25 87 37 93 46 85 C54 77 58 65 60 54 Z';

export type Tone = 'lavender' | 'blush' | 'gold' | 'blue' | 'pearl' | 'ember';

const BF: Record<Tone, string> = {
  lavender: 'butterfly-01',
  blush: 'butterfly-02',
  gold: 'butterfly-03',
  blue: 'butterfly-04',
  pearl: 'butterfly-08',
  ember: 'butterfly-07',
};

/**
 * A painted butterfly. `tone` picks the wings; they flap with `flap` (or when
 * an ancestor has `.is-flying`). Each wing is the same painting clipped to
 * one half, so the halves can fold toward the body independently.
 */
export function Butterfly({ tone = 'lavender', flap = false, className = '', style, title }: { tone?: Tone; flap?: boolean; className?: string; style?: CSSProperties; title?: string }) {
  const id = useId().replace(/:/g, '');
  const src = art(BF[tone]);
  const img = (side: 'l' | 'r') => <image href={src} width="120" height="100" preserveAspectRatio="xMidYMid meet" clipPath={`url(#${id}${side})`} />;
  return (
    <svg viewBox="0 0 120 100" className={`ee-bf ${flap ? 'is-flapping' : ''} ${className}`} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <clipPath id={`${id}l`}>
          <rect width="60.4" height="100" />
        </clipPath>
        <clipPath id={`${id}r`}>
          <rect x="59.6" width="60.4" height="100" />
        </clipPath>
      </defs>
      <g className="ee-bf-wl">{img('l')}</g>
      <g className="ee-bf-wr">{img('r')}</g>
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

/** The painted kingdom: far mountains, the castle on its hill, two forests, the meadow. */
export function Scene({ className = '', sunrise = false }: { className?: string; sunrise?: boolean }) {
  const d = sunrise ? '-dawn' : '';
  const img = (name: string, cls = '') => <img className={cls || undefined} src={art(name)} alt="" decoding="async" draggable={false} />;
  // wide bands repeat as mirror images, so they keep their height on any screen
  const tiled = (name: string) => (
    <>
      {img(name)}
      {img(name, 'is-mirror')}
      {img(name)}
      {img(name, 'is-mirror')}
      {img(name)}
    </>
  );
  return (
    <div className={`ee-scene ${sunrise ? 'is-sunrise' : ''} ${className}`} aria-hidden="true">
      <div className="ee-layer l1 is-tiled">{tiled(`castle-1-mountains${d}`)}</div>
      <div className="ee-layer l2">{img(`castle-2-castle${d}`)}</div>
      <div className="ee-mist" />
      <div className="ee-layer l3">
        {img('castle-3-forest-left', 'is-left')}
        {img('castle-4-forest-right', 'is-right')}
      </div>
      <div className="ee-layer l4 is-tiled">{tiled('castle-5-foreground')}</div>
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

/** A painted rose that blooms in when `.is-in` is added to an ancestor. */
export function Rose({ white = false, className = '' }: { white?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 200 260" className={`ee-rose ${white ? 'is-white' : ''} ${className}`} aria-hidden="true">
      <g className="ee-rose-ring r1">
        <image href={art(white ? 'prop-white-rose' : 'prop-rose')} width="200" height="260" preserveAspectRatio="xMidYMid meet" />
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

/** A taper in a gilded holder; the flame and its glow appear with `lit`. */
export function Candle({ lit, height = 1 }: { lit: boolean; height?: number }) {
  const id = useId().replace(/:/g, '');
  // shorter tapers sit a little lower so a row of them has a gentle rhythm
  const sink = (1 - Math.min(1, Math.max(0.6, height))) * 30;
  return (
    <svg viewBox="0 0 40 120" className={`ee-candle ${lit ? 'is-lit' : ''}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#FFD58A" stopOpacity=".75" />
          <stop offset=".45" stopColor="#FFC56E" stopOpacity=".22" />
          <stop offset="1" stopColor="#FFC56E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={`translate(0 ${sink.toFixed(1)})`}>
        <circle cx="20" cy="16" r="24" fill={`url(#${id}g)`} className="ee-candle-glow" />
        <image href={art('prop-candle')} x="2" y="24" width="36" height="96" preserveAspectRatio="xMidYMax meet" />
        <g className="ee-candle-flame">
          <image href={art('prop-candle-flame')} x="14" y="4" width="12" height="22" preserveAspectRatio="xMidYMax meet" />
        </g>
      </g>
    </svg>
  );
}

// ── Balloon ─────────────────────────────────────────────────────────────────

/** Four tints of the same painted balloon: lilac, blush, sky, champagne. */
const BALLOON_TINT = ['none', 'hue-rotate(48deg) saturate(.9)', 'hue-rotate(-52deg) saturate(1.1)', 'sepia(.55) hue-rotate(-18deg) saturate(.9) brightness(1.06)'];

export function Balloon({ hue = 0 }: { hue?: number }) {
  return <img src={art('prop-balloon')} alt="" className="ee-balloon" style={{ filter: BALLOON_TINT[hue % 4] }} decoding="async" draggable={false} />;
}

// ── Envelopes, keepsakes, glasses ───────────────────────────────────────────

/** A sapphire envelope with a gold seal; a card slides out with `.is-open`. */
export function Envelope({ no }: { no: number }) {
  return (
    <svg viewBox="0 0 120 90" className="ee-env" aria-hidden="true">
      <g className="ee-env-card">
        <rect x="16" y="14" width="88" height="56" rx="1.5" fill="#FFFDF9" />
        <path d="M38 26 H82" stroke="#D4B886" strokeWidth="1" />
        <text x="60" y="44" textAnchor="middle" fontSize="13" fill="#55436E" fontFamily="Bodoni Moda, serif">
          {String(no).padStart(2, '0')}
        </text>
      </g>
      <image href={art('prop-blue-envelope')} width="120" height="90" preserveAspectRatio="xMidYMid meet" />
    </svg>
  );
}

/** A golden keepsake envelope tied with a satin ribbon. */
export function GiftCard({ no }: { no: number }) {
  return (
    <svg viewBox="0 0 100 120" className="ee-gift" aria-hidden="true">
      <image href={art('prop-gold-envelope')} width="100" height="120" preserveAspectRatio="xMidYMid meet" />
      <text x="70" y="104" textAnchor="middle" fontSize="13" fill="#7A5A2A" fontFamily="Bodoni Moda, serif" className="ee-gift-no">
        {String(no).padStart(2, '0')}
      </text>
    </svg>
  );
}

/** A crystal coupe of champagne; it catches the light with `.is-lit`. */
export function Glass() {
  return (
    <svg viewBox="0 0 60 120" className="ee-glass" aria-hidden="true">
      <image href={art('prop-glass')} y="10" width="60" height="100" preserveAspectRatio="xMidYMid meet" />
      <g className="ee-glass-fizz" fill="#FFF8E6">
        <circle cx="27" cy="40" r=".9" />
        <circle cx="34" cy="35" r=".7" />
        <circle cx="30" cy="30" r=".6" />
      </g>
      <path className="ee-glass-glint" d="M14 26 C15 34 18 40 22 44" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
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

// ── The way to the ball: a hand-drawn map to the venue ──────────────────────

/** The road from "you" to the venue (viewBox 0 0 360 250). */
const ROAD = 'M34 226 C 78 222, 92 192, 128 186 S 196 190, 206 160 S 196 112, 236 104 S 270 84, 284 70';
const TREES: [number, number, number][] = [
  [62, 160, 1], [76, 168, 0.8], [50, 176, 0.9], [300, 170, 1], [316, 180, 0.8], [288, 188, 0.85], [150, 222, 0.9], [168, 228, 0.75],
  [104, 104, 0.8], [118, 96, 1], [132, 108, 0.75], [246, 200, 0.9], [338, 160, 0.8], [176, 60, 0.85], [192, 52, 0.7],
];

/**
 * A fairytale map: hills, a river, little woods, a compass rose and a gold
 * road that draws itself from the guest to the venue, with a butterfly
 * flying the way. Decorative only: the real map is one tap away.
 */
export function VenueMap({ place, region, still = false }: { place: string; region: string; still?: boolean }) {
  return (
    <svg className="ee-vmap" viewBox="0 0 360 250" role="img" aria-label={`An illustrated map to ${place}`}>
      <defs>
        <radialGradient id="ee-vm-glow">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.95" />
          <stop offset="1" stopColor="#f0d58e" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* hills */}
      <path className="ee-vm-hill" d="M0 150 C 40 120, 90 126, 130 146 S 210 150, 250 128 S 330 118, 360 132 V 250 H 0 Z" />
      <path className="ee-vm-hill is-near" d="M0 196 C 50 178, 110 186, 160 204 S 270 196, 360 178 V 250 H 0 Z" />
      {/* river */}
      <path className="ee-vm-river" d="M-4 110 C 40 116, 60 90, 98 92 S 150 128, 200 130 S 262 136, 300 138 S 342 128, 364 124" />
      <path className="ee-vm-river is-glint" d="M-4 110 C 40 116, 60 90, 98 92 S 150 128, 200 130 S 262 136, 300 138 S 342 128, 364 124" />
      {/* a little bridge where the road crosses the river */}
      <path className="ee-vm-bridge" d="M200 132 q 8 -8 16 0 M198 128 h 20" />
      {/* woods */}
      {TREES.map(([x, y, s], i) => (
        <g key={i} className="ee-vm-tree" transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 -16 C 7 -10, 9 -2, 0 0 C -9 -2, -7 -10, 0 -16 Z" />
          <path d="M0 0 V 5" />
        </g>
      ))}
      {/* compass rose */}
      <g className="ee-vm-compass" transform="translate(40 44)">
        <circle r="17" />
        <circle r="12.5" className="is-inner" />
        <path d="M0 -24 L 3.5 -3.5 L 0 0 L -3.5 -3.5 Z" className="is-n" />
        <path d="M0 24 L 3.5 3.5 L 0 0 L -3.5 3.5 Z" />
        <path d="M-24 0 L -3.5 -3.5 L 0 0 L -3.5 3.5 Z" />
        <path d="M24 0 L 3.5 -3.5 L 0 0 L 3.5 3.5 Z" />
        <text y="-28">N</text>
      </g>
      {/* the road */}
      <path className="ee-vm-road-bed" d={ROAD} />
      <path className="ee-vm-road" d={ROAD} pathLength={1} />
      {/* where the guest begins */}
      <g className="ee-vm-start" transform="translate(34 226)">
        <circle r="4.5" />
        <text x="10" y="4">you are here</text>
      </g>
      {/* the venue: a little pavilion under a glow */}
      <g className="ee-vm-venue" transform="translate(300 52)">
        <circle r="34" fill="url(#ee-vm-glow)" className="ee-vm-halo" />
        <path className="ee-vm-hall" d="M-17 14 V -1 M17 14 V -1 M-9 14 V 1 M9 14 V 1 M-21 14 H 21 M-20 -1 H 20 L 0 -15 Z M0 -15 V -22 M0 -22 l 6 2 l -6 2" />
        <path className="ee-vm-door" d="M-3.5 14 V 7 a 3.5 3.5 0 0 1 7 0 V 14" />
      </g>
      <image className="ee-vm-pin" href={art('wax-seal')} x="271" y="56" width="26" height="27" />
      {/* labels */}
      <text className="ee-vm-place" x="284" y="104" textAnchor="middle" textLength={place.length > 24 ? 140 : undefined} lengthAdjust="spacingAndGlyphs">
        {place}
      </text>
      <text className="ee-vm-region" x="284" y="116" textAnchor="middle" textLength={region.length > 34 ? 140 : undefined} lengthAdjust="spacingAndGlyphs">
        {region}
      </text>
      {/* a butterfly flies the road */}
      <g className="ee-vm-flyer">
        <image href={art('butterfly-03')} x="-9" y="-9" width="18" height="18" />
        {!still && <animateMotion dur="7s" repeatCount="indefinite" path={ROAD} keyPoints="0;1;1" keyTimes="0;0.8;1" calcMode="linear" />}
      </g>
    </svg>
  );
}
