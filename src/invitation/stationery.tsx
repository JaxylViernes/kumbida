/**
 * Shared stationery: a realistic satin bow and ribbon wrap (pull the tail to
 * untie it), confetti, gold foil and scalloped cards.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Shot } from './kit';
import type { CSSProperties, ReactNode } from 'react';
import './stationery.css';

export interface RibbonColors {
  base: string;
  light: string;
  dark: string;
}

const safe = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '');

/**
 * A tied satin bow, drawn like the real thing: two loops with their darker
 * lining showing inside, gathered pleats where they meet the knot, a sheen that
 * follows each curve, and two tails that twist once before their V-cut ends.
 */
export function Bow({ colors, untied = false, className = '', style }: { colors: RibbonColors; untied?: boolean; className?: string; style?: CSSProperties }) {
  const id = safe(useId());
  const face = `st-face-${id}`;
  const lining = `st-lining-${id}`;
  const front = `st-front-${id}`;
  const tail = `st-tail-${id}`;
  const knot = `st-knot-${id}`;
  const weave = `st-weave-${id}`;
  const soft = `st-soft-${id}`;
  const shadow = `st-shadow-${id}`;

  const Loop = ({ side }: { side: 'l' | 'r' }) => (
    <g className={`st-loop st-loop-${side}`}>
    <g transform={side === 'r' ? 'scale(-1 1)' : undefined}>
      {/* back of the loop: the ribbon arching over the top, lit from above */}
      <path d="M-11 -8 C -30 -36, -72 -54, -100 -42 C -117 -34, -118 -8, -101 6 C -80 21, -38 17, -11 8 Z" fill={`url(#${face})`} />
      {/* the lining — the inside of the ribbon — seen as a crescent through the opening */}
      <path d="M-14 -4 C -32 -26, -70 -42, -96 -33 C -106 -28, -107 -16, -100 -9 C -82 -16, -48 -12, -14 -1 Z" fill={`url(#${lining})`} />
      {/* front band: the ribbon curling under, back towards the knot */}
      <path d="M-11 8 C -38 17, -80 21, -101 6 C -106 1, -106 -6, -100 -9 C -82 -16, -48 -12, -14 -1 Z" fill={`url(#${front})`} />
      {/* the fold along the front band's top edge catches the light */}
      <path d="M-100 -9 C -82 -16, -48 -12, -14 -1" fill="none" stroke={colors.light} strokeWidth="1.4" strokeLinecap="round" opacity=".95" />
      <path d="M-98 -6 C -80 -12, -50 -9, -18 1" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".35" filter={`url(#${soft})`} />
      {/* sheen sweeping along the arch */}
      <path d="M-26 -30 C -50 -46, -86 -50, -104 -32" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".42" filter={`url(#${soft})`} />
      {/* gathered pleats where the loop is cinched into the knot */}
      <path d="M-12 -5 C -20 -12, -28 -18, -38 -22 M-12 2 C -22 2, -32 3, -44 5 M-12 6 C -20 10, -30 13, -42 14" fill="none" stroke={colors.dark} strokeWidth="1" opacity=".5" />
      <path d="M-12 -1 C -22 -6, -30 -9, -42 -10 M-12 4 C -22 6, -32 8, -44 10" fill="none" stroke="#fff" strokeWidth=".8" opacity=".35" />
      {/* selvedge: the woven edge of the ribbon */}
      <path d="M-11 -8 C -30 -36, -72 -54, -100 -42 C -117 -34, -118 -8, -101 6 C -80 21, -38 17, -11 8" fill="none" stroke={colors.dark} strokeWidth=".8" opacity=".55" />
      <path d="M-11 -8 C -30 -36, -72 -54, -100 -42 C -117 -34, -118 -8, -101 6 C -80 21, -38 17, -11 8 Z" fill={`url(#${weave})`} />
    </g>
    </g>
  );

  const Tail = ({ side }: { side: 'l' | 'r' }) => (
    <g className={`st-tail st-tail-${side}`}>
    <g transform={side === 'r' ? 'scale(-1 1)' : undefined}>
      {/* upper run (front face) */}
      <path d="M-7 8 C -14 26, -22 42, -30 56 L -14 62 C -9 46, -3 30, 5 12 Z" fill={`url(#${tail})`} />
      {/* the twist: the back of the ribbon shows */}
      <path d="M-30 56 C -33 62, -34 66, -33 70 L -18 74 C -17 70, -16 66, -14 62 Z" fill={colors.dark} />
      <path d="M-30 56 C -33 62, -34 66, -33 70" fill="none" stroke={colors.light} strokeWidth="1" opacity=".6" />
      {/* lower run, front again, ending in a V-cut */}
      <path d="M-33 70 C -36 84, -42 98, -50 112 L -37 106 L -31 118 C -26 104, -21 88, -18 74 Z" fill={`url(#${tail})`} />
      <path d="M-26 20 C -30 34, -34 44, -37 52" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".4" filter={`url(#${soft})`} />
      <path d="M-40 80 C -42 90, -44 98, -46 106" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".35" filter={`url(#${soft})`} />
      <path d="M-7 8 C -14 26, -22 42, -30 56 M-33 70 C -36 84, -42 98, -50 112" fill="none" stroke={colors.dark} strokeWidth=".8" opacity=".5" />
    </g>
    </g>
  );

  return (
    <svg viewBox="-125 -75 250 205" className={`st-bow${untied ? ' is-untied' : ''} ${className}`} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={face} x1="0" y1="0" x2=".25" y2="1">
          <stop offset="0" stopColor={colors.light} />
          <stop offset=".3" stopColor={colors.base} />
          <stop offset=".55" stopColor={colors.light} />
          <stop offset=".78" stopColor={colors.base} />
          <stop offset="1" stopColor={colors.dark} />
        </linearGradient>
        <linearGradient id={lining} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colors.dark} />
          <stop offset=".6" stopColor={colors.dark} stopOpacity=".85" />
          <stop offset="1" stopColor={colors.base} />
        </linearGradient>
        <linearGradient id={front} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colors.light} />
          <stop offset=".4" stopColor={colors.base} />
          <stop offset="1" stopColor={colors.dark} />
        </linearGradient>
        <linearGradient id={tail} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={colors.dark} />
          <stop offset=".35" stopColor={colors.base} />
          <stop offset=".6" stopColor={colors.light} />
          <stop offset="1" stopColor={colors.base} />
        </linearGradient>
        <radialGradient id={knot} cx="45%" cy="35%" r="75%">
          <stop offset="0" stopColor={colors.light} />
          <stop offset=".55" stopColor={colors.base} />
          <stop offset="1" stopColor={colors.dark} />
        </radialGradient>
        <pattern id={weave} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="1" height="3" fill="#fff" opacity=".07" />
        </pattern>
        <filter id={soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={shadow} x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#000" floodOpacity=".28" />
        </filter>
      </defs>
      <g filter={`url(#${shadow})`}>
        <Tail side="l" />
        <Tail side="r" />
        <Loop side="l" />
        <Loop side="r" />
        <g className="st-knot">
          <path d="M-13 -13 C -15 -4, -15 4, -13 13 C -5 16, 5 16, 13 13 C 15 4, 15 -4, 13 -13 C 5 -16, -5 -16, -13 -13 Z" fill={`url(#${knot})`} />
          <path d="M-7 -12 C -9 -4, -9 4, -7 12 M0 -14 C -1 -5, -1 5, 0 14 M7 -12 C 9 -4, 9 4, 7 12" fill="none" stroke={colors.dark} strokeWidth="1" opacity=".45" />
          <path d="M-4 -12 C -5 -4, -5 4, -4 12" fill="none" stroke="#fff" strokeWidth="1.6" opacity=".5" filter={`url(#${soft})`} />
        </g>
      </g>
    </svg>
  );
}

