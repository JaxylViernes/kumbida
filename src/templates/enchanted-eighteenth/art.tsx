/**
 * Artwork for The Enchanted Eighteenth — all inline SVG so it stays crisp,
 * tiny and themeable. Animation is CSS (see eighteenth.css).
 */
import { useId } from 'react';
import type { CSSProperties } from 'react';

// ── Butterfly ───────────────────────────────────────────────────────────────

const UPPER = 'M60 48 C53 31 38 11 18 11 C5 11 2 27 11 38 C19 47 39 52 60 50 Z';
const UPPER_IN = 'M57 46.5 C50 34 38 21 23 20 C14 20 13 29 19 35 C27 42 43 46 57 47.5 Z';
const LOWER = 'M60 52 C47 53 30 61 27 75 C25 87 37 93 46 85 C54 77 58 65 60 54 Z';
const LOWER_IN = 'M57.5 55 C48 57 36 64 34 74 C33 82 40 85 45 80 C51 74 55 65 57.5 56 Z';

/**
 * An elegant butterfly. `tone` picks the iridescent fill; wings flap when the
 * element (or an ancestor) has `.is-flying` — or always with `flap`.
 */
export function Butterfly({
  tone = 'lavender',
  flap = false,
  className = '',
  style,
  title,
}: {
  tone?: 'lavender' | 'blush' | 'gold' | 'blue' | 'pearl' | 'ember';
  flap?: boolean;
  className?: string;
  style?: CSSProperties;
  title?: string;
}) {
  const id = useId().replace(/:/g, '');
  const stops: Record<string, [string, string, string]> = {
    lavender: ['#F8F3FF', '#C9B6EC', '#A8C4E8'],
    blush: ['#FFF6F8', '#EBCBD8', '#C9A7E0'],
    gold: ['#FFF7E4', '#E8D3A6', '#C9A46A'],
    blue: ['#F4F9FF', '#A8C4E8', '#7C8FD6'],
    pearl: ['#FFFFFF', '#EEE8F7', '#D8D0E8'],
    ember: ['#FFF3DC', '#F2C27B', '#D98E4A'],
  };
  const [a, b, c] = stops[tone];
  const wing = (
    <>
      <path d={UPPER} fill={`url(#${id}u)`} />
      <path d={UPPER_IN} fill="#fff" opacity=".22" />
      <path d={LOWER} fill={`url(#${id}l)`} />
      <path d={LOWER_IN} fill="#fff" opacity=".18" />
      <path d={UPPER} className="ee-bf-line" />
      <path d={LOWER} className="ee-bf-line" />
      <path d="M58 48 C46 40 32 28 20 22 M58 49 C44 46 28 40 14 36 M58 54 C48 60 40 68 36 78" className="ee-bf-vein" />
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

/** A fine-line butterfly outline (loader, monogram, placeholders). */
export function ButterflyOutline({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const half = (
    <>
      <path d={UPPER} pathLength={1} />
      <path d={LOWER} pathLength={1} />
    </>
  );
  return (
    <svg viewBox="0 0 120 100" className={className} style={style} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1">
      {half}
      <g transform="translate(120 0) scale(-1 1)">{half}</g>
      <path d="M60 39 V65 M60 40 C58 33 55 29 51 26 M60 40 C62 33 65 29 69 26" pathLength={1} />
    </svg>
  );
}

// ── Roses ───────────────────────────────────────────────────────────────────

const PETAL = 'M100 98 C72 92 60 62 76 42 C87 29 113 29 124 42 C140 62 128 92 100 98 Z';

/** A rose that blooms ring by ring when `.is-in` is added to an ancestor. */
export function Rose({ white = false, className = '' }: { white?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '');
  const c = white
    ? { outer: ['#FFFFFF', '#E9E4F0'], mid: ['#FFFFFF', '#DCD5E6'], inner: ['#FFFDF9', '#CFC6DD'], edge: '#BDB3CE', leaf: ['#9FB3A6', '#5E7466'] }
    : { outer: ['#C7546E', '#6E1F36'], mid: ['#D86A82', '#86283F'], inner: ['#E58A9C', '#9E3B55'], edge: '#5A1428', leaf: ['#7E9B7F', '#3F5A45'] };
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

/** Tiny rose-petal ornament for names. */
export const Petal = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 20 20" className={`ee-petal ${className}`} aria-hidden="true">
    <path d="M10 18 C3 14 2 6 7 3 C9 2 11 2 13 3 C18 6 17 14 10 18 Z" />
  </svg>
);

// ── Candle ──────────────────────────────────────────────────────────────────

export function Candle({ lit, height = 1 }: { lit: boolean; height?: number }) {
  const id = useId().replace(/:/g, '');
  const top = 50 + (1 - height) * 30;
  return (
    <svg viewBox="0 0 40 120" className={`ee-candle ${lit ? 'is-lit' : ''}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}w`} x1="0" x2="1">
          <stop offset="0" stopColor="#E9DCC6" />
          <stop offset=".45" stopColor="#FFF8EC" />
          <stop offset="1" stopColor="#CDBB9C" />
        </linearGradient>
        <radialGradient id={`${id}f`} cx=".5" cy=".7" r=".6">
          <stop offset="0" stopColor="#FFFDF2" />
          <stop offset=".5" stopColor="#FFD27A" />
          <stop offset="1" stopColor="#E07B2E" />
        </radialGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#FFC86B" stopOpacity=".7" />
          <stop offset="1" stopColor="#FFC86B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="36" r="22" fill={`url(#${id}g)`} className="ee-candle-glow" />
      <rect x="11" y={top} width="18" height={118 - top} rx="2.5" fill={`url(#${id}w)`} />
      <path d={`M11 ${top + 3} C14 ${top + 1} 26 ${top + 1} 29 ${top + 3}`} stroke="#fff" strokeOpacity=".7" fill="none" />
      <path d={`M20 ${top} V${top - 6}`} stroke="#3A2A1F" strokeWidth="1.2" />
      <path d={`M20 ${top - 30} C26 ${top - 20} 27 ${top - 12} 20 ${top - 5} C13 ${top - 12} 14 ${top - 20} 20 ${top - 30} Z`} fill={`url(#${id}f)`} className="ee-candle-flame" />
    </svg>
  );
}

// ── Balloon ─────────────────────────────────────────────────────────────────

export function Balloon({ hue = 0 }: { hue?: number }) {
  const id = useId().replace(/:/g, '');
  const tints = [
    ['#F5E9FF', '#C9B6EC', '#9A86C9'],
    ['#FFF1F5', '#EBCBD8', '#C796AC'],
    ['#EEF6FF', '#A8C4E8', '#7C9BC9'],
    ['#FFFDF6', '#EFE5D2', '#C9B48C'],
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
      <path className="ee-balloon-string" d="M30 70 C25 82 35 92 29 104 C26 110 31 114 30 119" fill="none" stroke="#8D7FA8" strokeOpacity=".7" strokeWidth=".8" />
      <path d="M30 4 C46 4 56 18 56 32 C56 50 42 63 31 67 L33 71 H27 L29 67 C18 63 4 50 4 32 C4 18 14 4 30 4 Z" fill={`url(#${id}b)`} opacity=".93" />
      <ellipse cx="20" cy="22" rx="6" ry="10" fill="#fff" opacity=".45" transform="rotate(24 20 22)" />
      <path d="M44 16 C49 22 50 30 48 36" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

// ── Envelopes, gifts, glasses ───────────────────────────────────────────────

/** A sapphire (or any) envelope with a butterfly seal; opens with `.is-open`. */
export function Envelope({ tone = 'sapphire', no }: { tone?: 'sapphire' | 'gold'; no: number }) {
  const id = useId().replace(/:/g, '');
  const body = tone === 'sapphire' ? ['#3A5DA8', '#1D2F63'] : ['#F1DDB0', '#C9A46A'];
  const edge = tone === 'sapphire' ? '#D4B886' : '#9E7B43';
  return (
    <svg viewBox="0 0 120 90" className="ee-env" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={body[0]} />
          <stop offset="1" stopColor={body[1]} />
        </linearGradient>
      </defs>
      <rect x="4" y="16" width="112" height="70" rx="3" fill={`url(#${id}e)`} />
      <g className="ee-env-card">
        <rect x="14" y="20" width="92" height="56" rx="2" fill="#FFFDF9" />
        <path d="M30 40 H90 M36 50 H84" stroke="#D4B886" strokeWidth="1.2" />
      </g>
      <path d="M4 16 L54 54 L4 86 Z M116 16 L66 54 L116 86 Z" fill={`url(#${id}e)`} />
      <path d="M4 86 L60 50 L116 86 Z" fill={`url(#${id}e)`} stroke={edge} strokeOpacity=".35" strokeWidth=".6" />
      <path d="M4 16 L60 56 L116 16" fill="none" stroke={edge} strokeOpacity=".6" strokeWidth=".8" />
      <g className="ee-env-flap">
        <path d="M4 16 L60 56 L116 16 Z" fill={`url(#${id}e)`} stroke={edge} strokeOpacity=".7" strokeWidth=".8" />
      </g>
      <rect x="6.5" y="18.5" width="107" height="65" rx="2" fill="none" stroke={edge} strokeOpacity=".75" strokeWidth=".7" />
      <g className="ee-env-seal">
        <circle cx="60" cy="56" r="10" fill={tone === 'sapphire' ? '#D4B886' : '#7A2840'} />
        <circle cx="60" cy="56" r="7.5" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth=".6" />
        <text x="60" y="59.5" textAnchor="middle" fontSize="9" fill="#fff" fontFamily="Bodoni Moda, serif">{no}</text>
      </g>
    </svg>
  );
}

/** A golden keepsake card tied with a ribbon; ribbon unties with `.is-open`. */
export function GiftCard({ no }: { no: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 100 120" className="ee-gift" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FBF1DC" />
          <stop offset=".5" stopColor="#EBD5A6" />
          <stop offset="1" stopColor="#C9A46A" />
        </linearGradient>
      </defs>
      <rect x="6" y="8" width="88" height="106" rx="4" fill={`url(#${id}g)`} />
      <rect x="11" y="13" width="78" height="96" rx="2" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth=".7" />
      <text x="58" y="88" textAnchor="middle" fontSize="24" fill="#8A6A35" fontFamily="Bodoni Moda, serif">{String(no).padStart(2, '0')}</text>
      <g className="ee-gift-ribbon">
        <rect x="22" y="8" width="7" height="106" fill="#EBCBD8" />
        <rect x="6" y="26" width="88" height="7" fill="#EBCBD8" />
        <g transform="translate(-24.5 -14.5)">
          <path d="M50 44 C38 30 28 34 32 42 C35 48 44 46 50 44 Z M50 44 C62 30 72 34 68 42 C65 48 56 46 50 44 Z" fill="#E3B7C8" stroke="#C796AC" strokeWidth=".6" />
          <path d="M48 46 L42 60 M52 46 L58 60" stroke="#E3B7C8" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}

/** A crystal glass (coupe) that catches light with `.is-lit`. */
export function Glass() {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 60 120" className="ee-glass" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}c`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".08" />
          <stop offset=".8" stopColor="#fff" stopOpacity=".25" />
          <stop offset="1" stopColor="#fff" stopOpacity=".05" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3DDAA" />
          <stop offset="1" stopColor="#C9A46A" />
        </linearGradient>
      </defs>
      <path className="ee-glass-liquid" d="M12 26 C13 44 22 54 30 55 C38 54 47 44 48 26 Z" fill={`url(#${id}l)`} opacity=".75" />
      <path d="M8 12 C8 42 19 56 30 57 C41 56 52 42 52 12 Z" fill={`url(#${id}c)`} stroke="#F4ECFF" strokeOpacity=".7" strokeWidth="1" />
      <ellipse cx="30" cy="12" rx="22" ry="3.2" fill="none" stroke="#F4ECFF" strokeOpacity=".75" strokeWidth=".9" />
      <path d="M30 57 V100" stroke="#F4ECFF" strokeOpacity=".75" strokeWidth="1.6" />
      <ellipse cx="30" cy="104" rx="15" ry="3.4" fill="#fff" fillOpacity=".12" stroke="#F4ECFF" strokeOpacity=".7" strokeWidth=".9" />
      <path className="ee-glass-glint" d="M15 18 C16 32 20 42 25 48" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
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
      <g fill="none" stroke="#D4B886" strokeLinecap="round" strokeOpacity=".7">
        <path d="M160 300 C156 250 162 214 160 176" strokeWidth="6" />
        <path d="M160 190 C130 160 96 140 62 92 M160 186 C190 158 226 136 262 88 M158 176 C140 120 112 92 98 54 M162 172 C182 118 208 90 222 50 M160 176 C158 120 162 70 160 30" strokeWidth="2.4" />
        <path d="M120 150 C96 144 64 146 40 138 M202 148 C226 142 258 142 284 134 M134 112 C130 100 128 90 126 80 M186 110 C190 98 194 88 196 76 M98 128 C90 124 82 122 76 118 M224 124 C232 120 240 118 246 114 M160 96 C160 80 160 70 160 58" strokeWidth="1.3" />
      </g>
      {TREE_TIPS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i < lit ? 4.5 : 2.2} className={`ee-tree-tip ${i < lit ? 'is-lit' : ''}`} />
      ))}
    </svg>
  );
}

// ── Backdrops ───────────────────────────────────────────────────────────────

/** Distant castle on a hill — hero "castle" background. */
export const Castle = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
    <path
      d="M0 160 V128 C60 118 110 120 150 112 L150 84 L156 84 L156 70 L162 62 L168 70 L168 84 L178 84 L178 60 L186 46 L194 60 L194 84 L204 84 L204 38 L212 22 L220 38 L220 84 L230 84 L230 58 L238 46 L246 58 L246 84 L252 84 L252 112 C292 118 340 116 400 126 V160 Z"
      fill="currentColor"
    />
    <path d="M208 60 h8 v10 h-8z M182 70 h8 v8 h-8z M234 70 h8 v8 h-8z" fill="#FFD9A0" opacity=".65" />
  </svg>
);

/** Rolling enchanted hills with a few trees — hero "landscape"/"garden" backgrounds. */
export const Hills = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
    <path d="M0 140 V92 C70 70 130 98 200 86 C270 74 330 64 400 84 V140 Z" fill="currentColor" opacity=".55" />
    <path d="M0 140 V112 C80 96 150 116 220 106 C300 96 350 100 400 110 V140 Z" fill="currentColor" />
    <path d="M58 100 C52 84 64 76 66 66 C70 78 80 84 72 100 Z M330 96 C324 80 336 72 338 62 C342 74 352 80 344 96 Z" fill="currentColor" />
  </svg>
);

// ── Placeholders ────────────────────────────────────────────────────────────

/** Shown where a photo hasn't been uploaded yet — decorative, never a fake person. */
export function Placeholder({ label, className = '', tone = 'light' }: { label: string; className?: string; tone?: 'light' | 'dark' }) {
  return (
    <div className={`ee-ph is-${tone} ${className}`} role="img" aria-label={`${label} — photo coming soon`}>
      <ButterflyOutline className="ee-ph-bf" />
      <span className="ee-ph-label">{label}</span>
    </div>
  );
}

/** Butterfly monogram used for the favicon. */
export const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><rect width="120" height="100" rx="22" fill="#211A38"/><g fill="#C9B6EC" stroke="#D4B886" stroke-width="1.5"><path d="${UPPER}"/><path d="${LOWER}"/><g transform="translate(120 0) scale(-1 1)"><path d="${UPPER}"/><path d="${LOWER}"/></g></g><ellipse cx="60" cy="52" rx="2" ry="13" fill="#D4B886"/></svg>`,
)}`;
