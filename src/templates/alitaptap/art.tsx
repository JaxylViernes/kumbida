/**
 * The forest's pictures. Each layer is a file in public/templates/alitaptap/ (see docs/alitaptap-assets.md).
 * Until a file arrives, a drawn stand-in with the same job and the same proportions takes its place, so the
 * template is always complete and the real art can be dropped in without touching code.
 */
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export type ArtName = 'forest-back' | 'forest-middle' | 'forest-front' | 'moon' | 'jar' | 'jar-lid' | 'orchid';
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
export const artSrc = (name: ArtName) => `${BASE}templates/alitaptap/${name}.webp`;

/** One picture; if the file isn't there (yet), the stand-in draws instead. */
export function Pic({ name, className = '', fallback, ...rest }: { name: ArtName; className?: string; fallback: ReactNode } & Record<string, unknown>) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{fallback}</>;
  return <img className={className} src={artSrc(name)} alt="" draggable={false} decoding="async" onError={() => setBad(true)} {...rest} />;
}

/** The scenes are portrait (9:16). */
const SCENE_RATIO = 941 / 1672;

/**
 * A full-screen scene. On a phone it covers the screen. On a wide screen the picture is repeated, mirrored
 * every other copy so the edges meet, which makes a wide forest instead of a stretched phone picture.
 */
export function Layer({ name, fallback, pos = '50% 62%' }: { name: ArtName; fallback: ReactNode; pos?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [bad, setBad] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const f = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    f();
    const ro = new ResizeObserver(f);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const copyW = box.h * SCENE_RATIO;
  const wide = box.w > 0 && copyW < box.w * 0.96;
  let n = wide ? Math.ceil(box.w / copyW) : 1;
  if (n % 2 === 0) n++;
  const mid = (n - 1) / 2;
  return (
    <div ref={ref} className="al-fit">
      {bad ? (
        fallback
      ) : wide ? (
        <div className="al-tiles">
          {Array.from({ length: n }, (_, i) => (
            <img key={i} src={artSrc(name)} alt="" draggable={false} decoding="async" style={{ width: copyW, transform: Math.abs(i - mid) % 2 ? 'scaleX(-1)' : undefined }} onError={() => setBad(true)} />
          ))}
        </div>
      ) : (
        <img className="al-img" src={artSrc(name)} alt="" draggable={false} decoding="async" style={{ objectPosition: pos }} onError={() => setBad(true)} />
      )}
    </div>
  );
}

// ── drawing helpers for the stand-ins ───────────────────────────────────────
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A fern / anahaw frond: a curved spine with leaflets either side. Returns one path. */
function frond(x: number, y: number, len: number, ang: number, bend: number, leaflets: number, leaf: number) {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= leaflets; i++) {
    const t = i / leaflets;
    const a = ang + bend * t * t;
    // walk the spine
    const px = i === 0 ? x : pts[i - 1][0] + Math.cos(pts[i - 1][2]) * (len / leaflets);
    const py = i === 0 ? y : pts[i - 1][1] + Math.sin(pts[i - 1][2]) * (len / leaflets);
    pts.push([px, py, a]);
  }
  let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
  pts.forEach(([px, py]) => (d += `L${px.toFixed(1)} ${py.toFixed(1)}`));
  d += 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + pts[pts.length - 1][1].toFixed(1);
  let blades = '';
  pts.forEach(([px, py, a], i) => {
    if (i === 0) return;
    const t = i / leaflets;
    const L = leaf * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.1)) * (1.05 - t * 0.35);
    for (const side of [-1, 1]) {
      const la = a + side * (1.05 - t * 0.35);
      const ex = px + Math.cos(la) * L;
      const ey = py + Math.sin(la) * L;
      const mx = px + Math.cos(la) * L * 0.5 + Math.cos(a) * L * 0.18;
      const my = py + Math.sin(la) * L * 0.5 + Math.sin(a) * L * 0.18;
      blades += `M${px.toFixed(1)} ${py.toFixed(1)}Q${mx.toFixed(1)} ${(my - L * 0.12).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${(mx + 1.5).toFixed(1)} ${(my + L * 0.1).toFixed(1)} ${px.toFixed(1)} ${(py + 2.2).toFixed(1)}Z`;
    }
  });
  return { spine: d, blades };
}

