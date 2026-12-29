/**
 * "The Reading Room": a private greeting dressed as a radiology exam, with a lot of Grey's Anatomy in it.
 * Switch on the lightbox, make the heart race, shock it back, scroll through CT slices, get paged,
 * find the hidden findings in the dark film, and sign the discharge papers.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as RPointerEvent, ReactNode } from 'react';
import { HER, HIDDEN, LETTER, SLICES, type Slice } from './config';
import * as sfx from './audio';
import './greeting.css';

const NAME = HER.name;
const date = () => (HER.date || new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })).toUpperCase();
const vibrate = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* not supported */
  }
};

/** adds `in` once the element is on screen */
function useIn<T extends HTMLElement>(threshold = 0.25) {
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

function useType(text: string, active: boolean, speed = 28) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(text.length);
    setN(0);
    const t = setInterval(() => setN((x) => (x >= text.length ? (clearInterval(t), x) : x + 1)), speed);
    return () => clearInterval(t);
  }, [text, active, speed]);
  return text.slice(0, n);
}

/* ─────────────────────────────── the X-ray ─────────────────────────────── */

function Thorax({ beat, secs }: { beat: number; secs: number }) {
  const ribs = Array.from({ length: 10 }, (_, i) => {
    const y = 62 + i * 20;
    const r = `M152 ${y} C190 ${y - 16} 238 ${y - 2} ${252 + i * 0.6} ${y + 40 + i * 2.4}`;
    const l = `M148 ${y} C110 ${y - 16} 62 ${y - 2} ${48 - i * 0.6} ${y + 40 + i * 2.4}`;
    return { r, l, o: 0.62 - i * 0.025 };
  });
  return (
    <svg className="gr-thorax" viewBox="0 0 300 340" role="img" aria-label="A chest X-ray with a glowing heart">
      <defs>
        <radialGradient id="grBody" cx="50%" cy="42%" r="62%">
          <stop offset="0" stopColor="#2c6385" />
          <stop offset="0.6" stopColor="#12364d" />
          <stop offset="1" stopColor="#071722" />
        </radialGradient>
        <radialGradient id="grLung" cx="50%" cy="50%" r="60%">
          <stop offset="0" stopColor="#020b11" stopOpacity=".95" />
          <stop offset="1" stopColor="#06141d" stopOpacity=".55" />
        </radialGradient>
        <radialGradient id="grHeart" cx="45%" cy="40%" r="65%">
          <stop offset="0" stopColor="#ffe3ec" />
          <stop offset="0.45" stopColor="#ff7d9f" />
          <stop offset="1" stopColor="#c21f55" stopOpacity=".85" />
        </radialGradient>
        <filter id="grSoft" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
        <filter id="grBlur2" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
      </defs>
      <path d="M26 340 L28 120 C30 70 70 36 150 30 C230 36 270 70 272 120 L274 340Z" fill="url(#grBody)" />
      <ellipse cx="96" cy="170" rx="58" ry="104" fill="url(#grLung)" />
      <ellipse cx="206" cy="176" rx="54" ry="98" fill="url(#grLung)" />
      <rect x="143" y="14" width="14" height="92" rx="6" fill="#02090e" opacity=".55" />
      <g filter="url(#grSoft)">
        {Array.from({ length: 15 }, (_, i) => (
          <rect key={i} x="145" y={40 + i * 20} width="10" height="14" rx="3" fill="#c8e4f5" opacity={0.3 + (i % 2) * 0.08} />
        ))}
        {ribs.map((rb, i) => (
          <g key={i} fill="none" stroke="#d6eefc" strokeWidth="4.6" strokeLinecap="round" opacity={rb.o}>
            <path d={rb.r} />
            <path d={rb.l} />
          </g>
        ))}
        <path d="M150 52 C120 38 82 42 38 64" fill="none" stroke="#e1f3ff" strokeWidth="6" strokeLinecap="round" opacity=".7" />
        <path d="M150 52 C180 38 218 42 262 64" fill="none" stroke="#e1f3ff" strokeWidth="6" strokeLinecap="round" opacity=".7" />
        <path d="M150 62 L150 138" stroke="#bfe0f3" strokeWidth="7" strokeLinecap="round" opacity=".18" />
      </g>
      <path d="M20 340 L22 300 C80 262 130 282 152 292 C176 280 232 264 280 298 L282 340Z" fill="#77b0d0" opacity=".26" filter="url(#grBlur2)" />
      <g key={beat} className="gr-heartg" style={{ transformOrigin: '176px 222px', animationDuration: `${Math.min(0.9, secs * 0.8)}s` }}>
        <path
          d="M150 176 C132 192 126 234 150 266 C172 292 208 276 216 244 C226 214 214 184 190 178 C174 172 160 170 150 176Z"
          fill="url(#grHeart)"
          filter="url(#grBlur2)"
          opacity=".5"
        />
        <path
          d="M152 180 C136 194 130 232 152 262 C172 286 204 272 212 242 C221 214 210 188 188 182 C174 177 162 176 152 180Z"
          fill="url(#grHeart)"
          filter="url(#grSoft)"
        />
        <ellipse cx="156" cy="168" rx="11" ry="9" fill="#ffd3e0" opacity=".7" filter="url(#grSoft)" />
      </g>
      <g fill="none" stroke="#ffd166" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="gr-note">
        <path className="gr-note-arrow" pathLength="100" d="M236 92 C264 134 246 184 214 208" />
        <path className="gr-note-head" d="M214 208 L224 205 M214 208 L216 197" />
      </g>
      <text x="108" y="84" fill="#ffd166" fontFamily="Caveat, 'Segoe Script', cursive" fontSize="21" transform="rotate(-5 108 84)" className="gr-note-t">
        dito ako nakatira
      </text>
    </svg>
  );
}

