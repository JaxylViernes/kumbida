/**
 * A private birthday greeting. Soft, warm, golden hour: the sky slowly turns from morning peach to dusk
 * as she scrolls. Tap the polaroids, hold the heart, open the flowers, blow out the candle.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { HER, HIDDEN, LETTER, SCRATCH, SLICES } from './config';
import * as sfx from './audio';
import './greeting.css';

const NAME = HER.name;
const vibrate = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* not supported */
  }
};
const dateText = () =>
  HER.date || new Date().toLocaleDateString('fil-PH', { month: 'long', day: 'numeric', year: 'numeric' });

type Burst = (x: number, y: number, kind?: 'petal' | 'heart', n?: number) => void;

/** true once the element has been on screen */
function useSeen<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setOn(true), io.disconnect()), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on] as const;
}

const HEART = 'M12 21s-7.2-4.6-9.6-9.2C.8 8 3 4 6.6 4c2 0 3.4 1 5.4 3 2-2 3.4-3 5.4-3C21 4 23.2 8 21.6 11.8 19.2 16.400 12 21 12 21z';

function Heart({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path d={HEART} fill="currentColor" />
    </svg>
  );
}

function Photo({ src, pos, className }: { src?: string; pos?: string; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`gr-photo ${className ?? ''}`}>
      {src && !bad ? (
        <img src={src} alt="" loading="lazy" draggable={false} style={{ objectPosition: pos }} onError={() => setBad(true)} />
      ) : (
        <div className="gr-photo-empty">
          <Heart />
        </div>
      )}
    </div>
  );
}

