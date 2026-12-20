/**
 * ISLA — a sunset beach wedding invitation.
 * A glass bottle has washed up on the sand. Tap the cork and the rolled
 * letter slides out and unrolls; then the beach gives way to a golden-hour
 * sea framed by palms. As the guest scrolls, the whole invitation passes from
 * golden hour to dusk to a starlit night: the sun sinks into the sea, the sky
 * turns lilac then indigo, stars come out and the moon rises. The story
 * arrives as postcards, photos sit in sunset arches, the venues are joined by
 * a sailing route, the day is timed by the sun's height, the palette is sea
 * glass, the RSVP is written in the sand, and wishes are cast out in bottles.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { MapPin, Music2, Pause } from 'lucide-react';
import {
  downloadIcs,
  gallery,
  googleCalendarUrl,
  greeting,
  guest,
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
import { Lightbox } from '../../invitation/stationery';
import { Boat, Bottle, CabanaIcon, ChapelIcon, Cloud, Fish, Footprints, MiniBottle, Palm, Seaweed, Shell, Stamp, Starfish, TreasureMap, WaveRule } from './Scene';
import './isla.css';

type Stage = 'closed' | 'opening' | 'open';

/** "16:00" in the wedding's own time → "4:00 PM" */
function clock() {
  const m = inv.wedding.iso.match(/T(\d{2}):(\d{2})/);
  if (!m) return '';
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

const css = (o: Record<string, string | number>) => o as CSSProperties;

/** a small seeded random, for the stars */
function rnd(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// ── The sky, from golden hour to night ──────────────────────────────────────

const CLOUDS = [
  { top: 9, left: -8, w: 62, kind: 0, d: 0 },
  { top: 20, left: 52, w: 54, kind: 2, d: 1 },
  { top: 33, left: -14, w: 46, kind: 1, d: 2 },
  { top: 44, left: 60, w: 40, kind: 0, d: 3 },
  { top: 52, left: 10, w: 30, kind: 1, d: 4 },
];

function Sky() {
  const stars = useMemo(() => {
    const r = rnd(42);
    return Array.from({ length: 80 }, () => `${(r() * 100).toFixed(2)}vw ${(r() * 58).toFixed(2)}vh 0 ${r() < 0.15 ? 1.2 : 0}px rgba(255,255,255,${(0.5 + r() * 0.5).toFixed(2)})`).join(',');
  }, []);
  return (
    <div className="il-sky" aria-hidden="true">
      <i className="il-sky-day" />
      <i className="il-sky-dusk" />
      <i className="il-sky-night" />
      <i className="il-stars" style={{ boxShadow: stars }} />
      {[12, 31, 58, 77, 88].map((x, i) => (
        <i key={x} className="il-twinkle" style={css({ left: `${x}%`, top: `${8 + ((i * 17) % 40)}%`, '--k': i })} />
      ))}
      <div className="il-shoots">
        <i />
        <i />
      </div>
      <i className="il-moon" />
      <div className="il-sun-wrap">
        <i className="il-sun-rays" />
        <i className="il-sun-glow" />
        <i className="il-sun" />
      </div>
      <div className="il-clouds">
        {CLOUDS.map((c, i) => (
          <Cloud key={i} kind={c.kind} className="il-cloud" style={css({ top: `${c.top}%`, left: `${c.left}%`, width: `${c.w}vw`, '--k': c.d })} />
        ))}
      </div>
      <div className="il-isles">
        <svg viewBox="0 0 400 40" preserveAspectRatio="none">
          <path d="M0 40 L0 30 Q30 18 62 26 Q84 10 116 24 Q134 28 150 40 Z M262 40 Q280 24 300 26 Q322 12 346 22 Q372 20 400 30 L400 40 Z" />
        </svg>
      </div>
      <div className="il-sea">
        <i className="il-sea-night" />
        <i className="il-swell is-a" />
        <i className="il-swell is-b" />
        <i className="il-swell is-c" />
        <div className="il-glints">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} style={css({ '--k': i, top: `${4 + i * 6.5}%`, width: `${46 - i * 3.6}%` })} />
          ))}
        </div>
        <div className="il-glints is-moon">
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} style={css({ '--k': i, top: `${3 + i * 7}%`, width: `${70 - i * 5}%` })} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── The bottle on the beach ─────────────────────────────────────────────────

