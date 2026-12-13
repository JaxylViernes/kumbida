/**
 * STARLIGHT — a night-sky invitation.
 * Opening: touch the brightest star and a constellation draws itself.
 * Then the guest drifts down through the night: the real moon on the wedding
 * night, the story told in moon phases, and RSVPs sent off as shooting stars.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { MapPin, Music2, Pause } from 'lucide-react';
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
  useReveal,
  useRsvp,
} from '../../invitation/kit';
import { deviceKey, readLocal, writeLocal } from '../../invitation/lib/backend';
import { Lightbox } from '../../invitation/stationery';
import './starlight.css';

/** the scalloped edge of a foil sticker */
const SEAL_EDGE =
  Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 ? 50 : 55;
    return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ') + ' Z';

// ── The sky ─────────────────────────────────────────────────────────────────

/** Deterministic random numbers so the sky looks the same every visit. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** A star named after a guest, at a spot decided by their name. */
export function starFor(name: string) {
  let h = 2166136261;
  for (const c of name.toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const u = (h >>> 0) / 4294967295;
  const v = ((h >>> 11) & 0xffff) / 0xffff;
  const ra = u * 24;
  const dec = v * 120 - 40;
  return {
    // keep clear of the centred titles: the left or right edge of the upper sky
    x: u < 0.5 ? 5 + u * 30 : 58 + (u - 0.5) * 30,
    y: 6 + v * 22,
    label: `RA ${Math.floor(ra)}h ${two(Math.floor((ra % 1) * 60))}m · Dec ${dec >= 0 ? '+' : '−'}${Math.abs(Math.floor(dec))}° ${two(Math.floor((Math.abs(dec) % 1) * 60))}′`,
  };
}

const STAR_KEY = () => deviceKey('my-star');

/**
 * Three layers of stars drawn with box-shadows (one element each — very cheap).
 * The layers drift at different speeds as you scroll, for depth.
 */
function Sky({ layerRefs }: { layerRefs: React.MutableRefObject<(HTMLSpanElement | null)[]> }) {
  const layers = useMemo(() => {
    const r = rng(20271016);
    const w = Math.max(window.innerWidth, 400);
    const h = Math.max(window.innerHeight, 700) * 1.7;
    const make = (n: number, color: string) =>
      Array.from({ length: n }, () => `${Math.round(r() * w)}px ${Math.round(r() * h)}px ${color}`).join(',');
    return [make(170, 'rgb(255 255 255 / .55)'), make(70, 'rgb(255 248 225 / .85)'), make(22, '#fff')];
  }, []);
  const [mine, setMine] = useState(() => readLocal<{ name: string }>(STAR_KEY()));
  useEffect(() => {
    const on = () => setMine(readLocal<{ name: string }>(STAR_KEY()));
    window.addEventListener('sl-star', on);
    return () => window.removeEventListener('sl-star', on);
  }, []);
  const star = mine ? starFor(mine.name) : null;
  return (
    <div className="sl-sky" aria-hidden="true">
      {layers.map((l, i) => (
        <span key={i} className="sl-layer" ref={(el) => (layerRefs.current[i] = el)}>
          <span className={`sl-stars sl-s${i + 1}`} style={{ boxShadow: l }} />
        </span>
      ))}
      {star && (
        <span className="sl-mystar" style={{ left: `${star.x}%`, top: `${star.y}%` }}>
          <i />
          <small>{mine!.name}</small>
        </span>
      )}
      <span className="sl-shoot" />
      <span className="sl-shoot sl-shoot-2" />
      <div className="sl-haze" />
    </div>
  );
}

// ── The moon ────────────────────────────────────────────────────────────────

const SYNODIC = 29.530588853;
/** Days since the last new moon at a moment in time (reference: new moon of 6 Jan 2000). */
const moonAge = (t: number) => {
  const days = t / 86_400_000 - Date.UTC(2000, 0, 6, 18, 14) / 86_400_000;
  return ((days % SYNODIC) + SYNODIC) % SYNODIC;
};

function phaseName(age: number) {
  const f = age / SYNODIC;
  if (f < 0.03 || f > 0.97) return 'a new moon';
  if (f < 0.22) return 'a waxing crescent';
  if (f < 0.28) return 'a first-quarter moon';
  if (f < 0.47) return 'a waxing gibbous moon';
  if (f < 0.53) return 'a full moon';
  if (f < 0.72) return 'a waning gibbous moon';
  if (f < 0.78) return 'a last-quarter moon';
  return 'a waning crescent';
}

/** A moon drawn at a given age (0 = new, 14.8 = full). */
function Moon({ age, size = 120, glow = false }: { age: number; size?: number; glow?: boolean }) {
  const k = Math.cos((2 * Math.PI * age) / SYNODIC); // 1 = new, -1 = full
  const waxing = age < SYNODIC / 2;
  const rx = Math.abs(k) * 50;
  const outer = waxing ? 1 : 0;
  const term = waxing ? (k > 0 ? 0 : 1) : k > 0 ? 1 : 0;
  const lit = `M50 0 A50 50 0 0 ${outer} 50 100 A${rx.toFixed(2)} 50 0 0 ${term} 50 0 Z`;
  return (
    <svg viewBox="-6 -6 112 112" width={size} height={size} className={glow ? 'sl-moon is-glow' : 'sl-moon'} aria-hidden="true">
      <defs>
        <radialGradient id="sl-moonlit" cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#FFFBEF" />
          <stop offset=".7" stopColor="#EADFC4" />
          <stop offset="1" stopColor="#CDBF9E" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill="#1B2547" stroke="rgb(199 204 214 / .25)" strokeWidth=".8" />
      <path d={lit} fill="url(#sl-moonlit)" />
      <g fill="rgb(150 135 100 / .18)">
        <circle cx="36" cy="34" r="7" />
        <circle cx="62" cy="58" r="10" />
        <circle cx="44" cy="70" r="5" />
        <circle cx="68" cy="30" r="4" />
      </g>
    </svg>
  );
}

// ── Opening: the constellation ──────────────────────────────────────────────

// a heart-shaped asterism; the last point is the bright star in the middle
const STARS: [number, number][] = [
  [150, 250],
  [92, 196],
  [58, 140],
  [66, 88],
  [108, 62],
  [150, 98],
  [192, 62],
  [234, 88],
  [242, 140],
  [208, 196],
];

/**
 * Touch and hold the brightest star — make a wish. The constellation draws
 * itself while you hold; let go too early and it fades back.
 */
function Constellation({ stage, onOpen }: { stage: 'closed' | 'opening' | 'open'; onOpen: () => void }) {
  const path = STARS.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ') + ' Z';
  const g = greeting();
  const [holding, setHolding] = useState(false);
  const [nudge, setNudge] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const start = () => {
    if (stage !== 'closed' || timer.current) return;
    setHolding(true);
    setNudge(false);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      onOpen();
    }, 1400);
  };
  const stop = () => {
    if (!timer.current) return;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
    setNudge(true);
  };

  return (
    <div className={`sl-intro is-${stage}${holding ? ' is-holding' : ''}`}>
      <p className="sl-caps sl-intro-top">{g ?? inv.wording.together}</p>
      <h1 className="sl-intro-title">{inv.wording.envelopeTitle}</h1>
      <button
        type="button"
        data-open
        className="sl-const"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          start();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && stage === 'closed' && onOpen()}
        disabled={stage !== 'closed'}
        aria-label="Touch and hold the brightest star to make a wish and open the invitation"
      >
        <svg viewBox="0 0 300 300" aria-hidden="true">
          <path d={path} className="sl-const-line" pathLength={1} />
          {STARS.map(([x, y], i) => (
            <g key={i} className="sl-const-star" style={{ ['--d' as string]: `${i * 0.09}s` }}>
              <circle cx={x} cy={y} r={i % 3 ? 2.2 : 3} />
            </g>
          ))}
          <circle cx="150" cy="150" r="34" className="sl-ring-track" />
          <circle cx="150" cy="150" r="34" className="sl-ring" pathLength={1} />
          <g className="sl-bright">
            <circle cx="150" cy="150" r="22" className="sl-bright-halo" />
            <path d="M150 128 L153 147 L172 150 L153 153 L150 172 L147 153 L128 150 L147 147 Z" />
            <circle cx="150" cy="150" r="4.5" />
          </g>
        </svg>
        <span className="sl-const-names">
          {inv.couple.one.first} <i>&amp;</i> {inv.couple.two.first}
        </span>
      </button>
      <p className="sl-caps sl-intro-hint">{nudge ? 'Hold a little longer… make a wish' : holding ? 'Make a wish…' : inv.wording.envelopeHint}</p>
      <p className="sl-caps sl-intro-date">{inv.wedding.short}</p>
    </div>
  );
}

