/**
 * Munting Anghel: every picture is drawn in code (soft shapes, no outlines), so the invitation has
 * its charm even before a single photo is added. A baby photo, when given, simply replaces BabyFace.
 */
import type { CSSProperties } from 'react';

const STAR = 'M50 6 C54 6 57 10 59 16 L66 34 L85 36 C92 37 94 44 89 49 L75 62 L79 81 C80 88 74 92 68 88 L50 78 L32 88 C26 92 20 88 21 81 L25 62 L11 49 C6 44 8 37 15 36 L34 34 L41 16 C43 10 46 6 50 6Z';

export function Star({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true" focusable="false">
      <path d={STAR} fill="currentColor" />
    </svg>
  );
}

export function Cloud({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 220 120" className={className} style={style} aria-hidden="true" focusable="false">
      <path
        d="M40 104 C14 104 6 70 30 62 C28 34 62 24 80 40 C88 14 134 12 146 40 C168 28 200 44 192 70 C216 74 210 104 184 104Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Moon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
      <path d="M78 10 C44 12 20 40 26 74 C32 104 68 120 96 102 C62 100 46 64 58 36 C62 26 70 16 78 10Z" fill="#FFE29A" />
      <path d="M40 66 q6 6 12 0" fill="none" stroke="#C98F3D" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="38" cy="78" rx="7" ry="4.5" fill="#FFB199" opacity=".7" />
    </svg>
  );
}

