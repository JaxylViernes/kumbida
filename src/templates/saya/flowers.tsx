/**
 * The eight flowers of the gown (rose, peony, sampaguita, gumamela, bougainvillea, waling-waling, ilang-ilang, santan)
 * in six colours. One table describes them, so the on-screen SVG and the share-card canvas draw the same flower.
 */
import type { CSSProperties } from 'react';

export const FLOWER_NAMES = {
  tl: ['Rosas', 'Peony', 'Sampaguita', 'Gumamela', 'Bougainvillea', 'Waling-waling', 'Ilang-ilang', 'Santan'],
  en: ['Rose', 'Peony', 'Sampaguita', 'Gumamela', 'Bougainvillea', 'Waling-waling', 'Ilang-ilang', 'Santan'],
};
export const COLORS = [
  { hex: '#F6A9BE', tl: 'Peony', en: 'Peony' },
  { hex: '#B9152F', tl: 'Cherry', en: 'Cherry' },
  { hex: '#F4C95D', tl: 'Sinag', en: 'Sunny' },
  { hex: '#C9D9A3', tl: 'Pistachio', en: 'Pistachio' },
  { hex: '#9DB8F2', tl: 'Asul', en: 'Sky' },
  { hex: '#FFF6EC', tl: 'Perlas', en: 'Pearl' },
];

interface Spec { n: number; l: number; w: number; layers: number; off: number; droop?: number; stamen?: boolean; cluster?: boolean }
export const SPEC: Spec[] = [
  { n: 8, l: 0.92, w: 0.56, layers: 3, off: 0.5 }, // rose
  { n: 10, l: 0.95, w: 0.64, layers: 2, off: 0.5 }, // peony
  { n: 7, l: 1, w: 0.26, layers: 1, off: 0 }, // sampaguita
  { n: 5, l: 1, w: 0.66, layers: 1, off: 0, stamen: true }, // gumamela
  { n: 3, l: 0.95, w: 0.8, layers: 2, off: 0.5 }, // bougainvillea
  { n: 5, l: 1, w: 0.5, layers: 2, off: 0.5 }, // waling-waling
  { n: 6, l: 1.05, w: 0.2, layers: 2, off: 0.5, droop: 0.25 }, // ilang-ilang
  { n: 4, l: 0.4, w: 0.34, layers: 1, off: 0, cluster: true }, // santan
];

export const petalPath = (l: number, w: number, d = 0) => `M0 0 C${-w * 0.95} ${-l * 0.28} ${-w * 0.85} ${-l * 0.85} ${d} ${-l} C${w * 0.85} ${-l * 0.85} ${w * 0.95} ${-l * 0.28} 0 0Z`;

/** A flower, 100 units across, centred on 0,0. `hi` makes it glow. */
export function Bloom({ kind, color, size = 48, className = '', style, glow = false }: { kind: number; color: string; size?: number; className?: string; style?: CSSProperties; glow?: boolean }) {
  const sp = SPEC[kind % 8];
  const R = 44;
  const parts: JSX.Element[] = [];
  const ring = (k: number, cx: number, cy: number, scale: number, key: string) => {
    for (let layer = 0; layer < sp.layers; layer++) {
      const s = scale * (1 - layer * 0.28);
      for (let i = 0; i < sp.n; i++) {
        const a = (i * 360) / sp.n + layer * (360 / sp.n) * sp.off + k * 17;
        parts.push(
          <g key={`${key}${layer}-${i}`} transform={`translate(${cx} ${cy}) rotate(${a}) scale(${s * R})`}>
            <path d={petalPath(sp.l, sp.w, sp.droop ? sp.droop * (i % 2 ? 1 : -1) : 0)} style={{ fill: `color-mix(in srgb, ${color} ${100 - layer * 14}%, ${layer ? '#fff' : '#7a1f3d'} ${layer ? layer * 22 : 12}%)` }} stroke="rgba(0,0,0,0.12)" strokeWidth="0.03" />
          </g>,
        );
      }
    }
  };
  if (sp.cluster) {
    [[-22, -14], [20, -18], [-10, 20], [24, 14], [0, -2]].forEach(([x, y], k) => ring(k, x, y, 0.5, `c${k}`));
  } else ring(0, 0, 0, 1, 'p');
  return (
    <svg className={`sy-bloom ${glow ? 'is-glow' : ''} ${className}`} style={style} width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
      {parts}
      {sp.stamen && <path d="M0 0 C6 -20 10 -34 18 -42" stroke="#B9152F" strokeWidth="2" fill="none" strokeLinecap="round" />}
      <circle r={sp.cluster ? 3 : 7} style={{ fill: 'color-mix(in srgb, #F4C95D 80%, #fff)' }} />
      <circle r={sp.cluster ? 1.4 : 3} fill="#B9152F" opacity="0.7" />
    </svg>
  );
}

/** The same flower on a canvas (for the share card and the poster). */
export function drawBloom(c: CanvasRenderingContext2D, kind: number, color: string, x: number, y: number, size: number) {
  const sp = SPEC[kind % 8];
  const R = size / 2.3;
  const petal = (cx: number, cy: number, a: number, s: number, fill: string, d: number) => {
    const l = sp.l * s;
    const w = sp.w * s;
    c.save();
    c.translate(cx, cy);
    c.rotate((a * Math.PI) / 180);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-w * 0.95, -l * 0.28, -w * 0.85, -l * 0.85, d * s, -l);
    c.bezierCurveTo(w * 0.85, -l * 0.85, w * 0.95, -l * 0.28, 0, 0);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.12)';
    c.lineWidth = 0.6;
    c.stroke();
    c.restore();
  };
  const shade = (hex: string, mix: string, pct: number) => {
    const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const a = p(hex);
    const b = p(mix);
    return `rgb(${a.map((v, i) => Math.round(v * (1 - pct) + b[i] * pct)).join(',')})`;
  };
  const ring = (k: number, cx: number, cy: number, scale: number) => {
    for (let layer = 0; layer < sp.layers; layer++) {
      const s = scale * (1 - layer * 0.28) * R;
      for (let i = 0; i < sp.n; i++) {
        const a = (i * 360) / sp.n + layer * (360 / sp.n) * sp.off + k * 17;
        petal(cx, cy, a, s, layer ? shade(color, '#ffffff', layer * 0.22) : shade(color, '#7a1f3d', 0.12), sp.droop ? sp.droop * (i % 2 ? 1 : -1) : 0);
      }
    }
  };
  c.save();
  c.translate(x, y);
  if (sp.cluster) [[-0.44, -0.28], [0.4, -0.36], [-0.2, 0.4], [0.48, 0.28], [0, -0.04]].forEach(([dx, dy], k) => ring(k, dx * R * 1.9, dy * R * 1.9, 0.5));
  else ring(0, 0, 0, 1);
  c.fillStyle = '#f4d584';
  c.beginPath();
  c.arc(0, 0, R * (sp.cluster ? 0.07 : 0.16), 0, Math.PI * 2);
  c.fill();
  c.restore();
}