function Scene({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [ref, seen] = useSeen<HTMLElement>(0.15);
  return (
    <section ref={ref} className={`gr-scene ${className} ${seen ? 'is-in' : ''}`}>
      {children}
    </section>
  );
}

/* ---------- the sealed letter you open first ---------- */
function Gate({ onOpen, leaving }: { onOpen: () => void; leaving: boolean }) {
  return (
    <div className={`gr-gate ${leaving ? 'is-open' : ''}`}>
      <p className="gr-note gr-gate-for">para kay</p>
      <h1 className="gr-gate-name">{NAME}</h1>
      <button className="gr-env" onClick={onOpen} aria-label="Buksan ang sulat">
        <span className="gr-env-back" />
        <span className="gr-env-card">
          <i>mahal ko,</i>
        </span>
        <span className="gr-env-front" />
        <span className="gr-env-flap" />
        <Heart className="gr-env-seal" />
      </button>
      <p className="gr-gate-hint">pindutin mo para buksan</p>
    </div>
  );
}

/* ---------- 1. hero ---------- */
function Hero({ burst }: { burst: Burst }) {
  const first = SLICES[0];
  return (
    <header className="gr-hero">
      <p className="gr-hero-date">{dateText()}</p>
      <h2 className="gr-hero-hb">{HER.occasion || 'Happy birthday'},</h2>
      <h1 className="gr-hero-name">{NAME}</h1>
      <figure
        className="gr-frame"
        onClick={(e) => {
          sfx.beep();
          vibrate(12);
          burst(e.clientX, e.clientY, 'petal', 14);
        }}
      >
        <span className="gr-tape" />
        <Photo src={first?.photo} pos={first?.pos} />
        <span className="gr-leak" />
        <figcaption className="gr-note">mahal ko &lt;3</figcaption>
      </figure>
      <p className="gr-hero-sub">May ginawa ako para sa&rsquo;yo. Dahan-dahan lang ang scroll, ha.</p>
      <span className="gr-scrollcue" aria-hidden />
    </header>
  );
}

/* ---------- 2. polaroids ---------- */
function Roll({ burst }: { burst: Burst }) {
  const [hearts, setHearts] = useState<Set<number>>(new Set());
  return (
    <Scene className="gr-roll">
      <h2 className="gr-h">Mga paborito kong frames mo</h2>
      <p className="gr-p">I-swipe pakaliwa. I-tap ang litrato kung gusto mo rin.</p>
      <div className="gr-track">
        {SLICES.map((s, i) => {
          const cap = s.title.includes('·') ? s.title.split('·').slice(1).join('·').trim() : s.title;
          const liked = hearts.has(i);
          return (
            <article
              key={i}
              className="gr-pola"
              style={{ '--r': `${[-2.5, 2, -1.5, 3, -2, 1.5][i % 6]}deg` } as CSSProperties}
              onClick={(e) => {
                sfx.beep();
                vibrate(10);
                setHearts((h) => new Set(h).add(i));
                burst(e.clientX, e.clientY, 'heart', 7);
              }}
            >
              <div className="gr-pola-img">
                <Photo src={s.photo} pos={s.pos} className="gr-develop" />
                <Heart className={`gr-pola-heart ${liked ? 'on' : ''}`} />
              </div>
              <p className="gr-note gr-pola-cap">{cap}</p>
              <p className="gr-pola-text">{s.text}</p>
            </article>
          );
        })}
        <span className="gr-track-end" />
      </div>
      <p className="gr-count">
        <Heart /> {hearts.size} / {SLICES.length}
      </p>
    </Scene>
  );
}

/* ---------- 3. the heartbeat (a small wink at her job) ---------- */
function Pulse({ burst }: { burst: Burst }) {
  const [bpm, setBpm] = useState(72);
  const hold = useRef<number | null>(null);
  const start = (e: React.PointerEvent) => {
    sfx.thump();
    vibrate([20, 60, 20]);
    burst(e.clientX, e.clientY, 'heart', 5);
    if (hold.current) window.clearInterval(hold.current);
    hold.current = window.setInterval(() => {
      setBpm((b) => Math.min(168, b + 6));
      vibrate(8);
    }, 120);
  };
  const stop = useCallback(() => {
    if (hold.current) window.clearInterval(hold.current);
    hold.current = null;
    const down = window.setInterval(() => {
      setBpm((b) => {
        if (b <= 72) {
          window.clearInterval(down);
          return 72;
        }
        return b - 4;
      });
    }, 90);
  }, []);
  useEffect(() => () => void (hold.current && window.clearInterval(hold.current)), []);
  const beat = 60 / bpm;
  return (
    <Scene className="gr-pulse">
      <h2 className="gr-h">Alam mo &rsquo;to?</h2>
      <p className="gr-p">
        Ikaw ang magaling magbasa ng scan. Pero ito ang lagi mong makikita kapag nandiyan ka: bumibilis pa rin ang puso ko.
      </p>
      <svg className="gr-line" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden>
        <path
          pathLength={100}
          style={{ animationDuration: `${beat * 3}s` }}
          d="M0 35 L90 35 Q100 22 110 35 L135 35 L142 44 L152 4 L162 62 L170 35 L200 35 Q212 18 224 35 L300 35 L310 35 Q320 24 330 35 L400 35"
        />
      </svg>
      <button
        className="gr-bigheart"
        style={{ animationDuration: `${beat}s` }}
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={() => hold.current && stop()}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Pindutin at hawakan"
      >
        <Heart />
      </button>
      <p className="gr-bpm">
        <b>{bpm}</b> bpm
      </p>
      <p className="gr-note gr-pulse-note">{bpm > 100 ? 'ayan, kita mo na.' : 'hawakan mo ang puso.'}</p>
    </Scene>
  );
}

/* ---------- 4. flowers with secrets ---------- */
const FLOWER = ['#f08aa0', '#f5b27c', '#e9d27a', '#b99ae0', '#f4a5c4'];

function Flower({ color, open }: { color: string; open: boolean }) {
  return (
    <svg viewBox="-50 -50 100 100" className={`gr-flower ${open ? 'open' : ''}`} aria-hidden>
      {Array.from({ length: 7 }, (_, i) => (
        <ellipse key={i} cx="0" cy="-22" rx="12" ry="22" fill={color} transform={`rotate(${(i * 360) / 7})`} opacity=".92" />
      ))}
      <circle r="11" fill="#fff4cf" />
      <circle r="5" fill="#f2b84b" />
    </svg>
  );
}

function Garden({ burst }: { burst: Burst }) {
  const [open, setOpen] = useState<number[]>([]);
  const [last, setLast] = useState(-1);
  const done = open.length === HIDDEN.length;
  return (
    <Scene className="gr-garden">
      <h2 className="gr-h">Limang bulaklak, limang sikreto</h2>
      <p className="gr-p">Hindi ko madalas masabi nang malakas, kaya dito ko na lang nilagay.</p>
      <div className="gr-bed">
        {HIDDEN.map((_, i) => (
          <button
            key={i}
            className={`gr-bloom b${i}`}
            onClick={(e) => {
              if (!open.includes(i)) {
                setOpen((o) => [...o, i]);
                sfx.beep();
                vibrate(14);
                burst(e.clientX, e.clientY, 'petal', 9);
                if (open.length + 1 === HIDDEN.length) window.setTimeout(() => burst(innerWidth / 2, innerHeight / 2, 'heart', 22), 400);
              }
              setLast(i);
            }}
            aria-label={`Bulaklak ${i + 1}`}
          >
            <Flower color={FLOWER[i % FLOWER.length]} open={open.includes(i)} />
            <span className="gr-stem" />
          </button>
        ))}
      </div>
      <div className={`gr-slip ${last >= 0 ? 'on' : ''}`} key={last}>
        <p className="gr-note">{last >= 0 ? HIDDEN[last] : 'pumili ka ng bulaklak'}</p>
      </div>
      <p className="gr-count">
        {open.length} / {HIDDEN.length}
        {done ? ' · kumpleto na' : ''}
      </p>
    </Scene>
  );
}

/* ---------- scratch-off notes ---------- */
function Scratch({ text, idx, burst }: { text: string; idx: number; burst: Burst }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const down = useRef(false);
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.offsetWidth * dpr;
    c.height = c.offsetHeight * dpr;
    const x = c.getContext('2d')!;
    const g = x.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, '#f7d98b');
    g.addColorStop(0.5, '#fff0b8');
    g.addColorStop(1, '#e7b04a');
    x.fillStyle = g;
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#9a6a1f99';
    x.font = `${24 * dpr}px Caveat, cursive`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(`kamutin mo (${idx + 1})`, c.width / 2, c.height / 2);
  }, [idx]);
  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!down.current || done) return;
    const c = cv.current!;
    const r = c.getBoundingClientRect();
    const k = c.width / r.width;
    const x = c.getContext('2d')!;
    x.globalCompositeOperation = 'destination-out';
    x.beginPath();
    x.arc((e.clientX - r.left) * k, (e.clientY - r.top) * k, 22 * k, 0, 7);
    x.fill();
  };
  const check = (e: React.PointerEvent<HTMLCanvasElement>) => {
    down.current = false;
    const c = cv.current!;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++;
    if (clear / (d.length / 64) > 0.5 && !done) {
      setDone(true);
      sfx.beep();
      vibrate([20, 40, 20]);
      burst(e.clientX, e.clientY, 'heart', 10);
    }
  };
  return (
    <div className="gr-scr">
      <p className="gr-note">{text}</p>
      <canvas
        ref={cv}
        className={done ? 'gone' : ''}
        onPointerDown={(e) => {
          down.current = true;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          scratch(e);
        }}
        onPointerMove={scratch}
        onPointerUp={check}
        onPointerCancel={() => (down.current = false)}
      />
    </div>
  );
}

