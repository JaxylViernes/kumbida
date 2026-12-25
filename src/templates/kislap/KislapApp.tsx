/**
 * KISLAP — a working photobooth.
 *
 * The guest steps into a booth: tap (or drag) the velvet curtain, a ring light
 * switches on, 3-2-1, one soft flash, and the invitation prints out as a
 * four-frame photo strip that becomes the hero.
 *
 * Step A: the opening. It is built from real artwork layers (see docs/kislap-assets.md):
 *   interior → ring light → curtains → booth front → stickers.
 * Every name, date and label is live text. If a picture fails to load, a plain
 * CSS shape stands in for it.
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as RPointerEvent, ReactNode } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { asset } from '../../invitation/config/types';
import { greeting, guest, invitation as inv, phase as dayPhase, useFonts } from '../../invitation/kit';
import { ART, GEO, OPENING_ART } from './assets';
import { resolveKislap, type KislapConfig } from './sample';
import { sounds } from './sound';
import { applyTestData, patchConfig } from './testHook';
import './kislap.css';

const Sections = lazy(() => import('./Sections'));

/** The photobooth settings, filled in with defaults for anything left out. */
if (import.meta.env.DEV) applyTestData();
const K: KislapConfig = import.meta.env.DEV ? patchConfig(resolveKislap((inv as unknown as { kislap?: unknown }).kislap)) : resolveKislap((inv as unknown as { kislap?: unknown }).kislap);

type Phase = 'idle' | 'opening' | 'ready' | 'c3' | 'c2' | 'c1' | 'flash' | 'print' | 'drop' | 'done';

/** How long each beat lasts (ms). The whole opening is about six seconds after the tap. */
const T = { opening: 850, ready: 800, count: 650, flash: 420, print: 1300, drop: 1000 };

const css = (o: Record<string, string | number>) => o as CSSProperties;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Geometry ────────────────────────────────────────────────────────────────
// The booth is drawn on a 941 × 1672 canvas (booth-front.png). Everything that
// sits on it is placed as a fraction of that canvas, then turned into stage
// units: the stage is a fixed 1170 × 2532 box, so 1cqw = 11.7px and 1cqh = 25.32px.

const SET_W = 100; // cqw: the booth canvas fills the stage's width
const SET_H = ((1672 / 941) * 1170 * 100) / 2532; // cqh
const SET_TOP = (100 - SET_H) / 2; // cqh
const X = (f: number) => `${(f * SET_W).toFixed(3)}cqw`;
const Y = (f: number) => `${(SET_TOP + f * SET_H).toFixed(3)}cqh`;
const W = (f: number) => `${(f * SET_W).toFixed(3)}cqw`;
const H = (f: number) => `${(f * SET_H).toFixed(3)}cqh`;
const box = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: X(x), top: Y(y), width: W(w), height: H(h) });

const [HOLE_X0, HOLE_Y0, HOLE_X1] = GEO.boothOpening;
const LENS = { x: 0.5, y: 0.423 }; // where the camera lens is on booth-interior.png
const RING_D = 0.46; // ring-light diameter, as a fraction of the canvas width
const CURTAIN = { top: 0.215, bottom: 0.826 }; // where the curtain hangs, as a fraction of canvas height
const SIGN = { x: 0.125, y: 0.07, w: 0.75, h: 0.07 }; // the blank sign on the marquee
const SLOT = { x: 0.869, y: 0.573, w: 0.134 }; // the printer slot: its centre and width; paper leaves from its lower lip

// the hero strip, in stage units
const STRIP_H = 74; // cqh
const STRIP_ASPECT = ART['photo-strip-blank'].w / ART['photo-strip-blank'].h;
const STRIP_W = STRIP_H * 2532 / 1170 * STRIP_ASPECT; // cqw
const PRINT_SCALE = (SLOT.w * SET_W * 0.8) / STRIP_W;

// ── Pictures ────────────────────────────────────────────────────────────────

const url = (name: string, x2 = false) => asset(`/templates/kislap/${name}${x2 ? '@2x' : ''}.webp`);

/** Ask the browser for the opening's pictures straight away (everything else loads later). */
let preloaded = false;
function preloadOpening() {
  if (preloaded || typeof document === 'undefined') return;
  preloaded = true;
  OPENING_ART.forEach((name) => {
    const l = document.createElement('link');
    l.rel = 'preload';
    l.as = 'image';
    l.type = 'image/webp';
    l.setAttribute('imagesrcset', `${url(name)} 1x, ${url(name, true)} 2x`);
    document.head.appendChild(l);
  });
}
preloadOpening();