function Ecg({ bpm }: { bpm: number }) {
  const d = useMemo(() => {
    let s = 'M0 30';
    for (let i = 0; i < 12; i++) {
      const x = i * 100;
      s += ` L${x + 18} 30 Q${x + 24} 22 ${x + 30} 30 L${x + 40} 30 L${x + 43} 36 L${x + 48} 2 L${x + 53} 48 L${x + 57} 30 L${x + 64} 30 Q${x + 74} 16 ${x + 84} 30 L${x + 100} 30`;
    }
    return s;
  }, []);
  return (
    <svg className="gr-ecg" viewBox="0 0 600 56" preserveAspectRatio="none" aria-hidden="true" style={{ '--beat': `${60 / bpm}s` } as CSSProperties}>
      <defs>
        <linearGradient id="grFade" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".25" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="grMask">
          <rect width="600" height="56" fill="url(#grFade)" />
        </mask>
      </defs>
      <g mask="url(#grMask)">
        <g className="gr-ecg-run">
          <path d={d} fill="none" stroke="#3dff9a" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}

/* ─────────────────────────────── scene: the film ─────────────────────────────── */

function Film({ say }: { say: (s: string) => void }) {
  const [bpm, setBpm] = useState(72);
  const [beat, setBeat] = useState(0);
  const [bubbles, setBubbles] = useState<{ id: number; x: number; t: string }[]>([]);
  const [msg, setMsg] = useState('Pindutin mo \u2019yung puso. Sige na, gusto niya \u2019yan.');
  const [charge, setCharge] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'charging' | 'shock'>('idle');
  const raf = useRef(0);
  const t0 = useRef(0);
  const chargeRef = useRef(0);
  const id = useRef(0);
  const titleTaps = useRef({ n: 0, t: 0 });

  // the monitor: one beat per cycle, visuals and sound together
  useEffect(() => {
    const t = setInterval(() => {
      setBeat((b) => b + 1);
      sfx.beep();
    }, 60000 / bpm);
    return () => clearInterval(t);
  }, [bpm]);
  // it calms down by itself
  useEffect(() => {
    const t = setInterval(() => setBpm((b) => (b > 72 ? Math.max(72, b - 3) : b)), 1000);
    return () => clearInterval(t);
  }, []);

  const tapHeart = () => {
    if (phase !== 'idle') return;
    sfx.click();
    vibrate(18);
    setBpm((b) => {
      const n = Math.min(168, b + 11);
      setMsg(n >= 150 ? 'Tachycardia. Sanhi: ikaw. Gamot: ikaw din.' : n >= 110 ? 'Bumibilis ang tibok. Kinikilig si ate.' : 'Normal sinus rhythm. Sa ngayon.');
      return n;
    });
    const k = ++id.current;
    setBubbles((b) => [...b.slice(-6), { id: k, x: 30 + Math.random() * 40, t: ['♥', '+1 ikaw', 'aww', 'stat!', '♥♥'][k % 5] }]);
    setTimeout(() => setBubbles((b) => b.filter((x) => x.id !== k)), 1300);
  };

  const tick = useCallback((now: number) => {
    const p = Math.min(1, (now - t0.current) / 2400);
    chargeRef.current = p;
    setCharge(p);
    if (p < 1) raf.current = requestAnimationFrame(tick);
  }, []);
  const startCharge = (e: RPointerEvent) => {
    e.preventDefault();
    if (phase === 'shock') return;
    setPhase('charging');
    setMsg('Nagcha-charge…');
    sfx.startWhine();
    vibrate([30, 60, 30, 60]);
    t0.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };
  const release = () => {
    if (phase !== 'charging') return;
    cancelAnimationFrame(raf.current);
    sfx.stopWhine();
    if (chargeRef.current < 0.6) {
      setPhase('idle');
      setCharge(0);
      setMsg('Hindi umabot ang charge. Hawakan mo nang mas matagal, mahal ko.');
      return;
    }
    setPhase('shock');
    setMsg('CLEAR!');
    sfx.thump();
    vibrate([120, 40, 200]);
    setBpm(30);
    setTimeout(() => {
      setBpm(72);
      setMsg('Bumalik na ang pulso. (Hindi naman talaga siya nawala. Gusto ko lang pahawakan sa\u2019yo \u2019yung button.)');
      say('Bumalik na ang pulso.');
    }, 1100);
    setTimeout(() => {
      setPhase('idle');
      setCharge(0);
    }, 2600);
  };
  useEffect(() => () => (cancelAnimationFrame(raf.current), sfx.stopWhine()), []);

  const titleTap = () => {
    const now = Date.now();
    const s = titleTaps.current;
    s.n = now - s.t < 600 ? s.n + 1 : 1;
    s.t = now;
    if (s.n === 3) say('Maganda ang araw ngayon para mahalin ka. Palagi.');
  };

  return (
    <section className="gr-scene gr-film-scene" aria-label="The film">
      <p className="gr-kicker">Thorax PA · Love study</p>
      <h2 className="gr-h" onClick={titleTap}>
        Pasyente: <em>{NAME}</em>
      </h2>
      <div className={`gr-box gr-lightbox${phase === 'shock' ? ' is-shock' : ''}`}>
        <div className="gr-film">
          <Thorax beat={beat} secs={60 / bpm} />
          <div className="gr-lead gr-lead-r" aria-hidden="true">R</div>
          <div className="gr-film-meta tl">
            {NAME.toUpperCase()}
            <br />
            {date()}
          </div>
          <div className="gr-film-meta tr">
            PA ERECT
            <br />
            120 kVp · 4 mAs
          </div>
          <div className="gr-film-meta bl">
            HR <b>{bpm}</b> · CTR <b>{(0.5 + Math.min(0.45, Math.max(0, (bpm - 60) / 220))).toFixed(2)}</b>
            <br />
            <span className="gr-warn">⚠ cardiomegaly (dahil sa&rsquo;yo)</span>
          </div>
          <button className="gr-heart-hit" aria-label="Pindutin ang puso" onPointerDown={tapHeart}>
            <span key={beat} className="gr-pulse" />
          </button>
          {bubbles.map((b) => (
            <span key={b.id} className="gr-bubble" style={{ left: `${b.x}%` }}>
              {b.t}
            </span>
          ))}
        </div>
        <Ecg bpm={bpm} />
      </div>
      <p className="gr-msg" aria-live="polite">{msg}</p>
      <button
        className={`gr-defib${phase === 'charging' ? ' is-on' : ''}`}
        onPointerDown={startCharge}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Hawakan para i-charge ang defibrillator, bitawan para i-shock"
      >
        <span className="gr-defib-bar" style={{ transform: `scaleX(${charge})` }} />
        <span className="gr-defib-t">{phase === 'shock' ? 'CLEAR!' : phase === 'charging' ? `${Math.round(charge * 200)} J · bitawan para i-shock` : 'Hawakan para i-charge · 200 J'}</span>
      </button>
      <p className="gr-hint">pindutin ang puso · hawakan ang button</p>
    </section>
  );
}

/* ─────────────────────────────── scene: the report ─────────────────────────────── */

const FINDINGS: { head: string; body: string; more: string }[] = [
  { head: 'PUSO', body: 'Cardiomegaly. Lumalaki kapag nandiyan ka. Dose-dependent.', more: 'Mas lumalaki kapag ngumingiti ka. Hindi na tumatalab ang gamot. Ayoko na rin namang gumaling.' },
  { head: 'BAGA', body: 'Clear. Minsan nawawalan ng hangin kapag nakikita ka.', more: 'Sabi ng tech: “huminga, tapos hold.” Nakalimutan ding huminga ni tech.' },
  { head: 'BUTO', body: 'Walang acute fracture. May mga luma, buo na ulit.', more: 'Mas tumitibay ang buto sa parteng nabali. Ganyan ka rin. Tingnan mo lahat ng nalagpasan mo.' },
  { head: 'SOFT TISSUE', body: 'Sobrang lambot kapag ako ang kaharap.', more: 'Walang reklamo si referring party (ako). Walang notes din.' },
  { head: 'INCIDENTAL', body: 'Sobrang daming pagmamahal. Hindi umuubra ang ALARA.', more: '“As Low As Reasonably Achievable”? Hindi \u2019yan ang plano dito. Lampas na sa exposure limit mula pa noong una. Hindi na kailangan ng lead apron.' },
];

function Report() {
  const [ref, on] = useIn<HTMLElement>(0.2);
  const [open, setOpen] = useState<number | null>(null);
  const impression = `1. Tamang tao. Tamang side. Tamang panahon.\n2. Follow-up: habambuhay.\n3. ${HER.occasion ? HER.occasion + ', ' : ''}${NAME}. Maganda ang araw para mahalin ka.`;
  const typed = useType(impression, on, 26);
  return (
    <section ref={ref} className={`gr-scene gr-report-scene${on ? ' in' : ''}`} aria-label="The report">
      <p className="gr-kicker">Radiology report · final</p>
      <div className="gr-paper gr-report">
        <dl className="gr-grid">
          <dt>Pasyente</dt><dd>{NAME.toUpperCase()}</dd>
          <dt>Exam</dt><dd>Whole-body love study</dd>
          <dt>Date</dt><dd>{date()}</dd>
          <dt>Referring</dt><dd>Ang Puso (Dr. H. Art)</dd>
        </dl>
        <h3>Technique</h3>
        <p>Maayos ang pwesto. Tinanggal na ang metal, alahas, at lahat ng drama. “Inhale… hold…” Ako &rsquo;yung nakalimutang huminga.</p>
        <h3>Comparison</h3>
        <p>Wala. Walang pwedeng ikumpara sa&rsquo;yo.</p>
        <h3>Findings <small>(pindutin ang bawat isa)</small></h3>
        <ul className="gr-findings">
          {FINDINGS.map((f, i) => (
            <li key={f.head} style={{ '--i': i } as CSSProperties}>
              <button aria-expanded={open === i} onClick={() => (sfx.click(), setOpen(open === i ? null : i))}>
                <b>{f.head}:</b> {f.body} <span className="gr-more">{open === i ? '– isara' : '+ tingnan ang image'}</span>
              </button>
              {open === i && <p className="gr-detail">{f.more}</p>}
            </li>
          ))}
        </ul>
        <h3>Impression</h3>
        <p className="gr-impression" aria-label={impression}>
          {typed}
          <span className="gr-caret" aria-hidden="true" />
        </p>
        <p className="gr-sign">Pirmado ni: {HER.from}</p>
      </div>
    </section>
  );
}

/* ─────────────────────────────── scene: the CT stack ─────────────────────────────── */

function Icon({ k }: { k: Slice['icon'] }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  switch (k) {
    case 'heart':
      return <path {...p} d="M0 14 C-26 -6 -12 -28 0 -14 C12 -28 26 -6 0 14Z" />;
    case 'cup':
      return (
        <g {...p}>
          <path d="M-14 -10 H12 V8 A10 10 0 0 1 2 18 H-4 A10 10 0 0 1 -14 8Z" />
          <path d="M12 -4 H18 A6 6 0 0 1 18 8 H12" />
          <path d="M-8 -20 Q-4 -26 -8 -30 M2 -20 Q6 -26 2 -30" />
        </g>
      );
    case 'moon':
      return <path {...p} d="M10 -18 A20 20 0 1 0 18 8 A15 15 0 0 1 10 -18Z" />;
    case 'star':
      return <path {...p} d="M0 -22 L6 -7 L22 -6 L9 4 L14 20 L0 11 L-14 20 L-9 4 L-22 -6 L-6 -7Z" />;
    case 'pager':
      return (
        <g {...p}>
          <rect x="-20" y="-14" width="40" height="28" rx="5" />
          <rect x="-13" y="-8" width="26" height="9" rx="2" />
          <path d="M-12 8 H-4 M4 8 H12" />
        </g>
      );
    default:
      return (
        <g {...p}>
          <path d="M-22 0 L0 -20 L22 0" />
          <path d="M-16 -4 V18 H16 V-4" />
          <path d="M-4 18 V6 H4 V18" />
        </g>
      );
  }
}

function SliceArt({ idx, s }: { idx: number; s: Slice }) {
  // organs breathe in and out as you scroll through the stack
  const w = Math.sin(idx * 1.3);
  const v = Math.cos(idx * 0.9);
  return (
    <svg viewBox="-100 -100 200 200" className="gr-slice-svg" aria-hidden="true">
      <defs>
        <radialGradient id="grSl" cx="50%" cy="50%" r="55%">
          <stop offset="0" stopColor="#5f8ea8" />
          <stop offset="1" stopColor="#16384c" />
        </radialGradient>
        <filter id="grSlB"><feGaussianBlur stdDeviation="1.4" /></filter>
      </defs>
      <ellipse cx="0" cy="0" rx="92" ry="74" fill="url(#grSl)" />
      <g filter="url(#grSlB)">
        <ellipse cx={-34} cy={-6 + v * 4} rx={26 + w * 5} ry={34 - w * 4} fill="#020b11" opacity=".8" />
        <ellipse cx={34} cy={-6 - v * 4} rx={26 - w * 5} ry={34 + w * 4} fill="#020b11" opacity=".8" />
        <ellipse cx={4 + w * 4} cy={8} rx={18 + v * 3} ry={20} fill="#e9a6bb" opacity=".62" />
        <circle cx="0" cy="48" r="8" fill="#dff1fb" opacity=".6" />
        <path d="M-88 0 A88 70 0 0 1 88 0" fill="none" stroke="#dff1fb" strokeWidth="5" strokeDasharray="14 7" opacity=".5" />
      </g>
      <g transform="translate(0, -58)" className="gr-slice-find">
        <circle r="22" fill="none" stroke="#ffd166" strokeWidth="1.6" strokeDasharray="4 3" />
        <g style={{ color: '#ffd166' }} transform="scale(.62)">
          <Icon k={s.icon} />
        </g>
      </g>
    </svg>
  );
}

function Stack() {
  const [ref, on] = useIn<HTMLElement>(0.3);
  const n = SLICES.length;
  const [pos, setPos] = useState(0);
  const drag = useRef<{ y: number; p: number; moved: boolean } | null>(null);
  const [dev, setDev] = useState<Record<number, boolean>>({});
  const [bad, setBad] = useState<Record<number, boolean>>({}); // photos that didn't load fall back to the drawn scan
  const idx = Math.max(0, Math.min(n - 1, Math.round(pos)));
  const last = useRef(0);
  const s = SLICES[idx];
  useEffect(() => {
    if (idx !== last.current) {
      last.current = idx;
      sfx.click();
      vibrate(8);
    }
  }, [idx]);
  const down = (e: RPointerEvent) => {
    drag.current = { y: e.clientY, p: pos, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent) => {
    if (!drag.current) return;
    if (Math.abs(e.clientY - drag.current.y) > 8) drag.current.moved = true;
    setPos(Math.max(0, Math.min(n - 1, drag.current.p + (e.clientY - drag.current.y) / 46)));
  };
  const up = () => {
    // a plain tap on a photo slice "develops" the film
    if (drag.current && !drag.current.moved && s.photo && !bad[idx]) {
      sfx.click();
      setDev((d) => ({ ...d, [idx]: !d[idx] }));
    }
    drag.current = null;
    setPos((p) => Math.round(p));
  };
  const developed = dev[idx];
  return (
    <section ref={ref} className={`gr-scene gr-stack-scene${on ? ' in' : ''}`} aria-label="The CT stack">
      <p className="gr-kicker">CT · axial · {n} slices · 5.0 mm</p>
      <h2 className="gr-h">I-scroll ang <em>stack</em></h2>
      <div
        className="gr-ct"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={(e) => setPos((p) => Math.max(0, Math.min(n - 1, p + Math.sign(e.deltaY) * 0.5)))}
      >
        {s.photo && !bad[idx] ? (
          <div className={`gr-photo${developed ? ' is-dev' : ''}`}>
            <img src={s.photo} alt="" draggable={false} style={{ objectPosition: s.pos }} onError={() => setBad((b) => ({ ...b, [idx]: true }))} />
            <span>{developed ? '' : 'pindutin para i-develop'}</span>
          </div>
        ) : (
          <SliceArt idx={idx + (pos - idx) * 0.9} s={s} />
        )}
        <div className="gr-hud tl">AXIAL<br />W 400 · L 40</div>
        <div className="gr-hud tr">Im: {String(idx + 1).padStart(2, '0')}/{String(n).padStart(2, '0')}<br />SL 5.0</div>
        <div className="gr-hud bl">{HER.name.toUpperCase()}</div>
        <div className="gr-hud br">⌀ 1 ikaw<br />(sinukat)</div>
        <div className="gr-scrollcue" aria-hidden="true">⇅</div>
      </div>
      <input
        className="gr-range"
        type="range"
        min={0}
        max={n - 1}
        step={1}
        value={idx}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Slice"
      />
      <div className="gr-cap" aria-live="polite">
        <b>{s.title}</b>
        <p>{s.text}</p>
      </div>
      <p className="gr-hint">i-drag pataas at pababa · o gamitin ang slider</p>
    </section>
  );
}

/* ─────────────────────────────── scene: the pager ─────────────────────────────── */

function Pager() {
  const [ring, setRing] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  const send = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setLines([]);
    setRing(true);
    sfx.page();
    vibrate([200, 100, 200, 100, 200]);
    const msg = ['STAT  ·  03:17', 'FROM: AKO (yung person mo)', `TO: ${(HER.doc || NAME).toUpperCase()}`, 'CODE: LOVE', 'PUMUNTA KA SA: YAKAP KO', 'ETA: NGAYON NA, PLEASE'];
    msg.forEach((m, i) => timers.current.push(window.setTimeout(() => setLines((l) => [...l, m]), 700 + i * 520)));
    timers.current.push(window.setTimeout(() => setRing(false), 1000));
  }, []);
  useEffect(() => {
    // shaking the phone pages her too
    let last = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const m = Math.abs(a.x ?? 0) + Math.abs(a.y ?? 0) + Math.abs(a.z ?? 0);
      const now = Date.now();
      if (m > 38 && now - last > 4000) {
        last = now;
        send();
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => (window.removeEventListener('devicemotion', onMotion), timers.current.forEach(clearTimeout));
  }, [send]);
  return (
    <section className="gr-scene gr-pager-scene" aria-label="The pager">
      <p className="gr-kicker">Naka-duty ka</p>
      <h2 className="gr-h"><em>Pina-page</em> ka</h2>
      <div className={`gr-pager${ring ? ' is-ring' : ''}`}>
        <div className="gr-lcd" aria-live="polite">
          {lines.length === 0 ? <span className="gr-dim">— walang bagong page —</span> : lines.map((l, i) => <div key={i}>{l}</div>)}
        </div>
        <div className="gr-pager-btns" aria-hidden="true"><i /><i /><i /></div>
      </div>
      <button className="gr-btn" onClick={send}>Tingnan ang page</button>
      <p className="gr-hint">o iyugyog ang phone mo</p>
    </section>
  );
}

/* ─────────────────────────────── scene: the dark film ─────────────────────────────── */

const SPOTS = [
  { x: 14, y: 12, r: -5 },
  { x: 40, y: 30, r: 3 },
  { x: 8, y: 50, r: -2 },
  { x: 34, y: 70, r: 4 },
  { x: 18, y: 88, r: -4 },
];

function DarkFilm() {
  const ref = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);
  const set = (x: number, y: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--x', `${x}px`);
    el.style.setProperty('--y', `${y}px`);
  };
  // until she touches it, the light sweeps by itself so she knows what to do
  useEffect(() => {
    if (touched) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const el = ref.current;
      if (el) {
        const t = (now - t0) / 1000;
        set(el.clientWidth * (0.5 + 0.34 * Math.sin(t * 0.9)), el.clientHeight * (0.5 + 0.38 * Math.sin(t * 0.55 + 1)));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [touched]);
  const move = (e: RPointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTouched(true);
    set(e.clientX - r.left, e.clientY - r.top);
  };
  const lines = HIDDEN.slice(0, SPOTS.length);
  return (
    <section className="gr-scene gr-dark-scene" aria-label="Hidden findings">
      <p className="gr-kicker">Underexposed · may nakatago</p>
      <h2 className="gr-h">Ilawan mo ang <em>film</em></h2>
      <div className="gr-dark" ref={ref} onPointerDown={move} onPointerMove={move}>
        <div className="gr-dark-base" aria-hidden="true">
          {lines.map((l, i) => (
            <span key={i} style={{ left: `${SPOTS[i].x}%`, top: `${SPOTS[i].y}%`, transform: `rotate(${SPOTS[i].r}deg)` }}>{l}</span>
          ))}
        </div>
        <div className="gr-dark-lit" aria-hidden="true">
          {lines.map((l, i) => (
            <span key={i} style={{ left: `${SPOTS[i].x}%`, top: `${SPOTS[i].y}%`, transform: `rotate(${SPOTS[i].r}deg)` }}>{l}</span>
          ))}
        </div>
        <ul className="sr-only">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      </div>
      <p className="gr-hint">i-drag ang ilaw sa film</p>
    </section>
  );
}


/* ─────────────────────────────── scene: the letter ─────────────────────────────── */

function Letter() {
  const [ref, on] = useIn<HTMLElement>(0.18);
  const [gone, setGone] = useState<Record<number, boolean>>({});
  const shots = SLICES.filter((s, i) => s.photo && !gone[i]);
  return (
    <section ref={ref} className={`gr-scene gr-letter-scene${on ? ' in' : ''}`} aria-label="Sulat">
      <p className="gr-kicker">Para sa&rsquo;yo · sulat</p>
      <div className="gr-letter">
        {LETTER.map((l, i) => (
          <p key={i} style={{ '--i': i } as CSSProperties} className={i === LETTER.length - 1 ? 'is-last' : ''}>
            {l}
          </p>
        ))}
        <span className="gr-from">— {HER.from}</span>
      </div>
      {shots.length > 0 && (
        <div className="gr-polaroids" aria-hidden="true">
          {SLICES.map((s, i) =>
            s.photo && !gone[i] ? (
              <figure key={i} style={{ '--r': `${(i % 2 ? 1 : -1) * (2 + (i % 3))}deg` } as CSSProperties}>
                <img src={s.photo} alt="" loading="lazy" draggable={false} style={{ objectPosition: s.pos }} onError={() => setGone((g) => ({ ...g, [i]: true }))} />
                <figcaption>{s.title.split('·')[1]?.trim() || ''}</figcaption>
              </figure>
            ) : null,
          )}
        </div>
      )}
      <div className="gr-petals" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 29) % 100}%`, animationDelay: `${(i % 7) * 1.1}s`, animationDuration: `${9 + (i % 5)}s` }}>♥</i>
        ))}
      </div>
    </section>
  );
}


/* ─────────────────────────────── the opening frame ─────────────────────────────── */

function Hero() {
  const photo = SLICES[1]?.photo;
  const [ok, setOk] = useState(true);
  const [dev, setDev] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDev(true), 2300);
    return () => clearTimeout(t);
  }, []);
  return (
    <header className="gr-top">
      <p className="gr-kicker">{HER.occasion || 'May regalo ako sa\u2019yo'} · {date()}</p>
      <div className={`gr-box gr-hero-box${dev ? ' is-dev' : ''}`} onClick={() => setDev(true)}>
        <div className="gr-film gr-hero-film">
          {photo && ok ? <img src={photo} alt={`${NAME}, sa isang X-ray na nagiging kulay`} draggable={false} onError={() => setOk(false)} /> : <Thorax beat={0} secs={0.85} />}
          <div className="gr-film-meta tl">{NAME.toUpperCase()}<br />MRN LOVE-1229</div>
          <div className="gr-film-meta tr">PA ERECT<br />{date().split(',')[0]}</div>
          <div className="gr-lead gr-lead-r" aria-hidden="true">R</div>
          <i className="gr-scanline" aria-hidden="true" />
          <span className="gr-id">{dev ? 'SUBJECT IDENTIFIED ✓' : 'SCANNING…'}</span>
        </div>
      </div>
      <h1 className="gr-title">
        Para sa&rsquo;yo,
        <br />
        <em>mahal ko</em>.
      </h1>
      <p className="gr-sub">Isang full-body scan kung gaano kita kamahal.</p>
      <span className="gr-chev" aria-hidden="true">⌄</span>
    </header>
  );
}

/* ─────────────────────────────── scene: end credits ─────────────────────────────── */

const CREDITS: [string, string][] = [
  ['Bida', `${NAME}, ang person ko`],
  ['Direktor', 'Ako, na laging nauuna sa\u2019yo sa lahat ng eksena'],
  ['Technologist', 'Ako pa rin (hindi pa rin nakakarecover)'],
  ['Radiologist', 'Ang puso ko'],
  ['Musika', 'Ang tibok ko kapag nandiyan ka'],
  ['Special thanks', 'Kay Meredith Grey, sa \u201cyou\u2019re my person\u201d'],
];

function Credits({ onReplay }: { onReplay: () => void }) {
  const [ref, on] = useIn<HTMLElement>(0.25);
  return (
    <section ref={ref} className={`gr-scene gr-credits-scene${on ? ' in' : ''}`} aria-label="End credits">
      <p className="gr-kicker">Mga gumanap</p>
      <h2 className="gr-h">Isang pelikula ng <em>pagmamahal</em></h2>
      <dl className="gr-credits">
        {CREDITS.map(([r, n], i) => (
          <div key={r} style={{ '--i': i } as CSSProperties}>
            <dt>{r}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
      <p className="gr-credit-fine">Walang pusong nasaktan sa paggawa ng pelikulang ito. Puro pinalaki lang.</p>
      <p className="gr-big-love">Mahal kita,<br /><em>{NAME}</em>.</p>
      <button className="gr-btn" onClick={onReplay}>↺ Ulitin</button>
    </section>
  );
}

/* ─────────────────────────────── scene: discharge ─────────────────────────────── */

function Discharge({ onDone }: { onDone: () => void }) {
  const [ref, on] = useIn<HTMLElement>(0.25);
  const [signed, setSigned] = useState(false);
  const sign = () => {
    if (signed) return;
    setSigned(true);
    sfx.thump();
    vibrate([40, 30, 40]);
    onDone();
  };
  const hearts = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % 100, d: 1.6 + ((i * 13) % 14) / 10, s: 14 + ((i * 7) % 18), w: (i % 7) * 0.12 })), []);
  return (
    <section ref={ref} className={`gr-scene gr-discharge-scene${on ? ' in' : ''}${signed ? ' is-signed' : ''}`} aria-label="Discharge">
      <p className="gr-kicker">Discharge summary</p>
      <div className="gr-paper gr-discharge">
        <h3>Diagnosis</h3>
        <p>Chronic. Walang gamot. Mutual.</p>
        <h3>Medications</h3>
        <ul>
          <li>Yakap, 3× isang araw, pagkatapos kumain</li>
          <li>Halik sa noo bago matulog</li>
          <li>Grey&rsquo;s marathon, walang tapering</li>
          <li>Unlimited “proud ako sa&rsquo;yo,” kapag kailangan</li>
        </ul>
        <h3>Follow-up</h3>
        <p>Habambuhay. Walang appointment.</p>
        <div className="gr-sigline">
          <svg viewBox="0 0 240 60" aria-hidden="true">
            <path className="gr-sig" d="M8 38 C26 8 40 8 38 34 C36 50 52 30 60 24 C66 20 70 34 78 36 C92 40 100 16 112 22 C122 28 108 44 124 38 C148 28 150 14 168 22 C182 28 176 44 196 36 C208 30 220 26 232 20" fill="none" stroke="#1d3b57" strokeWidth="2.4" strokeLinecap="round" pathLength="100" />
          </svg>
          <span>{HER.from}</span>
        </div>
      </div>
      {!signed ? (
        <button className="gr-btn gr-btn-big" onClick={sign}>Pirmahan at tanggapin ang discharge</button>
      ) : (
        <div className="gr-final">
          <p className="gr-final-l">Discharged… sa mga yakap ko.</p>
          <p className="gr-final-s">{HER.occasion ? HER.occasion + ', ' : ''}{NAME}. Mahal na mahal kita, mahal ko. ♥</p>
        </div>
      )}
      {signed && (
        <div className="gr-hearts" aria-hidden="true">
          {hearts.map((h, i) => (
            <i key={i} style={{ left: `${h.x}%`, fontSize: h.s, animationDuration: `${h.d + 2.4}s`, animationDelay: `${h.w}s` }}>♥</i>
          ))}
        </div>
      )}
      <p className="gr-credit">ginawa nang may sobrang laking puso (cardiomegaly), ni {HER.from}</p>
    </section>
  );
}

/* ─────────────────────────────── the page ─────────────────────────────── */

export default function Greeting() {
  const [lit, setLit] = useState(false);
  const [mute, setMute] = useState(false);
  const [toast, setToast] = useState('');
  const [pull, setPull] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const prog = useRef<HTMLElement>(null);
  const drag = useRef<number | null>(null);
  const tt = useRef(0);

  useEffect(() => {
    document.title = `For ${NAME}`;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow, noarchive';
    document.head.appendChild(robots);
    const font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400&family=IBM+Plex+Mono:wght@400;500&display=swap';
    document.head.appendChild(font);
    return () => (robots.remove(), font.remove());
  }, []);

  // scroll progress draws the line at the top; each scene "develops" as it arrives
  useEffect(() => {
    const el = root.current;
    if (!lit || !el) return;
    const onScroll = () => {
      const p = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
      prog.current?.style.setProperty('--p', String(Math.min(1, Math.max(0, p))));
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('is-seen')), { threshold: 0.12 });
    el.querySelectorAll('.gr-scene').forEach((s) => io.observe(s));
    return () => (el.removeEventListener('scroll', onScroll), io.disconnect());
  }, [lit]);

  const say = useCallback((t: string) => {
    setToast(t);
    clearTimeout(tt.current);
    tt.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  const switchOn = () => {
    if (lit) return;
    sfx.buzz();
    sfx.click();
    vibrate([30, 40, 30]);
    setLit(true);
    setTimeout(() => root.current?.scrollTo({ top: 0 }), 50);
  };
  const dDown = (e: RPointerEvent) => {
    drag.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const dMove = (e: RPointerEvent) => {
    if (drag.current === null) return;
    const d = Math.max(0, Math.min(70, e.clientY - drag.current));
    setPull(d);
    if (d > 46) {
      drag.current = null;
      setPull(0);
      switchOn();
    }
  };
  const dUp = () => {
    if (drag.current !== null && pull < 6) switchOn(); // a plain tap works too
    drag.current = null;
    setPull(0);
  };

  const toggleSound = () => {
    const m = !mute;
    setMute(m);
    sfx.setMuted(m);
  };

  const scenes: ReactNode = (
    <>
      <Film say={say} />
      <Report />
      <Stack />
      <Pager />
      <DarkFilm />
      <Letter />
      <Discharge onDone={() => say('Discharged na. Kondisyon: mahal na mahal.')} />
      <Credits onReplay={() => root.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
    </>
  );

  return (
    <div ref={root} className={`gr-root${lit ? ' is-lit' : ''}`}>
      <button className="gr-sound" onClick={toggleSound} aria-pressed={mute} aria-label={mute ? 'Buksan ang tunog' : 'Patayin ang tunog'}>
        {mute ? '🔇' : '🔊'}
      </button>
      {!lit && (
        <div className="gr-dark-room">
          <div className="gr-cord" style={{ transform: `translateY(${pull}px)` }} onPointerDown={dDown} onPointerMove={dMove} onPointerUp={dUp} onPointerCancel={dUp} role="button" tabIndex={0} aria-label="Hilahin ang tali para buksan ang ilaw" onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && switchOn()}>
            <i />
            <b />
          </div>
          <p className="gr-intro-k">Reading room 3 · wala nang tao</p>
          <h1 className="gr-intro-h">
            Para kay <em>{NAME}</em>
          </h1>
          <p className="gr-intro-s">Walang ilaw dito, mahal ko. Hilahin mo &rsquo;yung tali.</p>
        </div>
      )}
      {lit && (
        <>
          <div className="gr-flicker" aria-hidden="true" />
          <div className="gr-vignette" aria-hidden="true" />
          <div className="gr-grain" aria-hidden="true" />
          <div className="gr-bar" aria-hidden="true">
            <span>{NAME.toUpperCase()} · MRN LOVE-1229</span>
          </div>
          <div className="gr-prog" aria-hidden="true">
            <i ref={prog} />
          </div>
          <Hero />
          {scenes}
        </>
      )}
      <div className={`gr-toast${toast ? ' is-on' : ''}`} role="status">{toast}</div>
    </div>
  );
}