// ── Sections ────────────────────────────────────────────────────────────────

function Section({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section id={`sl-${id}`} data-section={id} className={`sl-section ${className}`}>
      <div className="sl-inner">{children}</div>
    </section>
  );
}

const Twinkle = () => (
  <svg viewBox="-10 -10 20 20" className="sl-twinkle" aria-hidden="true">
    <path d="M0 -9 L1.6 -1.6 L9 0 L1.6 1.6 L0 9 L-1.6 1.6 L-9 0 L-1.6 -1.6 Z" />
  </svg>
);

const Heading = ({ eyebrow, children }: { eyebrow?: string; children: ReactNode }) => (
  <div className="sl-heading" data-reveal>
    {eyebrow && <p className="sl-caps">{eyebrow}</p>}
    <h2>{children}</h2>
    <Twinkle />
  </div>
);

function Hero() {
  const after = phase === 'after';
  // the card arrives under a sheet of starry vellum, held by a gold foil star seal
  const [peeled, setPeeled] = useState(false);
  return (
    <Section id="hero" className="sl-hero">
      <div className={`sl-paper-wrap${peeled ? ' is-peeled' : ''}`}>
      <div className="sl-paper">
        <span className="sl-paper-corner is-tl" aria-hidden="true">✦</span>
        <span className="sl-paper-corner is-tr" aria-hidden="true">✦</span>
        <span className="sl-paper-corner is-bl" aria-hidden="true">✦</span>
        <span className="sl-paper-corner is-br" aria-hidden="true">✦</span>
      <p className="sl-caps" data-reveal>
        {after ? inv.thankYou.heading : inv.wording.together}
      </p>
      <h1 className="sl-names" data-reveal>
        <span>{inv.couple.one.first}</span>
        <i>&amp;</i>
        <span>{inv.couple.two.first}</span>
      </h1>
      <p className="sl-lead" data-reveal>
        {after ? inv.thankYou.message : inv.wording.invite}
      </p>
      <div className="sl-dateline" data-reveal>
        <span>{inv.wedding.weekday}</span>
        <strong>{inv.wedding.day}</strong>
        <span>
          {inv.wedding.month} {inv.wedding.year}
        </span>
      </div>
      <p className="sl-body sl-center" data-reveal>
        {inv.wedding.timeWords}
        <br />
        <span className="sl-gold">{inv.wedding.venueShort}</span> · {inv.wedding.cityShort}
      </p>
      </div>
      <span className="sl-vellum" aria-hidden="true">
        <span>
          {inv.couple.initials[0]} ✦ {inv.couple.initials[1]}
        </span>
      </span>
      <button type="button" className="sl-seal" onClick={() => setPeeled(true)} disabled={peeled} aria-label="Peel the star seal to open">
        <svg viewBox="-60 -60 120 120" aria-hidden="true">
          <defs>
            <radialGradient id="sl-seal-foil" cx="35%" cy="30%" r="80%">
              <stop offset="0" stopColor="#fff6d8" />
              <stop offset=".35" stopColor="#e7c983" />
              <stop offset=".7" stopColor="#b8924a" />
              <stop offset="1" stopColor="#8a6a2e" />
            </radialGradient>
          </defs>
          <path d={SEAL_EDGE} fill="url(#sl-seal-foil)" />
          <circle r="42" fill="none" stroke="#fff3cf" strokeOpacity=".7" strokeWidth="1" />
          <circle r="38" fill="none" stroke="#8a6a2e" strokeOpacity=".6" strokeWidth=".8" strokeDasharray="1.5 2.5" />
          <path d="M0 -26 L6 -8 L25 -8 L10 3 L16 22 L0 11 L-16 22 L-10 3 L-25 -8 L-6 -8 Z" fill="#8a6a2e" opacity=".55" transform="translate(1 1.5)" />
          <path d="M0 -26 L6 -8 L25 -8 L10 3 L16 22 L0 11 L-16 22 L-10 3 L-25 -8 L-6 -8 Z" fill="#f5dc9c" />
          <path d="M-30 -30 A42 42 0 0 1 20 -38" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </button>
      {!peeled && <span className="sl-seal-hint">Peel the star seal</span>}
      </div>
      <p className="sl-caps sl-scrollhint">{inv.wording.swipeHint} ↓</p>
    </Section>
  );
}

