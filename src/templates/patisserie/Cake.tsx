/**
 * The wedding cake: three tiers on a stand, dripping ganache, piped pearls,
 * a cascade of sugar roses and a topper with the couple's initials.
 * Everything is SVG; the CSS builds it tier by tier when `.is-baking` is set.
 */
import { useMemo } from 'react';

interface Tier {
  cx: number;
  top: number;
  bottom: number;
  rx: number;
  ry: number;
  color: string;
  shade: string;
  band: string;
}

const TIERS: Tier[] = [
  { cx: 150, top: 222, bottom: 296, rx: 104, ry: 13, color: '#FFF4E8', shade: '#E9D3BE', band: '#F2B8B5' },
  { cx: 150, top: 156, bottom: 224, rx: 80, ry: 11, color: '#F7CFC8', shade: '#DDA79F', band: '#FFF4E8' },
  { cx: 150, top: 98, bottom: 158, rx: 56, ry: 9, color: '#FFF4E8', shade: '#E9D3BE', band: '#C6D7AE' },
];

/** y of the front edge of an ellipse at x */
const front = (t: Tier, y: number, x: number) => y + t.ry * Math.sqrt(Math.max(0, 1 - ((x - t.cx) / t.rx) ** 2));

function drips(t: Tier, seed: number) {
  const x0 = t.cx - t.rx;
  const x1 = t.cx + t.rx;
  let d = `M${x0} ${t.top - 2}`;
  const steps = Math.round((t.rx * 2) / 12);
  for (let i = 0; i <= steps; i++) {
    const x = x0 + (i * (x1 - x0)) / steps;
    const y = front(t, t.top, x);
    const len = 6 + (((i + seed) * 7919) % 17);
    if (i % 2) {
      d += ` L${x - 4} ${y} Q${x - 4.5} ${y + len} ${x} ${y + len + 2.5} Q${x + 4.5} ${y + len} ${x + 4} ${y}`;
    } else d += ` L${x} ${y + 3}`;
  }
  d += ` L${x1} ${t.top - 2} Z`;
  return d;
}

function Rose({ x, y, r, color, dark, i }: { x: number; y: number; r: number; color: string; dark: string; i: number }) {
  return (
    <g className="pt-rose" style={{ ['--i' as string]: i }} transform={`translate(${x} ${y})`}>
      <g className="pt-rose-in">
        <circle r={r} fill={color} />
        <path d={`M${-r * 0.7} ${r * 0.1} A${r * 0.75} ${r * 0.75} 0 1 1 ${r * 0.55} ${r * 0.5}`} fill="none" stroke={dark} strokeWidth="1.1" />
        <path d={`M${-r * 0.35} ${-r * 0.05} A${r * 0.4} ${r * 0.4} 0 1 1 ${r * 0.25} ${r * 0.3}`} fill="none" stroke={dark} strokeWidth="1" />
        <circle r={r * 0.14} fill={dark} opacity=".5" />
      </g>
    </g>
  );
}

const Leaf = ({ x, y, rot, i }: { x: number; y: number; rot: number; i: number }) => (
  <g className="pt-rose" style={{ ['--i' as string]: i }} transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path className="pt-rose-in" d="M0 0 C 6 -6, 16 -6, 20 0 C 16 6, 6 6, 0 0 Z" fill="#A9C08F" stroke="#7E9866" strokeWidth=".8" />
  </g>
);

