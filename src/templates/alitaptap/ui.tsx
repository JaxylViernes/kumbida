/** Small shared pieces: a dialog with a focus trap, the orchid, the five hidden creatures and the moon's phase. */
import { useEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { X } from 'lucide-react';

export function Dialog({ label, onClose, children, closeLabel, className = '' }: { label: string; onClose: () => void; children: ReactNode; closeLabel: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('[data-close]')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      if (e.key !== 'Tab' || !box.current) return;
      const f = Array.from(box.current.querySelectorAll<HTMLElement>('button, [href], input, textarea, [tabindex]:not([tabindex="-1"])')).filter((n) => !n.hasAttribute('disabled'));
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', key);
    const root = document.querySelector<HTMLElement>('.al-root');
    root?.style.setProperty('overflow', 'hidden');
    return () => {
      document.removeEventListener('keydown', key);
      root?.style.removeProperty('overflow');
      opener?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`al-dialog ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="al-dialog-box" ref={box}>
        <button type="button" className="al-dialog-x" data-close onClick={onClose} aria-label={closeLabel}>
          <X size={22} />
        </button>
        {children}
      </div>
    </div>
  );
}

/** A small waling-waling drawn in code (for rows of flowers that bloom, and the dress-code petals). */
export function Flower({ color = '#d977a8', size = 44, className = '', style }: { color?: string; size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg className={`al-flower ${className}`} style={style} width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
      <g className="al-petals" fill={color}>
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="0" cy="-22" rx="14" ry="24" transform={`rotate(${r})`} />
        ))}
      </g>
      <ellipse cx="0" cy="4" rx="9" ry="12" fill="#f3ebd3" />
      <ellipse cx="0" cy="9" rx="4.5" ry="5" fill="#8a2f62" />
    </svg>
  );
}

/** The five hidden creatures, drawn as night silhouettes with two eyes that catch the light. */
export function Creature({ kind }: { kind: number }) {
  const eye = (x: number, y: number, r = 3.2) => <circle cx={x} cy={y} r={r} className="al-eye" />;
  const body = '#03100e';
  const svg = [
    // 0 tarsier: big round eyes, thin fingers on a branch
    <g key="t">
      <path d="M0 78 Q40 70 100 76" stroke={body} strokeWidth="5" fill="none" />
      <ellipse cx="50" cy="52" rx="24" ry="26" fill={body} />
      <path d="M33 34 L28 20 L42 30Z M67 34 L72 20 L58 30Z" fill={body} />
      {eye(41, 48, 7.5)}{eye(59, 48, 7.5)}
    </g>,
    // 1 gecko (tuko): long body clinging to a trunk
    <g key="g">
      <path d="M20 14 Q50 30 46 60 Q44 82 62 96" stroke={body} strokeWidth="14" strokeLinecap="round" fill="none" />
      <ellipse cx="22" cy="14" rx="13" ry="10" fill={body} />
      <path d="M44 40 L24 44 M48 52 L72 48 M46 66 L26 76" stroke={body} strokeWidth="4" strokeLinecap="round" />
      {eye(17, 11, 3)}{eye(27, 11, 3)}
    </g>,
    // 2 Philippine eagle-owl: ear tufts, round face
    <g key="o">
      <path d="M26 30 L22 8 L40 22 M74 30 L78 8 L60 22" fill={body} />
      <ellipse cx="50" cy="56" rx="30" ry="38" fill={body} />
      {eye(38, 46, 6.5)}{eye(62, 46, 6.5)}
      <path d="M46 56 L50 66 L54 56Z" fill="#1d2e29" />
    </g>,
    // 3 snail (suso): shell and two eye-stalks
    <g key="s">
      <path d="M10 82 Q30 78 52 80 Q86 80 90 74 Q70 72 66 66 L60 82Z" fill={body} />
      <circle cx="46" cy="52" r="26" fill={body} />
      <path d="M36 52 a10 10 0 1 1 20 0 a6 6 0 1 1 -12 0" stroke="#10241f" strokeWidth="2.5" fill="none" />
      <path d="M84 72 L90 52 M92 74 L100 56" stroke={body} strokeWidth="3" />
      {eye(90, 51, 3)}{eye(100, 55, 3)}
    </g>,
    // 4 frog (palaka): round body, two bulging eyes
    <g key="f">
      <ellipse cx="50" cy="64" rx="32" ry="22" fill={body} />
      <path d="M22 76 Q10 92 30 90 M78 76 Q90 92 70 90" stroke={body} strokeWidth="9" strokeLinecap="round" fill="none" />
      <circle cx="36" cy="42" r="11" fill={body} />
      <circle cx="64" cy="42" r="11" fill={body} />
      {eye(36, 41, 5)}{eye(64, 41, 5)}
    </g>,
  ];
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false">
      {svg[kind]}
    </svg>
  );
}

/** How much of the moon is lit (0 new .. 1 full) for a given number of days still to go. */
export const moonLit = (daysLeft: number) => Math.max(0.04, Math.min(1, 1 - daysLeft / 29.5));