function Scratches({ burst }: { burst: Burst }) {
  return (
    <Scene className="gr-scratches">
      <h2 className="gr-h">May nakatago dito</h2>
      <p className="gr-p">Kamutin mo ang ginto gamit ang daliri mo.</p>
      {SCRATCH.map((t, i) => (
        <Scratch key={i} text={t} idx={i} burst={burst} />
      ))}
    </Scene>
  );
}

/* ---------- 5. cake ---------- */
function Cake({ burst }: { burst: Burst }) {
  const [out, setOut] = useState(false);
  const blow = (e: React.MouseEvent) => {
    if (out) return;
    setOut(true);
    sfx.page();
    vibrate([30, 40, 30, 40, 80]);
    burst(e.clientX, e.clientY, 'petal', 26);
    window.setTimeout(() => burst(innerWidth / 2, innerHeight * 0.35, 'heart', 14), 500);
  };
  return (
    <Scene className="gr-cake">
      <h2 className="gr-h">{out ? 'Mag-wish ka na' : 'Hipan mo, mahal ko'}</h2>
      <p className="gr-p">{out ? 'Hindi ko na itatanong kung ano. Basta sana kasama ako roon.' : 'Pindutin mo ang kandila.'}</p>
      <button className={`gr-candle ${out ? 'out' : ''}`} onClick={blow} aria-label="Hipan ang kandila">
        <svg viewBox="0 0 200 190" aria-hidden>
          <defs>
            <linearGradient id="grc1" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#fff3ea" />
              <stop offset="1" stopColor="#f7c7c1" />
            </linearGradient>
          </defs>
          <ellipse cx="100" cy="176" rx="82" ry="9" fill="#00000012" />
          <rect x="22" y="104" width="156" height="66" rx="14" fill="url(#grc1)" />
          <path d="M22 118 q14 16 28 0 t28 0 t28 0 t28 0 t28 0 t14 8 v-14 a14 14 0 0 0 -14 -14 h-142 a14 14 0 0 0 -14 14z" fill="#f08aa0" />
          <circle cx="52" cy="146" r="4" fill="#f2b84b" />
          <circle cx="100" cy="150" r="4" fill="#f2b84b" />
          <circle cx="148" cy="146" r="4" fill="#f2b84b" />
          <rect x="94" y="62" width="12" height="44" rx="3" fill="#fff" stroke="#f08aa0" strokeWidth="2" strokeDasharray="6 5" />
        </svg>
        <span className="gr-flame" />
        <span className="gr-smoke" />
      </button>
    </Scene>
  );
}