function Shore({ stage, onOpen }: { stage: Stage; onOpen: () => void }) {
  const w = inv.wedding;
  return (
    <div className={`il-shore is-${stage}`} aria-hidden={stage === 'open'}>
      <p className="il-shore-title">{inv.wording.envelopeTitle}</p>
      <div className="il-beach">
        <i className="il-wet" aria-hidden="true" />
        <svg className="il-foam is-back" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0 H400 V14 Q376 26 350 18 T300 20 T246 16 T196 22 T140 16 T88 21 T36 16 T0 20 Z" />
        </svg>
        <svg className="il-foam" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0 H400 V18 Q380 30 356 22 T306 24 T252 20 T200 26 T148 20 T96 25 T44 20 T0 24 Z" />
        </svg>
        <Palm kind={1} className="il-palm-shadow" />
        <Footprints className="il-steps" />
        <Starfish className="il-starfish" />
        {[
          [10, 66, -20, '#F6A58E'],
          [86, 74, 15, '#F7D9C4'],
          [78, 40, 40, '#F6C177'],
        ].map(([x, y, rot, c], i) => (
          <span key={i} className="il-beach-bit" style={css({ left: `${x}%`, top: `${y}%`, '--r': `${rot}deg`, color: c })}>
            <Shell />
          </span>
        ))}
        <button type="button" className="il-bottle" onClick={onOpen} disabled={stage !== 'closed'} aria-label={inv.wording.envelopeHint}>
          <span className="il-bottle-body">
            <Bottle />
            <span className="il-pop" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <i key={i} style={css({ '--a': `${i * 36}deg`, '--k': i })} />
              ))}
            </span>
          </span>
          {guest.name && (
            <span className="il-tag">
              <small>{inv.wording.envelopeFor}</small>
              {guest.name}
            </span>
          )}
        </button>
        <i className="il-surge" aria-hidden="true" />
        <p className="il-hint">
          <span>{inv.wording.envelopeHint}</span>
        </p>
      </div>
      <div className="il-letter" role="img" aria-label={`${inv.couple.one.first} and ${inv.couple.two.first} — ${w.month} ${w.day}, ${w.year}`}>
        <i className="il-rod is-top" />
        <div className="il-letter-paper">
          <p className="il-caps">You are invited</p>
          <p className="il-letter-names">
            {inv.couple.one.first}
            <i>&amp;</i>
            {inv.couple.two.first}
          </p>
          <WaveRule />
          <p className="il-letter-date">
            {w.month} {w.day}, {w.year}
          </p>
          <p className="il-caps">{w.cityShort}</p>
        </div>
        <i className="il-rod is-bottom" />
      </div>
    </div>
  );
}

/** A wave that rolls over the whole screen and carries the guest inside. */
function Wipe() {
  const edge = 'M0 60 V30 Q50 0 100 26 T200 24 T300 28 T400 22 V60 Z';
  return (
    <div className="il-wipe" aria-hidden="true">
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="il-wipe-top">
        <path d={edge} />
      </svg>
      <div className="il-wipe-body" />
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="il-wipe-bottom">
        <path d={edge} />
      </svg>
    </div>
  );
}

// ── Hero ────────────────────────────────────────────────────────────────────

