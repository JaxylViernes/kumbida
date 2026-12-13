/**
 * LUMIÈRE — a laser-cut gatefold invitation.
 * A navy gatefold, gilded with foliage and the couple's initials, is held shut
 * by a gold wax seal. Tap the seal and the doors swing open onto a glowing
 * paper-cut garden: string lights, a lit pavilion, the couple in its doorway.
 * Below, the rest of the suite: countdown, story windows, venues, RSVP sealed
 * with wax, and wishes sent up as paper lanterns.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { MapPin, Music2, Pause } from 'lucide-react';
import {
  downloadIcs,
  gallery,
  googleCalendarUrl,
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
import { Door, Scene, Seal } from './Scene';
import './lumiere.css';

type Stage = 'closed' | 'opening' | 'open';

/** "16:00" in the wedding's own time → "4:00 PM" */
function clock() {
  const m = inv.wedding.iso.match(/T(\d{2}):(\d{2})/);
  if (!m) return '';
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Names shrink to fit however long they are. */
const nameSize = (n: string) => `min(10cqw, ${(48 / Math.max(4, n.length * 0.74)).toFixed(2)}cqw)`;

// ── The gatefold ────────────────────────────────────────────────────────────

function Gatefold({ stage, onOpen }: { stage: Stage; onOpen: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const [crumbs, setCrumbs] = useState(false);
  const one = inv.couple.one.first;
  const two_ = inv.couple.two.first;
  const after = phase === 'after';

  // paper layers drift with the pointer (or the phone's tilt) for depth
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    let raf = 0;
    const set = (x: number, y: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', x.toFixed(3));
        el.style.setProperty('--py', y.toFixed(3));
      });
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
    };
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      set(Math.max(-1, Math.min(1, e.gamma / 25)), Math.max(-1, Math.min(1, (e.beta - 45) / 25)));
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('deviceorientation', tilt, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('deviceorientation', tilt);
      cancelAnimationFrame(raf);
    };
  }, []);

  const press = () => {
    if (stage !== 'closed') return;
    setCrumbs(true);
    onOpen();
  };

  return (
    <div className={`lm-card is-${stage}`} ref={card}>
      <Scene />

      {/* printed on the inside card */}
      <div className="lm-print">
        <p className="lm-caps lm-p1">{after ? inv.thankYou.heading : inv.wording.together}</p>
        <h1 className="lm-names">
          <span style={{ fontSize: nameSize(one) }}>{one}</span>
          <i>and</i>
          <span style={{ fontSize: nameSize(two_) }}>{two_}</span>
        </h1>
        <p className="lm-caps lm-p2">{after ? inv.thankYou.message : inv.wording.invite}</p>
      </div>
      <div className="lm-print-foot">
        <div className="lm-dateline">
          <span>{inv.wedding.weekday}</span>
          <b>
            <small>{inv.wedding.month}</small>
            {inv.wedding.day}
            <small>{inv.wedding.year}</small>
          </b>
          <span>at {clock()}</span>
        </div>
        <p className="lm-caps lm-place">{inv.wedding.venueShort}</p>
        <p className="lm-caps lm-city">{inv.wedding.cityShort}</p>
        <p className="lm-script">Reception to follow</p>
      </div>
      <span className="lm-fireflies" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 53) % 92 + 4}%`, top: `${(i * 37) % 60 + 30}%`, ['--k' as string]: i }} />
        ))}
      </span>

      <span className="lm-flood" aria-hidden="true" />

      {/* the doors */}
      <div className="lm-door lm-door-l">
        <Door side="l" initial={inv.couple.initials[0]} />
      </div>
      <div className="lm-door lm-door-r">
        <Door side="r" initial={inv.couple.initials[1]} />
        <button type="button" className="lm-seal" data-open onClick={press} disabled={stage !== 'closed'} aria-label="Break the wax seal to open the invitation">
          <Seal />
          {crumbs && (
            <span className="lm-crumbs" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} style={{ ['--k' as string]: i }} />
              ))}
            </span>
          )}
        </button>
      </div>
      {stage === 'closed' && (
        <p className="lm-hint">
          {guest.name && (
            <>
              <span className="lm-for">
                {inv.wording.envelopeFor} {guest.name}
              </span>
              <br />
            </>
          )}
          {inv.wording.envelopeHint}
        </p>
      )}
    </div>
  );
}

// ── The suite ───────────────────────────────────────────────────────────────

/** A gilded filigree flourish for a card's corner; it draws itself in on reveal. */
const Filigree = ({ at }: { at: 'tl' | 'tr' | 'bl' | 'br' }) => (
  <svg viewBox="0 0 60 60" className={`lm-fili is-${at}`} aria-hidden="true">
    <path
      pathLength={1}
      d="M4 58 C 4 26, 26 4, 58 4 M10 58 C 10 32, 32 10, 58 10 M20 40 C 26 38, 32 32, 32 24 C 32 18, 26 16, 22 20 C 19 23, 22 28, 26 26 M40 20 C 38 26, 32 32, 24 32 C 18 32, 16 26, 20 22 M14 24 C 18 18, 18 12, 14 8 M24 14 C 18 18, 12 18, 8 14"
    />
    <circle cx="27" cy="27" r="2" />
  </svg>
);

/** A small foil crest that sits in the lace at the top of each card. */
const Crest = () => (
  <svg viewBox="0 0 60 24" className="lm-crest" aria-hidden="true">
    <path d="M30 2 L34 12 L30 22 L26 12 Z" />
    <path d="M24 12 C 18 6, 10 6, 4 12 C 10 18, 18 18, 24 12 Z M36 12 C 42 6, 50 6, 56 12 C 50 18, 42 18, 36 12 Z" fill="none" />
  </svg>
);

/** An insert card from the suite: laser-cut lace edge, gilded frame and corners. */
function Insert({ id, children, tone = 'navy', className = '' }: { id: string; children: ReactNode; tone?: 'navy' | 'cream'; className?: string }) {
  return (
    <section id={`lm-${id}`} className={`lm-insert is-${tone} ${className}`} data-reveal>
      <span className="lm-lace" aria-hidden="true" />
      <Crest />
      <div className="lm-insert-in">
        <Filigree at="tl" />
        <Filigree at="tr" />
        <Filigree at="bl" />
        <Filigree at="br" />
        {children}
      </div>
    </section>
  );
}

const Rule = () => (
  <svg viewBox="0 0 200 14" className="lm-rule" aria-hidden="true">
    <path d="M82 7 H0 M118 7 H200" stroke="currentColor" strokeWidth=".7" pathLength={1} className="lm-rule-line" />
    <path d="M100 1 L104 7 L100 13 L96 7 Z M88 7 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M104 7 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" fill="none" stroke="currentColor" strokeWidth=".7" />
  </svg>
);

function Countdown({ active }: { active: boolean }) {
  const c = useCountdown(inv.wedding.iso, active);
  return (
    <Insert id="date">
      <p className="lm-caps">{inv.calendar.heading}</p>
      <h2 className="lm-h">
        {inv.wedding.month} {inv.wedding.day}, {inv.wedding.year}
      </h2>
      <Rule />
      {c.done ? (
        <p className="lm-lead">{inv.weddingDay.greeting}</p>
      ) : (
        <div className="lm-arches">
          {[
            [c.days, 'days'],
            [c.hours, 'hours'],
            [c.minutes, 'minutes'],
            [c.seconds, 'seconds'],
          ].map(([n, l]) => (
            <div key={l as string}>
              <b className="lm-foil lm-flip" key={String(n)}>
                {l === 'days' ? n : two(n as number)}
              </b>
              <span>{l}</span>
            </div>
          ))}
        </div>
      )}
      <div className="lm-row">
        <a className="lm-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
        <button type="button" className="lm-btn" onClick={downloadIcs}>
          Apple · Outlook
        </button>
      </div>
    </Insert>
  );
}

const GLYPHS = [
  // a candle
  'M0 14 V-4 M-5 14 H5 M0 -6 C -3 -10, -1 -14, 0 -18 C 1 -14, 3 -10, 0 -6 Z',
  // a lantern
  'M-6 -10 H6 L4 10 H-4 Z M-3 -14 H3 M0 -18 V-14 M-6 -2 H6',
  // an arch
  'M-10 14 V-2 A10 10 0 0 1 10 -2 V14 M-6 14 V0 A6 6 0 0 1 6 0 V14',
  // two rings
  'M-4 3 a7 7 0 1 0 0.1 0 M4 3 a7 7 0 1 0 0.1 0',
];

/** Each chapter lights up in its own arched window as you reach it. */
function Story() {
  const s = inv.story;
  return (
    <section id="lm-story" className="lm-story">
      <p className="lm-caps" data-reveal>
        {s.subheading}
      </p>
      <h2 className="lm-h is-light" data-reveal>
        {s.heading}
      </h2>
      <ol>
        {s.moments.map((m, i) => (
          <li key={m.title} data-reveal className={i % 2 ? 'is-flip' : undefined}>
            <div className="lm-window">
              <svg viewBox="-30 -40 60 80" aria-hidden="true">
                <path d="M-26 38 V-12 A26 26 0 0 1 26 -12 V38 Z" className="lm-window-glass" />
                <path d="M0 -38 V38 M-26 6 H26" className="lm-window-bars" />
                <path d="M-26 38 V-12 A26 26 0 0 1 26 -12 V38 Z" className="lm-window-frame" />
                <path d={GLYPHS[i % GLYPHS.length]} className="lm-window-glyph" transform="translate(0 8)" />
              </svg>
            </div>
            <div>
              <p className="lm-caps">{m.when}</p>
              <h3>{m.title}</h3>
              <p className="lm-body">{m.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** where a print hangs on a wire that sags between two posts (viewBox 0–60) */
const sag = (t: number) => (1 - t) ** 2 * 6 + 2 * t * (1 - t) * 98 + t ** 2 * 6;

/**
 * Photos pegged along strands of string lights, swaying in the evening air,
 * and the couple's film glowing in an arched pavilion window.
 */
function Gallery() {
  const { photos, film } = useMemo(gallery, []);
  const [open, setOpen] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const items = film ? [...photos, film] : photos;

  // the film plays silently while it's on screen; tap for sound
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.5 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  if (!items.length) return null;
  const rows: typeof photos[] = [];
  photos.forEach((p, i) => (i % 3 ? rows[rows.length - 1].push(p) : rows.push([p])));
  return (
    <section id="lm-gallery" className="lm-gallery">
      <p className="lm-caps" data-reveal>
        Kept in the light
      </p>
      <h2 className="lm-h is-light" data-reveal>
        Little Moments
      </h2>
      <Rule />
      {rows.map((row, r) => (
        <div key={r} className="lm-line" data-reveal>
          <svg className="lm-wire" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-10 6 Q200 98 410 6" />
          </svg>
          {[0.08, 0.33, 0.58, 0.83, 0.97].map((t) => (
            <i key={t} className="lm-wire-bulb" style={{ left: `${t * 100}%`, top: `${(sag(t) / 60) * 100}%` }} aria-hidden="true" />
          ))}
          {row.map((p, i) => {
            const t = row.length === 1 ? 0.5 : (i + 0.5) / 3 + (row.length === 2 ? 1 / 6 : 0);
            const k = r * 3 + i;
            return (
              <button
                key={p.src}
                type="button"
                className="lm-print"
                style={{ left: `${t * 100}%`, top: `${(sag(t) / 60) * 100}%`, ['--r' as string]: `${[-5, 3, -2, 4, -4, 2][k % 6]}deg`, ['--k' as string]: k }}
                onClick={() => setOpen(k)}
                aria-label={`Open photo: ${p.title}`}
              >
                <span className="lm-peg" aria-hidden="true" />
                <img src={p.src} alt="" loading="lazy" draggable={false} />
                <span className="lm-print-cap">{p.title}</span>
              </button>
            );
          })}
        </div>
      ))}
      {film && (
        <figure className="lm-cinema" data-reveal>
          <button type="button" className="lm-arch" onClick={() => setOpen(items.length - 1)} aria-label={`Play our film: ${film.title}`}>
            <video ref={video} src={film.video} poster={film.src} muted loop playsInline preload="none" />
            <span className="lm-arch-glow" aria-hidden="true" />
            <span className="lm-play" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M9 7 L17 12 L9 17 Z" />
              </svg>
            </span>
          </button>
          <figcaption>
            <span className="lm-caps">{film.title}</span>
            {film.caption && <span className="lm-body">{film.caption}</span>}
          </figcaption>
        </figure>
      )}
      {open !== null && <Lightbox items={items} start={open} onClose={() => setOpen(null)} className="lm-lb" />}
    </section>
  );
}

function Venues() {
  const d = inv.details;
  const w = inv.weddingDay;
  const card = (v: typeof d.ceremony, icon: string) => (
    <div className="lm-venue">
      <svg viewBox="-20 -20 40 40" className="lm-venue-icon" aria-hidden="true">
        <path d={icon} />
      </svg>
      <p className="lm-caps">{v.label}</p>
      <h3>{v.name}</h3>
      <p className="lm-gold">{v.time}</p>
      <p className="lm-body">{v.address.join(', ')}</p>
      <a href={mapsLink(v)} target="_blank" rel="noreferrer" className="lm-link">
        <MapPin size={13} /> {d.directionsLabel}
      </a>
    </div>
  );
  return (
    <Insert id="venues">
      <p className="lm-caps">{phase === 'day' ? w.greeting : d.ceremony.date}</p>
      <h2 className="lm-h">{d.heading}</h2>
      <Rule />
      <div className="lm-venues">
        {card(d.ceremony, 'M-12 16 V-2 A12 12 0 0 1 12 -2 V16 Z M0 -14 V-22 M-4 -18 H4 M-5 16 V4 A5 5 0 0 1 5 4 V16')}
        {card(d.reception, 'M-16 -10 Q0 4 16 -10 M-12 -6 v4 M-4 -1 v4 M4 -1 v4 M12 -6 v4 M-10 16 V8 h20 v8 M-14 8 h28')}
      </div>
      <p className="lm-caps lm-mt">{w.scheduleHeading}</p>
      <ul className="lm-sched">
        {w.schedule.map((s) => (
          <li key={s.time}>
            <span className="lm-gold">{s.time}</span>
            <span>{s.title}</span>
          </li>
        ))}
      </ul>
    </Insert>
  );
}

function People() {
  const e = inv.entourage;
  const col = (label: string, list: string[]) => (
    <div>
      <p className="lm-caps">{label}</p>
      {list.map((n) => (
        <p key={n} className="lm-name">
          {n}
        </p>
      ))}
    </div>
  );
  return (
    <Insert id="people">
      <h2 className="lm-h">{e.heading}</h2>
      <Rule />
      <div className="lm-grid">
        {col(e.parents.oneLabel, e.parents.one)}
        {col(e.parents.twoLabel, e.parents.two)}
      </div>
      <div className="lm-grid lm-honor">
        {col(e.honor.oneLabel, [e.honor.one])}
        {col(e.honor.twoLabel, [e.honor.two])}
      </div>
      <div className="lm-grid">
        {col(e.attendants.oneLabel, e.attendants.one)}
        {col(e.attendants.twoLabel, e.attendants.two)}
      </div>
      <Rule />
      <p className="lm-caps">{e.principalSponsorsLabel}</p>
      <div className="lm-sponsors">
        {e.principalSponsors.map(([a, b]) => (
          <p key={a}>
            <span>{a}</span>
            <i>✦</i>
            <span>{b}</span>
          </p>
        ))}
      </div>
      <div className="lm-grid is-3">
        {e.secondarySponsors.map((s) => (
          <div key={s.role}>{col(s.role, s.names)}</div>
        ))}
      </div>
    </Insert>
  );
}

function Attire() {
  const d = inv.dressCode;
  return (
    <Insert id="attire">
      <h2 className="lm-h">{d.heading}</h2>
      <p className="lm-lead">{d.style}</p>
      <div className="lm-medallions">
        {d.palette.map((s) => (
          <div key={s.hex}>
            <span style={{ background: s.hex }} />
            <small>{s.name}</small>
          </div>
        ))}
      </div>
      <div className="lm-grid">
        <div>
          <p className="lm-caps">{d.ladies.label}</p>
          <p className="lm-body">{d.ladies.text}</p>
        </div>
        <div>
          <p className="lm-caps">{d.gentlemen.label}</p>
          <p className="lm-body">{d.gentlemen.text}</p>
        </div>
      </div>
      <p className="lm-note">{d.note}</p>
    </Insert>
  );
}

function Reply() {
  const r = inv.rsvp;
  const f = useRsvp();
  return (
    <Insert id="rsvp" tone="cream">
      <p className="lm-caps">Kindly reply by {r.deadline}</p>
      <h2 className="lm-h">{r.heading}</h2>
      <Rule />
      {f.reply ? (
        <div className="lm-sealed">
          <span className={`lm-stamp${f.fresh ? ' is-fresh' : ''}`}>
            <Seal />
          </span>
          <p className="lm-lead">{f.reply.attending ? r.thankYouAccept : r.thankYouDecline}</p>
          {!f.fresh && <p className="lm-body">{r.alreadyReplied}</p>}
          <p className="lm-caps">— {f.reply.name}</p>
        </div>
      ) : (
        <form
          className="lm-form"
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <label>
            <span className="lm-caps">Name</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <div className="lm-choice" role="radiogroup">
            <button type="button" role="radio" aria-checked={f.attending === true} onClick={() => f.setAttending(true)}>
              <i className="lm-radio" />
              {r.acceptLabel}
            </button>
            <button type="button" role="radio" aria-checked={f.attending === false} onClick={() => f.setAttending(false)}>
              <i className="lm-radio" />
              {r.declineLabel}
            </button>
          </div>
          {f.errors.attending && <em>{f.errors.attending}</em>}
          {f.attending && f.maxGuests > 1 && (
            <div>
              <span className="lm-caps">Seats reserved · up to {f.maxGuests}</span>
              <div className="lm-seats">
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
            <span className="lm-caps">A note for us (optional)</span>
            <textarea rows={2} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="lm-btn is-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Sealing…' : r.submitLabel}
          </button>
        </form>
      )}
    </Insert>
  );
}

function Lanterns() {
  const g = inv.guestbook;
  const f = useGuestbook();
  const [flying, setFlying] = useState(0);
  useEffect(() => {
    if (f.sent) setFlying((x) => x + 1);
  }, [f.sent]);
  return (
    <Insert id="lanterns" className="lm-lantern-insert">
      <span className="lm-sky-lanterns" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <i key={i} style={{ left: `${8 + i * 13}%`, ['--k' as string]: i }} />
        ))}
      </span>
      {flying > 0 && <span key={flying} className="lm-rising" aria-hidden="true" />}
      <h2 className="lm-h">{g.heading}</h2>
      <p className="lm-lead">{g.sub}</p>
      {f.sent || f.full ? (
        <div className="lm-sealed">
          <p className="lm-lead">{g.thanks}</p>
          {!f.full && (
            <button type="button" className="lm-link" onClick={() => f.setSent(false)}>
              Send another
            </button>
          )}
        </div>
      ) : (
        <form
          className="lm-form"
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <textarea rows={4} placeholder={g.placeholder} value={f.message} onChange={(e) => f.setMessage(e.target.value)} aria-label="Your wish" />
          {f.errors.message && <em>{f.errors.message}</em>}
          <label>
            <span className="lm-caps">Signed</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <label className="lm-check">
            <input type="checkbox" checked={f.shareable} onChange={(e) => f.setShareable(e.target.checked)} />
            <span className="lm-body">{g.shareLabel}</span>
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="lm-btn is-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Lighting…' : g.submitLabel}
          </button>
          <p className="lm-caps lm-faint">{g.privacyNote}</p>
        </form>
      )}
    </Insert>
  );
}

/** A small gatefold that closes as you scroll to the end, then is sealed. */
function ClosingGate() {
  return (
    <div className="lm-mini" id="lm-mini">
      <div className="lm-mini-scene">
        <span className="lm-mini-glow" />
        <p className="lm-mini-names">
          {inv.couple.initials[0]}
          <i>&amp;</i>
          {inv.couple.initials[1]}
        </p>
        <p className="lm-caps">until then</p>
      </div>
      <div className="lm-door lm-mdoor-l">
        <Door side="l" initial={inv.couple.initials[0]} />
      </div>
      <div className="lm-door lm-mdoor-r">
        <Door side="r" initial={inv.couple.initials[1]} />
        <span className="lm-mini-seal">
          <Seal />
        </span>
      </div>
    </div>
  );
}

function Farewell() {
  return (
    <section className="lm-farewell" id="lm-farewell">
      <ClosingGate />
      <p className="lm-lead">{inv.wording.closing}</p>
      <p className="lm-caps">{inv.wording.closingSignoff}</p>
      <p className="lm-farewell-names">
        {inv.couple.one.first} <i>&amp;</i> {inv.couple.two.first}
      </p>
      <p className="lm-caps">{inv.wedding.short}</p>
    </section>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function LumiereApp() {
  useFonts('family=Marcellus&family=Parisienne&family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400');
  const [stage, setStage] = useState<Stage>('closed');
  const [countOn, setCountOn] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const music = useAmbientMusic();
  useReveal(scroller, [stage]);

  const open = () => {
    if (stage !== 'closed') return;
    if (inv.music.startOnOpen) music.play();
    window.setTimeout(() => setStage('opening'), 380);
    window.setTimeout(() => setStage('open'), 3200);
  };

  useEffect(() => {
    const el = scroller.current;
    const t = el?.querySelector('#lm-date');
    if (!el || !t) return;
    const io = new IntersectionObserver(([e]) => setCountOn(e.isIntersecting), { root: el });
    io.observe(t);
    return () => io.disconnect();
  }, []);

  /*
   * Scroll choreography (transforms and opacity only — set directly on a few
   * elements, so nothing else restyles):
   *  - walking into the doorway: the pinned card zooms toward the lit door,
   *    the doors swing wide and light floods in;
   *  - the desk's candlelight drifts slower than the page, for depth;
   *  - at the end, a small gatefold closes and is sealed.
   */
  useEffect(() => {
    const el = scroller.current;
    if (!el || stage !== 'open') return;
    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s) ?? document.querySelector<T>(s);
    const card = q('.lm-card');
    const doorL = q('.lm-card .lm-door-l');
    const doorR = q('.lm-card .lm-door-r');
    const flood = q('.lm-flood');
    const hint = q('.lm-scrollhint');
    const track = q('.lm-hero-track');
    const bokeh = document.querySelector<HTMLElement>('.lm-bokeh');
    const mini = q('#lm-mini');
    const mL = q('.lm-mdoor-l');
    const mR = q('.lm-mdoor-r');
    const clamp = (n: number) => Math.max(0, Math.min(1, n));
    let raf = 0;
    const tick = () => {
      raf = 0;
      const y = el.scrollTop;
      const vh = el.clientHeight;
      if (track && card) {
        const z = clamp(y / Math.max(1, track.offsetHeight - vh));
        const e = z * z * (3 - 2 * z); // smoothstep
        card.style.transform = `scale(${(1 + e * 1.9).toFixed(4)})`;
        card.style.opacity = String(clamp(1 - (z - 0.82) * 5.5));
        if (doorL) doorL.style.transform = `translateX(${(-33 - e * 55).toFixed(2)}%) rotateY(${(10 + e * 30).toFixed(2)}deg)`;
        if (doorR) doorR.style.transform = `translateX(${(33 + e * 55).toFixed(2)}%) rotateY(${(-10 - e * 30).toFixed(2)}deg)`;
        if (flood) flood.style.opacity = String(clamp((z - 0.35) * 1.9));
        if (hint) hint.style.opacity = String(clamp(1 - z * 4));
      }
      if (bokeh) bokeh.style.transform = `translate3d(0, ${(-y * 0.12).toFixed(1)}px, 0)`;
      if (mini && mL && mR) {
        const r = mini.getBoundingClientRect();
        // closes as it rises into view; fully shut (and sealed) by mid-screen
        const p = clamp((vh * 0.95 - r.top) / (vh * 0.42));
        const k = 1 - p * p * (3 - 2 * p);
        mL.style.transform = `translateX(${(-34 * k).toFixed(2)}%) rotateY(${(26 * k).toFixed(2)}deg)`;
        mR.style.transform = `translateX(${(34 * k).toFixed(2)}%) rotateY(${(-26 * k).toFixed(2)}deg)`;
        mini.classList.toggle('is-sealed', p > 0.97);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [stage]);

  const bokeh = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        top: `${(i * 53) % 160}%`,
        size: 30 + ((i * 29) % 60),
      })),
    [],
  );

  return (
    <div className={`lm-root is-${stage}`}>
      <div className="lm-desk" aria-hidden="true">
        <div className="lm-bokeh">
          {bokeh.map((b, i) => (
            <i key={i} style={{ left: b.left, top: b.top, width: b.size, height: b.size }} />
          ))}
        </div>
        <div className="lm-dust">
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 47) % 100}%`, ['--k' as string]: i, ['--s' as string]: (i % 4) + 1 }} />
          ))}
        </div>
      </div>
      <div className="lm-scroll" ref={scroller} data-track>
        <div className="lm-hero-track">
          <div className="lm-hero">
            <Gatefold stage={stage} onOpen={open} />
            <p className={`lm-caps lm-scrollhint${stage === 'open' ? ' is-on' : ''}`}>{inv.wording.swipeHint} ↓</p>
          </div>
        </div>
        {phase === 'before' && <Countdown active={countOn} />}
        <Story />
        <Gallery />
        <Venues />
        <People />
        <Attire />
        {phase !== 'after' && <Reply />}
        <Lanterns />
        <Farewell />
      </div>
      <button
        type="button"
        className="lm-music"
        onClick={music.toggle}
        aria-pressed={music.playing}
        aria-label={`${music.playing ? 'Pause' : 'Play'} ${inv.music.title}`}
      >
        {music.playing ? <Pause size={15} /> : <Music2 size={15} />}
      </button>
    </div>
  );
}
