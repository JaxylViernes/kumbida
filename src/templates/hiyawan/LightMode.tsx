/**
 * "Gawing light stick ang phone": a full-screen glowing light stick that sways with the phone or with a finger.
 * Modes: steady, slow pulse (never faster than one pulse every 2.4 s), wave. Keeps the screen awake where the
 * browser allows it, and lets go of it on the way out.
 */
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as RPointerEvent } from 'react';
import { H } from './config';
import { Dialog, TopperSvg, type Topper } from './ui';

type Mode = 'steady' | 'pulse' | 'wave';
const css = (o: Record<string, string | number>) => o as CSSProperties;

export function LightMode({ color, topper, onClose }: { color: string; topper: Topper; onClose: () => void }) {
  const t = H.words;
  const [mode, setMode] = useState<Mode>('steady');
  const [tilt, setTilt] = useState<boolean | null>(null);
  const [wake, setWake] = useState<boolean | null>(null);
  const stick = useRef<HTMLDivElement>(null);
  const ang = useRef({ target: 0, cur: 0 });
  const drag = useRef<number | null>(null);

  // keep the screen awake while this is open
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (!nav.wakeLock) return setWake(false);
    const ask = () => nav.wakeLock!.request('screen').then((l) => ((lock = l), setWake(true))).catch(() => setWake(false));
    void ask();
    const back = () => document.visibilityState === 'visible' && void ask();
    document.addEventListener('visibilitychange', back);
    return () => {
      document.removeEventListener('visibilitychange', back);
      void lock?.release();
    };
  }, []);

  // tilt (on iOS this asks for permission, which is fine: the guest just tapped to get here)
  useEffect(() => {
    const DO = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
    if (!DO) return setTilt(false);
    let got = false;
    const on = (e: DeviceOrientationEvent) => {
      if (e.gamma == null) return;
      got = true;
      setTilt(true);
      ang.current.target = Math.max(-30, Math.min(30, e.gamma * 0.7));
    };
    const start = () => window.addEventListener('deviceorientation', on);
    if (typeof DO.requestPermission === 'function') DO.requestPermission().then((r) => (r === 'granted' ? start() : setTilt(false))).catch(() => setTilt(false));
    else start();
    const wait = window.setTimeout(() => !got && setTilt((v) => (v === null ? false : v)), 1500);
    return () => {
      window.clearTimeout(wait);
      window.removeEventListener('deviceorientation', on);
    };
  }, []);

  // ease toward the target angle
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const a = ang.current;
      a.cur += (a.target - a.cur) * 0.08;
      stick.current?.style.setProperty('--sway', `${a.cur.toFixed(2)}deg`);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const down = (e: RPointerEvent) => {
    drag.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent) => {
    if (drag.current === null) return;
    ang.current.target = Math.max(-30, Math.min(30, ((e.clientX / window.innerWidth) - 0.5) * 90));
  };
  const up = () => {
    drag.current = null;
    if (!tilt) ang.current.target = 0;
  };

  return (
    <Dialog label={t.phoneStick} onClose={onClose} closeLabel={t.close} className="is-stick">
      <div className="hy-lm" style={css({ '--c': color })} data-mode={mode}>
        <div className="hy-lm-glow" aria-hidden="true" />
        <div className="hy-lm-touch" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <div ref={stick} className="hy-lm-stick">
            <div className="hy-lm-light">
              <TopperSvg topper={topper} color={color} size={190} />
            </div>
            <i className="hy-lm-handle" aria-hidden="true" />
          </div>
        </div>
        <div className="hy-lm-bar">
          <div role="radiogroup" aria-label={t.phoneStick}>
            {(['steady', 'pulse', 'wave'] as Mode[]).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'is-on' : ''} onClick={() => setMode(m)}>
                {m === 'steady' ? t.modeSteady : m === 'pulse' ? t.modePulse : t.modeWave}
              </button>
            ))}
          </div>
          <p>{tilt === false ? t.noTilt : t.modeNote}</p>
          {wake === false && <p>{t.noWake}</p>}
        </div>
      </div>
    </Dialog>
  );
}