function TheNight({ active }: { active: boolean }) {
  const t = new Date(inv.wedding.iso).getTime();
  const age = moonAge(t);
  const pct = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2) * 100);
  const c = useCountdown(inv.wedding.iso, active);
  return (
    <Section id="night">
      <Heading eyebrow={inv.calendar.heading}>The night of</Heading>
      <div className="sl-moonwrap sl-scrub-moon is-big" data-reveal>
        <svg viewBox="0 0 200 200" className="sl-chart is-spin" aria-hidden="true">
          <circle cx="100" cy="100" r="98" />
          <circle cx="100" cy="100" r="84" strokeDasharray="1 5" />
          {Array.from({ length: 36 }, (_, k) => {
            const a = (k / 36) * Math.PI * 2;
            const l = k % 3 ? 4 : 9;
            return <line key={k} x1={100 + Math.cos(a) * (98 - l)} y1={100 + Math.sin(a) * (98 - l)} x2={100 + Math.cos(a) * 98} y2={100 + Math.sin(a) * 98} />;
          })}
        </svg>
        <Moon age={age} size={170} glow />
      </div>
      <p className="sl-lead" data-reveal>
        On {inv.wedding.month} {inv.wedding.day}, the sky will hold {phaseName(age)} — {pct}% lit, just for us.
      </p>
      {!c.done && (
        <div className="sl-count" data-reveal>
          <div>
            <strong>{c.days}</strong>
            <span>nights to go</span>
          </div>
          <p>
            {two(c.hours)}:{two(c.minutes)}:{two(c.seconds)}
          </p>
        </div>
      )}
      <div className="sl-row" data-reveal>
        <a className="sl-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
        <button type="button" className="sl-btn" onClick={downloadIcs}>
          Apple · Outlook
        </button>
      </div>
    </Section>
  );
}

