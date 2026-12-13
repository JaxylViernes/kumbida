/**
 * CAPIZ — a Filipino heritage invitation.
 * Opening: carved narra shutters with pearly capiz panes swing open into warm light.
 * Pages: piña-cloth panels with stitched calado borders that slide sideways.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, MapPin, Music2, Pause } from 'lucide-react';
import {
  downloadIcs,
  gallery,
  googleCalendarUrl,
  greeting,
  invitation as inv,
  mapsLink,
  phase,
  two,
  useAmbientMusic,
  useCountdown,
  useFonts,
  useGuestbook,
  useRsvp,
} from '../../invitation/kit';
import { Lightbox } from '../../invitation/stationery';
import './capiz.css';

// ── Ornaments ───────────────────────────────────────────────────────────────

/** A sampaguita blossom (the national flower) with two leaves. */
function Sampaguita({ size = 28, leaves = true, className = '' }: { size?: number; leaves?: boolean; className?: string }) {
  return (
    <svg viewBox="-20 -20 40 40" width={size} height={size} className={className} aria-hidden="true">
      {leaves && (
        <g fill="#5E7A55">
          <path d="M2 6 C 10 8, 16 14, 18 19 C 11 18, 5 13, 2 6 Z" />
          <path d="M-2 6 C -10 8, -16 14, -18 19 C -11 18, -5 13, -2 6 Z" opacity=".85" />
        </g>
      )}
      <g fill="#FFFDF6" stroke="#D9CBB0" strokeWidth=".7">
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="0" cy="-8" rx="4.6" ry="8" transform={`rotate(${r})`} />
        ))}
      </g>
      <circle r="3" fill="#F1E2B8" />
    </svg>
  );
}

/** A garland of sampaguita strung along a gentle arc. */
function Garland({ count = 9 }: { count?: number }) {
  return (
    <div className="cz-garland" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        const y = Math.sin(t * Math.PI) * 22;
        return (
          <span key={i} style={{ left: `${t * 100}%`, top: `${y}px`, transform: `translate(-50%, 0) rotate(${(t - 0.5) * 40}deg)` }}>
            <Sampaguita size={i % 2 ? 22 : 26} leaves={i % 3 === 0} />
          </span>
        );
      })}
    </div>
  );
}

/** Line drawing of a baroque Philippine church. */
function Church() {
  return (
    <svg viewBox="0 0 160 110" className="cz-church" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
        <path d="M14 108 V48 h22 V108" />
        <path d="M14 48 l11 -14 l11 14" />
        <path d="M25 34 v-8 M21.5 29.5 h7" />
        <rect x="20" y="56" width="10" height="14" rx="5" />
        <path d="M36 108 V58 h96 V108" />
        <path d="M36 58 C 50 58, 54 40, 70 36 C 78 34, 80 26, 84 22 C 88 26, 90 34, 98 36 C 114 40, 118 58, 132 58" />
        <path d="M84 22 v-10 M80 16 h8" />
        <circle cx="84" cy="46" r="6" />
        <path d="M74 108 V84 a10 10 0 0 1 20 0 V108" />
        <path d="M48 74 v-8 a5 5 0 0 1 10 0 v8 z M110 74 v-8 a5 5 0 0 1 10 0 v8 z" />
        <path d="M4 108 H156" />
        <path d="M132 108 V70 h14 V108 M146 70 l-7 -8 l-7 8" />
      </g>
    </svg>
  );
}

const Divider = () => (
  <div className="cz-divider" aria-hidden="true">
    <span />
    <Sampaguita size={18} leaves={false} />
    <span />
  </div>
);

// ── Sound: capiz shells clinking like a wind chime ─────────────────────────

let audio: AudioContext | null = null;
/** A few soft, glassy notes — the sound of capiz shells touching in the breeze. */
function chime(count = 1, spread = 0.09) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audio ??= new Ctx();
    const ctx = audio;
    if (ctx.state === 'suspended') ctx.resume();
    const notes = [1975.5, 2349.3, 2637, 2960, 3520, 3951];
    for (let i = 0; i < count; i++) {
      const t = ctx.currentTime + i * spread + Math.random() * 0.03;
      const f = notes[Math.floor(Math.random() * notes.length)];
      [1, 2.76, 5.4].forEach((m, k) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.05 / (k + 1), t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4 / (k + 1));
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 1.5);
      });
    }
  } catch {
    /* sound is a nicety */
  }
}

