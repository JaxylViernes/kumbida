/** Small shared pieces: a dialog with a focus trap, light-stick toppers, and a tinted light-stick picture. */
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { artUrl } from './assets';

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
    const root = document.querySelector<HTMLElement>('.hy-root');
    root?.style.setProperty('overflow', 'hidden');
    return () => {
      document.removeEventListener('keydown', key);
      root?.style.removeProperty('overflow');
      opener?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`hy-dialog ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="hy-dialog-box" ref={box}>
        <button type="button" className="hy-dialog-x" data-close onClick={onClose} aria-label={closeLabel}>
          <X size={22} />
        </button>
        {children}
      </div>
    </div>
  );
}

// ── the six toppers, drawn on a 100 x 100 grid. Original shapes, filled. ─────
export interface Topper {
  id: string;
  label: { tl: string; en: string };
  /** each part is an SVG path; `rot` repeats it around the centre */
  parts: { d: string; rot?: number[] }[];
}
const PETAL = 'M50 52 C38 36 38 14 50 5 C62 14 62 36 50 52Z';
export const TOPPERS: Topper[] = [
  { id: 'heart', label: { tl: 'Puso', en: 'Heart' }, parts: [{ d: 'M50 88 C10 60 4 36 21 21 C33 11 46 17 50 30 C54 17 67 11 79 21 C96 36 90 60 50 88Z' }] },
  { id: 'star', label: { tl: 'Bituin', en: 'Star' }, parts: [{ d: 'M50 6 L62 38 L96 39 L69 60 L79 93 L50 74 L21 93 L31 60 L4 39 L38 38Z' }] },
  { id: 'sampaguita', label: { tl: 'Sampaguita', en: 'Sampaguita' }, parts: [{ d: PETAL, rot: [0, 72, 144, 216, 288] }, { d: 'M50 40 a10 10 0 1 0 0.01 0Z' }] },
  {
    id: 'parol',
    label: { tl: 'Parol', en: 'Parol' },
    parts: [{ d: 'M50 4 L58 32 L84 18 L68 42 L96 48 L68 56 L84 80 L58 66 L50 92 L42 66 L16 80 L32 56 L4 48 L32 42 L16 18 L42 32Z' }, { d: 'M40 92 L44 100 L48 92Z M47 92 L50 100 L53 92Z M54 92 L58 100 L60 92Z' }],
  },
  { id: 'crown', label: { tl: 'Korona', en: 'Crown' }, parts: [{ d: 'M10 78 L6 28 L30 50 L50 14 L70 50 L94 28 L90 78Z M10 84 L90 84 L90 94 L10 94Z' }] },
  { id: 'mic', label: { tl: 'Mikropono', en: 'Microphone' }, parts: [{ d: 'M30 30 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0Z' }, { d: 'M40 52 L60 52 L55 96 L45 96Z' }] },
];

export function TopperSvg({ topper, color, size = 56, title }: { topper: Topper; color: string; size?: number; title?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <g fill={color}>
        {topper.parts.map((p, i) =>
          (p.rot ?? [0]).map((r) => <path key={`${i}-${r}`} d={p.d} transform={r ? `rotate(${r} 50 50)` : undefined} />),
        )}
      </g>
    </svg>
  );
}

/** The topper as a canvas (for the crowd and the share card). */
export function topperCanvas(topper: Topper, color: string, px = 160): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d')!;
  g.scale(px / 100, px / 100);
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 6;
  topper.parts.forEach((p) => {
    const path = new Path2D(p.d);
    (p.rot ?? [0]).forEach((r) => {
      g.save();
      g.translate(50, 50);
      g.rotate((r * Math.PI) / 180);
      g.translate(-50, -50);
      g.fill(path);
      g.restore();
    });
  });
  return c;
}

/** The light-stick picture, tinted in one colour. */
export function TintedStick({ color, height = 150, className = '' }: { color: string; height?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const img = new Image();
    img.onload = () => {
      const w = Math.round((height * 2 * img.naturalWidth) / img.naturalHeight);
      cv.width = w;
      cv.height = height * 2;
      const g = cv.getContext('2d')!;
      g.clearRect(0, 0, w, cv.height);
      g.drawImage(img, 0, 0, w, cv.height);
      g.globalCompositeOperation = 'color';
      g.fillStyle = color;
      g.fillRect(0, 0, w, cv.height);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(img, 0, 0, w, cv.height);
      cv.style.width = `${w / 2}px`;
      cv.style.height = `${height}px`;
    };
    img.src = artUrl('light-stick', true);
  }, [color, height]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