/** Drag the moon from new to full — each phase reveals a chapter of the story. */
function Story() {
  const s = inv.story;
  const ms = s.moments;
  const n = ms.length;
  const [v, setV] = useState(0);
  const i = Math.round(v);
  const age = 0.4 + (v / Math.max(1, n - 1)) * 14.37;
  const m = ms[i];
  return (
    <Section id="story">
      <Heading eyebrow={s.subheading}>{s.heading}</Heading>
      <div className="sl-scrub" data-reveal>
        <div className="sl-scrub-moon">
          <svg viewBox="0 0 200 200" className="sl-chart" aria-hidden="true">
            <circle cx="100" cy="100" r="96" />
            <circle cx="100" cy="100" r="80" strokeDasharray="1 5" />
            {Array.from({ length: 24 }, (_, k) => {
              const a = (k / 24) * Math.PI * 2;
              return <line key={k} x1={100 + Math.cos(a) * 90} y1={100 + Math.sin(a) * 90} x2={100 + Math.cos(a) * 96} y2={100 + Math.sin(a) * 96} />;
            })}
          </svg>
          <Moon age={age} size={150} glow />
        </div>
        <div key={i} className="sl-chapter">
          <p className="sl-caps">
            {m.when} · <span className="sl-gold">{m.title}</span>
          </p>
          <p className="sl-lead">{m.text}</p>
          <p className="sl-note">— {m.note}</p>
        </div>
        <input
          type="range"
          className="sl-range"
          min={0}
          max={n - 1}
          step={0.01}
          value={v}
          onChange={(e) => setV(Number(e.target.value))}
          onPointerUp={() => setV(Math.round(v))}
          onKeyUp={() => setV(Math.round(v))}
          aria-label="Wax the moon through our story"
          aria-valuetext={m.title}
        />
        <div className="sl-ticks">
          {ms.map((mo, k) => (
            <button key={mo.title} type="button" className={k === i ? 'is-on' : undefined} onClick={() => setV(k)}>
              <Moon age={0.4 + (k / Math.max(1, n - 1)) * 14.37} size={22} />
              <span>{mo.title}</span>
            </button>
          ))}
        </div>
        <p className="sl-caps sl-faint">drag the moon through our story</p>
      </div>
    </Section>
  );
}

