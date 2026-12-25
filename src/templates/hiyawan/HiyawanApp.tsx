/**
 * HIYAWAN — the celebration as a sold-out concert, the celebrant as the headliner.
 *
 * The opening: a foil ticket on black -> tear it -> blackout -> one slow heartbeat -> the crowd's light sticks
 * switch on, back to front -> two stage beams -> the LED wall spells the name -> confetti -> the hero.
 * Then the page scrolls on through the sections (lazy-loaded: see Sections.tsx).
 *
 * Every name, date and label is live text. Each layer of artwork has a drawn stand-in if its picture fails.
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as RKeyEvent, PointerEvent as RPointerEvent, ReactNode } from 'react';
import { ChevronDown, Volume2, VolumeX } from 'lucide-react';
import { useCountdown, useFonts, two } from '../../invitation/kit';
import { ART, OPENING_ART, TICKET, artSet, artUrl, type ArtName } from './assets';
import { H, admitText, dateParts, dayPhase, guest, headliner, inv, fullName, longest, slug, stickColor, up, wrap } from './config';
import { Crowd, GEO_ARENA } from './Crowd';
import { sounds } from './sound';
import { applyTestData } from './testHook';
import './hiyawan.css';

const Sections = lazy(() => import('./Sections'));

if (import.meta.env.DEV) applyTestData();

type Ph = 'ticket' | 'tear' | 'dark' | 'beat' | 'wave' | 'wall' | 'done';
const ORDER: Ph[] = ['ticket', 'tear', 'dark', 'beat', 'wave', 'wall', 'done'];
const reached = (now: Ph, at: Ph) => ORDER.indexOf(now) >= ORDER.indexOf(at);

/** When each beat starts, in ms after the tear. About seven seconds in all. */
const AT = { dark: 650, beat: 1150, wave: 2350, wall: 4300, rain: 6000, done: 6300 };

const css = (o: Record<string, string | number>) => o as CSSProperties;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FONTS = 'family=Anton&family=Familjen+Grotesk:wght@400;500;700&family=Martian+Mono:wght@400;600&family=Permanent+Marker';

// ── Pictures ────────────────────────────────────────────────────────────────

/** Ask the browser for the opening's pictures straight away (everything else loads later). */
let preloaded = false;
function preloadOpening() {
  if (preloaded || typeof document === 'undefined') return;
  preloaded = true;
  OPENING_ART.filter((n) => n !== 'light-stick').forEach((name) => {
    const l = document.createElement('link');
    l.rel = 'preload';
    l.as = 'image';
    l.type = 'image/webp';
    l.setAttribute('imagesrcset', artSet(name));
    document.head.appendChild(l);
  });
}
preloadOpening();

/** One piece of artwork. If it can't load, `fallback` (a drawn stand-in) is shown instead. */
function Pic({ name, className = '', fallback = null, ...rest }: { name: ArtName; className?: string; fallback?: ReactNode } & Record<string, unknown>) {
  const [bad, setBad] = useState(false);
  if (bad) return <>{fallback}</>;
  const m = ART[name];
  return <img className={className} src={artUrl(name)} srcSet={artSet(name)} width={m.w} height={m.h} alt="" draggable={false} decoding="async" onError={() => setBad(true)} {...rest} />;
}

// ── Opening-seen memory ─────────────────────────────────────────────────────

const seenKey = `hiyawan:seen:${slug()}`;
const hasSeen = () => {
  try {
    return localStorage.getItem(seenKey) === '1' && !new URLSearchParams(location.search).has('fresh');
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    localStorage.setItem(seenKey, '1');
  } catch {
    /* private mode: it just plays every time */
  }
};

// ── The tear ────────────────────────────────────────────────────────────────

const TEETH = 26;
const RAG = Array.from({ length: TEETH + 1 }, (_, i) => {
  const r = Math.sin(i * 12.9898) * 43758.5453;
  return (r - Math.floor(r) - 0.5) * 2 * 5.5; // -5.5 … 5.5 px
});