/* ---------- 6. the letter ---------- */
function Letter() {
  return (
    <Scene className="gr-letter">
      <div className="gr-paper">
        <span className="gr-tape t1" />
        <span className="gr-tape t2" />
        {LETTER.map((t, i) => (
          <Line key={i} first={false} last={i === LETTER.length - 1}>
            {t}
          </Line>
        ))}
        <p className="gr-sign">
          <span className="gr-note">{HER.from}</span>
          <Heart />
        </p>
      </div>
    </Scene>
  );
}

function Line({ children, first, last }: { children: ReactNode; first: boolean; last: boolean }) {
  const [ref, seen] = useSeen<HTMLParagraphElement>(0.5);
  return (
    <p ref={ref} className={`gr-line-p ${first ? 'first' : ''} ${last ? 'last' : ''} ${seen ? 'is-in' : ''}`}>
      {children}
    </p>
  );
}

/* ---------- 7. the end ---------- */
function End({ onReplay, burst }: { onReplay: () => void; burst: Burst }) {
  return (
    <Scene className="gr-end">
      <p className="gr-note gr-end-top">hanggang sa susunod na golden hour</p>
      <h2 className="gr-end-t">
        Mahal na mahal
        <br />
        kita, {NAME}.
      </h2>
      <button
        className="gr-btn"
        onClick={(e) => {
          sfx.beep();
          burst(e.clientX, e.clientY, 'heart', 18);
        }}
      >
        <Heart /> Sagot mo?
      </button>
      <button className="gr-link" onClick={onReplay}>
        ulitin mula sa simula
      </button>
    </Scene>
  );
}

/* ---------- the page ---------- */
interface P {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  r: number;
  s: number;
  c: string;
  kind: 'petal' | 'heart';
}
const PETAL_C = ['#f08aa0', '#f7b6c2', '#f5b27c', '#fbd9a8', '#e6a6d6', '#fff'];