/**
 * Wraps anything in satin ribbon — a band each way and a bow. Pull the bow's
 * tail down (or just tap it) to untie: the loops slip through the knot and the
 * ribbon slides off.
 */
export function RibbonWrap({
  colors,
  untied,
  onUntie,
  children,
  bowAt = { x: 50, y: 50 },
  vertical = true,
  hint,
  className = '',
}: {
  colors: RibbonColors;
  untied: boolean;
  onUntie: () => void;
  children: ReactNode;
  bowAt?: { x: number; y: number };
  vertical?: boolean;
  hint?: string;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; pull: number } | null>(null);
  const setPull = (p: number | null) => wrap.current?.style.setProperty('--pull', p === null ? '0' : p.toFixed(3));

  return (
    <div
      ref={wrap}
      className={`st-wrap${untied ? ' is-untied' : ''} ${className}`}
      style={
        {
          '--bx': `${bowAt.x}%`,
          '--by': `${bowAt.y}%`,
          '--rb': colors.base,
          '--rl': colors.light,
          '--rd': colors.dark,
        } as CSSProperties
      }
    >
      {children}
      <span className="st-band st-band-h" aria-hidden="true" />
      {vertical && <span className="st-band st-band-v" aria-hidden="true" />}
      <button
        type="button"
        className="st-bow-btn"
        disabled={untied}
        aria-label={hint ?? 'Untie the ribbon'}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          drag.current = { y: e.clientY, pull: 0 };
          wrap.current?.classList.add('is-pulling');
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          d.pull = Math.max(0, Math.min(1, (e.clientY - d.y) / 130));
          setPull(d.pull);
        }}
        onPointerUp={() => {
          const d = drag.current;
          drag.current = null;
          wrap.current?.classList.remove('is-pulling');
          if (!d) return;
          // a tap, or a good tug, unties it; a half-hearted pull springs back
          if (d.pull < 0.04 || d.pull > 0.45) onUntie();
          setPull(null);
        }}
        onPointerCancel={() => {
          drag.current = null;
          wrap.current?.classList.remove('is-pulling');
          setPull(null);
        }}
        onClick={(e) => e.detail === 0 && onUntie()}
      >
        <Bow colors={colors} untied={untied} />
      </button>
      {hint && !untied && <span className="st-hint">{hint}</span>}
    </div>
  );
}

