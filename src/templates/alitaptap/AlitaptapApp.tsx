/**
 * ALITAPTAP: an enchanted Philippine forest at night, woken by the guest.
 *
 * The opening: ask permission (Tabi-tabi po) -> the forest answers (leaves part, the moon opens like an eye,
 * two kind eyes blink in the ferns) -> a firefly tapping inside a jar -> turn the lid (or tap) -> it circles the
 * guest's finger, then writes the names in one line of light -> hundreds of distant fireflies answer -> hero.
 *
 * Every word is live text. Every picture has a drawn stand-in until its file arrives (see art.tsx).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as RPointerEvent, ReactNode } from 'react';
import { useFonts } from '../../invitation/kit';
import { BackStandIn, FrontStandIn, JarStandIn, LidStandIn, Layer, MiddleStandIn, MoonStandIn, OrchidStandIn, Pic, artSrc } from './art';
import { A, dateParts, dayPhase, fmt, guest, inv, nameLines, slug } from './config';
import { Forest } from './Fireflies';
import './alitaptap.css';

type Ph = 'ask' | 'answer' | 'jar' | 'free' | 'write' | 'awake' | 'done';

const FONTS = 'family=Gloock&family=Italianno&family=Alegreya+Sans:wght@400;500;700&family=Alegreya:ital@1';
const css = (o: Record<string, string | number>) => o as CSSProperties;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const TAU = Math.PI * 2;

/** Ask the browser for the opening's pictures straight away. */
let preloaded = false;
function preload() {
  if (preloaded || typeof document === 'undefined') return;
  preloaded = true;
  (['forest-back', 'moon', 'jar'] as const).forEach((n) => {
    const l = document.createElement('link');
    l.rel = 'preload';
    l.as = 'image';
    l.href = artSrc(n);
    document.head.appendChild(l);
  });
}
preload();

/** Waling-waling orchids on the vines: where (fraction of the screen), how big (vmin), tilt. They glow as the guide passes. */
const ORCHIDS = [
  { x: 0.13, y: 0.73, w: 30, rot: -14, flip: false },
  { x: 0.89, y: 0.4, w: 24, rot: 12, flip: true },
];

/** A layer drawn twice, left half and right half, so it can part like curtains. */
function Split({ cls, children }: { cls: string; children: () => ReactNode }) {
  return (
    <div className={`al-split ${cls}`} aria-hidden="true">
      <div className="al-half is-l">{children()}</div>
      <div className="al-half is-r">{children()}</div>
    </div>
  );
}