// ── Opening: a bahay-na-bato window with sliding capiz panels ──────────────

function Panes({ rows = 5, cols = 3, seed = 0 }: { rows?: number; cols?: number; seed?: number }) {
  return (
    <span className="cz-panes" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
      {Array.from({ length: rows * cols }, (_, i) => (
        <span key={i} className="cz-pane" style={{ ['--h' as string]: `${(((i + seed) * 37) % 46) - 10}deg` }} />
      ))}
    </span>
  );
}

/** A capiz parol (star lantern). Tap it and it swings and chimes. */
function Parol() {
  const [swing, setSwing] = useState(0);
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 15 : 34;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <button
      type="button"
      className="cz-parol"
      aria-label="Ring the capiz parol"
      onClick={(e) => {
        e.stopPropagation();
        chime(5, 0.07);
        setSwing((s) => s + 1);
      }}
    >
      <span key={swing} className={swing ? 'cz-parol-body is-rung' : 'cz-parol-body'}>
        <svg viewBox="0 -120 100 270" aria-hidden="true">
          <line x1="50" y1="-120" x2="50" y2="18" stroke="#5b3a24" strokeWidth="1.2" />
          <defs>
            <radialGradient id="cz-parol-glow" cx="50%" cy="45%" r="60%">
              <stop offset="0" stopColor="#fff9e8" />
              <stop offset=".6" stopColor="#f1dcae" />
              <stop offset="1" stopColor="#d9b77a" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="52" r="42" fill="#ffe9b8" opacity=".35" className="cz-parol-halo" />
          <polygon points={pts} fill="url(#cz-parol-glow)" stroke="#8a5a3b" strokeWidth="1.4" />
          {Array.from({ length: 5 }, (_, i) => {
            const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            return <line key={i} x1="50" y1="52" x2={50 + 34 * Math.cos(a)} y2={52 + 34 * Math.sin(a)} stroke="#b08d57" strokeWidth=".8" />;
          })}
          <circle cx="50" cy="52" r="7" fill="#fffaf0" stroke="#b08d57" />
          <path d="M40 80 q-6 30 -14 58 M50 82 q0 30 0 62 M60 80 q6 30 14 58" fill="none" stroke="#b5524a" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
    </button>
  );
}

function Window({ stage, onOpen }: { stage: 'closed' | 'opening' | 'open'; onOpen: () => void }) {
  const g = greeting();
  return (
    <div className={`cz-opening is-${stage}`}>
      <div className="cz-wall" />
      <Parol />
      <div className="cz-window-wrap">
        <span className="cz-rays" aria-hidden="true" />
        <div className="cz-arch">
          <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: 13 }, (_, i) => {
              const a = Math.PI - (i / 12) * Math.PI;
              return <line key={i} x1="100" y1="60" x2={100 + Math.cos(a) * 96} y2={60 - Math.sin(a) * 56} />;
            })}
            <circle cx="100" cy="60" r="16" />
          </svg>
        </div>
        <button
          type="button"
          data-open
          className="cz-window"
          onClick={() => {
            chime(7, 0.11);
            onOpen();
          }}
          aria-label="Slide the capiz windows open to read the invitation"
          disabled={stage !== 'closed'}
        >
          <span className="cz-light" />
          <span className="cz-peek">
            <span className="cz-peek-names">
              {inv.couple.one.first}
              <em>at</em>
              {inv.couple.two.first}
            </span>
          </span>
          <span className="cz-motes" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} style={{ left: `${8 + ((i * 41) % 84)}%`, animationDelay: `${(i * 0.7) % 5}s`, animationDuration: `${6 + (i % 4)}s` }} />
            ))}
          </span>
          <span className="cz-slide cz-slide-l">
            <Panes seed={0} />
          </span>
          <span className="cz-slide cz-slide-r">
            <Panes seed={7} />
          </span>
        </button>
        <div className="cz-sill" />
        <div className="cz-ventanilla" aria-hidden="true">
          <span className="cz-balusters" />
          <span className="cz-vslide cz-vslide-l">
            <Panes rows={1} cols={3} seed={3} />
          </span>
          <span className="cz-vslide cz-vslide-r">
            <Panes rows={1} cols={3} seed={11} />
          </span>
        </div>
        <Garland />
      </div>
      <div className="cz-opening-text">
        {g && <p className="cz-for">{g}</p>}
        <p className="cz-title">{inv.wording.envelopeTitle}</p>
        <p className="cz-date">{inv.wedding.short}</p>
        <p className="cz-hint">{inv.wording.envelopeHint}</p>
      </div>
    </div>
  );
}