/** A burst of confetti (re-fires whenever `fire` changes). */
export function Confetti({ fire, colors, count = 46 }: { fire: number; colors: string[]; count?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const d = 90 + Math.random() * 160;
        return {
          x: Math.cos(a) * d,
          y: Math.sin(a) * d - 80,
          r: Math.random() * 720 - 360,
          c: colors[i % colors.length],
          w: 5 + Math.random() * 6,
          s: i % 3,
          delay: Math.random() * 0.15,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fire],
  );
  if (!fire) return null;
  return (
    <span key={fire} className="st-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i
          key={i}
          className={`st-c${b.s}`}
          style={{
            ['--x' as string]: `${b.x.toFixed(0)}px`,
            ['--y' as string]: `${b.y.toFixed(0)}px`,
            ['--r' as string]: `${b.r.toFixed(0)}deg`,
            background: b.c,
            width: b.w,
            height: b.s === 1 ? b.w : b.w * 0.45,
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </span>
  );
}

/**
 * Full-screen viewer for photos and clips. Swipe, arrow keys or the edges to
 * move; Esc or the close button to leave. Each layout themes it with
 * --lb-bg / --lb-ink / --lb-accent / --lb-serif / --lb-caps on `.st-lb`.
 */
export function Lightbox({ items, start, onClose, className = '' }: { items: Shot[]; start: number; onClose: () => void; className?: string }) {
  const [i, setI] = useState(start);
  const x0 = useRef<number | null>(null);
  const n = items.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  const it = items[i];
  if (!it) return null;
  return createPortal(
    <div
      className={`st-lb ${className}`}
      role="dialog"
      aria-modal="true"
      aria-label={it.title}
      onClick={onClose}
      onPointerDown={(e) => (x0.current = e.clientX)}
      onPointerUp={(e) => {
        if (x0.current === null) return;
        const dx = e.clientX - x0.current;
        x0.current = null;
        if (Math.abs(dx) > 50 && n > 1) go(dx < 0 ? 1 : -1);
      }}
    >
      <figure key={i} className="st-lb-fig" onClick={(e) => e.stopPropagation()}>
        {it.video ? (
          <video src={it.video} poster={it.src} controls autoPlay playsInline className="st-lb-media" />
        ) : (
          <img src={it.src} alt={it.title} className="st-lb-media" draggable={false} />
        )}
        <figcaption className="st-lb-cap">
          <span className="st-lb-title">{it.title}</span>
          {it.caption && <span className="st-lb-text">{it.caption}</span>}
        </figcaption>
      </figure>
      {n > 1 && (
        <>
          <button type="button" className="st-lb-nav is-prev" aria-label="Previous" onClick={(e) => (e.stopPropagation(), go(-1))}>
            ‹
          </button>
          <button type="button" className="st-lb-nav is-next" aria-label="Next" onClick={(e) => (e.stopPropagation(), go(1))}>
            ›
          </button>
          <p className="st-lb-count">
            {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
          </p>
        </>
      )}
      <button type="button" className="st-lb-close" aria-label="Close" onClick={onClose}>
        ×
      </button>
    </div>,
    document.body,
  );
}
