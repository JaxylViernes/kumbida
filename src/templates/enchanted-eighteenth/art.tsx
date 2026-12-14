/**
 * Artwork for The Enchanted Eighteenth. The painted pieces (butterflies, the
 * castle kingdom, the envelope, the treasures) are watercolour WebPs in
 * public/templates/enchanted-eighteenth/art; fine gold line-work (rules, the
 * metamorphosis drawings, the wreath) stays inline SVG. No text is ever baked
 * into an image.
 */
import type { CSSProperties, ReactNode } from 'react';

/** URL of a painted asset (respects the deploy base path). */
export const art = (name: string) => `${import.meta.env.BASE_URL}templates/enchanted-eighteenth/art/${name}.webp`;

/** The pieces the first screens need, fetched before the envelope shows. */
export const FIRST_ART = ['sky-night', 'moon', 'castle-1-mountains', 'castle-2-castle', 'castle-3-forest-left', 'castle-4-forest-right', 'castle-5-foreground', 'envelope-pocket', 'envelope-flap', 'envelope-liner', 'wax-seal', 'wax-seal-broken', 'butterfly-01', 'butterfly-02', 'butterfly-03'];

// ── Butterflies ─────────────────────────────────────────────────────────────

export type Tone = 'lavender' | 'blush' | 'gold' | 'blue' | 'pearl';

/** Front-facing paintings: symmetrical, so each can be split into two wings. */
export const BF: Record<Tone, string> = {
  lavender: 'butterfly-01',
  blush: 'butterfly-02',
  gold: 'butterfly-03',
  blue: 'butterfly-04',
  pearl: 'butterfly-08',
};

/** Paintings seen from the side, for butterflies in flight across the sky. */
export const SIDE_BF = ['butterfly-05', 'butterfly-06', 'butterfly-07'];

/**
 * A painted butterfly. Each wing is the same painting cropped to one half, so
 * the halves can fold toward the body in 3D (`flap`). Plain HTML and CSS
 * transforms, so the browser composites the wingbeat instead of repainting.
 */
export function Butterfly({ tone = 'lavender', flap = false, className = '', style, eager = false }: { tone?: Tone; flap?: boolean; className?: string; style?: CSSProperties; eager?: boolean }) {
  const src = art(BF[tone]);
  const img = <img src={src} alt="" draggable={false} decoding="async" loading={eager ? 'eager' : 'lazy'} />;
  return (
    <span className={`ee-bf ${flap ? 'is-flapping' : ''} ${className}`} style={style} aria-hidden="true">
      <span className="ee-bf-w is-l">{img}</span>
      <span className="ee-bf-w is-r">{img}</span>
    </span>
  );
}

const UPPER = 'M60 48 C53 31 38 11 18 11 C5 11 2 27 11 38 C19 47 39 52 60 50 Z';
const LOWER = 'M60 52 C47 53 30 61 27 75 C25 87 37 93 46 85 C54 77 58 65 60 54 Z';