function Hero({ on }: { on: boolean }) {
  const w = inv.wedding;
  const hello = greeting();
  const ref = useRef<HTMLElement>(null);
  // the palms lean a little with the pointer or the phone's tilt
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const set = (x: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => el.style.setProperty('--px', x.toFixed(3)));
    };
    const move = (e: PointerEvent) => set((e.clientX / window.innerWidth - 0.5) * 2);
    const tilt = (e: DeviceOrientationEvent) => e.gamma != null && set(Math.max(-1, Math.min(1, e.gamma / 30)));
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('deviceorientation', tilt, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('deviceorientation', tilt);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <header className={`il-hero${on ? ' is-on' : ''}`} id="il-hero" ref={ref}>
      <Palm kind={0} className="il-palm is-l" />
      <Palm kind={2} className="il-palm is-r" flip />
      <Palm kind={1} className="il-palm is-far" />
      <div className="il-birds" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <svg key={i} viewBox="0 0 24 10" style={css({ '--k': i })}>
            <path d="M0 6 Q6 0 12 6 Q18 0 24 6" />
          </svg>
        ))}
      </div>
      <div className="il-hero-sky">
        {hello && <p className="il-hand il-hello">{hello}</p>}
        <p className="il-caps">{inv.wording.together}</p>
        <h1 className="il-names">
          <span>{inv.couple.one.first}</span>
          <i>&amp;</i>
          <span>{inv.couple.two.first}</span>
        </h1>
        <p className="il-invite">{inv.wording.invite}</p>
      </div>
      <div className="il-hero-sea">
        <div className="il-dateline">
          <span>{w.weekday}</span>
          <b>
            {w.month} {w.day}
          </b>
          <span>
            {w.year} · {clock()}
          </span>
        </div>
        <p className="il-caps">
          {w.venueShort}
          {w.cityShort ? ` · ${w.cityShort}` : ''}
        </p>
        <p className="il-scrollhint">
          {inv.wording.swipeHint}
          <svg viewBox="0 0 40 12" aria-hidden="true">
            <path d="M2 6 Q7 1 12 6 T22 6 T32 6 T38 6" />
          </svg>
        </p>
      </div>
    </header>
  );
}

// ── Shared section pieces ───────────────────────────────────────────────────

function Head({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <div className="il-head">
      {kicker && <p className="il-caps">{kicker}</p>}
      <h2 className="il-h">{title}</h2>
      <WaveRule />
    </div>
  );
}

/** A panel that the tide washes over as it arrives. */
function Panel({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <section id={`il-${id}`} className={`il-panel ${className ?? ''}`} data-reveal data-live>
      <div className="il-panel-in">{children}</div>
    </section>
  );
}

// ── Countdown: a boarding pass to the island ────────────────────────────────

