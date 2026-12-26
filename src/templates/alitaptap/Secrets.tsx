/** The quiet secrets: hold on darkness for an orchid, find five creatures for the host's note, draw a circle for the swirl. */
import { useEffect, useRef, useState } from 'react';
import { artSrc } from './art';
import { A, fmt, foundCreatures } from './config';
import { Dialog } from './ui';

const T = A.words;

export default function Secrets({ onSwirl }: { onSwirl: (x: number, y: number, r: number) => void }) {
  const [msg, setMsg] = useState('');
  const [pill, setPill] = useState('');
  const [note, setNote] = useState(false);
  const pillT = useRef(0);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.al-root');
    if (!root) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. hold on the dark for a second: an orchid blooms there
    let hold = 0;
    let start = { x: 0, y: 0 };
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button, a, input, textarea, select, label, [role="dialog"], video, img')) return;
      start = { x: e.clientX, y: e.clientY };
      window.clearTimeout(hold);
      hold = window.setTimeout(() => {
        const el = document.createElement('img');
        el.src = artSrc('orchid');
        el.alt = '';
        el.className = 'al-bloomup';
        el.style.left = `${start.x}px`;
        el.style.top = `${start.y}px`;
        root.appendChild(el);
        window.setTimeout(() => el.remove(), 4200);
        setMsg(T.orchidBloom);
        window.setTimeout(() => setMsg(''), 4000);
      }, 1000);
    };
    const cancelHold = (e?: PointerEvent) => {
      if (e && e.type === 'pointermove' && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 12) return;
      window.clearTimeout(hold);
    };

    // 2. draw a circle with a finger: the fireflies follow it
    let pts: { x: number; y: number; t: number }[] = [];
    const track = (x: number, y: number) => {
      const t = performance.now();
      pts.push({ x, y, t });
      pts = pts.filter((p) => t - p.t < 1600);
      if (pts.length < 14) return;
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      const rs = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
      const r = rs.reduce((s, v) => s + v, 0) / rs.length;
      if (r < 36 || r > 220) return;
      if (rs.some((v) => Math.abs(v - r) > r * 0.4)) return;
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        let d = Math.atan2(pts[i].y - cy, pts[i].x - cx) - Math.atan2(pts[i - 1].y - cy, pts[i - 1].x - cx);
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        total += d;
      }
      if (Math.abs(total) > Math.PI * 1.7) {
        pts = [];
        if (!reduce) onSwirl(cx, cy, r);
      }
    };
    const move = (e: PointerEvent) => {
      cancelHold(e);
      if (e.pointerType === 'mouse' && e.buttons !== 1) return;
      track(e.clientX, e.clientY);
    };
    const touch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) track(t.clientX, t.clientY);
    };
    root.addEventListener('pointerdown', down);
    root.addEventListener('pointerup', () => cancelHold());
    root.addEventListener('pointercancel', () => cancelHold());
    root.addEventListener('pointermove', move, { passive: true });
    root.addEventListener('touchmove', touch, { passive: true });
    root.addEventListener('scroll', () => cancelHold(), { passive: true });

    // 3. the creatures
    const found = () => {
      const n = foundCreatures.get().length;
      window.clearTimeout(pillT.current);
      setPill(fmt(T.creaturesProgress, { n }));
      if (n >= 5) {
        setNote(true);
        pillT.current = window.setTimeout(() => setPill(''), 1800);
      } else pillT.current = window.setTimeout(() => setPill(''), 4000);
    };
    const open = () => setNote(true);
    window.addEventListener('al-creature', found);
    window.addEventListener('al-open-note', open);
    return () => {
      window.clearTimeout(hold);
      window.clearTimeout(pillT.current);
      root.removeEventListener('pointerdown', down);
      root.removeEventListener('pointermove', move);
      root.removeEventListener('touchmove', touch);
      window.removeEventListener('al-creature', found);
      window.removeEventListener('al-open-note', open);
    };
  }, [onSwirl]);

  return (
    <>
      <p className="al-sr" role="status">
        {msg}
      </p>
      {pill && (
        <p className="al-pill" role="status">
          {pill}
        </p>
      )}
      {note && A.hostMessage && (
        <Dialog label={T.secretTitle} closeLabel={T.close} onClose={() => setNote(false)} className="is-note">
          <h2 className="al-h2">{T.secretTitle}</h2>
          <p className="al-hostnote">{A.hostMessage}</p>
        </Dialog>
      )}
    </>
  );
}