export function Cake({ initials, className = '' }: { initials: [string, string]; className?: string }) {
  const paths = useMemo(() => TIERS.map((t, i) => drips(t, i * 3)), []);
  return (
    <svg viewBox="0 0 300 360" className={`pt-cake ${className}`} aria-label={`A three-tier wedding cake topped with ${initials[0]} and ${initials[1]}`} role="img">
      <defs>
        {TIERS.map((t, i) => (
          <linearGradient key={i} id={`pt-side-${i}`} x1="0" x2="1">
            <stop offset="0" stopColor={t.shade} />
            <stop offset=".28" stopColor={t.color} />
            <stop offset=".55" stopColor="#ffffff" stopOpacity=".9" />
            <stop offset=".75" stopColor={t.color} />
            <stop offset="1" stopColor={t.shade} />
          </linearGradient>
        ))}
        <linearGradient id="pt-stand" x1="0" x2="1">
          <stop offset="0" stopColor="#c9c3bd" />
          <stop offset=".45" stopColor="#ffffff" />
          <stop offset="1" stopColor="#b8b0a8" />
        </linearGradient>
        <linearGradient id="pt-gold" x1="0" x2="1">
          <stop offset="0" stopColor="#b48a3c" />
          <stop offset=".5" stopColor="#f6dd9b" />
          <stop offset="1" stopColor="#b48a3c" />
        </linearGradient>
      </defs>

      {/* stand */}
      <g className="pt-stand">
        <ellipse cx="150" cy="352" rx="46" ry="6" fill="rgb(90 59 50 / .18)" />
        <path d="M128 346 C 136 330, 142 322, 144 308 h12 C 158 322, 164 330, 172 346 Z" fill="url(#pt-stand)" />
        <ellipse cx="150" cy="346" rx="26" ry="5" fill="url(#pt-stand)" />
        <ellipse cx="150" cy="304" rx="132" ry="17" fill="url(#pt-stand)" stroke="#d9d2ca" />
        <ellipse cx="150" cy="301" rx="124" ry="13" fill="#fbf8f4" />
      </g>

      {TIERS.map((t, i) => {
        const x0 = t.cx - t.rx;
        const w = t.rx * 2;
        const bandY = t.bottom - 14;
        const pearls = Math.round(w / 9);
        return (
          <g key={i} className="pt-tier" style={{ ['--i' as string]: i }}>
            <path d={`M${x0} ${t.top} V${t.bottom} A${t.rx} ${t.ry} 0 0 0 ${x0 + w} ${t.bottom} V${t.top} Z`} fill={`url(#pt-side-${i})`} />
            {/* satin band */}
            <path
              d={`M${x0} ${bandY} A${t.rx} ${t.ry} 0 0 0 ${x0 + w} ${bandY} v6 A${t.rx} ${t.ry} 0 0 1 ${x0} ${bandY + 6} Z`}
              fill={t.band}
              opacity=".95"
            />
            <path className="pt-drip" d={paths[i]} fill={i === 1 ? '#FFF7EF' : '#F7CFC8'} />
            <ellipse cx={t.cx} cy={t.top} rx={t.rx} ry={t.ry} fill={i === 1 ? '#FFF7EF' : '#FBE3DD'} />
            <g className="pt-pearls">
              {Array.from({ length: pearls + 1 }, (_, k) => {
                const x = x0 + (k * w) / pearls;
                return <circle key={k} cx={x} cy={front(t, t.bottom, x) - 2} r="2.6" fill="#fffdf9" stroke="#e6d8c8" strokeWidth=".5" style={{ ['--k' as string]: k }} />;
              })}
            </g>
          </g>
        );
      })}

      {/* sugar roses cascading down the right */}
      <g className="pt-flowers">
        <Leaf x={178} y={106} rot={-30} i={0} />
        <Rose x={170} y={112} r={9} color="#F2B8B5" dark="#C9716B" i={1} />
        <Rose x={184} y={124} r={7} color="#FFF4E8" dark="#D9C3AA" i={2} />
        <Leaf x={196} y={160} rot={20} i={3} />
        <Rose x={204} y={168} r={11} color="#F2B8B5" dark="#C9716B" i={4} />
        <Rose x={218} y={184} r={7} color="#CDBFE0" dark="#9C89BC" i={5} />
        <Rose x={190} y={182} r={6} color="#FFF4E8" dark="#D9C3AA" i={6} />
        <Leaf x={226} y={232} rot={30} i={7} />
        <Rose x={232} y={240} r={12} color="#F2B8B5" dark="#C9716B" i={8} />
        <Rose x={246} y={258} r={7} color="#FFF4E8" dark="#D9C3AA" i={9} />
        <Rose x={218} y={256} r={6} color="#CDBFE0" dark="#9C89BC" i={10} />
        <Leaf x={70} y={238} rot={200} i={11} />
        <Rose x={64} y={246} r={8} color="#F2B8B5" dark="#C9716B" i={12} />
      </g>

      {/* topper */}
      <g className="pt-topper">
        <line x1="134" y1="96" x2="134" y2="40" stroke="url(#pt-gold)" strokeWidth="2" />
        <line x1="166" y1="96" x2="166" y2="40" stroke="url(#pt-gold)" strokeWidth="2" />
        <path d="M128 30 h44 l-6 10 l6 10 h-44 l6 -10 z" fill="#fffaf3" stroke="url(#pt-gold)" strokeWidth="1.2" />
        <text x="150" y="44" textAnchor="middle" className="pt-topper-text">
          {initials[0]} &amp; {initials[1]}
        </text>
        <path d="M150 18 c-3 -5 -9 -2 -6 3 l6 6 l6 -6 c3 -5 -3 -8 -6 -3z" fill="#E79C96" />
      </g>

      {/* sparkles */}
      <g className="pt-sparkles" fill="#E8C878">
        {[
          [40, 120],
          [260, 96],
          [270, 210],
          [28, 200],
          [92, 60],
        ].map(([x, y], k) => (
          <path key={k} transform={`translate(${x} ${y})`} d="M0 -7 L1.6 -1.6 L7 0 L1.6 1.6 L0 7 L-1.6 1.6 L-7 0 L-1.6 -1.6 Z" style={{ ['--k' as string]: k }} />
        ))}
      </g>
    </svg>
  );
}