function BoardingPass({ active }: { active: boolean }) {
  const c = useCountdown(inv.wedding.iso, active);
  const w = inv.wedding;
  const city = (w.cityShort || w.venueShort || 'Isla').split(/[ ,]/)[0];
  const code = city.slice(0, 3).toUpperCase();
  return (
    <section id="il-date" className="il-passwrap" data-reveal data-live>
      <div className="il-head is-light">
        <p className="il-caps">{inv.calendar.heading}</p>
        <h2 className="il-h">Your Ticket to the Shore</h2>
        <WaveRule />
      </div>
      <div className="il-pass">
        <div className="il-pass-main">
          <header className="il-pass-top">
            <span>Boarding pass</span>
            <span className="il-pass-brand">
              <Boat className="il-pass-boat" /> {inv.couple.initials[0]} &amp; {inv.couple.initials[1]} Island Line
            </span>
          </header>
          <div className="il-pass-route">
            <div>
              <small>From</small>
              <b>YOU</b>
              <span>wherever you are</span>
            </div>
            <span className="il-pass-path" aria-hidden="true">
              <i />
              <Boat className="il-pass-ship" />
            </span>
            <div>
              <small>To</small>
              <b>{code}</b>
              <span>{w.cityShort || w.venueShort}</span>
            </div>
          </div>
          <div className="il-pass-grid">
            <div>
              <small>Passenger</small>
              <b>{guest.name || 'Our dear guest'}</b>
            </div>
            <div>
              <small>Date</small>
              <b>
                {w.month.slice(0, 3)} {w.day}, {w.year}
              </b>
            </div>
            <div>
              <small>Boarding</small>
              <b>{clock()}</b>
            </div>
            <div>
              <small>Destination</small>
              <b>{w.venueShort}</b>
            </div>
          </div>
          <div className="il-pass-count">
            <small>{c.done ? inv.weddingDay.greeting : 'Departs in'}</small>
            {!c.done && (
              <div>
                {(
                  [
                    [c.days, 'days'],
                    [c.hours, 'hrs'],
                    [c.minutes, 'min'],
                    [c.seconds, 'sec'],
                  ] as [number, string][]
                ).map(([n, l]) => (
                  <span key={l}>
                    <b key={String(n)}>{l === 'days' ? n : two(n)}</b>
                    <i>{l}</i>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="il-pass-stub">
          <p className="il-pass-mono">
            {inv.couple.initials[0]}
            <i>&amp;</i>
            {inv.couple.initials[1]}
          </p>
          <p className="il-caps">{w.short}</p>
          <span className="il-barcode" aria-hidden="true" />
        </div>
      </div>
      <div className="il-row">
        <a className="il-btn is-light" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
        <button type="button" className="il-btn is-light" onClick={downloadIcs}>
          Apple · Outlook
        </button>
      </div>
    </section>
  );
}

// ── Story: postcards ────────────────────────────────────────────────────────

function Postcards() {
  const s = inv.story;
  return (
    <section id="il-story" className="il-story">
      <div data-reveal className="il-story-head">
        <Head kicker={s.subheading} title={s.heading} />
      </div>
      <ol>
        {s.moments.map((m, i) => (
          <li key={m.title} className="il-postcard" data-reveal style={css({ '--tilt': `${[-2.2, 1.8, -1.4, 2.4][i % 4]}deg` })}>
            <div className="il-postcard-in">
              <div className="il-postcard-words">
                <p className="il-caps">{m.when}</p>
                <h3>{m.title}</h3>
                <p className="il-body">{m.text}</p>
                {m.note && <p className="il-hand">— {m.note}</p>}
              </div>
              <div className="il-postcard-side">
                <Stamp kind={m.illustration} index={i} />
                <span className="il-postmark" aria-hidden="true">
                  <span>{m.when.split(' ')[0]}</span>
                  <b>{m.when.split(' ').slice(1).join(' ') || '♥'}</b>
                </span>
                <span className="il-lines" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── Photos in sunset arches ─────────────────────────────────────────────────

function Arches() {
  const { photos, film } = useMemo(gallery, []);
  const [open, setOpen] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const items = film ? [...photos, film] : photos;

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.5 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  if (!items.length) return null;
  return (
    <section id="il-photos" className="il-photos">
      <div data-reveal>
        <Head kicker="golden hour, kept" title="Little Moments" />
      </div>
      {photos.length > 0 && (
        <>
          <div className="il-arches" data-reveal>
            {photos.map((p, i) => (
              <button key={p.src} type="button" className="il-arch" style={css({ '--k': i })} onClick={() => setOpen(i)} aria-label={`Open photo: ${p.title}`}>
                <img src={p.src} alt="" loading="lazy" draggable={false} />
                <span>{p.title}</span>
              </button>
            ))}
          </div>
          {photos.length > 1 && <p className="il-caps il-swipe">swipe for more →</p>}
        </>
      )}
      {film && (
        <figure className="il-porthole" data-reveal>
          <button type="button" onClick={() => setOpen(items.length - 1)} aria-label={`Play our film: ${film.title}`}>
            <span className="il-porthole-glass">
              <video ref={video} src={film.video} poster={film.src} muted loop playsInline preload="none" />
            </span>
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} className="il-rivet" style={css({ '--a': `${i * 45}deg` })} />
            ))}
            <span className="il-play" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M9 7 L17 12 L9 17 Z" />
              </svg>
            </span>
          </button>
          <figcaption>
            <span className="il-hand">{film.title}</span>
            {film.caption && <span className="il-body">{film.caption}</span>}
          </figcaption>
        </figure>
      )}
      {open !== null && <Lightbox items={items} start={open} onClose={() => setOpen(null)} className="il-lb" />}
    </section>
  );
}

// ── Venues & the day: a treasure map ────────────────────────────────────────

function Venues() {
  const d = inv.details;
  const w = inv.weddingDay;
  const n = w.schedule.length;
  const card = (v: typeof d.ceremony, icon: ReactNode) => (
    <div className="il-venue">
      {icon}
      <p className="il-caps">{v.label}</p>
      <h3>{v.name}</h3>
      <p className="il-time">{v.time}</p>
      <p className="il-body">{v.address.join(', ')}</p>
      <a href={mapsLink(v)} target="_blank" rel="noreferrer" className="il-btn is-small">
        <MapPin size={13} /> {d.directionsLabel}
      </a>
    </div>
  );
  return (
    <Panel id="venues" className="is-map">
      <Head kicker={phase === 'day' ? w.greeting : d.ceremony.date} title={d.heading} />
      <div className="il-map">
        <TreasureMap labels={[d.ceremony.label.replace(/^the /i, ''), d.reception.label.replace(/^the /i, '')]} />
      </div>
      <div className="il-venues">
        {card(d.ceremony, <ChapelIcon />)}
        <div className="il-route" aria-hidden="true">
          <i className="il-route-line" />
          <Boat className="il-route-boat" />
        </div>
        {card(d.reception, <CabanaIcon />)}
      </div>
      {n > 0 && (
        <>
          <p className="il-caps il-mt">{w.scheduleHeading}</p>
          <ol className="il-sched">
            {w.schedule.map((s, i) => {
              const t = n > 1 ? i / (n - 1) : 0;
              return (
                <li key={s.time + s.title} style={css({ '--t': t.toFixed(3) })}>
                  <span className="il-sunclock" aria-hidden="true">
                    <i />
                  </span>
                  <b>{s.time}</b>
                  <span>{s.title}</span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Panel>
  );
}

// ── Under the sea: a breath between chapters ────────────────────────────────

function Dive() {
  const bubbles = useMemo(() => {
    const r = rnd(7);
    return Array.from({ length: 18 }, () => ({ x: r() * 100, s: 6 + r() * 14, d: 7 + r() * 8, k: -r() * 12 }));
  }, []);
  return (
    <section className="il-dive" data-reveal data-live aria-label={`${inv.couple.one.first} and ${inv.couple.two.first}`}>
      <svg className="il-dive-surface" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 V20 Q25 6 50 18 T100 16 T150 20 T200 14 T250 20 T300 16 T350 20 T400 16 V40 Z" />
      </svg>
      <div className="il-rays" aria-hidden="true">
        {[8, 26, 44, 63, 80].map((x, i) => (
          <i key={x} style={css({ left: `${x}%`, '--k': i })} />
        ))}
      </div>
      <div className="il-bubbles" aria-hidden="true">
        {bubbles.map((b, i) => (
          <i key={i} style={css({ left: `${b.x.toFixed(1)}%`, width: `${b.s.toFixed(0)}px`, height: `${b.s.toFixed(0)}px`, animationDuration: `${b.d.toFixed(1)}s`, animationDelay: `${b.k.toFixed(1)}s` })} />
        ))}
      </div>
      <div className="il-school" aria-hidden="true">
        <Fish className="il-fish" style={css({ top: '22%', '--k': 0 })} />
        <Fish className="il-fish is-small" style={css({ top: '26%', '--k': 0.6 })} />
        <Fish className="il-fish is-small" style={css({ top: '19%', '--k': 1.1 })} />
        <Fish className="il-fish is-back" style={css({ top: '68%', '--k': 4 })} />
      </div>
      <div className="il-weeds" aria-hidden="true">
        {[4, 12, 22, 74, 84, 93].map((x, i) => (
          <Seaweed key={x} className="il-weed" style={css({ left: `${x}%`, height: `${[120, 170, 96, 150, 110, 180][i]}px`, '--k': i })} />
        ))}
      </div>
      <div className="il-dive-words">
        <p className="il-caps">{inv.wording.together}</p>
        <p className="il-dive-mono">
          {inv.couple.one.first}
          <i>&amp;</i>
          {inv.couple.two.first}
        </p>
        <p className="il-caps">{inv.wedding.short}</p>
      </div>
      <svg className="il-dive-floor" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 V24 Q40 10 90 22 Q150 34 210 20 Q270 8 330 22 Q370 30 400 20 V40 Z" />
      </svg>
    </section>
  );
}

// ── People ──────────────────────────────────────────────────────────────────

function People() {
  const e = inv.entourage;
  const group = (label: string, list: string[]) =>
    list.length > 0 && (
      <div className="il-group">
        <p className="il-caps">{label}</p>
        {list.map((x) => (
          <p key={x} className="il-name">
            {x}
          </p>
        ))}
      </div>
    );
  const divider = (
    <p className="il-divider" aria-hidden="true">
      <Shell />
    </p>
  );
  return (
    <Panel id="people" className="is-woven">
      <Head title={e.heading} />
      <div className="il-grid">
        {group(e.parents.oneLabel, e.parents.one)}
        {group(e.parents.twoLabel, e.parents.two)}
      </div>
      {divider}
      <div className="il-grid">
        {e.honor.one && group(e.honor.oneLabel, [e.honor.one])}
        {e.honor.two && group(e.honor.twoLabel, [e.honor.two])}
      </div>
      <div className="il-grid">
        {group(e.attendants.oneLabel, e.attendants.one)}
        {group(e.attendants.twoLabel, e.attendants.two)}
      </div>
      {e.principalSponsors.length > 0 && (
        <>
          {divider}
          <p className="il-caps">{e.principalSponsorsLabel}</p>
          <div className="il-sponsors">
            {e.principalSponsors.map(([a, b]) => (
              <p key={a + b}>
                <span>{a}</span>
                <i>&amp;</i>
                <span>{b}</span>
              </p>
            ))}
          </div>
        </>
      )}
      {e.secondarySponsors.length > 0 && (
        <div className="il-grid is-3">
          {e.secondarySponsors.map((s) => (
            <div key={s.role}>{group(s.role, s.names)}</div>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ── Dress code: sea glass ───────────────────────────────────────────────────

const GLASS = ['58% 42% 55% 45% / 46% 58% 42% 54%', '42% 58% 40% 60% / 60% 44% 56% 40%', '50% 50% 62% 38% / 42% 60% 40% 58%', '64% 36% 48% 52% / 54% 40% 60% 46%', '46% 54% 38% 62% / 50% 56% 44% 50%'];

function Attire() {
  const d = inv.dressCode;
  return (
    <Panel id="attire" className="is-sand">
      <Head title={d.heading} />
      <p className="il-lead">{d.style}</p>
      {d.palette.length > 0 && (
        <>
          <p className="il-hand il-glass-label">{d.paletteLabel}</p>
          <div className="il-glass">
            {d.palette.map((s, i) => (
              <div key={s.hex + s.name} style={css({ '--k': i, '--r': `${[-12, 8, -4, 14, -8][i % 5]}deg` })}>
                <span style={{ background: s.hex, borderRadius: GLASS[i % GLASS.length] }} />
                <small>{s.name}</small>
              </div>
            ))}
          </div>
        </>
      )}
      {(d.ladies.text || d.gentlemen.text) && (
        <div className="il-grid">
          {d.ladies.text && (
            <div>
              <p className="il-caps">{d.ladies.label}</p>
              <p className="il-body">{d.ladies.text}</p>
            </div>
          )}
          {d.gentlemen.text && (
            <div>
              <p className="il-caps">{d.gentlemen.label}</p>
              <p className="il-body">{d.gentlemen.text}</p>
            </div>
          )}
        </div>
      )}
      {d.avoid.length > 0 && (
        <div className="il-avoid">
          <span className="il-caps">{d.avoidLabel}</span>
          {d.avoid.map((s) => (
            <span key={s.hex + s.name}>
              <i style={{ background: s.hex }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      {d.note && <p className="il-note">{d.note}</p>}
    </Panel>
  );
}

// ── RSVP: written in the sand ───────────────────────────────────────────────

function Reply() {
  const r = inv.rsvp;
  const f = useRsvp();
  return (
    <Panel id="rsvp">
      <Head kicker={r.deadline ? `Kindly reply by ${r.deadline}` : undefined} title={r.heading} />
      {f.reply ? (
        <div className="il-done">
          <div className={`il-sand${f.fresh ? ' is-fresh' : ''}`} aria-hidden="true">
            <span className="il-sand-name">{f.reply.name}</span>
            <svg className="il-sand-heart" viewBox="0 0 40 36">
              <path d="M20 33 C6 22 2 14 6 8 C10 2 18 4 20 10 C22 4 30 2 34 8 C38 14 34 22 20 33 Z" pathLength={1} />
            </svg>
            <svg className="il-sand-wave" viewBox="0 0 400 60" preserveAspectRatio="none">
              <path d="M0 60 V22 Q40 6 80 20 T160 18 T240 22 T320 16 T400 22 V60 Z" />
            </svg>
          </div>
          <p className="il-lead">{f.reply.attending ? r.thankYouAccept : r.thankYouDecline}</p>
          {!f.fresh && <p className="il-body">{r.alreadyReplied}</p>}
        </div>
      ) : (
        <form
          className="il-form"
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <label>
            <span className="il-caps">Your name</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <div className="il-choice" role="radiogroup" aria-label={r.heading}>
            <button type="button" role="radio" aria-checked={f.attending === true} onClick={() => f.setAttending(true)}>
              <i aria-hidden="true" />
              {r.acceptLabel}
            </button>
            <button type="button" role="radio" aria-checked={f.attending === false} onClick={() => f.setAttending(false)}>
              <i aria-hidden="true" />
              {r.declineLabel}
            </button>
          </div>
          {f.errors.attending && <em>{f.errors.attending}</em>}
          {f.attending && f.maxGuests > 1 && (
            <div>
              <span className="il-caps">Seats · up to {f.maxGuests}</span>
              <div className="il-seats">
                {Array.from({ length: f.maxGuests }, (_, i) => (
                  <button key={i} type="button" aria-pressed={f.guests === i + 1} onClick={() => f.setGuests(i + 1)}>
                    {i + 1}
                  </button>
                ))}
              </div>
              {f.errors.guests && <em>{f.errors.guests}</em>}
            </div>
          )}
          <label>
            <span className="il-caps">A note for us (optional)</span>
            <textarea rows={2} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="il-btn is-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Writing…' : r.submitLabel}
          </button>
        </form>
      )}
    </Panel>
  );
}

// ── Wishes, cast out to sea ─────────────────────────────────────────────────

function Wishes() {
  const g = inv.guestbook;
  const f = useGuestbook();
  const [cast, setCast] = useState(0);
  useEffect(() => {
    if (f.sent) setCast((x) => x + 1);
  }, [f.sent]);
  return (
    <Panel id="wishes" className="is-night">
      {cast > 0 && <MiniBottle key={cast} className="il-cast" />}
      <Head title={g.heading} />
      <p className="il-lead">{g.sub}</p>
      {f.sent || f.full ? (
        <div className="il-done">
          <p className="il-lead">{g.thanks}</p>
          {!f.full && (
            <button type="button" className="il-link" onClick={() => f.setSent(false)}>
              Send another
            </button>
          )}
        </div>
      ) : (
        <form
          className="il-form"
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <textarea rows={4} placeholder={g.placeholder} value={f.message} onChange={(e) => f.setMessage(e.target.value)} aria-label="Your wish" />
          {f.errors.message && <em>{f.errors.message}</em>}
          <label>
            <span className="il-caps">Signed</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <label className="il-check">
            <input type="checkbox" checked={f.shareable} onChange={(e) => f.setShareable(e.target.checked)} />
            <span className="il-body">{g.shareLabel}</span>
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="il-btn is-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Corking…' : g.submitLabel}
          </button>
          <p className="il-caps il-faint">{g.privacyNote}</p>
        </form>
      )}
    </Panel>
  );
}

// ── Farewell under the stars ────────────────────────────────────────────────

function Farewell() {
  return (
    <footer className="il-farewell" data-reveal data-live>
      <div className="il-lanterns" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={css({ left: `${(i * 37 + 7) % 96}%`, '--k': i, '--s': 0.6 + ((i * 7) % 5) * 0.12 })} />
        ))}
      </div>
      <p className="il-lead">{phase === 'after' ? inv.thankYou.message : inv.wording.closing}</p>
      <p className="il-hand">{inv.wording.closingSignoff}</p>
      <p className="il-farewell-names">
        {inv.couple.one.first} <i>&amp;</i> {inv.couple.two.first}
      </p>
      <p className="il-caps">{inv.wedding.short}</p>
    </footer>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function IslaApp() {
  useFonts('family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400;1,6..96,500&family=Jost:wght@400;500&family=La+Belle+Aurore');
  const [stage, setStage] = useState<Stage>('closed');
  const [countOn, setCountOn] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const music = useAmbientMusic();
  useReveal(scroller, [stage]);

  const [wiping, setWiping] = useState(false);
  const open = () => {
    if (stage !== 'closed') return;
    if (inv.music.startOnOpen) music.play();
    setStage('opening');
    // the letter unrolls, then a wave rolls over and carries the guest inside
    window.setTimeout(() => setWiping(true), 2900);
    window.setTimeout(() => setStage('open'), 3650);
    window.setTimeout(() => setWiping(false), 4700);
  };

  useEffect(() => {
    const el = scroller.current;
    const t = el?.querySelector('#il-date');
    if (!el || !t) return;
    const io = new IntersectionObserver(([e]) => setCountOn(e.isIntersecting), { root: el });
    io.observe(t);
    return () => io.disconnect();
  }, []);

  // sections off-screen hold their animations still
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting)),
      { root: el, rootMargin: '10% 0px' },
    );
    el.querySelectorAll('[data-live]').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  /*
   * The day passes as you scroll: one number, set on the sky only, drives the
   * sun's descent, the dusk and night washes, the stars and the moon.
   */
  useEffect(() => {
    const el = scroller.current;
    const sky = root.current?.querySelector<HTMLElement>('.il-sky');
    if (!el || !sky) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      raf = 0;
      const max = Math.max(1, el.scrollHeight - el.clientHeight);
      const p = Math.min(1, Math.max(0, el.scrollTop / max));
      if (Math.abs(p - last) < 0.0015) return;
      last = p;
      sky.style.setProperty('--p', p.toFixed(4));
    };
    // the sky's drifting clouds and swells hold still while the guest scrolls
    let still = 0;
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
      if (!still) sky.classList.add('is-still');
      window.clearTimeout(still);
      still = window.setTimeout(() => {
        still = 0;
        sky.classList.remove('is-still');
      }, 220);
    };
    tick();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
      window.clearTimeout(still);
    };
  }, []);

  return (
    <div className={`il-root is-${stage}`} ref={root}>
      <Sky />
      <div className="il-scroll" ref={scroller} data-track>
        <Hero on={stage === 'open'} />
        <main className="il-main">
          {phase === 'before' && <BoardingPass active={countOn} />}
          <Postcards />
          <Arches />
          <Dive />
          <Venues />
          <People />
          <Attire />
          {phase !== 'after' && <Reply />}
          <Wishes />
        </main>
        <Farewell />
      </div>
      {stage !== 'open' && <Shore stage={stage} onOpen={open} />}
      {wiping && <Wipe />}
      <button
        type="button"
        className="il-music"
        onClick={music.toggle}
        aria-pressed={music.playing}
        aria-label={`${music.playing ? 'Pause' : 'Play'} ${inv.music.title}`}
      >
        {music.playing ? <Pause size={16} /> : <Music2 size={16} />}
      </button>
    </div>
  );
}