/** Resolves after `ms`, or never runs its follow-up if the run was cancelled. */
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function AlitaptapApp() {
  useFonts(FONTS);
  const seenKey = `alitaptap:seen:${slug()}`;
  const fresh = new URLSearchParams(location.search).has('fresh');
  const [ph, setPh] = useState<Ph>(() => {
    if (fresh) return 'ask';
    try {
      return localStorage.getItem(seenKey) ? 'done' : 'ask';
    } catch {
      return 'ask';
    }
  });
  const phRef = useRef(ph);
  const go = useCallback((p: Ph) => {
    phRef.current = p;
    setPh(p);
  }, []);
  const still = useMemo(reduced, []);
  const lines = useMemo(nameLines, []);
  const dp = useMemo(dateParts, []);

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const jarEl = useRef<HTMLDivElement>(null);
  const lidEl = useRef<HTMLDivElement>(null);
  const lineEls = useRef<(HTMLSpanElement | null)[]>([]);
  const forest = useRef<Forest | null>(null);
  const run = useRef(0); // a number that changes whenever the opening is cancelled (Skip, unmount)
  const mode = useRef<'none' | 'jar' | 'rest' | 'script'>('none');
  const finger = useRef<{ x: number; y: number } | null>(null);
  const [turn, setTurn] = useState(0); // 0..1: how far the lid has been turned

  const rel = useCallback((el: Element | null) => {
    const s = stage.current!.getBoundingClientRect();
    const r = el!.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, cx: r.left - s.left + r.width / 2, cy: r.top - s.top + r.height / 2 };
  }, []);

  // ── the engine ────────────────────────────────────────────────────────────
  useEffect(() => {
    const cv = canvas.current!;
    const st = stage.current!;
    const f = new Forest(cv, { lite: document.documentElement.classList.contains('lite'), still });
    forest.current = f;
    const fit = () => f.resize(st.clientWidth, st.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(st);
    ORCHIDS.forEach((o, i) => {
      const els = Array.from(st.querySelectorAll<HTMLElement>(`[data-orchid="${i}"]`));
      f.bind(o.x, o.y, 0.14, els);
    });
    f.start();
    // sleep when the page is hidden or scrolled away
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? f.start() : f.stop()), { threshold: 0 });
    io.observe(st);
    const vis = () => (document.hidden ? f.stop() : f.start());
    document.addEventListener('visibilitychange', vis);
    if (phRef.current === 'done') settle(f);
    return () => {
      run.current++;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', vis);
      f.destroy();
      forest.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** The finished state: names lit, the guide resting beside them, the whole forest awake. */
  const settle = useCallback((f: Forest) => {
    lineEls.current.forEach((el) => el?.style.setProperty('--p', '1'));
    f.lightAll();
    f.setAmbient(f.capacity, 0);
    requestAnimationFrame(() => {
      const last = lineEls.current[lineEls.current.length - 1];
      if (last && stage.current) {
        const r = rel(last);
        f.guide.x = r.x + r.w + 6;
        f.guide.y = r.y + r.h * 0.18;
        f.guide.glow = still ? 0.9 : 1;
        mode.current = 'rest';
      }
    });
  }, [rel, still]);

  // one small loop moves the firefly while it lives in the jar or rests by the names
  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const f = forest.current;
      if (!f) return;
      const t = now / 1000;
      const g = f.guide;
      if (mode.current === 'jar' && jarEl.current) {
        const j = rel(jarEl.current);
        const A_ = j.w * 0.2;
        // it taps the glass on one side, then the other, hesitating between
        const s = Math.sin(t * 1.6);
        g.x = j.cx + A_ * Math.sign(s) * Math.pow(Math.abs(s), 0.35);
        g.y = j.cy + j.h * 0.06 - j.h * 0.2 * Math.abs(Math.sin(t * 0.8 + 1));
        g.size = 0.78 + (Math.abs(s) > 0.96 ? 0.35 : 0);
        g.glow += (0.85 - g.glow) * 0.05;
        g.trail = false;
      } else if (mode.current === 'rest') {
        const last = lineEls.current[lineEls.current.length - 1];
        if (last) {
          const r = rel(last);
          const bx = r.x + r.w + 8;
          const by = r.y + r.h * 0.2;
          g.x += (bx + (still ? 0 : Math.sin(t * 0.9) * 7) - g.x) * 0.06;
          g.y += (by + (still ? 0 : Math.sin(t * 0.7 + 1) * 6) - g.y) * 0.06;
        }
        g.size = 1;
        g.trail = !still;
        g.glow += (1 - g.glow) * 0.05;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rel, still]);

  // ── the opening, beat by beat ─────────────────────────────────────────────

  /** Run `fn(0..1)` every frame for `ms`; stops early if the opening was cancelled. */
  const tween = useCallback((ms: number, fn: (k: number) => void, token: number) => {
    return new Promise<boolean>((resolve) => {
      const t0 = performance.now();
      const step = (now: number) => {
        if (run.current !== token) return resolve(false);
        const k = Math.min(1, (now - t0) / ms);
        fn(k);
        if (k < 1) requestAnimationFrame(step);
        else resolve(true);
      };
      requestAnimationFrame(step);
    });
  }, []);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(seenKey, '1');
    } catch {
      /* private mode */
    }
    go('done');
  }, [go, seenKey]);

  /** 1. "Tabi-tabi po": the forest answers. */
  const tabi = useCallback(async () => {
    if (phRef.current !== 'ask') return;
    const token = ++run.current;
    go('answer');
    await wait(still ? 900 : 3300);
    if (run.current !== token) return;
    go('jar');
    mode.current = 'jar';
  }, [go, still]);

  /** 3 to 7. The lid lifts, the firefly circles the finger, then writes the names. */
  const free = useCallback(async () => {
    if (phRef.current !== 'jar') return;
    const token = ++run.current;
    const f = forest.current!;
    go('free');
    const g = f.guide;
    if (still) {
      // no flight: the names are simply lit and the guide settles beside them
      mode.current = 'none';
      await wait(500);
      settle(f);
      go('awake');
      await wait(900);
      if (run.current === token) finish();
      return;
    }
    mode.current = 'script';
    const lid = rel(lidEl.current);
    const c = finger.current ?? { x: lid.cx, y: lid.cy - 30 };
    // circle the finger once
    const s = { x: g.x, y: g.y };
    const a0 = Math.atan2(s.y - c.y, s.x - c.x);
    const r0 = Math.hypot(s.x - c.x, s.y - c.y);
    g.trail = true;
    g.size = 1;
    if (!(await tween(1500, (k) => {
      const R = r0 + (44 - r0) * ease(Math.min(1, k * 2.2)) + Math.sin(k * Math.PI) * 6;
      const a = a0 - k * TAU * 1.05;
      g.x = c.x + R * Math.cos(a);
      g.y = c.y + R * Math.sin(a) - ease(k) * 30;
      g.glow = Math.min(1, g.glow + 0.04);
    }, token))) return;
    // measure the names, then fly to where the first one begins
    const boxes = lineEls.current.map((el) => rel(el));
    const first = boxes[0];
    const from = { x: g.x, y: g.y };
    const to = { x: first.x - 6, y: first.y + first.h * 0.62 };
    if (!(await tween(1000, (k) => {
      const e = ease(k);
      g.x = from.x + (to.x - from.x) * e;
      g.y = from.y + (to.y - from.y) * e - Math.sin(k * Math.PI) * 70;
    }, token))) return;
    go('write');
    // write: the light moves along each line, the letters appear just behind it
    const total = boxes.reduce((n, b) => n + b.w, 0);
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const el = lineEls.current[i]!;
      const dur = Math.max(1400, (3200 * b.w) / total);
      if (i > 0) {
        const p0 = { x: g.x, y: g.y };
        if (!(await tween(550, (k) => {
          g.x = p0.x + (b.x - 6 - p0.x) * ease(k);
          g.y = p0.y + (b.y + b.h * 0.62 - p0.y) * ease(k) - Math.sin(k * Math.PI) * 40;
        }, token))) return;
      }
      const loops = Math.max(3, Math.round(b.w / 46));
      if (!(await tween(dur, (k) => {
        const p = ease(k);
        el.style.setProperty('--p', p.toFixed(3));
        const back = Math.cos(p * loops * TAU) * 0.012; // little backward loops, like cursive
        g.x = b.x + b.w * (p + back);
        g.y = b.y + b.h * 0.62 - Math.sin(p * loops * TAU) * b.h * 0.26 - Math.sin(p * Math.PI) * b.h * 0.1;
      }, token))) return;
    }
    // it rests beside the last word; hundreds of fireflies answer
    mode.current = 'rest';
    go('awake');
    f.setAmbient(f.capacity, 2800);
    await wait(2400);
    if (run.current === token) finish();
  }, [finish, go, rel, settle, still, tween]);

  /** Skip: straight to the finished hero. */
  const skip = useCallback(() => {
    run.current++;
    const f = forest.current;
    if (f) settle(f);
    finish();
  }, [finish, settle]);

  // turning the lid: drag round it in a circle (or just tap)
  const drag = useRef<{ cx: number; cy: number; last: number; total: number; moved: number; id: number } | null>(null);
  const lidDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (phRef.current !== 'jar') return;
    const r = lidEl.current!.getBoundingClientRect();
    drag.current = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, last: Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)), total: 0, moved: 0, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const s = stage.current!.getBoundingClientRect();
    finger.current = { x: e.clientX - s.left, y: e.clientY - s.top };
  };
  const lidMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const a = Math.atan2(e.clientY - d.cy, e.clientX - d.cx);
    let da = a - d.last;
    if (da > Math.PI) da -= TAU;
    if (da < -Math.PI) da += TAU;
    d.last = a;
    d.total += da;
    d.moved += Math.abs(da);
    const s = stage.current!.getBoundingClientRect();
    finger.current = { x: e.clientX - s.left, y: e.clientY - s.top };
    const k = Math.min(1, Math.abs(d.total) / (Math.PI * 1.6));
    setTurn(k);
    if (k >= 1) {
      drag.current = null;
      void free();
    }
  };
  const lidUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved < 0.35) void free(); // a tap
    else setTurn(0); // let go before the lid came off: it settles back
  };

  const dayLine = dayPhase === 'day' ? (dp.evening ? A.words.nightLine : A.words.dayLine) : '';
  const longestLine = lines.reduce((m, l) => Math.max(m, l.length), 1);
  const guideName = guest.name ? fmt(A.words.guideOf, { name: guest.name }) : '';
  const venue = [inv.wedding.venueShort, inv.wedding.cityShort].filter(Boolean).join(' · ');
  const hero = ph === 'awake' || ph === 'done';

  return (
    <div className="al-root is-scroll" data-ph={ph} data-cw={A.colorway} data-still={still ? 1 : 0} lang={A.lang === 'en' ? 'en' : 'fil'}>
      <div className="al-stage" ref={stage}>
        <div className="al-layer al-back" aria-hidden="true">
          <Layer name="forest-back" fallback={<BackStandIn />} />
        </div>

        <div className="al-moonwrap" aria-hidden="true">
          <div className="al-halo" />
          <div className="al-moon">
            <Pic name="moon" className="al-img" fallback={<MoonStandIn />} />
          </div>
        </div>

        <div className="al-mist is-1" aria-hidden="true" />
        <div className="al-mist is-2" aria-hidden="true" />

        <Split cls="al-mid">
          {() => (
            <>
              <Layer name="forest-middle" fallback={<MiddleStandIn />} />
              {ORCHIDS.map((o, i) => (
                <div key={i} className="al-orchid" data-orchid={i} style={css({ left: `${o.x * 100}%`, top: `${o.y * 100}%`, '--ow': `${o.w}vmin`, '--rot': `${o.rot}deg`, '--flip': o.flip ? -1 : 1 })}>
                  <Pic name="orchid" className="al-img" fallback={<OrchidStandIn />} />
                </div>
              ))}
            </>
          )}
        </Split>

        <div className="al-eyes" aria-hidden="true">
          <i />
          <i />
        </div>

        <div className="al-jarwrap" aria-hidden={ph !== 'jar'}>
          <div className="al-stone" />
          <div className="al-jar" ref={jarEl}>
            <Pic name="jar" className="al-img" fallback={<JarStandIn />} />
          </div>
        </div>

        <canvas className="al-fx" ref={canvas} aria-hidden="true" />

        <div className="al-lidwrap">
          <div
            className="al-lid"
            ref={lidEl}
            style={css({ '--turn': turn })}
            onPointerDown={lidDown}
            onPointerMove={lidMove}
            onPointerUp={lidUp}
            onPointerCancel={lidUp}
            aria-hidden="true"
          >
            <svg className="al-ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" pathLength={100} />
            </svg>
            <Pic name="jar-lid" className="al-img" fallback={<LidStandIn />} />
          </div>
        </div>

        <Split cls="al-front">{() => <Layer name="forest-front" fallback={<FrontStandIn />} />}</Split>
        <div className="al-grade" aria-hidden="true" />
        <div className="al-dark" aria-hidden="true" />
        <div className="al-vignette" aria-hidden="true" />

        <main className="al-hero" aria-hidden={!hero && ph !== 'write'}>
          <p className="al-kicker al-fade">{A.words.kicker}</p>
          <h1 className="al-names" style={css({ '--n': Math.max(5, longestLine) })} aria-label={lines.join(' ')}>
            {lines.map((l, i) => (
              <span key={i} className="al-name-line" ref={(el) => (lineEls.current[i] = el)} style={css({ '--p': ph === 'done' ? 1 : 0 })} aria-hidden="true">
                {l}
              </span>
            ))}
          </h1>
          <p className="al-date al-fade">{A.lang === 'en' ? dp.en : dp.tl}</p>
          <p className="al-venue al-fade">{venue}</p>
          {dayLine && <p className="al-dayline al-fade">{dayLine}</p>}
          {guideName && <p className="al-tag al-fade">{guideName}</p>}
        </main>

        <div className="al-ui">
          <div className="al-ask" data-show={ph === 'ask'}>
            <p>{A.words.ask}</p>
            <button type="button" className="al-btn" onClick={tabi} tabIndex={ph === 'ask' ? 0 : -1} autoFocus={ph === 'ask'}>
              {A.words.tabi}
            </button>
            {A.words.tabiNote && <small>{A.words.tabiNote}</small>}
          </div>
          <p className="al-answer" data-show={ph === 'answer'} role="status">
            {ph === 'answer' ? A.words.answer : ''}
          </p>
          <div className="al-freewrap" data-show={ph === 'jar'}>
            <button type="button" className="al-btn is-soft" onClick={() => void free()} tabIndex={ph === 'jar' ? 0 : -1}>
              {A.words.setFree}
            </button>
            <small>{A.words.setFreeHint}</small>
          </div>
        </div>

        {ph !== 'done' && ph !== 'awake' && (
          <button type="button" className="al-skip" onClick={skip}>
            {A.words.skip}
          </button>
        )}
      </div>
    </div>
  );
}