export default function Greeting() {
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<'gate' | 'leaving' | 'in'>('gate');
  const [dusk, setDusk] = useState(false);
  const [muted, setMuted] = useState(sfx.isMuted());
  const [bits, setBits] = useState<P[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    document.title = `Para kay ${NAME}`;
    let m = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!m) {
      m = document.createElement('meta');
      m.name = 'robots';
      document.head.appendChild(m);
    }
    m.content = 'noindex, nofollow';
    if (!document.getElementById('gr-fonts')) {
      const l = document.createElement('link');
      l.id = 'gr-fonts';
      l.rel = 'stylesheet';
      l.href =
        'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=Hanken+Grotesk:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap';
      document.head.appendChild(l);
    }
  }, []);

  const burst: Burst = useCallback((x, y, kind = 'petal', n = 10) => {
    const made: P[] = Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 120;
      return {
        id: ++idRef.current,
        x,
        y,
        dx: Math.cos(a) * v,
        dy: Math.sin(a) * v - 90,
        r: Math.random() * 360,
        s: 0.7 + Math.random() * 0.9,
        c: PETAL_C[Math.floor(Math.random() * PETAL_C.length)],
        kind,
      };
    });
    setBits((b) => [...b.slice(-60), ...made]);
    window.setTimeout(() => setBits((b) => b.filter((p) => !made.includes(p))), 1900);
  }, []);

  const onScroll = () => {
    const el = root.current;
    if (!el) return;
    const p = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
    el.style.setProperty('--p', String(p));
    const d = Math.max(0, Math.min(1, (p - 0.3) / 0.45));
    el.style.setProperty('--dusk', String(d));
    setDusk(d > 0.55);
  };

  const open = () => {
    if (stage !== 'gate') return;
    sfx.page();
    vibrate(20);
    setStage('leaving');
    window.setTimeout(() => setStage('in'), 1100);
  };

  return (
    <div ref={root} className={`gr-root ${dusk ? 'is-dusk' : ''} ${stage !== 'in' ? 'is-locked' : ''}`} onScroll={onScroll}>
      <div className="gr-sky" aria-hidden>
        <div className="gr-sky-day" />
        <div className="gr-sky-dusk" />
        <div className="gr-sun" />
        <div className="gr-grain" />
        {Array.from({ length: 14 }, (_, i) => (
          <span
            key={i}
            className="gr-fall"
            style={
              {
                '--x': `${(i * 73) % 100}%`,
                '--d': `${11 + ((i * 7) % 9)}s`,
                '--dl': `-${(i * 5) % 13}s`,
                '--s': `${0.6 + ((i * 3) % 7) / 8}`,
                '--c': PETAL_C[i % 5],
              } as CSSProperties
            }
          />
        ))}
      </div>

      <button
        className="gr-mute"
        onClick={() => {
          sfx.setMuted(!muted);
          setMuted(!muted);
        }}
        aria-label={muted ? 'Buksan ang tunog' : 'Patayin ang tunog'}
      >
        {muted ? 'tunog: off' : 'tunog: on'}
      </button>

      {stage !== 'in' && <Gate onOpen={open} leaving={stage === 'leaving'} />}

      <main className={`gr-main ${stage === 'gate' ? 'is-hidden' : ''}`}>
        <Hero burst={burst} />
        <Roll burst={burst} />
        <Pulse burst={burst} />
        <Garden burst={burst} />
        <Scratches burst={burst} />
        <Cake burst={burst} />
        <Letter />
        <End burst={burst} onReplay={() => root.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
      </main>

      <div className="gr-bits" aria-hidden>
        {bits.map((p) => (
          <i
            key={p.id}
            className={`gr-bit ${p.kind}`}
            style={{ left: p.x, top: p.y, '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--r': `${p.r}deg`, '--s': p.s, color: p.c } as CSSProperties}
          >
            {p.kind === 'heart' && <Heart />}
          </i>
        ))}
      </div>
    </div>
  );
}
