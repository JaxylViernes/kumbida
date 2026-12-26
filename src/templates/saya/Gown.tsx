/**
 * The gown that fills with flowers: soft tulle and buds when nobody has replied, a masterpiece at 200.
 * Positions come from a fixed grid per size bucket, so a flower never jumps when another arrives, and the
 * flowers shrink in steps instead of crowding. A horizontal swipe spins the skirt.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Bloom, COLORS } from './flowers';

export interface Sewn {
  n?: string | null;
  f: number;
  c: number;
}
export const W = 400;
export const H = 640;
const WAIST = 150;
const HEM = 612;
export const halfAt = (y: number) => 26 + Math.pow(Math.max(0, (y - WAIST) / (HEM - WAIST)), 0.85) * 166;

const BUCKETS = [
  { max: 12, s: 38 },
  { max: 30, s: 30 },
  { max: 70, s: 23 },
  { max: 130, s: 18 },
  { max: 200, s: 15 },
  { max: 400, s: 12.5 },
];
const rnd = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

/** Where each flower sits: [x, y, size, rotation, depth]. */
export function layout(n: number): { x: number; y: number; s: number; r: number; d: number }[] {
  const b = BUCKETS.find((k) => n <= k.max) ?? BUCKETS[BUCKETS.length - 1];
  const s = b.s;
  const R = rnd(4242);
  const cells: { x: number; y: number; s: number; r: number; d: number }[] = [];
  const step = s * 0.86;
  for (let y = WAIST + s * 0.6, row = 0; y < HEM - s * 0.3; y += step, row++) {
    const half = halfAt(y) - s * 0.34;
    const cols = Math.max(1, Math.floor((half * 2) / (s * 0.9)));
    for (let i = 0; i < cols; i++) {
      const u = cols === 1 ? 0.5 : i / (cols - 1);
      cells.push({ x: W / 2 - half + u * half * 2 + (row % 2 ? s * 0.28 : 0) * (R() - 0.2), y: y + (R() - 0.5) * s * 0.2, s: s * (0.92 + R() * 0.2), r: R() * 360, d: (y - WAIST) / (HEM - WAIST) });
    }
  }
  // a fixed shuffle, so growth is scattered but stable
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, Math.max(n, 0));
}

export const bellPath = () => {
  const half = halfAt;
  return `M${W / 2 - half(WAIST)} ${WAIST} C${W / 2 - 60} ${WAIST + 120} ${W / 2 - 150} ${HEM - 140} ${W / 2 - half(HEM)} ${HEM} Q${W / 2} ${HEM + 40} ${W / 2 + half(HEM)} ${HEM} C${W / 2 + 150} ${HEM - 140} ${W / 2 + 60} ${WAIST + 120} ${W / 2 + half(WAIST)} ${WAIST}Z`;
};