// ── Panels ──────────────────────────────────────────────────────────────────

function Card({ title, children, tight = false }: { title?: string; children: ReactNode; tight?: boolean }) {
  return (
    <div className={`cz-card${tight ? ' is-tight' : ''}`}>
      <div className="cz-banig" aria-hidden="true" />
      <Sampaguita size={30} className="cz-corner cz-tl" />
      <Sampaguita size={30} className="cz-corner cz-tr" />
      <Sampaguita size={30} className="cz-corner cz-bl" />
      <Sampaguita size={30} className="cz-corner cz-br" />
      <div className="cz-card-inner">
        {title && <h2 className="cz-h">{title}</h2>}
        {children}
      </div>
    </div>
  );
}

function Invitation() {
  const after = phase === 'after';
  return (
    <Card>
      {/* a corsage of fresh sampaguita, pinned on with a pearl */}
      <span className="cz-corsage" aria-hidden="true">
        <Sampaguita size={50} />
        <Sampaguita size={40} />
        <Sampaguita size={32} leaves={false} />
        <i className="cz-pin" />
      </span>
      <p className="cz-small cz-center">{inv.wording.together}</p>
      <p className="cz-small cz-center cz-italic">{after ? inv.thankYou.message : inv.wording.invite}</p>
      <div className="cz-names">
        <span>{inv.couple.one.first}</span>
        <em>at</em>
        <span>{inv.couple.two.first}</span>
      </div>
      <Divider />
      <div className="cz-dateline">
        <span>{inv.wedding.weekday}</span>
        <strong>{inv.wedding.day}</strong>
        <span>{inv.wedding.month}</span>
      </div>
      <p className="cz-caps cz-center">{inv.wedding.year}</p>
      <p className="cz-small cz-center cz-italic">{inv.wedding.timeWords}</p>
      <p className="cz-venue">{inv.wedding.venueShort}</p>
      <p className="cz-caps cz-center">{inv.wedding.cityShort}</p>
    </Card>
  );
}

const MONTHS_TL = ['Ene', 'Peb', 'Mar', 'Abr', 'May', 'Hun', 'Hul', 'Ago', 'Set', 'Okt', 'Nob', 'Dis'];