/** A single plated slice with a little flag pick — for the RSVP. */
export function Slice({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 220 170" className="pt-slice" aria-hidden="true">
      <ellipse cx="110" cy="146" rx="96" ry="18" fill="#fbf8f4" stroke="#e2d9cf" />
      <ellipse cx="110" cy="143" rx="80" ry="12" fill="#fff" />
      {/* wedge */}
      <path d="M50 132 L150 150 L170 120 L72 100 Z" fill="#FFF4E8" stroke="#E9D3BE" />
      <path d="M50 132 L150 150 V110 L50 92 Z" fill="#FBEFE3" stroke="#E9D3BE" />
      <path d="M50 112 L150 130 V122 L50 104 Z" fill="#F2B8B5" />
      <path d="M50 98 L150 116 V112 L50 94 Z" fill="#F7CFC8" />
      <path d="M50 92 L150 110 L170 80 L72 62 Z" fill="#FBE3DD" stroke="#E9D3BE" />
      <path d="M150 110 L170 80 V120 L150 150 Z" fill="#F0DCC8" stroke="#E9D3BE" />
      <circle cx="118" cy="84" r="7" fill="#F2B8B5" />
      <path d="M113 84 a6 6 0 1 1 9 3" fill="none" stroke="#C9716B" strokeWidth="1" />
      {/* flag pick */}
      <line x1="96" y1="86" x2="96" y2="18" stroke="#C8A464" strokeWidth="1.6" />
      <path d="M96 18 h70 l-8 10 l8 10 h-70 z" fill="#fff" stroke="#C8A464" />
      <text x="127" y="32" textAnchor="middle" className="pt-flag-text">
        {name.length > 14 ? name.slice(0, 13) + '…' : name}
      </text>
    </svg>
  );
}

/** A macaron in any color — tap it and it takes a bite. */
export function Macaron({ color, bitten }: { color: string; bitten: boolean }) {
  return (
    <svg viewBox="0 0 80 64" className={`pt-macaron${bitten ? ' is-bitten' : ''}`} aria-hidden="true">
      <defs>
        <mask id={`pt-bite-${color.slice(1)}`}>
          <rect width="80" height="64" fill="#fff" />
          {bitten && (
            <g>
              <circle cx="70" cy="14" r="11" fill="#000" />
              <circle cx="62" cy="8" r="7" fill="#000" />
              <circle cx="76" cy="26" r="7" fill="#000" />
            </g>
          )}
        </mask>
      </defs>
      <g mask={`url(#pt-bite-${color.slice(1)})`}>
        <ellipse cx="40" cy="44" rx="30" ry="12" fill={color} />
        <ellipse cx="40" cy="44" rx="30" ry="12" fill="#000" opacity=".08" />
        <path d="M11 40 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0" fill={color} stroke="#000" strokeOpacity=".1" />
        <rect x="11" y="32" width="58" height="8" rx="4" fill="#FFF7EC" />
        <path d="M11 32 q4 -5 8 0 q4 -5 8 0 q4 -5 8 0 q4 -5 8 0 q4 -5 8 0 q4 -5 8 0 q4 -5 8 0" fill={color} stroke="#000" strokeOpacity=".1" />
        <ellipse cx="40" cy="24" rx="30" ry="13" fill={color} />
        <ellipse cx="32" cy="19" rx="12" ry="4" fill="#fff" opacity=".35" />
      </g>
      <g className="pt-crumbs" fill={color}>
        <circle cx="66" cy="50" r="1.6" />
        <circle cx="72" cy="56" r="1.2" />
        <circle cx="60" cy="58" r="1" />
      </g>
    </svg>
  );
}
