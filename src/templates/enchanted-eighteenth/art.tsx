/**
 * Artwork for The Enchanted Eighteenth: painted watercolour WebPs in
 * public/templates/enchanted-eighteenth/art. No text is baked into an image.
 */
import type { CSSProperties, ReactNode } from 'react';

/** URL of a painted asset (respects the deploy base path). */
export const art = (name: string) => `${import.meta.env.BASE_URL}templates/enchanted-eighteenth/art/${name}.webp`;

/** The pieces the cover and first page need, fetched before the seal can break. */
export const FIRST_ART = ['paper-tile', 'paper-deckle', 'sky-night', 'moon', 'castle-2-castle', 'castle-5-foreground', 'wax-seal', 'wax-seal-broken', 'butterfly-01', 'butterfly-03', 'floral-corner'];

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

/** Butterfly monogram for the browser tab. */
export const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><rect width="120" height="100" rx="22" fill="#1B1322"/><g fill="#E8C6C0" stroke="#C9A66B" stroke-width="1.5"><path d="${UPPER}"/><path d="${LOWER}"/><g transform="translate(120 0) scale(-1 1)"><path d="${UPPER}"/><path d="${LOWER}"/></g></g><ellipse cx="60" cy="52" rx="2" ry="13" fill="#C9A66B"/></svg>`,
)}`;