/**
 * One piece of artwork. If it can't load, the matching CSS shape (`.kl-fb-<name>`)
 * stands in, so the invitation still works.
 */
function Pic({ name, className = '', style, children, priority }: { name: keyof typeof ART; className?: string; style?: CSSProperties; children?: ReactNode; priority?: boolean }) {
  const [bad, setBad] = useState(false);
  const m = ART[name];
  if (bad) {
    return (
      <div className={`kl-fb kl-fb-${name} ${className}`} style={style}>
        {children}
      </div>
    );
  }
  return (
    <>
      <img
        className={`kl-pic ${className}`}
        style={style}
        src={url(name)}
        srcSet={`${url(name)} 1x, ${url(name, true)} 2x`}
        width={m.w}
        height={m.h}
        alt=""
        draggable={false}
        decoding="async"
        {...(priority ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
        onError={() => setBad(true)}
      />
      {children}
    </>
  );
}

// ── Names ───────────────────────────────────────────────────────────────────

/** What the marquee and the strip say: one name for a debut or birthday, two for a wedding. */
function names(): string {
  const a = inv.couple.one.first;
  const b = inv.couple.two.first;
  return K.occasion === 'wedding' && b ? `${a} & ${b}` : a;
}

/** A long pair of names goes on two lines ("Maria Cristina &" / "Juan Carlos"); short ones stay on one. */
const nameLines = (text: string): string[] => {
  const parts = text.split(' & ');
  return text.length > 16 && parts.length === 2 ? [`${parts[0]} &`, parts[1]] : [text];
};
const longest = (lines: string[]) => lines.reduce((a, l) => (l.length > a.length ? l : a), '');
/** Long names shrink to fit their box (the box is a container). */
const fit = (text: string, max: number, per: number) => `min(${max}cqw, ${(per / Math.max(6, text.length * 0.62)).toFixed(2)}cqw)`;

// the marquee's bulbs (measured on booth-front.png) and a soft glow that chases around them
const BULBS: [number, number][] = [
  ...[0.171, 0.282, 0.391, 0.5005, 0.61, 0.719, 0.829].map((x) => [x, 0.0502] as [number, number]),
  [0.098, 0.0688], [0.085, 0.1053], [0.098, 0.1405],
  [0.901, 0.0688], [0.914, 0.1053], [0.901, 0.1405],
  ...[0.171, 0.282, 0.391, 0.5005, 0.61, 0.719, 0.829].map((x) => [x, 0.1567] as [number, number]),
];

// ── The photo strip ─────────────────────────────────────────────────────────

function Strip({ date, flipped, onFlip }: { date: ReactNode; flipped: boolean[]; onFlip?: (i: number) => void }) {
  const w = inv.wedding;
  const nm = names();
  const [lastX0, , lastX1] = GEO.stripWindows[3];
  const fw = (lastX1 - lastX0) * STRIP_W; // width of one photo window, in cqw
  return (
    <div className="kl-strip" style={{ width: `${STRIP_W}cqw`, aspectRatio: `${ART['photo-strip-blank'].w} / ${ART['photo-strip-blank'].h}` }}>
      {GEO.stripWindows.map(([x0, y0, x1, y1], i) => (
        <div key={i} className={`kl-frame is-${i + 1}`} style={{ left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%` }}>
          {i < 3 ? (
            <button
              type="button"
              className={`kl-flip${flipped[i] ? ' is-flipped' : ''}`}
              disabled={!onFlip || !K.notes[i]}
              aria-pressed={flipped[i]}
              aria-label={K.notes[i] ? `Photo ${i + 1}: tap to ${flipped[i] ? 'see the picture' : 'read the note'}` : `Photo ${i + 1}`}
              onClick={() => onFlip?.(i)}
            >
              <span className="kl-face kl-photo" style={K.strip[i] ? css({ backgroundImage: `url("${asset(K.strip[i])}")` }) : undefined}>
                {!K.strip[i] && <b>{(inv.couple.initials[i % 2] || nm[0] || '').toString()}</b>}
              </span>
              <span className="kl-face kl-back">{K.notes[i]}</span>
            </button>
          ) : (
            <div className={`kl-invite${longest(nameLines(nm)).length > 18 ? ' is-long' : ''}`} style={{ '--fw': `${fw}cqw` } as CSSProperties}>
              <p className="kl-invite-kicker">{K.words.invited}</p>
              <p className="kl-invite-names" style={{ fontSize: longest(nameLines(nm)).length > 18 ? '3cqw' : fit(longest(nameLines(nm)), nameLines(nm).length > 1 ? 4.2 : 5.2, 33) }}>
                {nameLines(nm).map((l) => (
                  <span key={l}>
                    <span className="kl-line">{l}</span>{' '}
                  </span>
                ))}
              </p>
              <p className="kl-stamp">{date}</p>
              <p className="kl-invite-where">{w.venueShort}</p>
            </div>
          )}
        </div>
      ))}
      <Pic name="photo-strip-blank" className="kl-strip-paper" />
    </div>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────

const seenKey = () => `kislap-seen:${getInvitationMeta()?.slug ?? ''}`;

export default function KislapApp() {
  useFonts('family=Bagel+Fat+One&family=Instrument+Sans:wght@400;500;600;700&family=Gaegu:wght@400;700&family=DotGothic16');
  const reduced = useMemo(reducedMotion, []);
  // a returning guest (on a real invitation, not the demo) goes straight to the strip
  const returning = useMemo(() => {
    if (!getInvitationMeta()) return false;
    try {
      return localStorage.getItem(seenKey()) === '1';
    } catch {
      return false;
    }
  }, []);
  const [phase, setPhase] = useState<Phase>(returning ? 'done' : 'idle');
  const [sound, setSound] = useState(false);
  const [flipped, setFlipped] = useState<boolean[]>([false, false, false]);
  const soundRef = useRef(false);
  soundRef.current = sound;
  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const spring = useRef({ x: returning ? 1 : 0, v: 0, target: returning ? 1 : 0, raf: 0 });
  const drag = useRef<{ id: number; x0: number; moved: boolean } | null>(null);
  const greetText = greeting();

  const setP = useCallback((p: number) => stage.current?.style.setProperty('--p', p.toFixed(4)), []);

  /** Move the curtain to `target` with a springy overshoot (or jump there when motion is reduced). */
  const springTo = useCallback(
    (target: number, stiff = 120, damp = 10) => {
      const s = spring.current;
      s.target = target;
      if (reduced) {
        cancelAnimationFrame(s.raf);
        s.x = target;
        s.v = 0;
        return setP(target);
      }
      cancelAnimationFrame(s.raf);
      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.032, (now - last) / 1000);
        last = now;
        s.v += (-stiff * (s.x - s.target) - damp * s.v) * dt;
        s.x += s.v * dt;
        setP(s.x);
        if (Math.abs(s.v) < 0.002 && Math.abs(s.x - s.target) < 0.0015) {
          s.x = s.target;
          setP(s.x);
          return;
        }
        s.raf = requestAnimationFrame(tick);
      };
      s.raf = requestAnimationFrame(tick);
    },
    [reduced, setP],
  );

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const markSeen = () => {
    if (!getInvitationMeta()) return;
    try {
      localStorage.setItem(seenKey(), '1');
    } catch {
      /* private mode */
    }
  };

  /** The whole sequence, from the curtain opening to the strip settling. */
  const run = useCallback(() => {
    if (phase !== 'idle') return;
    if (soundRef.current) sounds.unlock();
    setPhase('opening');
    springTo(1);
    if (reduced) {
      // no countdown, flash or swing: the curtain fades and the strip appears
      later(() => setPhase('ready'), 500);
      later(() => {
        setPhase('done');
        markSeen();
      }, 1400);
      return;
    }
    let t = T.opening;
    later(() => setPhase('ready'), t);
    t += T.ready;
    (['c3', 'c2', 'c1'] as const).forEach((c, i) => {
      later(() => {
        setPhase(c);
        if (soundRef.current) sounds.beep(3 - i);
      }, t);
      t += T.count;
    });
    later(() => {
      setPhase('flash');
      if (soundRef.current) sounds.shutter();
    }, t);
    t += T.flash;
    later(() => {
      setPhase('print');
      if (soundRef.current) sounds.print();
    }, t);
    t += T.print;
    later(() => setPhase('drop'), t);
    t += T.drop;
    later(() => {
      setPhase('done');
      markSeen();
    }, t);
  }, [phase, reduced, later, springTo]);

  const skip = () => {
    clearTimers();
    cancelAnimationFrame(spring.current.raf);
    spring.current.x = 1;
    spring.current.target = 1;
    setP(1);
    setPhase('done');
    markSeen();
  };

  // curtain: tap to open, or drag it apart
  const onDown = (e: RPointerEvent) => {
    if (phase !== 'idle') return;
    drag.current = { id: e.pointerId, x0: e.clientX, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    cancelAnimationFrame(spring.current.raf);
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - d.x0);
    if (dx > 6) d.moved = true;
    if (!d.moved) return;
    const w = stage.current?.clientWidth ?? 390;
    // the curtain follows the finger, a little behind
    const p = Math.min(1.05, dx / (w * 0.3));
    spring.current.x += (p - spring.current.x) * 0.6;
    setP(spring.current.x);
  };
  const onUp = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved || spring.current.x > 0.22) run();
    else springTo(0, 150, 12);
  };

  // tilt shifts the highlights (only where a phone offers it without a permission prompt)
  useEffect(() => {
    if (reduced) return;
    const el = stage.current;
    if (!el) return;
    let raf = 0;
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--tx', Math.max(-1, Math.min(1, e.gamma! / 30)).toFixed(3));
        el.style.setProperty('--ty', Math.max(-1, Math.min(1, (e.beta! - 45) / 30)).toFixed(3));
      });
    };
    window.addEventListener('deviceorientation', tilt, { passive: true });
    return () => {
      window.removeEventListener('deviceorientation', tilt);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  useEffect(
    () => () => {
      clearTimers();
      cancelAnimationFrame(spring.current.raf);
    },
    [],
  );
  useEffect(() => {
    if (returning) setP(1);
  }, [returning, setP]);

  const w = inv.wedding;
  const date = `${w.month.slice(0, 3).toUpperCase()} ${w.day} ’${w.year.slice(2)}`;
  const intro = phase !== 'done';
  const inside = phase !== 'idle' && phase !== 'opening';
  const count = phase === 'c3' ? 3 : phase === 'c2' ? 2 : phase === 'c1' ? 1 : 0;
  const printing = phase === 'print' || phase === 'drop' || phase === 'done';
  const nm = names();
  const hello = dayPhase === 'day' ? K.words.today : (greetText ?? (guest.name ? `Hi, ${guest.name}!` : null));

  // geometry the curtains and strip need, as CSS values
  const curtainH = CURTAIN.bottom - CURTAIN.top;
  const closedW = (curtainH * (ART['curtain-closed-left'].w / ART['curtain-closed-left'].h) * 1672) / 941;
  const openW = (curtainH * (ART['curtain-open-left'].w / ART['curtain-open-left'].h) * 1672) / 941;
  const stageVars = {
    '--p': returning ? 1 : 0,
    '--hole-x': X(HOLE_X0),
    '--closed-w': W(closedW),
    '--open-w': W(openW),
    '--curtain-top': Y(CURTAIN.top),
    '--curtain-h': H(curtainH),
    '--strip-w': `${STRIP_W}cqw`,
    '--strip-h': `${STRIP_H}cqh`,
    '--print-scale': PRINT_SCALE.toFixed(4),
    '--print-hide': `${(-STRIP_H * PRINT_SCALE - 0.5).toFixed(2)}cqh`,
    // where the strip hangs from the slot and where it ends up, relative to its chute
    '--print-x': `${((SLOT.x - 0.7) * SET_W - STRIP_W / 2).toFixed(3)}cqw`,
    '--hero-x': `${(50 - 70 - STRIP_W / 2).toFixed(3)}cqw`,
    '--hero-y': `${(11 - (SET_TOP + SLOT.y * SET_H)).toFixed(3)}cqh`,
  } as CSSProperties;

  const marquee = (
    <div className={`kl-marquee-text${hello ? ' has-hello' : ''}`} style={box(SIGN.x, SIGN.y, SIGN.w, SIGN.h)}>
      <span className="kl-mq is-names" style={{ fontSize: fit(longest(nameLines(nm)), nameLines(nm).length > 1 ? 5.6 : 8.6, 66) }}>
        {nameLines(nm).map((l) => (
          <span key={l}>
            <span className="kl-line">{l}</span>{' '}
          </span>
        ))}
      </span>
      {hello && <span className="kl-mq is-hello">{hello}</span>}
    </div>
  );

  return (
    <div className={`kl-root is-${K.colorway} ph-${phase}${reduced ? ' is-reduced' : ''}`} style={{ '--room': `url(${asset('/templates/kislap/booth-room@2x.webp')})` } as CSSProperties}>
      <h1 className="sr-only">{nm}</h1>
      <div className="kl-screen">
      <div className="kl-hero-bg" aria-hidden="true" />
      <div className="kl-stage" ref={stage} style={stageVars} role="region" aria-label={`${nm} — invitation photobooth`}>
        <div className="kl-booth" aria-hidden={phase === 'done'}>
          <div className="kl-floor" style={box(0.08, 0.93, 0.84, 0.06)} aria-hidden="true" />

          {/* back → front: the inside, the ring light, the curtains, the facade, then stickers */}
          <Pic name="booth-interior" className="kl-interior" style={box(GEO.interiorBox[0], GEO.interiorBox[1], GEO.interiorBox[2] - GEO.interiorBox[0], GEO.interiorBox[3] - GEO.interiorBox[1])} />
          <div className={`kl-ring${inside ? ' is-on' : ''}`} style={{ left: X(LENS.x - RING_D / 2), top: Y(LENS.y - ((RING_D / 2) * 941) / 1672), width: W(RING_D) }}>
            <Pic name="ring-light-on" />
          </div>

          <div className={`kl-inside${inside ? ' is-on' : ''}`}>
            {(phase === 'ready' || count > 0) && (
              <p className="kl-ready" hidden={count > 0} style={{ top: Y(0.62) }}>
                {K.words.ready}
              </p>
            )}
            {count > 0 && (
              <span key={count} className={`kl-count is-${count}`} style={{ left: X(LENS.x), top: Y(LENS.y), width: W(0.4) }} aria-hidden="true">
                <Pic name={count === 2 ? 'st-burst' : 'st-bubble'} />
                <b>{count}</b>
              </span>
            )}
          </div>

          <div
            className="kl-curtains"
            style={box(HOLE_X0 - 0.06, CURTAIN.top - 0.02, HOLE_X1 - HOLE_X0 + 0.12, curtainH + 0.04)}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            role="button"
            tabIndex={phase === 'idle' ? 0 : -1}
            aria-label="Open the photobooth curtain"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                run();
              }
            }}
          />
          {(['l', 'r'] as const).map((side) => (
            <div key={side} className={`kl-curtain is-${side}`}>
              <div className="kl-sway">
                <div className="kl-closed">
                  <Pic name="curtain-closed-left" />
                </div>
                <div className="kl-open">
                  <Pic name="curtain-open-left" />
                </div>
              </div>
            </div>
          ))}

          <Pic name="booth-front" className="kl-front" style={box(0, 0, 1, 1)} priority />

          {/* the marquee: live names on the blank sign, and a soft glow chasing round its bulbs */}
          {marquee}
          <div className="kl-bulbs" aria-hidden="true">
            {BULBS.map(([x, y], i) => (
              <i key={i} style={{ left: X(x), top: Y(y), animationDelay: `${(i % 3) * 0.53}s` }} />
            ))}
          </div>

          <div className={`kl-sticker${phase === 'idle' ? ' is-on' : ''}`} style={{ left: X(0.56), top: Y(0.665), width: W(0.36) }} aria-hidden="true">
            <Pic name="st-bubble" />
            <b>{K.words.pasok}</b>
          </div>
        </div>

        {/* the strip: clipped to the printer's slot until it is pulled free */}
        <div className={`kl-chute${phase === 'drop' || phase === 'done' ? ' is-free' : ''}`} style={{ left: X(0.7), top: Y(SLOT.y), width: W(0.3), height: H(0.4) }}>
          <div className={`kl-strip-pose${printing ? ` is-${phase}` : ''}`}>
            <div className="kl-swing">
              <Strip date={date} flipped={flipped} onFlip={phase === 'done' ? (i) => setFlipped((f) => f.map((v, j) => (j === i ? !v : v))) : undefined} />
            </div>
          </div>
        </div>

        <p className={`kl-cue${phase === 'done' ? ' is-on' : ''}`}>{K.words.cue} ↓</p>
      </div>
      </div>
      {phase === 'done' && (
        <Suspense fallback={null}>
          <Sections K={K} />
        </Suspense>
      )}
      <div className={`kl-flash${phase === 'flash' ? ' is-on' : ''}`} aria-hidden="true" />

      {intro && (
        <button type="button" className="kl-skip" onClick={skip}>
          {K.words.skip}
        </button>
      )}
      {intro && (
        <button
          type="button"
          className="kl-sound"
          aria-pressed={sound}
          aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => {
            setSound((s) => {
              if (!s) {
                sounds.unlock();
                sounds.beep(1);
              }
              return !s;
            });
          }}
        >
          {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      )}
    </div>
  );
}