/** made-up but steady sky coordinates for each photo, like a star catalogue */
const coords = (i: number) => {
  const ra = (i * 37 + 4) % 24;
  const m = (i * 23 + 11) % 60;
  const dec = ((i * 29 + 7) % 80) - 30;
  return `RA ${two(ra)}h ${two(m)}m · DEC ${dec >= 0 ? '+' : '−'}${two(Math.abs(dec))}°`;
};

/**
 * The observatory: photos seen one at a time through a telescope eyepiece
 * (swipe to turn the telescope), and the couple's film rising as a full moon.
 */
function Observatory() {
  const { photos, film } = useMemo(gallery, []);
  const [open, setOpen] = useState<number | null>(null);
  const [at, setAt] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const items = film ? [...photos, film] : photos;

  // which photo is centred in the eyepiece
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setAt(Number((e.target as HTMLElement).dataset.i))),
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll('[data-i]').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.5 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  const go = (i: number) => {
    const el = track.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  return (
    <Section id="gallery" className="sl-observatory">
      <Heading eyebrow="Through the telescope">Our Observatory</Heading>
      {photos.length > 0 && (
        <>
          <div className="sl-scope" data-reveal>
            <div className="sl-scope-track" ref={track}>
              {photos.map((p, i) => (
                <button key={p.src} type="button" data-i={i} className={`sl-eyepiece${i === at ? ' is-on' : ''}`} onClick={() => (i === at ? setOpen(i) : go(i))} aria-label={`${p.title}${i === at ? ' — open' : ''}`}>
                  <img src={p.src} alt="" loading="lazy" draggable={false} />
                  <svg viewBox="-100 -100 200 200" className="sl-reticle" aria-hidden="true">
                    <circle r="97" />
                    <circle r="62" className="is-faint" />
                    <path d="M0 -97 V-70 M0 97 V70 M-97 0 H-70 M97 0 H70 M-6 0 H6 M0 -6 V6" />
                    {Array.from({ length: 72 }, (_, k) => {
                      const a = (k / 72) * Math.PI * 2;
                      const r2 = k % 6 ? 93 : 89;
                      return <path key={k} d={`M${(Math.cos(a) * 97).toFixed(1)} ${(Math.sin(a) * 97).toFixed(1)} L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}`} />;
                    })}
                  </svg>
                </button>
              ))}
            </div>
            <div className="sl-scope-meta" aria-live="polite">
              <p className="sl-caps">
                Object {two(at + 1)} <span>·</span> {coords(at)}
              </p>
              <p className="sl-scope-title">{photos[at]?.title}</p>
              {photos[at]?.caption && <p className="sl-scope-cap">{photos[at].caption}</p>}
            </div>
            <div className="sl-scope-dots" role="tablist" aria-label="Photos">
              {photos.map((p, i) => (
                <button key={p.src} type="button" role="tab" aria-selected={i === at} aria-label={p.title} className={i === at ? 'is-on' : undefined} onClick={() => go(i)} />
              ))}
            </div>
          </div>
          <p className="sl-caps sl-hint">swipe to turn the telescope · tap to look closer</p>
        </>
      )}
      {film && (
        <figure className="sl-moonreel" data-reveal>
          <button type="button" className="sl-moonreel-disc" onClick={() => setOpen(items.length - 1)} aria-label={`Play our film: ${film.title}`}>
            <video ref={video} src={film.video} poster={film.src} muted loop playsInline preload="none" />
            <span className="sl-moonreel-shadow" aria-hidden="true" />
            <span className="sl-moonreel-play" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M9 7 L17 12 L9 17 Z" />
              </svg>
            </span>
          </button>
          <span className="sl-moonreel-orbit" aria-hidden="true" />
          <figcaption>
            <span className="sl-caps">{film.title}</span>
            {film.caption && <span className="sl-scope-cap">{film.caption}</span>}
          </figcaption>
        </figure>
      )}
      {open !== null && <Lightbox items={items} start={open} onClose={() => setOpen(null)} className="sl-lb" />}
    </Section>
  );
}

function Venue({ v }: { v: typeof inv.details.ceremony }) {
  return (
    <div className="sl-card" data-reveal>
      <p className="sl-caps">{v.label}</p>
      <h3>{v.name}</h3>
      <p className="sl-gold sl-time">{v.time}</p>
      <p className="sl-body">{v.address.join(', ')}</p>
      <a className="sl-link" href={mapsLink(v)} target="_blank" rel="noreferrer">
        <MapPin size={13} /> {inv.details.directionsLabel}
      </a>
    </div>
  );
}

