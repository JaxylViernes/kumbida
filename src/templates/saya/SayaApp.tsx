/**
 * SAYA: a debut invitation that is one enormous gown made of flowers.
 *
 * The opening: a closed peony bud tied with a cherry ribbon -> pull the ribbon -> hold to bloom ->
 * the debutante stands inside, the camera pulls back and the petals are her skirt -> the ribbon writes her name.
 * After that the page is the train of the gown (see Sections.tsx).
 *
 * Every picture is a swappable layer with a drawn stand-in (art.tsx), so the opening always works.
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as RPointerEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import { useFonts } from '../../invitation/kit';
import { BudClosed, GardenBack, GownSkirt, Mannequin, PetalBack, PetalFront, PetalSide, Pic, RibbonBow } from './art';
import { S, celebrant, dateParts, dayPhase, fmt, guest, inv, slug, up } from './config';
import './saya.css';

const Sections = lazy(() => import('./Sections'));

type Ph = 'bud' | 'pulled' | 'bloom' | 'reveal' | 'write' | 'done';
const FONTS = 'family=Bodoni+Moda:ital,opsz,wght@0,6..96,500;1,6..96,500&family=Mea+Culpa&family=Hanken+Grotesk:wght@400;500;700';
const css = (o: Record<string, string | number>) => o as CSSProperties;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const smooth = (v: number, a: number, b: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * The host's own picture of the debutante, never altered: only placed. Full-body and waist-up cutouts are pinned so
 * that her waist lands on the skirt (the host sets where the waist is, and the scale); an ordinary portrait sits
 * inside the open flower in a soft oval.
 */
function Cutout() {
  const w = Math.min(0.95, Math.max(0.2, S.waist || 0.55));
  const k = Math.min(1.6, Math.max(0.6, S.scale || 1));
  if (S.cutoutKind === 'portrait') {
    return <img className="sy-cut is-portrait" src={S.cutout} alt={celebrant()} draggable={false} decoding="async" style={{ width: `${70 * k}%` }} />;
  }
  const style: CSSProperties = { height: `${(100 * k) / w}%`, bottom: `${(1 - w) * -100 * (k / w)}%` };
  return <img className={`sy-cut is-${S.cutoutKind === 'waist' ? 'waist' : 'full'}`} src={S.cutout} alt={celebrant()} draggable={false} decoding="async" style={style} />;
}