function SaveTheDate({ active }: { active: boolean }) {
  const c = useCountdown(inv.wedding.iso, active);
  const d = new Date(inv.wedding.iso);
  // the venue's local date
  const y = d.getUTCFullYear();
  const day = Number(inv.wedding.day);
  const month = Number(inv.wedding.iso.slice(5, 7)) - 1;
  const first = new Date(Date.UTC(y, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
  return (
    <Card title={inv.calendar.heading}>
      <div className="cz-cal">
        <p className="cz-cal-head">
          {MONTHS_TL[month]} · {y}
        </p>
        <div className="cz-cal-grid">
          {['L', 'L', 'M', 'M', 'H', 'B', 'S'].map((w, i) => (
            <span key={i} className="cz-cal-w">
              {w}
            </span>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={'e' + i} />
          ))}
          {Array.from({ length: days }, (_, i) => (
            <span key={i} className={i + 1 === day ? 'is-day' : undefined}>
              {i + 1 === day ? <Sampaguita size={30} leaves={false} /> : i + 1}
              {i + 1 === day && <b>{day}</b>}
            </span>
          ))}
        </div>
      </div>
      {c.done ? (
        <p className="cz-venue">{inv.weddingDay.greeting}</p>
      ) : (
        <div className="cz-count">
          {[
            [c.days, 'araw'],
            [c.hours, 'oras'],
            [c.minutes, 'minuto'],
            [c.seconds, 'segundo'],
          ].map(([n, l]) => (
            <div key={l as string}>
              <strong>{two(n as number)}</strong>
              <span>{l}</span>
            </div>
          ))}
        </div>
      )}
      <div className="cz-row">
        <a className="cz-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          Google
        </a>
        <button type="button" className="cz-btn" onClick={downloadIcs}>
          iPhone / Outlook
        </button>
      </div>
      <p className="cz-caps cz-center cz-mt">{inv.calendar.addLabel}</p>
    </Card>
  );
}

/**
 * The story on an abanico (a Filipino hand fan). It unfurls when the page
 * arrives; each blade is a chapter — tap one to read it.
 */
function Story({ active }: { active: boolean }) {
  const s = inv.story;
  const ms = s.moments;
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(() => setOpen(true), 250);
    return () => window.clearTimeout(t);
  }, [active]);

  const cx = 160;
  const cy = 176;
  const R = 156;
  const r0 = 30;
  const start = 194;
  const span = 152;
  const n = ms.length;
  const pt = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const m = ms[sel];
  const pick = (i: number) => {
    setSel(i);
    chime(2);
  };

  return (
    <Card title={s.heading} tight>
      <p className="cz-small cz-center cz-italic cz-sub">{s.subheading}</p>
      <div className={`cz-fan${open ? ' is-open' : ''}`}>
        <svg viewBox="0 0 320 196" role="group" aria-label="Chapters of our story">
          <defs>
            <pattern id="cz-weave" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="3" height="6" fill="rgb(176 141 87 / .1)" />
            </pattern>
          </defs>
          {ms.map((mo, i) => {
            const a0 = start + (i * span) / n;
            const a1 = a0 + span / n;
            const mid = (a0 + a1) / 2;
            const [x0, y0] = pt(r0, a0);
            const [x1, y1] = pt(R, a0);
            const [x2, y2] = pt(R, a1);
            const [x3, y3] = pt(r0, a1);
            const d = `M${x0} ${y0} L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r0} ${r0} 0 0 0 ${x0} ${y0} Z`;
            const [lx, ly] = pt(R * 0.62, mid);
            const [fx, fy] = pt(R * 0.86, mid);
            const lift = pt(sel === i ? 9 : 0, mid);
            const closed = 270 - mid;
            return (
              <g
                key={mo.title}
                className={`cz-blade${sel === i ? ' is-sel' : ''}`}
                style={{
                  transform: open ? `translate(${(lift[0] - cx).toFixed(1)}px, ${(lift[1] - cy).toFixed(1)}px)` : `rotate(${closed}deg)`,
                  transitionDelay: open ? `${i * 0.09}s` : '0s',
                }}
                role="button"
                tabIndex={0}
                aria-pressed={sel === i}
                aria-label={mo.title}
                onClick={() => pick(i)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && pick(i)}
              >
                <path d={d} className="cz-blade-paper" />
                <path d={d} fill="url(#cz-weave)" />
                {[0.33, 0.66].map((f) => {
                  const [ax, ay] = pt(r0, a0 + (span / n) * f);
                  const [bx, by] = pt(R, a0 + (span / n) * f);
                  return <line key={f} x1={ax} y1={ay} x2={bx} y2={by} className="cz-rib" />;
                })}
                <g transform={`translate(${fx - 10} ${fy - 10})`}>
                  <Sampaguita size={20} leaves={false} />
                </g>
                <text x={lx} y={ly} transform={`rotate(${mid + 90} ${lx} ${ly})`} className="cz-blade-num">
                  {['I', 'II', 'III', 'IV', 'V', 'VI'][i]}
                </text>
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r="9" className="cz-rivet" />
        </svg>
      </div>
      <div key={sel} className="cz-chapter">
        <p className="cz-caps cz-center">
          {m.when} · {m.note}
        </p>
        <p className="cz-story-t cz-center">{m.title}</p>
        <p className="cz-small cz-center">{m.text}</p>
      </div>
      <p className="cz-caps cz-center cz-faint">Tap a blade of the abanico</p>
    </Card>
  );
}

/**
 * Mga Larawan: photos set into a capiz window. Each pearly shell pane slides
 * aside, one after another, to show a photo behind it; tap to look closer.
 */
function Larawan({ active }: { active: boolean }) {
  const { photos } = useMemo(gallery, []);
  const [open, setOpen] = useState<number | null>(null);
  const shown = photos.slice(0, 6);
  const cols = shown.length <= 2 ? shown.length : 2;
  return (
    <Card title="Mga Larawan" tight>
      <p className="cz-caps cz-sub">mga sandaling iniingatan</p>
      <div className={`cz-lattice${active ? ' is-on' : ''}`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {shown.map((p, i) => (
          <button key={p.src} type="button" className="cz-photo-pane" style={{ ['--k' as string]: i, ['--d' as string]: i % 2 ? 1 : -1, ['--h' as string]: `${((i * 37) % 46) - 10}deg` }} onClick={() => setOpen(i)} aria-label={`Buksan: ${p.title}`}>
            <img src={p.src} alt="" loading="lazy" draggable={false} />
            <span className="cz-shell" aria-hidden="true" />
            <span className="cz-photo-cap">{p.title}</span>
          </button>
        ))}
      </div>
      <p className="cz-caps cz-tap">pindutin ang larawan · tap a photo</p>
      {open !== null && <Lightbox items={photos} start={open} onClose={() => setOpen(null)} className="cz-lb" />}
    </Card>
  );
}

/** Pelikula: the couple's film under a carved sunburst transom. */
function Pelikula({ active }: { active: boolean }) {
  const { film } = useMemo(gallery, []);
  const [open, setOpen] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active) v.play().catch(() => {});
    else v.pause();
  }, [active]);
  if (!film) return null;
  return (
    <Card title="Pelikula" tight>
      <p className="cz-caps cz-sub">{film.title}</p>
      <button type="button" className="cz-cine" onClick={() => setOpen(true)} aria-label={`Panoorin: ${film.title}`}>
        <svg viewBox="0 0 200 64" className="cz-transom" aria-hidden="true">
          <path d="M4 62 A96 58 0 0 1 196 62 Z" className="cz-transom-glass" />
          {Array.from({ length: 13 }, (_, i) => {
            const a = Math.PI - (i / 12) * Math.PI;
            return <path key={i} d={`M100 62 L${(100 + Math.cos(a) * 92).toFixed(1)} ${(62 - Math.sin(a) * 56).toFixed(1)}`} />;
          })}
          <path d="M4 62 A96 58 0 0 1 196 62" className="cz-transom-frame" />
          <circle cx="100" cy="62" r="12" className="cz-transom-hub" />
        </svg>
        <span className="cz-cine-frame">
          <video ref={video} src={film.video} poster={film.src} muted loop playsInline preload="none" />
          <span className="cz-cine-play" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M9 7 L17 12 L9 17 Z" />
            </svg>
          </span>
        </span>
      </button>
      {film.caption && <p className="cz-cine-cap">{film.caption}</p>}
      <Garland count={7} />
      {open && <Lightbox items={[film]} start={0} onClose={() => setOpen(false)} className="cz-lb" />}
    </Card>
  );
}

function Venue({ v }: { v: typeof inv.details.ceremony }) {
  return (
    <div className="cz-venue-block">
      <p className="cz-caps">{v.label}</p>
      <p className="cz-venue">{v.name}</p>
      <p className="cz-small cz-center">
        {v.time} · {v.address.join(', ')}
      </p>
      <a className="cz-link" href={mapsLink(v)} target="_blank" rel="noreferrer">
        <MapPin size={13} /> {inv.details.directionsLabel}
      </a>
    </div>
  );
}

function Details() {
  return (
    <Card title={inv.details.heading}>
      <Church />
      <Venue v={inv.details.ceremony} />
      <Divider />
      <Venue v={inv.details.reception} />
    </Card>
  );
}

function Schedule() {
  const w = inv.weddingDay;
  return (
    <Card title={w.scheduleHeading}>
      <p className="cz-venue">{w.greeting}</p>
      <p className="cz-small cz-center cz-italic">{w.sub}</p>
      <ul className="cz-sched">
        {w.schedule.map((s) => (
          <li key={s.time}>
            <span>{s.time}</span>
            <div>
              <p>{s.title}</p>
              {s.note && <small>{s.note}</small>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Pair({ a, b, la, lb }: { a: ReactNode; b: ReactNode; la: string; lb: string }) {
  return (
    <div className="cz-pair">
      <div>
        <p className="cz-caps">{la}</p>
        {a}
      </div>
      <div>
        <p className="cz-caps">{lb}</p>
        {b}
      </div>
    </div>
  );
}

const names = (list: string[]) => list.map((n) => <p key={n}>{n}</p>);

function Entourage() {
  const e = inv.entourage;
  return (
    <Card title={e.heading} tight>
      <Pair la={e.parents.oneLabel} lb={e.parents.twoLabel} a={names(e.parents.one)} b={names(e.parents.two)} />
      <Divider />
      <Pair la={e.honor.oneLabel} lb={e.honor.twoLabel} a={<p>{e.honor.one}</p>} b={<p>{e.honor.two}</p>} />
      <Divider />
      <Pair la={e.attendants.oneLabel} lb={e.attendants.twoLabel} a={names(e.attendants.one)} b={names(e.attendants.two)} />
    </Card>
  );
}

function Sponsors() {
  const e = inv.entourage;
  return (
    <Card title={e.principalSponsorsLabel} tight>
      <div className="cz-sponsors">
        {e.principalSponsors.map(([a, b]) => (
          <p key={a}>
            <span>{a}</span>
            <span>{b}</span>
          </p>
        ))}
      </div>
      <Divider />
      <p className="cz-caps cz-center">{e.secondarySponsorsLabel}</p>
      <div className="cz-secondary">
        {e.secondarySponsors.map((s) => (
          <div key={s.role}>
            <p className="cz-story-t">{s.role}</p>
            {names(s.names)}
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Tap a color and the terno is "dyed" in it — guests try the palette on. */
function Attire() {
  const d = inv.dressCode;
  const [dress, setDress] = useState(d.palette[d.palette.length - 1]?.hex ?? '#b5524a');
  return (
    <Card title={d.heading} tight>
      <p className="cz-venue">{d.style}</p>
      <div className="cz-fitting" style={{ ['--dress' as string]: dress }}>
        <svg viewBox="0 0 120 170" aria-label="Terno" role="img">
          <ellipse cx="60" cy="165" rx="40" ry="4" fill="rgb(62 38 22 / .15)" />
          <circle cx="60" cy="20" r="9" className="cz-skin" />
          <path d="M51 16 q9 -14 18 0 q1 -7 -9 -10 q-10 3 -9 10z" className="cz-hair" />
          <path d="M42 36 C 30 14, 14 20, 20 42 C 27 39, 35 41, 44 47 Z" className="cz-sleeve" />
          <path d="M78 36 C 90 14, 106 20, 100 42 C 93 39, 85 41, 76 47 Z" className="cz-sleeve" />
          <path d="M44 33 h32 l-3 29 l28 98 h-82 l28 -98 z" className="cz-gown" />
          <path d="M47 62 h26" className="cz-sash" />
          <path d="M56 64 l-16 96 M64 64 l16 96 M60 64 v96" className="cz-pleat" />
        </svg>
        <svg viewBox="0 0 120 170" aria-label="Barong Tagalog" role="img">
          <ellipse cx="60" cy="165" rx="34" ry="4" fill="rgb(62 38 22 / .15)" />
          <circle cx="60" cy="20" r="9" className="cz-skin" />
          <path d="M51 17 q9 -13 18 0 q-1 -7 -9 -8 q-8 1 -9 8z" className="cz-hair" />
          <path d="M40 32 h40 l13 8 l-7 52 h-8 v-4 h-36 v4 h-8 l-7 -52 z" className="cz-barong" />
          <path d="M60 33 v54 M52 38 l8 10 l8 -10" className="cz-embroidery" />
          <path d="M50 54 q10 8 20 0 M50 64 q10 8 20 0 M50 74 q10 8 20 0" className="cz-embroidery" />
          <path d="M44 88 h32 l-2 72 h-12 l-2 -56 l-2 56 h-12 z" className="cz-trousers" />
        </svg>
      </div>
      <div className="cz-swatches" role="radiogroup" aria-label="Try a color">
        {d.palette.map((s) => (
          <button
            key={s.hex}
            type="button"
            role="radio"
            aria-checked={dress === s.hex}
            onClick={() => {
              setDress(s.hex);
              chime(1);
            }}
          >
            <span style={{ background: s.hex }} />
            <small>{s.name}</small>
          </button>
        ))}
      </div>
      <p className="cz-caps cz-center cz-faint">Tap a color to try it on</p>
      <div className="cz-pair cz-attire-text">
        <div>
          <p className="cz-caps">{d.ladies.label}</p>
          <p>{d.ladies.text}</p>
        </div>
        <div>
          <p className="cz-caps">{d.gentlemen.label}</p>
          <p>{d.gentlemen.text}</p>
        </div>
      </div>
      <p className="cz-small cz-center cz-italic">{d.note}</p>
    </Card>
  );
}

function Rsvp() {
  const r = inv.rsvp;
  const f = useRsvp();
  if (f.reply) {
    return (
      <Card title={r.heading}>
        <div className="cz-done">
          <Sampaguita size={70} />
          <p className="cz-venue">{f.reply.attending ? r.thankYouAccept : r.thankYouDecline}</p>
          {!f.fresh && <p className="cz-small cz-center cz-italic">{r.alreadyReplied}</p>}
          <p className="cz-caps cz-center">{f.reply.name}</p>
        </div>
      </Card>
    );
  }
  return (
    <Card title={r.heading} tight>
      <p className="cz-small cz-center cz-italic">Mangyaring tumugon bago ang {r.deadline}</p>
      <form
        className="cz-form"
        onSubmit={(e) => {
          e.preventDefault();
          f.submit();
        }}
        noValidate
      >
        <label>
          <span className="cz-caps">Pangalan</span>
          <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" />
          {f.errors.name && <em>{f.errors.name}</em>}
        </label>
        <div className="cz-choice" role="radiogroup">
          <button type="button" role="radio" aria-checked={f.attending === true} onClick={() => f.setAttending(true)}>
            {r.acceptLabel}
          </button>
          <button type="button" role="radio" aria-checked={f.attending === false} onClick={() => f.setAttending(false)}>
            {r.declineLabel}
          </button>
        </div>
        {f.errors.attending && <em>{f.errors.attending}</em>}
        {f.attending && f.maxGuests > 1 && (
          <label>
            <span className="cz-caps">Ilang upuan · {f.maxGuests} ang nakalaan</span>
            <div className="cz-seats">
              {Array.from({ length: f.maxGuests }, (_, i) => (
                <button key={i} type="button" aria-pressed={f.guests === i + 1} onClick={() => f.setGuests(i + 1)}>
                  {i + 1}
                </button>
              ))}
            </div>
            {f.errors.guests && <em>{f.errors.guests}</em>}
          </label>
        )}
        <label>
          <span className="cz-caps">Mensahe (opsyonal)</span>
          <textarea rows={2} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
        </label>
        {f.errors.form && <em>{f.errors.form}</em>}
        <button type="submit" className="cz-btn cz-btn-solid" disabled={f.status === 'sending'}>
          {f.status === 'sending' ? 'Ipinapadala…' : r.submitLabel}
        </button>
      </form>
    </Card>
  );
}

function Guestbook() {
  const g = inv.guestbook;
  const f = useGuestbook();
  return (
    <Card title={g.heading} tight>
      <p className="cz-small cz-center cz-italic">{g.sub}</p>
      {f.sent || f.full ? (
        <div className="cz-done">
          <Sampaguita size={56} />
          <p className="cz-venue">{g.thanks}</p>
          {!f.full && (
            <button type="button" className="cz-link" onClick={() => f.setSent(false)}>
              Sumulat muli
            </button>
          )}
        </div>
      ) : (
        <form
          className="cz-form"
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <label>
            <span className="cz-caps">Pangalan</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <label>
            <span className="cz-caps">Mensahe</span>
            <textarea rows={4} placeholder={g.placeholder} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
            {f.errors.message && <em>{f.errors.message}</em>}
          </label>
          <label className="cz-check">
            <input type="checkbox" checked={f.shareable} onChange={(e) => f.setShareable(e.target.checked)} />
            <span className="cz-small">{g.shareLabel}</span>
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="cz-btn cz-btn-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Ipinapadala…' : g.submitLabel}
          </button>
          <p className="cz-caps cz-center">{g.privacyNote}</p>
        </form>
      )}
    </Card>
  );
}

function Farewell() {
  return (
    <Card>
      <Garland count={7} />
      <p className="cz-small cz-center cz-italic cz-farewell">{inv.wording.closing}</p>
      <p className="cz-caps cz-center">{inv.wording.closingSignoff}</p>
      <div className="cz-names is-small">
        <span>{inv.couple.one.first}</span>
        <em>at</em>
        <span>{inv.couple.two.first}</span>
      </div>
      <p className="cz-caps cz-center">{inv.wedding.short}</p>
    </Card>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function CapizApp() {
  useFonts('family=Allura&family=Cinzel:wght@400;600&family=EB+Garamond:ital,wght@0,400;0,500;1,400');
  const [stage, setStage] = useState<'closed' | 'opening' | 'open'>('closed');
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const music = useAmbientMusic();

  const panels = useMemo(() => {
    const list: { id: string; label: string; el: (active: boolean) => ReactNode }[] = [
      { id: 'paanyaya', label: phase === 'after' ? 'Salamat' : 'Paanyaya', el: () => <Invitation /> },
    ];
    if (phase === 'day') list.push({ id: 'programa', label: 'Programa', el: () => <Schedule /> });
    if (phase === 'before') list.push({ id: 'petsa', label: 'Petsa', el: (a) => <SaveTheDate active={a} /> });
    list.push(
      { id: 'kuwento', label: 'Kuwento', el: (a) => <Story active={a} /> },
      ...(gallery().photos.length ? [{ id: 'larawan', label: 'Mga Larawan', el: (a: boolean) => <Larawan active={a} /> }] : []),
      ...(gallery().film ? [{ id: 'pelikula', label: 'Pelikula', el: (a: boolean) => <Pelikula active={a} /> }] : []),
      { id: 'pagdiriwang', label: 'Pagdiriwang', el: () => <Details /> },
      { id: 'abay', label: 'Abay', el: () => <Entourage /> },
      { id: 'ninong', label: 'Ninong at Ninang', el: () => <Sponsors /> },
      { id: 'kasuotan', label: 'Kasuotan', el: () => <Attire /> },
    );
    if (phase !== 'after') list.push({ id: 'tugon', label: 'Tugon', el: () => <Rsvp /> });
    list.push({ id: 'mensahe', label: 'Mensahe', el: () => <Guestbook /> }, { id: 'paalam', label: 'Paalam', el: () => <Farewell /> });
    return list;
  }, []);

  const open = () => {
    if (stage !== 'closed') return;
    setStage('opening');
    if (inv.music.startOnOpen) music.play();
    window.setTimeout(() => setStage('open'), 2300);
  };

  // which panel is showing
  useEffect(() => {
    const el = track.current;
    if (!el || stage === 'closed') return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setIndex(Number((e.target as HTMLElement).dataset.i))),
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll('[data-i]').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [stage]);

  const go = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const n = Math.max(0, Math.min(panels.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  }, [panels.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stage !== 'open') return;
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, stage]);

  return (
    <div className={`cz-root is-${stage}`}>
      <div className="cz-bg" aria-hidden="true" />
      {stage !== 'closed' && (
        <main className="cz-main">
          <div className="cz-track" ref={track} data-track>
            {panels.map((p, i) => (
              <section key={p.id} className="cz-panel" data-i={i} aria-label={p.label}>
                {Math.abs(i - index) <= 2 ? p.el(i === index) : <div className="cz-card is-placeholder" />}
              </section>
            ))}
          </div>
          <nav className="cz-nav" aria-label="Pages">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous">
              <ChevronLeft size={20} />
            </button>
            <div className="cz-nav-mid">
              <p>{panels[index]?.label}</p>
              <div className="cz-dots">
                {panels.map((p, i) => (
                  <span key={p.id} className={i === index ? 'is-on' : undefined} />
                ))}
              </div>
            </div>
            <button type="button" onClick={() => go(index + 1)} disabled={index === panels.length - 1} aria-label="Next">
              <ChevronRight size={20} />
            </button>
          </nav>
        </main>
      )}
      {stage !== 'open' && <Window stage={stage} onOpen={open} />}
      <button
        type="button"
        className="cz-music"
        onClick={music.toggle}
        aria-pressed={music.playing}
        aria-label={`${music.playing ? 'Pause' : 'Play'} ${inv.music.title}`}
      >
        {music.playing ? <Pause size={16} /> : <Music2 size={16} />}
      </button>
    </div>
  );
}