function Fronds({ list, fill, stroke }: { list: [number, number, number, number, number, number, number][]; fill: string; stroke?: string }) {
  return (
    <g>
      {list.map((f, i) => {
        const { spine, blades } = frond(...f);
        return (
          <g key={i}>
            <path d={blades} fill={fill} />
            <path d={spine} fill="none" stroke={stroke ?? fill} strokeWidth={3.2} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

const SVG = { xmlns: 'http://www.w3.org/2000/svg', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true as const, focusable: false as const };

/** Measures its box so a stand-in can be composed for the real shape of the screen (phone or wide desktop). */
function Fit({ children }: { children: (w: number, h: number) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState({ w: 390, h: 844 });
  useEffect(() => {
    const el = ref.current!;
    const f = () => setS({ w: el.clientWidth || 390, h: el.clientHeight || 844 });
    f();
    const ro = new ResizeObserver(f);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="al-fit">
      {children(s.w, s.h)}
    </div>
  );
}
const svgBox = (w: number, h: number) => ({ viewBox: `0 0 ${w} ${h}`, xmlns: 'http://www.w3.org/2000/svg', 'aria-hidden': true as const, focusable: false as const, className: 'al-svg' });
type F7 = [number, number, number, number, number, number, number];

/** Sky, distant trees, one lit bahay kubo, a low band of mist. */
export function BackStandIn() {
  return (
    <Fit>
      {(w, h) => {
        const u = (w + h) / 2;
        const r = rng(3);
        const row = (y: number, c: string, n: number, big: number) =>
          Array.from({ length: n }, (_, i) => {
            const x = (i / (n - 1)) * (w + 120) - 60 + (r() - 0.5) * (w / n) * 0.6;
            const th = (0.16 + r() * 0.16) * big;
            const cw = (0.07 + r() * 0.07) * big;
            return (
              <g key={i} fill={c}>
                <rect x={x - u * 0.004} y={y - th * 0.3} width={u * 0.008} height={th * 0.7} />
                <ellipse cx={x} cy={y - th * 0.55} rx={cw} ry={th * 0.62} />
                <ellipse cx={x + cw * 0.5} cy={y - th * 0.35} rx={cw * 0.7} ry={th * 0.4} />
              </g>
            );
          });
        const kx = w * 0.7;
        const ky = h * 0.585;
        const k = u * 0.0009;
        return (
          <svg {...svgBox(w, h)}>
            <defs>
              <linearGradient id="alsky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#020c0b" />
                <stop offset="0.45" stopColor="#0a2d29" />
                <stop offset="1" stopColor="#06201E" />
              </linearGradient>
              <radialGradient id="alwin" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#F2A65A" stopOpacity="0.85" />
                <stop offset="1" stopColor="#F2A65A" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="almist" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#F3EBD3" stopOpacity="0" />
                <stop offset="0.5" stopColor="#F3EBD3" stopOpacity="0.09" />
                <stop offset="1" stopColor="#F3EBD3" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect width={w} height={h} fill="url(#alsky)" />
            {row(h * 0.5, '#0d3b35', 9, u * 1.1)}
            <rect x="0" y={h * 0.5} width={w} height={h * 0.5} fill="#0b332e" opacity=".5" />
            <rect x="0" y={h * 0.52} width={w} height={h * 0.12} fill="url(#almist)" />
            {row(h * 0.62, '#0a2f2a', 11, u * 1.25)}
            {/* the distant bahay kubo, one window lit */}
            <g transform={`translate(${kx} ${ky}) scale(${k * 1.1})`}>
              <ellipse cx="40" cy="32" rx="170" ry="120" fill="url(#alwin)" opacity=".6" />
              <g fill="#03100e">
                <rect x="6" y="52" width="6" height="42" />
                <rect x="68" y="52" width="6" height="42" />
                <rect x="10" y="22" width="60" height="34" />
                <path d="M-10 24 L40 -16 L90 24Z" />
              </g>
              <rect x="32" y="32" width="16" height="14" fill="#F2A65A" />
            </g>
            <rect y={h * 0.64} width={w} height={h * 0.36} fill="#06201E" opacity=".82" />
            <rect y={h * 0.7} width={w} height={h * 0.3} fill="url(#almist)" opacity=".7" />
            {row(h * 0.76, '#071f1b', 8, u * 1.5)}
            <rect y={h * 0.78} width={w} height={h * 0.22} fill="#041512" opacity=".85" />
          </svg>
        );
      }}
    </Fit>
  );
}

/** Balete roots hanging from above, a trunk each side, ferns, two orchids on the vines. */
export function MiddleStandIn() {
  return (
    <Fit>
      {(w, h) => {
        const u = (w + h) / 2;
        const r = rng(8);
        const roots = Array.from({ length: 14 }, (_, i) => {
          const side = i % 2 ? 1 : -1;
          const x = w / 2 + side * (w * 0.26 + (i >> 1) * w * 0.06 + r() * w * 0.04);
          const len = h * (0.16 + r() * 0.3);
          const sway = (r() - 0.5) * u * 0.07;
          return <path key={i} d={`M${x} -20 C ${x + sway} ${len * 0.35}, ${x - sway} ${len * 0.7}, ${x + sway * 0.4} ${len}`} stroke="#0c3a31" strokeWidth={2.5 + r() * u * 0.008} fill="none" strokeLinecap="round" />;
        });
        const L = u * 0.95;
        const left: F7[] = [
          [-w * 0.04, h * 0.96, L * 0.72, -0.75, -0.6, 22, u * 0.09], [w * 0.04, h * 1.0, L * 0.62, -0.3, -0.5, 20, u * 0.085], [-w * 0.05, h * 0.84, L * 0.55, -1.05, -0.45, 18, u * 0.078], [w * 0.16, h * 1.02, L * 0.42, -0.08, -0.4, 16, u * 0.07],
        ];
        const right: F7[] = left.map(([x, y, len, a, b, n, lf]) => [w - x, y, len, Math.PI - a, -b, n, lf]);
        return (
          <svg {...svgBox(w, h)}>
            <g>{roots}</g>
            <path d={`M${-w * 0.05} ${h} L${-w * 0.05} ${h * 0.05} Q${w * 0.1} ${h * 0.08} ${w * 0.16} ${h * 0.3} Q${w * 0.2} ${h * 0.7} ${w * 0.26} ${h}Z`} fill="#06201b" />
            <path d={`M${w * 1.05} ${h} L${w * 1.05} ${h * 0.04} Q${w * 0.9} ${h * 0.1} ${w * 0.84} ${h * 0.32} Q${w * 0.8} ${h * 0.72} ${w * 0.74} ${h}Z`} fill="#06201b" />
            <Fronds list={left} fill="#10463a" stroke="#14513f" />
            <Fronds list={right} fill="#10463a" stroke="#14513f" />
            {[[w * 0.13, h * 0.5, 0.55], [w * 0.88, h * 0.44, 0.45], [w * 0.2, h * 0.76, 0.4]].map(([x, y, sc], i) => (
              <g key={i} transform={`translate(${x} ${y}) scale(${(u / 600) * sc * 0.95})`}>
                <OrchidShape />
              </g>
            ))}
          </svg>
        );
      }}
    </Fit>
  );
}

/** Dark leaves crowding the corners, closest to the guest. */
export function FrontStandIn() {
  return (
    <Fit>
      {(w, h) => {
        const u = (w + h) / 2;
        const bl: F7[] = [
          [-w * 0.08, h * 1.04, u * 0.95, -0.95, -0.55, 24, u * 0.12], [0, h * 1.08, u * 0.8, -0.5, -0.45, 22, u * 0.11], [-w * 0.06, h * 1.0, u * 0.7, -1.28, -0.4, 20, u * 0.1], [w * 0.12, h * 1.08, u * 0.55, -0.15, -0.35, 16, u * 0.09],
        ];
        const br: F7[] = bl.map(([x, y, len, a, b, n, lf]) => [w - x, y, len, Math.PI - a, -b, n, lf]);
        const tl: F7[] = [[-w * 0.06, -h * 0.04, u * 0.6, 0.85, 0.4, 16, u * 0.09], [w * 0.05, -h * 0.05, u * 0.5, 0.45, 0.4, 14, u * 0.08]];
        const tr: F7[] = tl.map(([x, y, len, a, b, n, lf]) => [w - x, y, len, Math.PI - a, -b, n, lf]);
        return (
          <svg {...svgBox(w, h)}>
            {[bl, br, tl, tr].map((l, i) => (
              <Fronds key={i} list={l} fill="#020d0c" stroke="#031512" />
            ))}
          </svg>
        );
      }}
    </Fit>
  );
}

/** A waling-waling: five petals around a small lip. */
function OrchidShape() {
  return (
    <g>
      <g fill="#9a4f78">
        <ellipse cx="0" cy="-38" rx="20" ry="36" />
        <ellipse cx="0" cy="-38" rx="20" ry="36" transform="rotate(72)" />
        <ellipse cx="0" cy="-38" rx="20" ry="36" transform="rotate(144)" />
        <ellipse cx="0" cy="-38" rx="20" ry="36" transform="rotate(216)" />
        <ellipse cx="0" cy="-38" rx="20" ry="36" transform="rotate(288)" />
      </g>
      <ellipse cx="0" cy="6" rx="13" ry="17" fill="#d9c3d0" />
      <ellipse cx="0" cy="12" rx="6" ry="7" fill="#b04a82" />
    </g>
  );
}
export function OrchidStandIn() {
  return (
    <svg viewBox="-70 -90 140 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="al-svg">
      <OrchidShape />
    </svg>
  );
}

export function MoonStandIn() {
  return (
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="al-svg">
      <defs>
        <radialGradient id="almoon" cx="0.42" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.7" stopColor="#F3EBD3" />
          <stop offset="1" stopColor="#d9cfae" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill="url(#almoon)" />
      <g fill="#a99f82" opacity=".22">
        <circle cx="68" cy="72" r="16" /><circle cx="128" cy="118" r="22" /><circle cx="92" cy="140" r="10" /><circle cx="140" cy="68" r="8" />
      </g>
    </svg>
  );
}

export function JarStandIn() {
  return (
    <svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="al-svg">
      <defs>
        <linearGradient id="aljar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F3EBD3" stopOpacity=".28" />
          <stop offset="0.25" stopColor="#F3EBD3" stopOpacity=".06" />
          <stop offset="0.8" stopColor="#F3EBD3" stopOpacity=".05" />
          <stop offset="1" stopColor="#F3EBD3" stopOpacity=".24" />
        </linearGradient>
      </defs>
      <path d="M26 30 Q10 40 10 70 L10 138 Q10 154 28 154 L92 154 Q110 154 110 138 L110 70 Q110 40 94 30Z" fill="url(#aljar)" stroke="#F3EBD3" strokeOpacity=".55" strokeWidth="2" />
      <rect x="24" y="20" width="72" height="14" rx="4" fill="none" stroke="#F3EBD3" strokeOpacity=".6" strokeWidth="2" />
      <path d="M22 62 Q18 96 24 128" stroke="#fff" strokeOpacity=".45" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function LidStandIn() {
  return (
    <svg viewBox="0 0 120 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="al-svg">
      <defs>
        <linearGradient id="allid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8b86e" />
          <stop offset="1" stopColor="#8a6c30" />
        </linearGradient>
      </defs>
      <rect x="22" y="16" width="76" height="22" rx="5" fill="url(#allid)" />
      <rect x="18" y="12" width="84" height="9" rx="4.5" fill="#e8cf8c" />
      <g stroke="#6d5424" strokeOpacity=".55" strokeWidth="1.4">
        {[34, 44, 54, 64, 74, 84].map((x) => (
          <line key={x} x1={x} y1="21" x2={x} y2="37" />
        ))}
      </g>
    </svg>
  );
}

/** The mossy stone the jar rests on (drawn in code; part of the jar picture if the artist includes it). */
export function StoneArt() {
  return (
    <svg viewBox="0 0 220 70" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className="al-svg">
      <defs>
        <linearGradient id="alstone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b5a3a" />
          <stop offset="0.35" stopColor="#1d4a3b" />
          <stop offset="1" stopColor="#08201c" />
        </linearGradient>
      </defs>
      <path d="M4 66 Q0 40 22 26 Q50 8 110 8 Q172 8 198 28 Q222 44 216 66Z" fill="url(#alstone)" />
      <path d="M26 24 Q60 12 110 12 Q160 12 192 26 Q150 20 110 24 Q70 20 26 24Z" fill="#6f8f4b" opacity=".55" />
    </svg>
  );
}