export default function SayaApp() {
  useFonts(FONTS);
  const W = S.words;
  const key = `saya:seen:${slug()}`;
  const fresh = new URLSearchParams(location.search).has('fresh');
  const still = useMemo(reduced, []);
  const [ph, setPh] = useState<Ph>(() => {
    if (fresh) return 'bud';
    if (dayPhase === 'day') return 'done';
    try {
      return localStorage.getItem(key) ? 'done' : 'bud';
    } catch {
      return 'bud';
    }
  });
  const phRef = useRef(ph);
  const go = useCallback((p: Ph) => {
    phRef.current = p;
    setPh(p);
  }, []);
  const name = celebrant();
  // a long name takes two lines so it stays big enough to read
  const nameLines = useMemo(() => {
    const w = name.split(/\s+/).filter(Boolean);
    if (name.length <= 13 || w.length < 2) return [name];
    let best = 1;
    let gap = 99;
    for (let i = 1; i < w.length; i++) {
      const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
      if (d < gap) (gap = d), (best = i);
    }
    return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
  }, [name]);
  const longest = Math.max(5, ...nameLines.map((l) => l.length));
  const dp = useMemo(dateParts, []);

  const rootEl = useRef<HTMLDivElement>(null);
  const camEl = useRef<HTMLDivElement>(null);
  const el = useRef<Record<string, HTMLElement | SVGElement | null>>({});
  const reg = (k: string) => (n: HTMLElement | SVGElement | null) => void (el.current[k] = n);
  const b = useRef(0); // how far the flower has opened, 0..1
  const holding = useRef(false);
  const run = useRef(0);
  const [ready, setReady] = useState(false); // the ribbon has finished sliding away
  const [pull, setPull] = useState(0);

  /** Put every layer where `b` (bloom) and `r` (reveal) say it should be. */
  const paint = useCallback((bb: number, r: number) => {
    const e = ease(bb);
    const set = (k: string, s: number, rot: number, o: number, y = 0) => {
      const n = el.current[k];
      if (n) {
        n.style.transform = `translate3d(0,${y}%,0) scale(${s}) rotate(${rot}deg)`;
        n.style.opacity = String(o);
      }
    };
    const fade = smooth(r, 0.05, 0.7);
    set('bud', 1 + 0.18 * bb, 0, 1 - smooth(bb, 0.03, 0.22));
    set('pBack', 0.7 + 0.62 * e, -9 * bb, (1 - fade) * smooth(bb, 0.02, 0.2));
    set('pSide', 0.58 + 0.95 * e, 13 * bb, (1 - smooth(r, 0, 0.55)) * smooth(bb, 0.12, 0.34));
    set('pFront', 0.46 + 2.1 * e, -17 * bb, (1 - smooth(bb, 0.62, 0.97)) * smooth(bb, 0.2, 0.42));
    set('deb', 0.5 + 0.4 * smooth(bb, 0.35, 1) + 0.1 * smooth(r, 0, 1), 0, smooth(bb, 0.42, 0.8), 8 * (1 - smooth(r, 0, 1)));
    set('skirt', 0.55 + 0.45 * smooth(r, 0, 1), 0, smooth(r, 0.12, 0.9), -6 * (1 - r));
    const sheen = el.current.sheen;
    if (sheen) sheen.style.opacity = String(Math.sin(Math.PI * bb) * 0.7);
    if (camEl.current) camEl.current.style.setProperty('--cam', String(1.25 - 0.25 * ease(r)));
  }, []);

  useEffect(() => {
    paint(phRef.current === 'done' ? 1 : 0, phRef.current === 'done' ? 1 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (ph === 'done') void import('./Sections');
  }, [ph]);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(key, '1');
    } catch {
      /* private mode */
    }
    go('done');
  }, [go, key]);

  const tween = useCallback((ms: number, fn: (k: number) => void, token: number) => {
    return new Promise<boolean>((res) => {
      const t0 = performance.now();
      const step = (now: number) => {
        if (run.current !== token) return res(false);
        const k = Math.min(1, (now - t0) / ms);
        fn(k);
        if (k < 1) requestAnimationFrame(step);
        else res(true);
      };
      requestAnimationFrame(step);
    });
  }, []);

  /** After the flower is fully open: the camera pulls back, the skirt pours, the ribbon writes the name. */
  const reveal = useCallback(async () => {
    const token = ++run.current;
    go('reveal');
    if (!(await tween(2600, (k) => paint(1, k), token))) return;
    go('write');
    const nm = el.current.name;
    const rb = el.current.write;
    if (!(await tween(2800, (k) => {
      const p = ease(k);
      nm?.style.setProperty('--p', p.toFixed(3));
      rb?.style.setProperty('--p', clamp(p * 1.15).toFixed(3));
    }, token))) return;
    await wait(700);
    if (run.current === token) finish();
  }, [finish, go, paint, tween]);

  const skip = useCallback(() => {
    run.current++;
    holding.current = false;
    b.current = 1;
    paint(1, 1);
    el.current.name?.style.setProperty('--p', '1');
    el.current.write?.style.setProperty('--p', '1');
    finish();
  }, [finish, paint]);

  // the bloom: it opens while held, closes a little when let go
  useEffect(() => {
    if (ph !== 'pulled' && ph !== 'bloom') return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!ready || phRef.current === 'reveal') return;
      if (holding.current) b.current = Math.min(1, b.current + dt / 2.4);
      else if (b.current > 0 && !completing.current) b.current = Math.max(0, b.current - dt / 5);
      if (b.current > 0.01 && phRef.current === 'pulled') go('bloom');
      paint(b.current, 0);
      if (b.current >= 1) {
        cancelAnimationFrame(raf);
        void reveal();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ph, ready]);

  const completing = useRef(false);
  /** One tap finishes the bloom. */
  const complete = useCallback(async () => {
    if (completing.current || !ready) return;
    completing.current = true;
    const token = ++run.current;
    const from = b.current;
    go('bloom');
    if (await tween(1700 * (1 - from) + 300, (k) => {
      b.current = from + (1 - from) * ease(k);
      paint(b.current, 0);
    }, token)) void reveal();
    completing.current = false;
  }, [go, paint, ready, reveal, tween]);

  // pulling the ribbon: drag it (any direction) or just tap
  const dragRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const untie = useCallback(() => {
    if (phRef.current !== 'bud') return;
    go('pulled');
    setPull(1);
    window.setTimeout(() => setReady(true), still ? 100 : 2300);
  }, [go, still]);
  const bowDown = (e: RPointerEvent<HTMLButtonElement>) => {
    dragRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const bowMove = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    setPull(clamp(dist / 90));
    if (dist > 90) {
      dragRef.current = null;
      untie();
    }
  };
  const bowUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    if (phRef.current === 'bud') {
      // let go before it came loose: the slack settles back (a tap unties it)
      if (pull < 0.12) untie();
      else setPull(0);
    }
  };

  // holding the flower
  const holdAt = useRef(0);
  const holdDown = () => {
    if (!ready) return;
    holding.current = true;
    holdAt.current = performance.now();
  };
  const holdUp = () => {
    if (!holding.current) return;
    holding.current = false;
    if (performance.now() - holdAt.current < 260 && b.current < 0.2) void complete();
  };

  // once the gown is done the page scrolls: the gown rides up with it, the sky moves from pink morning to a blue evening
  useEffect(() => {
    if (ph !== 'done') return;
    const root = rootEl.current!;
    root.classList.add('is-scroll');
    const STOPS = [
      ['#ffd0dc', '#fbe9ec'],
      ['#fff4e2', '#ffffff'],
      ['#ffd8a0', '#fff0d8'],
      ['#22305e', '#3b4c86'],
    ].map((s) => s.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))));
    const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = root.scrollTop;
        const max = Math.max(1, root.scrollHeight - root.clientHeight);
        const pr = clamp(y / max);
        const t = pr * 3;
        const i = Math.min(2, Math.floor(t));
        const k = t - i;
        root.style.setProperty('--prog', pr.toFixed(3));
        root.style.setProperty('--away', clamp(y / (window.innerHeight * 0.7)).toFixed(2));
        root.style.setProperty('--skyA', mix(STOPS[i][0], STOPS[i + 1][0], k));
        root.style.setProperty('--skyB', mix(STOPS[i][1], STOPS[i + 1][1], k));
        if (camEl.current) camEl.current.style.translate = `0 ${-y}px`;
      });
    };
    on();
    root.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      root.classList.remove('is-scroll');
    };
  }, [ph]);

  const dayLine = dayPhase === 'day' ? (dp.evening ? W.nightLine : W.dayLine) : '';
  const dateText = S.lang === 'en' ? dp.en : dp.tl;
  const venue = [inv.wedding.venueShort, inv.wedding.cityShort].filter(Boolean).join(' · ');
  const first = guest.name ? fmt(W.madeFor, { name: guest.name }) : '';
  const hero = ph === 'write' || ph === 'done';

  // the bud wears the ribbon until it comes loose; reduced motion gets a single button and a cross-fade
  const openStill = () => {
    paint(1, 1);
    el.current.name?.style.setProperty('--p', '1');
    el.current.write?.style.setProperty('--p', '1');
    finish();
  };

  return (
    <div className="sy-root" ref={rootEl} data-ph={ph} data-cw={S.colorway} data-still={still ? 1 : 0} lang={S.lang === 'en' ? 'en' : 'fil'} style={css({ '--pull': pull })}>
      <div className="sy-stage">
        <div className="sy-back" aria-hidden="true">
          <Pic name="garden-back" className="sy-img is-cover" fallback={<GardenBack />} />
        </div>
        <div className="sy-sky" aria-hidden="true" />

        <div className="sy-cam" ref={camEl}>
          <div className="sy-rig">
            <div className="sy-layer z-skirt" ref={reg('skirt')} aria-hidden="true">
              <Pic name="gown-skirt" className="sy-img" fallback={<GownSkirt />} />
            </div>

            {/* the ribbon that writes her name: in front of the skirt, behind her shoulders */}
            <svg className="sy-write" ref={reg('write')} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
              <path pathLength={100} d="M118 36 C96 22 78 40 60 41 C40 42 18 42 14 58 C10 74 40 74 58 71 C76 68 88 78 70 88" />
            </svg>
            <h1 className="sy-name" ref={reg('name')} aria-label={name} style={css({ '--n': longest, '--p': ph === 'done' ? 1 : 0 })}>
              {nameLines.map((l, i) => (
                <span key={i} aria-hidden="true">
                  {l}
                </span>
              ))}
            </h1>

            <div className="sy-layer z-deb" ref={reg('deb')} aria-hidden="true">
              {S.cutout ? <Cutout /> : <Pic name="debutante" className="sy-img is-deb" fallback={<Mannequin />} />}
            </div>
            <div className="sy-waist" aria-hidden="true" />

            <div className="sy-layer z-pback" ref={reg('pBack')} aria-hidden="true">
              <Pic name="petal-back" className="sy-img" fallback={<PetalBack />} />
            </div>
            <div className="sy-layer z-pside" ref={reg('pSide')} aria-hidden="true">
              <Pic name="petal-side" className="sy-img" fallback={<PetalSide />} />
            </div>
            <div className="sy-layer z-bud" ref={reg('bud')} aria-hidden="true">
              <Pic name="bud-closed" className="sy-img" fallback={<BudClosed />} />
            </div>
            <div className="sy-layer z-pfront" ref={reg('pFront')} aria-hidden="true">
              <Pic name="petal-front" className="sy-img" fallback={<PetalFront />} />
            </div>
            <div className="sy-sheen" ref={reg('sheen')} aria-hidden="true" />

            <div className="sy-ribbon" aria-hidden="true">
              <Pic name="ribbon-bow" className="sy-img" fallback={<RibbonBow />} />
            </div>
          </div>
        </div>

        {/* the ribbon that waits at the edge of the screen, for later */}
        <svg className="sy-rest" viewBox="0 0 24 800" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path pathLength={100} d="M12 -10 C28 120 -6 220 12 330 C28 440 -4 560 12 680 C20 740 12 790 12 810" />
        </svg>

        {/* the page-level controls of the opening */}
        <div className="sy-ui">
          <p className="sy-secret" data-show={ph === 'bud'}>
            {W.secret}
          </p>
          {!still && (
            <button type="button" className="sy-bowhit" data-show={ph === 'bud'} onPointerDown={bowDown} onPointerMove={bowMove} onPointerUp={bowUp} onPointerCancel={bowUp} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && untie()} aria-label={W.pullAria} tabIndex={ph === 'bud' ? 0 : -1}>
              <span>{W.pullHint}</span>
            </button>
          )}
          {!still && (
            <button
              type="button"
              className="sy-holdzone"
              data-show={ready && (ph === 'pulled' || ph === 'bloom')}
              onPointerDown={holdDown}
              onPointerUp={holdUp}
              onPointerLeave={holdUp}
              onPointerCancel={holdUp}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), void complete())}
              aria-label={`${W.hold}. ${W.holdHint}`}
              tabIndex={ready && ph !== 'reveal' ? 0 : -1}
            >
              <span className="sy-holdlabel" data-fade={ph === 'bloom'}>
                {W.hold}
                <small>{W.holdHint}</small>
              </span>
            </button>
          )}
          {still && ph === 'bud' && (
            <button type="button" className="sy-btn sy-openstill" onClick={openStill}>
              {W.open}
            </button>
          )}
        </div>
        {ph !== 'done' && ph !== 'write' && !still && (
          <button type="button" className="sy-skip" onClick={skip}>
            {W.skip}
          </button>
        )}
        <Loose on={ph === 'done' || ph === 'write'} />
      </div>

      <div className="sy-prog" aria-hidden="true" />
      <div className="sy-page" data-on={ph === 'done'}>
        <header className="sy-hero" data-show={hero} aria-hidden={!hero}>
          <p className="sy-kicker">{W.kicker}</p>
          <p className="sy-date">{dateText}</p>
          <p className="sy-venue">{up(venue)}</p>
          {dayLine && <p className="sy-dayline">{dayLine}</p>}
          {first && <p className="sy-madefor">{first}</p>}
          <button type="button" className="sy-follow" onClick={() => document.getElementById('sy-first')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })} tabIndex={ph === 'done' ? 0 : -1}>
            <span>{W.follow}</span>
            <ChevronDown size={20} aria-hidden="true" />
          </button>
        </header>
        {ph === 'done' && (
          <Suspense fallback={null}>
            <Sections />
          </Suspense>
        )}
      </div>
    </div>
  );
}

/** A soft gust: loose petals drift down and to the side, showing the way. Only after the name is written. */
function Loose({ on }: { on: boolean }) {
  return (
    <div className="sy-loose" data-on={on} aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <i key={i} style={css({ '--x': `${(i * 37) % 100}%`, '--d': `${(i % 7) * 0.9}s`, '--s': `${9 + (i % 5) * 2}s`, '--w': `${10 + (i % 4) * 4}px`, '--r': `${(i * 53) % 360}deg` })} />
      ))}
    </div>
  );
}