export function Gown({ flowers, mine = -1, twirl = false, label, glow = false }: { flowers: Sewn[]; mine?: number; twirl?: boolean; label?: string; glow?: boolean }) {
  const pos = useMemo(() => layout(flowers.length), [flowers.length]);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const spin = useRef({ v: 0, x: 0, drag: false, last: 0 });
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!twirl) return;
    const el = svg.current!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const apply = () => {
      pos.forEach((p, i) => {
        const g = refs.current[i];
        if (!g) return;
        const half = halfAt(p.y) - p.s * 0.3;
        let dx = spin.current.x * (0.4 + p.d * 1.1);
        dx = ((((p.x - W / 2 + dx + half) % (half * 2)) + half * 2) % (half * 2)) - half;
        g.setAttribute('transform', `translate(${W / 2 + dx} ${p.y}) rotate(${p.r})`);
      });
    };
    const tick = () => {
      const s = spin.current;
      if (!s.drag && Math.abs(s.v) > 0.05) {
        s.x += s.v;
        s.v *= 0.95;
        apply();
      }
      raf = requestAnimationFrame(tick);
    };
    const down = (e: PointerEvent) => {
      spin.current.drag = true;
      spin.current.last = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const s = spin.current;
      if (!s.drag || reduce) return;
      const dx = (e.clientX - s.last) * (W / el.getBoundingClientRect().width);
      s.last = e.clientX;
      s.x += dx;
      s.v = dx;
      apply();
      if (Math.abs(dx) > 6) el.dispatchEvent(new CustomEvent('sy-twirl', { bubbles: true }));
    };
    const up = () => (spin.current.drag = false);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [twirl, pos]);

  const bell = bellPath();
  const buds = useMemo(() => {
    const R = rnd(99);
    return Array.from({ length: 16 }, () => {
      const y = WAIST + 40 + R() * 420;
      const h = halfAt(y) - 16;
      return { x: W / 2 + (R() * 2 - 1) * h, y, r: 0.7 + R() * 0.7 };
    });
  }, []);

  return (
    <svg ref={svg} className={`sy-gown ${glow ? 'is-glow' : ''} ${twirl ? 'is-twirl' : ''}`} viewBox={`0 0 ${W} ${H + 30}`} role="img" aria-label={label} focusable="false">
      <defs>
        <clipPath id="sg-clip"><path d={bell} /></clipPath>
        <linearGradient id="sg-silk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--sy-blush)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--sy-light)' }} />
          <stop offset="1" style={{ stopColor: 'var(--sy-blush)' }} />
        </linearGradient>
        <radialGradient id="sg-glow" cx="0.5" cy="0.55" r="0.6"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      {glow && <ellipse cx={W / 2} cy={H * 0.6} rx="250" ry="330" fill="url(#sg-glow)" />}
      {/* bodice */}
      <path d={`M${W / 2 - 22} ${WAIST - 112} C${W / 2 - 54} ${WAIST - 100} ${W / 2 - 60} ${WAIST - 50} ${W / 2 - 30} ${WAIST} H${W / 2 + 30} C${W / 2 + 60} ${WAIST - 50} ${W / 2 + 54} ${WAIST - 100} ${W / 2 + 22} ${WAIST - 112} C${W / 2 + 12} ${WAIST - 96} ${W / 2 - 12} ${WAIST - 96} ${W / 2 - 22} ${WAIST - 112}Z`} fill="url(#sg-silk)" stroke="rgba(185,21,47,0.4)" strokeWidth="1" />
      <rect x={W / 2 - 32} y={WAIST - 6} width="64" height="9" rx="2" fill="#B9152F" />
      <path d={bell} fill="url(#sg-silk)" />
      {/* tulle */}
      <g clipPath="url(#sg-clip)">
        <path d={bell} fill="#fff" opacity="0.35" />
        {[0.35, 0.6, 0.85].map((t, i) => (
          <path key={i} d={`M0 ${WAIST + t * 430} Q${W / 4} ${WAIST + t * 430 + 26} ${W / 2} ${WAIST + t * 430 + 8} T${W} ${WAIST + t * 430 + 14}`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.2" fill="none" />
        ))}
        {flowers.length < 14 && buds.map((b, i) => (
          <g key={i} transform={`translate(${b.x} ${b.y}) scale(${b.r})`}>
            <path d="M0 8 C-9 2 -8 -10 0 -16 C8 -10 9 2 0 8Z" style={{ fill: 'var(--sy-deep)' }} opacity="0.55" />
            <path d="M0 8 C-3 10 -6 12 -8 14 M0 8 C3 10 6 12 8 14" stroke="#26392b" strokeOpacity="0.5" fill="none" />
          </g>
        ))}
        {pos.map((p, i) => {
          const f = flowers[i];
          const hi = i === mine;
          return (
            <g key={i} ref={(g) => void (refs.current[i] = g)} transform={`translate(${p.x} ${p.y}) rotate(${p.r})`} className={hi ? 'is-mine' : ''}>
              <g transform={`translate(${-p.s / 2} ${-p.s / 2})`}>
                <Bloom kind={f.f} color={COLORS[f.c % 6].hex} size={p.s} glow={hi} />
              </g>
              {hi && <circle r={p.s * 0.72} fill="none" stroke="#B9152F" strokeWidth="1.6" strokeDasharray="3 3" />}
              {f.n && p.s >= 18 && (
                <text className="sy-tag" y={p.s * 0.78} textAnchor="middle" fontSize={Math.max(7, p.s * 0.3)} transform={`rotate(${-p.r})`}>
                  {f.n}
                </text>
              )}
            </g>
          );
        })}
      </g>
      <path d={bell} fill="none" stroke="rgba(185,21,47,0.35)" strokeWidth="1.2" />
    </svg>
  );
}