export function Balloon({ color, className, style }: { color: string; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 80 140" className={className} style={style} aria-hidden="true" focusable="false">
      <path d="M40 4 C68 4 78 30 72 52 C66 76 50 88 40 92 C30 88 14 76 8 52 C2 30 12 4 40 4Z" fill={color} />
      <path d="M22 22 C28 14 38 12 44 13" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 92 L44 92 L41 100 L39 100Z" fill={color} />
      <path d="M40 100 C34 112 46 120 40 138" fill="none" stroke="#8B6B5C" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}

export function Dove({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 110" className={className} aria-hidden="true" focusable="false">
      <path d="M20 70 C40 40 70 44 86 56 C92 38 116 24 140 30 C130 40 120 48 112 54 C122 60 128 72 124 86 C104 88 92 78 86 70 C72 92 40 94 20 70Z" fill="#fff" />
      <path d="M86 56 C80 30 96 10 120 8 C112 24 104 38 100 52Z" fill="#F4EEFA" />
      <circle cx="128" cy="34" r="2.6" fill="#5A3B34" />
      <path d="M140 30 l12 4 -11 4Z" fill="#FFB199" />
    </svg>
  );
}

export function Lamb({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 130" className={className} aria-hidden="true" focusable="false">
      <g fill="#FFF6EA">
        {[[40, 60, 26], [64, 44, 28], [92, 42, 28], [116, 58, 26], [122, 84, 24], [96, 96, 26], [64, 96, 26], [38, 86, 24], [80, 70, 34]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>
      <ellipse cx="132" cy="70" rx="20" ry="23" fill="#7A5548" />
      <ellipse cx="116" cy="60" rx="8" ry="14" fill="#7A5548" transform="rotate(-24 116 60)" />
      <circle cx="137" cy="66" r="2.6" fill="#fff" />
      <path d="M130 80 q5 4 10 0" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="54" y="108" width="9" height="18" rx="4" fill="#7A5548" />
      <rect x="92" y="108" width="9" height="18" rx="4" fill="#7A5548" />
    </svg>
  );
}

export function Rainbow({ className }: { className?: string }) {
  const bands = ['#FF9D9D', '#FFC98B', '#FFE58F', '#B9E4B2', '#A9D6F5'];
  return (
    <svg viewBox="0 0 220 120" className={className} aria-hidden="true" focusable="false">
      {bands.map((c, i) => (
        <path key={c} d={`M${14 + i * 13} 116 A${96 - i * 13} ${96 - i * 13} 0 0 1 ${206 - i * 13} 116`} fill="none" stroke={c} strokeWidth="13" strokeLinecap="round" />
      ))}
    </svg>
  );
}

const SKIN = ['#F9D6BC', '#EFBE9A', '#D9A07A', '#B57A56'];

/**
 * A drawn baby in a blanket. `mood`: 0 asleep, 1 smiling, 2 peeking, 3 giggling. `tone` picks a skin tone.
 * `hue` is the bonnet / blanket colour.
 */
export function BabyFace({ mood = 0, tone = 0, hue = '#FFD98A', awake, className }: { mood?: number; tone?: number; hue?: string; awake?: boolean; className?: string }) {
  const skin = SKIN[tone % SKIN.length];
  const m = awake ? 1 : mood % 4;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="100" cy="196" rx="92" ry="44" fill={hue} />
      <path d="M22 178 C34 150 70 140 100 140 C130 140 166 150 178 178 C150 196 50 196 22 178Z" fill={hue} />
      <path d="M22 178 C50 190 150 190 178 178" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 12" />
      <ellipse cx="50" cy="96" rx="10" ry="13" fill={skin} />
      <ellipse cx="150" cy="96" rx="10" ry="13" fill={skin} />
      <circle cx="100" cy="92" r="56" fill={skin} />
      <path d="M62 66 C66 40 92 28 112 34 C134 40 142 56 140 68 C124 54 86 50 62 66Z" fill={hue} />
      <path d="M62 66 C86 50 124 54 140 68" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
      <path d="M98 32 C96 22 108 18 112 24 C104 24 104 30 104 34Z" fill="#5A3B34" opacity=".75" />
      {m === 0 && (
        <g fill="none" stroke="#5A3B34" strokeWidth="4" strokeLinecap="round">
          <path d="M72 94 q9 8 18 0" />
          <path d="M110 94 q9 8 18 0" />
        </g>
      )}
      {m === 1 && (
        <g fill="#5A3B34">
          <ellipse cx="81" cy="94" rx="5" ry="6.4" />
          <ellipse cx="119" cy="94" rx="5" ry="6.4" />
          <circle cx="83" cy="91.6" r="1.8" fill="#fff" />
          <circle cx="121" cy="91.6" r="1.8" fill="#fff" />
        </g>
      )}
      {m === 2 && (
        <g>
          <ellipse cx="81" cy="94" rx="5" ry="6.4" fill="#5A3B34" />
          <circle cx="83" cy="91.6" r="1.8" fill="#fff" />
          <path d="M110 94 q9 8 18 0" fill="none" stroke="#5A3B34" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {m === 3 && (
        <g fill="none" stroke="#5A3B34" strokeWidth="4" strokeLinecap="round">
          <path d="M72 98 q9 -10 18 0" />
          <path d="M110 98 q9 -10 18 0" />
        </g>
      )}
      <ellipse cx="66" cy="112" rx="11" ry="7" fill="#FF9DAA" opacity=".55" />
      <ellipse cx="134" cy="112" rx="11" ry="7" fill="#FF9DAA" opacity=".55" />
      <ellipse cx="100" cy="106" rx="3.4" ry="2.6" fill="#5A3B34" opacity=".4" />
      {m === 3 ? (
        <path d="M88 118 q12 16 24 0Z" fill="#8E3B45" />
      ) : (
        <path d="M91 118 q9 8 18 0" fill="none" stroke="#5A3B34" strokeWidth="3.4" strokeLinecap="round" />
      )}
      <path d="M62 150 C80 164 120 164 138 150" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** A tiny teddy for little corners. */
export function Teddy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 130" className={className} aria-hidden="true" focusable="false">
      <circle cx="30" cy="26" r="16" fill="#D9A27A" />
      <circle cx="90" cy="26" r="16" fill="#D9A27A" />
      <circle cx="30" cy="26" r="8" fill="#F2C9A8" />
      <circle cx="90" cy="26" r="8" fill="#F2C9A8" />
      <ellipse cx="60" cy="98" rx="38" ry="30" fill="#D9A27A" />
      <ellipse cx="60" cy="104" rx="22" ry="18" fill="#F2C9A8" />
      <circle cx="60" cy="50" r="38" fill="#D9A27A" />
      <ellipse cx="60" cy="62" rx="17" ry="13" fill="#F2C9A8" />
      <circle cx="47" cy="44" r="4.4" fill="#5A3B34" />
      <circle cx="73" cy="44" r="4.4" fill="#5A3B34" />
      <ellipse cx="60" cy="57" rx="6" ry="4.4" fill="#5A3B34" />
      <path d="M52 68 q8 7 16 0" fill="none" stroke="#5A3B34" strokeWidth="3" strokeLinecap="round" />
      <path d="M48 82 L72 82 L60 90Z" fill="#FF9DAA" />
    </svg>
  );
}