/** A fine-line butterfly (loader, rules, the dial, the "not attending" mark). */
export function ButterflyOutline({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const half = (
    <>
      <path d={UPPER} pathLength={1} />
      <path d={LOWER} pathLength={1} />
      <path d="M58 48 C46 40 32 28 20 22 M58 54 C48 60 40 68 36 78" pathLength={1} opacity=".55" />
    </>
  );
  return (
    <svg viewBox="0 0 120 100" className={`ee-bfline ${className}`} style={style} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
      {half}
      <g transform="translate(120 0) scale(-1 1)">{half}</g>
      <path d="M60 39 V65 M60 40 C58 33 55 29 51 26 M60 40 C62 33 65 29 69 26" pathLength={1} />
    </svg>
  );
}

// ── Ornament ────────────────────────────────────────────────────────────────

/**
 * A hairline with a small butterfly at its heart: the one divider used
 * throughout. With `perch`, the travelling guide butterfly can land on it.
 */
export const Rule = ({ className = '', perch = false }: { className?: string; perch?: boolean }) => (
  <span className={`ee-rule ${className}`} aria-hidden="true">
    <i />
    {perch ? (
      <span className="ee-rule-bf" data-perch>
        <ButterflyOutline />
      </span>
    ) : (
      <ButterflyOutline />
    )}
    <i />
  </span>
);

/**
 * A rose window: the round, many-petalled window at the head of every lit
 * window in the castle. Its heart is an outline butterfly where the guide
 * butterfly comes to rest, and stays gilded after it leaves.
 */
const FOILS = Array.from({ length: 8 }, (_, k) => {
  const a = (k * Math.PI) / 4;
  return { x: 50 + 29 * Math.sin(a), y: 50 - 29 * Math.cos(a), lx: 50 + 42 * Math.sin(a), ly: 50 - 42 * Math.cos(a), sx: 50 + 15 * Math.sin(a), sy: 50 - 15 * Math.cos(a) };
});
export function RoseWindow({ className = '' }: { className?: string }) {
  return (
    <span className={`ee-rosewin ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor">
        <circle cx="50" cy="50" r="47" className="ee-rosewin-glass" />
        <circle cx="50" cy="50" r="47" strokeWidth="1.2" />
        <circle cx="50" cy="50" r="42" strokeWidth=".7" />
        {FOILS.map((f, k) => (
          <g key={k}>
            <circle cx={f.x} cy={f.y} r="10.5" strokeWidth=".8" />
            <line x1={f.sx} y1={f.sy} x2={f.lx} y2={f.ly} strokeWidth=".6" />
          </g>
        ))}
        <circle cx="50" cy="50" r="15" strokeWidth=".9" />
      </svg>
      <span className="ee-rule-bf ee-rosewin-heart" data-perch>
        <ButterflyOutline />
      </span>
    </span>
  );
}

/** One gilded corner; the invitation card turns it into all four. */
export const Corner = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={`ee-corner ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
    <path d="M2 62 V22 C2 11 11 2 22 2 H62" strokeWidth=".9" />
    <path d="M9 62 V27 C9 17 17 9 27 9 H62" strokeWidth=".6" opacity=".7" />
    <path d="M17 17 C23 11 32 12 33 19 C34 25 27 28 23 24 C20 21 23 17 26 19" strokeWidth=".9" />
    <path d="M17 17 C11 23 12 32 19 33" strokeWidth=".9" />
    <circle cx="17" cy="17" r="1.8" fill="currentColor" stroke="none" />
  </svg>
);

/** A laurel wreath of fine gold leaves, open at the top. */
export function Wreath({ className = '', children }: { className?: string; children?: ReactNode }) {
  const leaves: ReactNode[] = [];
  const R = 84;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      const deg = 90 + side * (14 + k * 15.5);
      const a = (deg * Math.PI) / 180;
      const x = 100 + R * Math.cos(a);
      const y = 100 + R * Math.sin(a);
      const tangent = deg + side * 90 + 180;
      const s = 1 - k * 0.045;
      const leaf = `M0 0 C${5 * s} ${-6 * s} ${5 * s} ${-15 * s} 0 ${-21 * s} C${-5 * s} ${-15 * s} ${-5 * s} ${-6 * s} 0 0 Z`;
      leaves.push(
        <g key={`${side}${k}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tangent.toFixed(1)})`}>
          <path d={leaf} transform="rotate(-38)" />
          <path d={leaf} transform="rotate(38)" />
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

// ── The metamorphosis (timeline drawings) ───────────────────────────────────

const STAGES: ReactNode[] = [
  // an egg on a leaf
  <g key="0">
    <path d="M18 74 C26 38 62 22 86 24 C82 48 58 80 18 74 Z" />
    <path d="M18 74 C42 60 64 42 86 24" opacity=".6" />
    <path d="M34 64 L30 54 M46 55 L42 43 M58 46 L55 35 M40 61 L50 63 M52 51 L63 53" opacity=".45" />
    <circle cx="56" cy="58" r="3.4" />
    <circle cx="63.5" cy="54" r="3.4" />
    <circle cx="62" cy="62.5" r="3.4" />
  </g>,
  // a caterpillar
  <g key="1">
    <path d="M10 82 C30 60 70 58 92 70 C70 86 34 92 10 82 Z" />
    <path d="M10 82 C40 76 66 72 92 70" opacity=".6" />
    {[24, 32, 40, 48, 56, 63].map((x, i) => (
      <circle key={x} cx={x} cy={60 - Math.sin(i * 0.9) * 5} r={i === 5 ? 5 : 4.2} />
    ))}
    <path d="M65 54 C66 48 70 46 72 44 M62 54 C61 48 63 45 64 42" />
  </g>,
  // the chrysalis
  <g key="2">
    <path d="M8 18 C36 14 64 22 92 16" />
    <path d="M50 19 V24" />
    <path d="M50 24 C62 34 63 58 50 82 C37 58 38 34 50 24 Z" />
    <path d="M50 30 C55 44 55 62 50 76 M44 40 C48 44 52 44 56 40 M43 52 C48 56 52 56 57 52 M45 64 C48 67 52 67 55 64" opacity=".6" />
  </g>,
  // wings unfolding
  <g key="3">
    <path d="M8 16 C36 12 64 20 92 14" />
    <path d="M50 17 V22 M50 22 C58 28 59 40 54 50 M50 22 C42 28 41 40 46 50" opacity=".55" />
    <path d="M50 52 C42 44 26 40 20 50 C14 62 30 70 48 62 Z" />
    <path d="M50 52 C58 44 74 40 80 50 C86 62 70 70 52 62 Z" />
    <path d="M48 62 C40 66 34 76 38 84 C42 90 50 82 50 70 M52 62 C60 66 66 76 62 84 C58 90 50 82 50 70" />
    <path d="M50 50 V74" />
  </g>,
  // resting on a flower
  <g key="4">
    <path d="M50 96 C48 84 50 74 50 66" />
    <path d="M50 84 C40 80 32 82 28 88 C36 92 44 90 50 84 Z" opacity=".7" />
    {[0, 72, 144, 216, 288].map((r) => (
      <path key={r} d="M50 66 C44 60 44 52 50 50 C56 52 56 60 50 66 Z" transform={`rotate(${r} 50 62)`} />
    ))}
    <path d="M50 48 C46 36 40 22 30 16 C26 26 32 40 50 48 Z M50 48 C54 36 60 22 70 16 C74 26 68 40 50 48 Z" />
    <path d="M50 48 C44 42 36 40 32 44 C34 50 42 52 50 48 Z M50 48 C56 42 64 40 68 44 C66 50 58 52 50 48 Z" opacity=".7" />
  </g>,
  // in flight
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
    <svg viewBox="0 0 100 100" className={`ee-meta ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      {STAGES[stage]}
    </svg>
  );
}

// ── Scenery ─────────────────────────────────────────────────────────────────

/** The painted kingdom: far mountains, the castle on its hill, two forests, the meadow. */
export function Scene({ className = '', sunrise = false, eager = false }: { className?: string; sunrise?: boolean; eager?: boolean }) {
  const d = sunrise ? '-dawn' : '';
  const img = (name: string, cls = '') => <img className={cls || undefined} src={art(name)} alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} draggable={false} />;
  // wide bands repeat as mirror images, so they keep their height on any screen
  const tiled = (name: string) => (
    <>
      {img(name, 'is-mirror')}
      {img(name)}
      {img(name, 'is-mirror')}
    </>
  );
  return (
    <div className={`ee-scene ${sunrise ? 'is-sunrise' : ''} ${className}`} aria-hidden="true">
      <div className="ee-layer l1">{tiled(`castle-1-mountains${d}`)}</div>
      <div className="ee-layer l2">{img(`castle-2-castle${d}`)}</div>
      <div className="ee-layer l3">
        {img('castle-3-forest-left', 'is-left')}
        {img('castle-4-forest-right', 'is-right')}
      </div>
      <div className="ee-layer l4">{tiled('castle-5-foreground')}</div>
    </div>
  );
}

/** The castle again, in fine line (venue page). */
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

// ── The treasures (painted props) ───────────────────────────────────────────

const Prop = ({ name, className }: { name: string; className: string }) => <img src={art(name)} alt="" className={`ee-prop ${className}`} decoding="async" loading="lazy" draggable={false} />;

export const Rose = ({ white = false }: { white?: boolean }) => <Prop name={white ? 'prop-white-rose' : 'prop-rose'} className={`is-rose ${white ? 'is-white' : ''}`} />;

/** A fine-line rose: the marker on the dance card and the page of promises. */
export const RoseLine = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 60 80" className={`ee-roseline ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M30 34 C22 34 16 28 17 20 C18 12 26 8 30 12 C34 8 42 12 43 20 C44 28 38 34 30 34 Z" />
    <path d="M30 12 C26 16 26 22 30 24 C34 22 34 16 30 12 M24 18 C24 24 27 28 31 28 M36 18 C36 24 33 28 29 28" />
    <path d="M30 34 C29 48 31 60 30 78" />
    <path d="M30 52 C36 46 44 46 48 50 C44 56 36 56 30 52 Z M30 62 C24 56 16 56 12 60 C16 66 24 66 30 62 Z" />
  </svg>
);

/** A taper in a gilded holder; the flame and its halo appear with `lit`. */
export function Candle({ lit }: { lit: boolean }) {
  return (
    <span className={`ee-candle ${lit ? 'is-lit' : ''}`} aria-hidden="true">
      <span className="ee-candle-halo" />
      <img className="ee-candle-flame" src={art('prop-candle-flame')} alt="" decoding="async" loading="lazy" draggable={false} />
      <img className="ee-candle-taper" src={art('prop-candle')} alt="" decoding="async" loading="lazy" draggable={false} />
    </span>
  );
}

/** Four tints of the same painted balloon: lilac, blush, sky, champagne. */
const BALLOON_TINT = ['none', 'hue-rotate(48deg) saturate(.9)', 'hue-rotate(-52deg) saturate(1.1)', 'sepia(.55) hue-rotate(-18deg) saturate(.9) brightness(1.06)'];

export function Balloon({ hue = 0 }: { hue?: number }) {
  return <img src={art('prop-balloon')} alt="" className="ee-prop is-balloon" style={{ filter: BALLOON_TINT[hue % 4] }} decoding="async" loading="lazy" draggable={false} />;
}

/** A sapphire envelope; a numbered card slides out of it with `.is-open`. */
export function Envelope({ no }: { no?: number }) {
  return (
    <span className="ee-sapphire" aria-hidden="true">
      {no !== undefined && <span className="ee-sapphire-card">{String(no).padStart(2, '0')}</span>}
      <img src={art('prop-blue-envelope')} alt="" decoding="async" loading="lazy" draggable={false} />
    </span>
  );
}

/** A golden keepsake tied with a satin ribbon; the ribbon loosens with `.is-open`. */
export function GiftCard({ no }: { no?: number }) {
  return (
    <span className="ee-keepsake" aria-hidden="true">
      <img src={art('prop-gold-envelope')} alt="" decoding="async" loading="lazy" draggable={false} />
      {no !== undefined && <span className="ee-keepsake-no">{String(no).padStart(2, '0')}</span>}
    </span>
  );
}

/** A crystal coupe that catches the light with `.is-lit`. */
export function Glass() {
  return (
    <span className="ee-coupe" aria-hidden="true">
      <img src={art('prop-glass')} alt="" decoding="async" loading="lazy" draggable={false} />
      <span className="ee-coupe-glint" />
    </span>
  );
}

// ── Wish tree ───────────────────────────────────────────────────────────────

/** Branch tips where wishes settle (in the tree's 320 × 300 drawing). */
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
        <circle key={i} cx={x} cy={y} r={i < lit ? 4 : 1.8} className={`ee-tree-tip ${i < lit ? 'is-lit' : ''}`} />
      ))}
    </svg>
  );
}

/** Butterfly monogram for the browser tab. */
export const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><rect width="120" height="100" rx="22" fill="#1B1322"/><g fill="#E8C6C0" stroke="#C9A66B" stroke-width="1.5"><path d="${UPPER}"/><path d="${LOWER}"/><g transform="translate(120 0) scale(-1 1)"><path d="${UPPER}"/><path d="${LOWER}"/></g></g><ellipse cx="60" cy="52" rx="2" ry="13" fill="#C9A66B"/></svg>`,
)}`;
