import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

/** A dialog with a focus trap and Escape to close. */
export function Dialog({ label, onClose, children, closeLbl, closeLabel, className = '' }: { label: string; onClose: () => void; children: ReactNode; closeLbl?: string; closeLabel?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('[data-close]')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      if (e.key !== 'Tab' || !box.current) return;
      const f = Array.from(box.current.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')).filter((n) => !n.hasAttribute('disabled'));
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
      else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
    };
    document.addEventListener('keydown', key);
    const root = document.querySelector<HTMLElement>('.sy-root');
    root?.style.setProperty('overflow', 'hidden');
    return () => {
      document.removeEventListener('keydown', key);
      root?.style.removeProperty('overflow');
      opener?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`sy-dialog ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sy-dialog-box" ref={box}>
        <button type="button" className="sy-dialog-x" data-close onClick={onClose} aria-label={closeLabel ?? closeLbl ?? 'Close'}>
          <X size={22} />
        </button>
        {children}
      </div>
    </div>
  );
}