function Evening() {
  const d = inv.details;
  const w = inv.weddingDay;
  return (
    <Section id="evening">
      <Heading eyebrow={phase === 'day' ? w.greeting : d.ceremony.date}>{d.heading}</Heading>
      <div className="sl-venues">
        <Venue v={d.ceremony} />
        <Venue v={d.reception} />
      </div>
      <p className="sl-caps sl-center sl-mt" data-reveal>
        {w.scheduleHeading}
      </p>
      <ul className="sl-timeline" data-reveal>
        {w.schedule.map((s) => (
          <li key={s.time}>
            <span className="sl-gold">{s.time}</span>
            <p>{s.title}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function People() {
  const e = inv.entourage;
  const col = (label: string, list: string[]) => (
    <div>
      <p className="sl-caps">{label}</p>
      {list.map((n) => (
        <p key={n} className="sl-name">
          {n}
        </p>
      ))}
    </div>
  );
  return (
    <Section id="people">
      <Heading eyebrow="the stars around us">{e.heading}</Heading>
      <div className="sl-grid2" data-reveal>
        {col(e.parents.oneLabel, e.parents.one)}
        {col(e.parents.twoLabel, e.parents.two)}
      </div>
      <div className="sl-honor" data-reveal>
        <div>
          <p className="sl-caps">{e.honor.oneLabel}</p>
          <p className="sl-big">{e.honor.one}</p>
        </div>
        <Twinkle />
        <div>
          <p className="sl-caps">{e.honor.twoLabel}</p>
          <p className="sl-big">{e.honor.two}</p>
        </div>
      </div>
      <div className="sl-grid2" data-reveal>
        {col(e.attendants.oneLabel, e.attendants.one)}
        {col(e.attendants.twoLabel, e.attendants.two)}
      </div>
      <p className="sl-caps sl-center sl-mt" data-reveal>
        {e.principalSponsorsLabel}
      </p>
      <div className="sl-sponsors" data-reveal>
        {e.principalSponsors.map(([a, b]) => (
          <p key={a}>
            <span>{a}</span>
            <i>✦</i>
            <span>{b}</span>
          </p>
        ))}
      </div>
      <div className="sl-grid3" data-reveal>
        {e.secondarySponsors.map((s) => (
          <div key={s.role}>{col(s.role, s.names)}</div>
        ))}
      </div>
    </Section>
  );
}

function Attire() {
  const d = inv.dressCode;
  return (
    <Section id="attire">
      <Heading eyebrow={d.style}>{d.heading}</Heading>
      <div className="sl-planets" data-reveal>
        {d.palette.map((s, i) => (
          <div key={s.hex} style={{ ['--i' as string]: i }}>
            <span style={{ background: `radial-gradient(circle at 32% 30%, #ffffff55, transparent 45%), ${s.hex}`, boxShadow: `0 0 28px ${s.hex}66` }} />
            <small>{s.name}</small>
          </div>
        ))}
      </div>
      <div className="sl-grid2 sl-mt" data-reveal>
        <div>
          <p className="sl-caps">{d.ladies.label}</p>
          <p className="sl-body">{d.ladies.text}</p>
        </div>
        <div>
          <p className="sl-caps">{d.gentlemen.label}</p>
          <p className="sl-body">{d.gentlemen.text}</p>
        </div>
      </div>
      <p className="sl-note sl-center sl-mt" data-reveal>
        {d.note}
      </p>
    </Section>
  );
}

function Wish() {
  const r = inv.rsvp;
  const f = useRsvp();
  // a star is named after every guest who replies — it stays in their sky
  useEffect(() => {
    if (f.reply && f.fresh) {
      writeLocal(STAR_KEY(), { name: f.reply.name });
      window.setTimeout(() => window.dispatchEvent(new Event('sl-star')), 1200);
    }
  }, [f.reply, f.fresh]);
  const star = f.reply ? starFor(f.reply.name) : null;
  return (
    <Section id="rsvp">
      <Heading eyebrow={`kindly reply by ${r.deadline}`}>{r.heading}</Heading>
      {f.reply && star ? (
        <div className="sl-card sl-done" data-reveal>
          {f.fresh && <span className="sl-wishstar" aria-hidden="true" />}
          <div className="sl-certificate">
            <p className="sl-caps">A star now carries your name</p>
            <svg viewBox="0 0 220 120" aria-hidden="true">
              <g className="sl-cert-grid">
                {[30, 60, 90].map((y) => (
                  <line key={y} x1="0" y1={y} x2="220" y2={y} />
                ))}
                {[44, 88, 132, 176].map((x) => (
                  <line key={x} x1={x} y1="0" x2={x} y2="120" />
                ))}
              </g>
              <circle cx={(star.x / 100) * 220} cy={20 + (star.y / 44) * 80} r="14" className="sl-cert-halo" />
              <path
                transform={`translate(${(star.x / 100) * 220} ${20 + (star.y / 44) * 80})`}
                d="M0 -9 L1.8 -1.8 L9 0 L1.8 1.8 L0 9 L-1.8 1.8 L-9 0 L-1.8 -1.8 Z"
                className="sl-cert-star"
              />
            </svg>
            <h3>{f.reply.name}</h3>
            <p className="sl-caps sl-gold">{star.label}</p>
          </div>
          <p className="sl-lead">{f.reply.attending ? r.thankYouAccept : r.thankYouDecline}</p>
          {!f.fresh && <p className="sl-body">{r.alreadyReplied}</p>}
          <p className="sl-caps sl-faint">look up — your star is in the sky above</p>
        </div>
      ) : (
        <form
          className="sl-card sl-form"
          data-reveal
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <label>
            <span className="sl-caps">Your name</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <div className="sl-choice" role="radiogroup" aria-label="Will you attend?">
            <button type="button" role="radio" aria-checked={f.attending === true} onClick={() => f.setAttending(true)}>
              ✦ {r.acceptLabel}
            </button>
            <button type="button" role="radio" aria-checked={f.attending === false} onClick={() => f.setAttending(false)}>
              {r.declineLabel}
            </button>
          </div>
          {f.errors.attending && <em>{f.errors.attending}</em>}
          {f.attending && f.maxGuests > 1 && (
            <div>
              <span className="sl-caps">Stars in your party · up to {f.maxGuests}</span>
              <div className="sl-seats">
                {Array.from({ length: f.maxGuests }, (_, i) => (
                  <button key={i} type="button" aria-pressed={f.guests >= i + 1} aria-label={`${i + 1}`} onClick={() => f.setGuests(i + 1)}>
                    ✦
                  </button>
                ))}
                <span className="sl-gold">{f.guests}</span>
              </div>
              {f.errors.guests && <em>{f.errors.guests}</em>}
            </div>
          )}
          <label>
            <span className="sl-caps">A wish for us (optional)</span>
            <textarea rows={3} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="sl-btn sl-btn-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Sending to the stars…' : r.submitLabel}
          </button>
          <p className="sl-caps sl-faint sl-center">replying names a star after you</p>
        </form>
      )}
    </Section>
  );
}

function Messages() {
  const g = inv.guestbook;
  const f = useGuestbook();
  return (
    <Section id="guestbook">
      <Heading eyebrow={g.sub}>{g.heading}</Heading>
      {f.sent || f.full ? (
        <div className="sl-card sl-done" data-reveal>
          {f.sent && <span className="sl-wishstar" aria-hidden="true" />}
          <Twinkle />
          <h3>{g.thanks}</h3>
          {!f.full && (
            <button type="button" className="sl-link" onClick={() => f.setSent(false)}>
              Write another
            </button>
          )}
        </div>
      ) : (
        <form
          className="sl-card sl-form"
          data-reveal
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <label>
            <span className="sl-caps">Your name</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <label>
            <span className="sl-caps">Your message</span>
            <textarea rows={4} placeholder={g.placeholder} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
            {f.errors.message && <em>{f.errors.message}</em>}
          </label>
          <label className="sl-check">
            <input type="checkbox" checked={f.shareable} onChange={(e) => f.setShareable(e.target.checked)} />
            <span className="sl-body">{g.shareLabel}</span>
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="sl-btn sl-btn-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Sending…' : g.submitLabel}
          </button>
          <p className="sl-caps sl-center">{g.privacyNote}</p>
        </form>
      )}
    </Section>
  );
}

function Farewell() {
  return (
    <Section id="farewell" className="sl-hero">
      <Moon age={14.77} size={110} glow />
      <p className="sl-lead" data-reveal>
        {inv.wording.closing}
      </p>
      <p className="sl-caps" data-reveal>
        {inv.wording.closingSignoff}
      </p>
      <h2 className="sl-names is-small" data-reveal>
        <span>{inv.couple.one.first}</span>
        <i>&amp;</i>
        <span>{inv.couple.two.first}</span>
      </h2>
      <p className="sl-caps" data-reveal>
        {inv.wedding.short}
      </p>
    </Section>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function StarlightApp() {
  useFonts('family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400;1,6..96,500&family=Josefin+Sans:wght@300;400');
  const [stage, setStage] = useState<'closed' | 'opening' | 'open'>('closed');
  const [active, setActive] = useState('hero');
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const music = useAmbientMusic();
  useReveal(scroller, [stage]);

  const sections = useMemo(() => {
    const ids = ['hero'];
    if (phase === 'before') ids.push('night');
    ids.push('story');
    if (gallery().photos.length || gallery().film) ids.push('gallery');
    ids.push('evening', 'people', 'attire');
    if (phase !== 'after') ids.push('rsvp');
    ids.push('guestbook', 'farewell');
    return ids;
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el || stage === 'closed') return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive((e.target as HTMLElement).dataset.section!)),
      { root: el, threshold: 0.45 },
    );
    el.querySelectorAll('[data-section]').forEach((n) => io.observe(n));
    // depth: the three star layers drift at different speeds (transform only)
    const speeds = [0.03, 0.07, 0.12];
    const max = window.innerHeight * 0.65;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = el.scrollTop;
        layerRefs.current.forEach((l, i) => {
          if (l) l.style.transform = `translate3d(0, ${-Math.min(max, y * speeds[i])}px, 0)`;
        });
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [stage]);

  const open = () => {
    if (stage !== 'closed') return;
    setStage('opening');
    if (inv.music.startOnOpen) music.play();
    window.setTimeout(() => setStage('open'), 3200);
  };

  // tap anywhere on the sky and a little star bursts there
  const sparkle = (e: React.PointerEvent) => {
    if (stage !== 'open') return;
    if ((e.target as HTMLElement).closest('button, a, input, textarea, label, form, .sl-card')) return;
    const id = Date.now() + Math.random();
    setBursts((b) => [...b.slice(-5), { id, x: e.clientX, y: e.clientY }]);
    window.setTimeout(() => setBursts((b) => b.filter((p) => p.id !== id)), 1300);
  };

  const render: Record<string, ReactNode> = {
    hero: <Hero key="hero" />,
    night: <TheNight key="night" active={active === 'night'} />,
    story: <Story key="story" />,
    gallery: <Observatory key="gallery" />,
    evening: <Evening key="evening" />,
    people: <People key="people" />,
    attire: <Attire key="attire" />,
    rsvp: <Wish key="rsvp" />,
    guestbook: <Messages key="guestbook" />,
    farewell: <Farewell key="farewell" />,
  };

  return (
    <div className={`sl-root is-${stage}`} onPointerDown={sparkle}>
      <Sky layerRefs={layerRefs} />
      {stage !== 'closed' && (
        <div className="sl-scroll" ref={scroller} data-track>
          {sections.map((id) => render[id])}
        </div>
      )}
      {bursts.map((b) => (
        <span key={b.id} className="sl-burst" style={{ left: b.x, top: b.y }} aria-hidden="true">
          {Array.from({ length: 8 }, (_, k) => (
            <i key={k} style={{ ['--r' as string]: `${k * 45}deg` }} />
          ))}
        </span>
      ))}
      {stage === 'open' && (
        <nav className="sl-nav" aria-label="Sections">
          {sections.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={id}
              className={id === active ? 'is-on' : undefined}
              onClick={() => document.getElementById(`sl-${id}`)?.scrollIntoView({ behavior: 'smooth' })}
            />
          ))}
        </nav>
      )}
      {stage !== 'open' && <Constellation stage={stage} onOpen={open} />}
      <button
        type="button"
        className="sl-music"
        onClick={music.toggle}
        aria-pressed={music.playing}
        aria-label={`${music.playing ? 'Pause' : 'Play'} ${inv.music.title}`}
      >
        {music.playing ? <Pause size={15} /> : <Music2 size={15} />}
      </button>
    </div>
  );
}