/** Writes the tear into the ticket: how far it has come (0–1), and the ragged edges that go with it. */
function setTear(ticket: HTMLElement, p: number) {
  const amp = Math.min(1, p * 9);
  ticket.style.setProperty('--tp', p.toFixed(3));
  const main = ticket.querySelector<HTMLElement>('.hy-t-main');
  const stub = ticket.querySelector<HTMLElement>('.hy-t-stub');
  if (!main || !stub) return;
  const xs = (i: number) => `${((i / TEETH) * 100).toFixed(2)}%`;
  let m = 'polygon(0 0,100% 0';
  let s = 'polygon(';
  for (let i = TEETH; i >= 0; i--) m += `,${xs(i)} calc(100% - var(--ex) + ${(amp * RAG[i]).toFixed(2)}px)`;
  for (let i = 0; i <= TEETH; i++) s += `${i ? ',' : ''}${xs(i)} calc(var(--ex) + ${(amp * RAG[i]).toFixed(2)}px)`;
  main.style.clipPath = m + ')';
  stub.style.clipPath = s + ',100% 100%,0 100%)';
}

// ── The opening ─────────────────────────────────────────────────────────────

export default function HiyawanApp() {
  useFonts(FONTS);
  const returning = useMemo(hasSeen, []);
  const still = useMemo(reducedMotion, []);
  const [ph, setPh] = useState<Ph>(returning ? 'done' : 'ticket');
  const [sound, setSound] = useState(false);
  const [cheer, setCheer] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ticketRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const crowd = useRef<Crowd | null>(null);
  const timers = useRef<number[]>([]);
  const dragging = useRef<{ x0: number; p: number; moved: boolean } | null>(null);
  const tearing = useRef(false);
  const holding = useRef(0);

  const name = useMemo(headliner, []);
  const tourLines = useMemo(() => wrap(up(H.tourName), 12, 3), []);
  const dp = useMemo(dateParts, []);
  const admit = admitText();
  const venue = inv.wedding.venueShort;
  const city = inv.wedding.cityShort;
  const tourK = Math.min(0.28, 0.84 / (longest(tourLines) * 0.46));
  const nameK = Math.min(0.5, 0.86 / (longest(name) * 0.5));
  const cd = useCountdown(inv.wedding.iso, ph === 'done');
  const dayLine = dayPhase === 'day' ? (dp.evening ? H.words.tonight : H.words.today) : '';

  const after = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  // draw the whole ticket's edges before anyone touches it
  useEffect(() => {
    if (ticketRef.current) setTear(ticketRef.current, 0);
  }, []);

  // the crowd's canvas: sized to the stage, running only on screen
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const cs = getComputedStyle(rootRef.current!);
    const col = (v: string) => cs.getPropertyValue(v).trim();
    const lite = document.documentElement.classList.contains('lite');
    const c = new Crowd(canvas, { pri: col('--hy-pri'), acc: col('--hy-acc'), beam: col('--hy-beam'), paper: col('--hy-paper') }, lite, still, GEO_ARENA);
    crowd.current = c;
    const fit = () => c.resize(stage.clientWidth, stage.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    if (returning) c.lightAll(900);
    // the light-stick picture becomes the crowd's sprite as soon as it arrives
    const img = new Image();
    img.onload = () => c.setStickImage(img);
    img.src = artUrl('light-stick', window.devicePixelRatio > 1.5);
    const tint = (hex: string | null) => c.setTint(hex);
    if (stickColor.get()) c.setTint(stickColor.get());
    const off = stickColor.subscribe(tint);
    return () => {
      off();
      ro.disconnect();
      c.destroy();
      crowd.current = null;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a foil that shifts with the pointer, and with the phone where that needs no permission prompt
  useEffect(() => {
    if (ph !== 'ticket' || still) return;
    const t = ticketRef.current;
    if (!t) return;
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      target.x = Math.max(-1, Math.min(1, e.gamma / 28));
      target.y = Math.max(-1, Math.min(1, (e.beta - 50) / 28));
    };
    window.addEventListener('pointermove', onMove);
    const DO = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: unknown } }).DeviceOrientationEvent;
    const tiltOk = !!DO && typeof DO.requestPermission !== 'function';
    if (tiltOk) window.addEventListener('deviceorientation', onTilt);
    let raf = 0;
    const loop = () => {
      cur.x += (target.x - cur.x) * 0.08;
      cur.y += (target.y - cur.y) * 0.08;
      t.style.setProperty('--fx', cur.x.toFixed(3));
      t.style.setProperty('--fy', cur.y.toFixed(3));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('deviceorientation', onTilt);
    };
  }, [ph, still]);

  /** Everything after the tear. */
  const play = useCallback(() => {
    markSeen();
    sounds.rip();
    setPh('tear');
    if (still) {
      after(450, () => {
        crowd.current?.lightAll(900);
        setPh('done');
      });
      return;
    }
    after(AT.dark, () => setPh('dark'));
    after(AT.beat, () => {
      sounds.heartbeat();
      setPh('beat');
    });
    after(AT.wave, () => {
      crowd.current?.wave(2000);
      setPh('wave');
    });
    after(AT.wall, () => setPh('wall'));
    after(AT.rain, () => crowd.current?.rain());
    after(AT.done, () => setPh('done'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  /** Tear the rest of the way by itself (a tap, or Enter on the button). */
  const autoTear = useCallback(
    (from = 0) => {
      const t = ticketRef.current;
      if (!t || tearing.current) return;
      tearing.current = true;
      sounds.rip(0.5);
      if (still) {
        setTear(t, 1);
        t.classList.add('is-torn');
        play();
        return;
      }
      const t0 = performance.now();
      const run = (now: number) => {
        const k = Math.min(1, (now - t0) / 520);
        setTear(t, from + (1 - from) * (k * k * (3 - 2 * k)));
        if (k < 1) requestAnimationFrame(run);
        else {
          t.classList.add('is-torn');
          play();
        }
      };
      requestAnimationFrame(run);
    },
    [play, still],
  );

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (tearing.current || ph !== 'ticket') return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging.current = { x0: e.clientX, p: 0, moved: false };
  };
  const onDrag = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragging.current;
    const t = ticketRef.current;
    if (!d || !t) return;
    const w = t.getBoundingClientRect().width;
    const p = Math.max(0, Math.min(1, (e.clientX - d.x0) / (w * 0.7)));
    if (p > 0.02 && !d.moved) {
      d.moved = true;
      sounds.rip(0.25);
    }
    d.p = p;
    setTear(t, p);
    if (p >= 0.97) {
      dragging.current = null;
      autoTear(p);
    }
  };
  const onUp = () => {
    const d = dragging.current;
    const t = ticketRef.current;
    dragging.current = null;
    if (!d || !t || tearing.current) return;
    if (!d.moved) return autoTear(0); // a tap works too
    if (d.p > 0.55) return autoTear(d.p);
    // let go too early: it springs back
    const t0 = performance.now();
    const from = d.p;
    const back = (now: number) => {
      const k = Math.min(1, (now - t0) / 260);
      setTear(t, from * (1 - k));
      if (k < 1) requestAnimationFrame(back);
    };
    requestAnimationFrame(back);
  };

  const skip = () => {
    clearTimers();
    markSeen();
    tearing.current = true;
    ticketRef.current?.classList.add('is-torn');
    crowd.current?.lightAll(500);
    setPh('done');
  };

  const toggleSound = () => {
    const v = !sound;
    sounds.set(v);
    setSound(v);
  };

  // hold the name: the crowd gets louder, more lights rise (and falls quiet again when you let go)
  const holdStart = () => {
    if (ph !== 'done') return;
    cancelAnimationFrame(holding.current);
    const t0 = performance.now();
    const from = cheer;
    const rise = (now: number) => {
      const v = Math.min(1, from + (now - t0) / 2600);
      setCheer(v);
      crowd.current?.setCheer(v);
      if (v < 1) holding.current = requestAnimationFrame(rise);
    };
    holding.current = requestAnimationFrame(rise);
  };
  const holdEnd = () => {
    cancelAnimationFrame(holding.current);
    let v = cheer;
    const fall = () => {
      v = Math.max(0, v - 0.012);
      setCheer(v);
      crowd.current?.setCheer(v);
      if (v > 0) holding.current = requestAnimationFrame(fall);
    };
    holding.current = requestAnimationFrame(fall);
  };
  const holdKey = (e: RKeyEvent) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      holdStart();
    }
  };
  const holdKeyUp = (e: RKeyEvent) => {
    if (e.key === ' ' || e.key === 'Enter') holdEnd();
  };

  const heroOn = ph === 'done';
  const toNext = () => rootRef.current?.scrollTo({ top: stageRef.current?.clientHeight ?? 0, behavior: reducedMotion() ? 'auto' : 'smooth' });

  return (
    <div ref={rootRef} className={`hy-root ${heroOn ? 'is-scroll' : ''}`} data-ph={ph} data-cw={H.colorway} data-still={still ? '' : undefined} lang={H.lang === 'en' ? 'en' : 'fil'}>
      <div ref={stageRef} className="hy-stage" style={css({ '--ratio': ART['led-wall'].w / ART['led-wall'].h, '--rr': ART['stage-truss'].w / ART['stage-truss'].h })}>
        <h1 className="sr-only">
          {fullName()}: {H.tourName}
        </h1>

        {/* ── the arena ── */}
        <div className="hy-arena" aria-hidden="true">
          <Pic name="arena-dark" className="hy-arena-img" fallback={<div className="hy-arena-fb" />} />
          <i className="hy-arena-tint" />
        </div>

        {/* ── the LED wall ── */}
        <div className={`hy-wall ${reached(ph, 'wall') ? 'is-on' : ''} ${heroOn ? 'is-hero' : ''}`}>
          <Pic name="led-wall" className="hy-wall-img" fallback={<div className="hy-wall-face" />} />
          <div className="hy-wall-in">
            <p className="hy-w-top">{H.tourName}</p>
            <div
              className={`hy-w-name ${cheer > 0.02 ? 'is-cheering' : ''}`}
              role="button"
              tabIndex={heroOn ? 0 : -1}
              aria-label={`${fullName()}. ${H.words.holdHint}`}
              style={css({ '--k': nameK, '--n': name.length })}
              onPointerDown={holdStart}
              onPointerUp={holdEnd}
              onPointerCancel={holdEnd}
              onPointerLeave={holdEnd}
              onKeyDown={holdKey}
              onKeyUp={holdKeyUp}
            >
              {name.map((line, li) => (
                <span className="hy-line" key={li} aria-hidden="true">
                  {line.split('').map((ch, i) => (
                    <span key={i} className="hy-ch" style={css({ '--i': name.slice(0, li).join('').length + i })}>
                      {ch === ' ' ? '\u00a0' : ch}
                    </span>
                  ))}
                </span>
              ))}
            </div>
            <div className="hy-w-foot">
              {dayLine ? <p className="hy-w-today">{dayLine}</p> : <p className="hy-w-date">{dp.short}</p>}
              <p className="hy-w-venue">
                {venue} · {city}
              </p>
            </div>
          </div>
          <p className={`hy-hold ${cheer > 0.02 ? 'is-off' : ''}`}>{H.words.holdHint}</p>
          <div className={`hy-meter ${cheer > 0.02 ? 'is-on' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(cheer * 100)} aria-label={H.words.cheer}>
            <i style={css({ '--v': cheer })} />
            <b>{H.words.cheer}</b>
          </div>
        </div>

        {/* ── the rig: truss, and the two beams that start at its moving heads ── */}
        <div className="hy-rig" aria-hidden="true">
          <Pic name="stage-truss" className="hy-truss-img" fallback={<div className="hy-truss" />} />
          <div className={`hy-beams ${reached(ph, 'wall') && !still ? 'is-on' : ''}`}>
            <i className="hy-beam is-a" />
            <i className="hy-beam is-b" />
          </div>
        </div>

        {/* ── the countdown under the wall ── */}
        <div className={`hy-doors ${heroOn ? 'is-on' : ''}`}>
          <p className="hy-doors-l">{H.words.doors}</p>
          <ol className="hy-doors-n" aria-label={`${cd.days} ${H.words.units[0]}`}>
            {[cd.days, cd.hours, cd.minutes, cd.seconds].map((n, i) => (
              <li key={i}>
                <b>{two(n)}</b>
                <small>{H.words.units[i]}</small>
              </li>
            ))}
          </ol>
        </div>

        {/* ── the crowd ── */}
        <canvas ref={canvasRef} className="hy-crowd" aria-hidden="true" />
        <Pic name="crowd-front" className="hy-front" aria-hidden="true" />

        {/* ── blackout: the arena is dark until the heartbeat ── */}
        <div className="hy-cover" aria-hidden="true" />

        {/* ── the ticket ── */}
        {ph !== 'done' && !reached(ph, 'beat') && (
          <div className="hy-ticketwrap" data-ph={ph}>
            <div
              ref={ticketRef}
              className="hy-ticket"
              style={css({ '--th': TICKET.h / TICKET.w, '--pf': (TICKET.h / TICKET.w) * TICKET.perf, '--exu': TICKET.overlap * 100, '--band': (TICKET.h / TICKET.w) * TICKET.band })}
              onPointerMove={onDrag}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              <div className="hy-float">
                <div className="hy-tilt">
                  <div className="hy-t-main" style={{ WebkitMaskImage: `url(${artUrl('ticket-main')})`, maskImage: `url(${artUrl('ticket-main')})` }}>
                    <Pic name="ticket-main" className="hy-t-img" fallback={<i className="hy-t-fb" />} />
                    <div className="hy-foil" aria-hidden="true" />
                    <div className="hy-t-in">
                      <div className="hy-t-row">
                        <span>HIYAWAN LIVE</span>
                        <span>Nº 000018</span>
                      </div>
                      <span className="hy-t-pill">{H.words.headliner}</span>
                      <p className="hy-t-name" style={css({ '--k': Math.min(0.3, nameK * 0.64) })}>
                        {name.join(' ')}
                      </p>
                      <p className="hy-t-tour" style={css({ '--k': tourK })}>
                        {tourLines.map((l, i) => (
                          <span key={i}>{l}</span>
                        ))}
                      </p>
                      <dl className="hy-t-data">
                        <div>
                          <dt>DATE</dt>
                          <dd>{dp.short}</dd>
                        </div>
                        <div>
                          <dt>DOORS</dt>
                          <dd>{dp.time}</dd>
                        </div>
                        <div className="is-wide">
                          <dt>VENUE</dt>
                          <dd>
                            {venue}, {city}
                          </dd>
                        </div>
                      </dl>
                      {guest.name && (
                        <p className="hy-t-vip">
                          <b>{H.words.vip}</b> {guest.name}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="hy-t-stub" onPointerDown={onDown} style={{ WebkitMaskImage: `url(${artUrl('ticket-stub')})`, maskImage: `url(${artUrl('ticket-stub')})` }}>
                    <Pic name="ticket-stub" className="hy-t-img" fallback={<i className="hy-t-fb" />} />
                    <div className="hy-foil" aria-hidden="true" />
                    <div className="hy-t-sin">
                      <i className="hy-barcode" aria-hidden="true" />
                      <div className="hy-t-admit">
                        <b>{admit}</b>
                        <span>ROW A · SEAT 18</span>
                      </div>
                    </div>
                  </div>
                  <i className="hy-perf" aria-hidden="true" />
                </div>
              </div>
            </div>
            <button type="button" className="hy-tear" onClick={() => autoTear(0)} disabled={ph !== 'ticket'}>
              <span className="hy-tear-arrow" aria-hidden="true">
                →
              </span>
              {H.words.tear}
            </button>
            <p className="hy-hint">{H.words.tearHint}</p>
          </div>
        )}

        {/* ── controls ── */}
        <button type="button" className="hy-btn hy-sound" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? H.words.soundOff : H.words.soundOn}>
          {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        {ph !== 'done' && (
          <button type="button" className="hy-btn hy-skip" onClick={skip}>
            {H.words.skip}
          </button>
        )}
        {heroOn && (
          <button type="button" className="hy-scroll" onClick={toNext}>
            <span>{H.words.scroll}</span>
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {heroOn && (
        <Suspense fallback={null}>
          <Sections crowdFor={() => crowd.current} />
        </Suspense>
      )}
    </div>
  );
}
