/**
 * PAPEL — a hand-cut, pop-up paper invitation, in the spirit of stop-motion
 * papercraft films. A layered shadow-box card lies on a cutting mat, held
 * shut with a strip of washi tape. Pull the tape and the cover flips up; the
 * scene inside stands up sheet by sheet — sky, hills, trees, the couple's names
 * on a ribbon, a fringe of tulips. Below, every part of the suite is a piece
 * of paper laid on the mat: cut-letter headings that wobble like animation
 * frames, a story told in pop-up vignettes, taped snapshots, paint-chip dress
 * code, a sticker RSVP and wishes sent as paper planes.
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
import { ChapelIcon, CoverArt, P, Plane, PopUp, Scissors, TentIcon, Vignette, heart, rng, sceneLayers } from './Paper';
import './papel.css';

type Stage = 'closed' | 'opening' | 'open';

/** "15:00" in the wedding's own time → "3:00 PM" */
function clock() {
  const m = inv.wedding.iso.match(/T(\d{2}):(\d{2})/);
  if (!m) return '';
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

const css = (o: Record<string, string | number>) => o as CSSProperties;

// ── Cut-paper lettering ─────────────────────────────────────────────────────

/**
 * Letters snipped out one by one: each sits at its own small angle and drops
 * into place, frame by frame, when the heading reaches the screen.
 */
function CutWord({ text, className, seed = 1, as: Tag = 'h2' }: { text: string; className?: string; seed?: number; as?: 'h1' | 'h2' | 'h3' | 'p' }) {
  const letters = useMemo(() => {
    const r = rng(seed * 97 + text.length);
    return text.split(' ').map((word) => Array.from(word).map((ch) => ({ ch, rot: (r() - 0.5) * 9, y: (r() - 0.5) * 0.12 })));
  }, [text, seed]);
  let n = 0;
  return (
    <Tag className={`pp-cut ${className ?? ''}`} aria-label={text}>
      {letters.map((w, wi) => (
        <span key={wi} className="pp-cut-word" aria-hidden="true">
          {w.map((l, li) => (
            <span key={li} className="pp-cut-l" style={css({ '--r': `${l.rot.toFixed(1)}deg`, '--y': `${l.y.toFixed(2)}em`, '--n': n++ })}>
              {l.ch}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  );
}

/** A handwritten label on a strip of washi tape. */
const Tape = ({ children, tone = 'butter', className }: { children: ReactNode; tone?: string; className?: string }) => (
  <span className={`pp-label is-${tone} ${className ?? ''}`}>{children}</span>
);

/** A sheet of paper laid on the mat, taped at the corners. */
function Sheet({ id, tone = 'cream', tilt = 0, className, children }: { id: string; tone?: string; tilt?: number; className?: string; children: ReactNode }) {
  return (
    <section id={`pp-${id}`} className={`pp-sheet is-${tone} ${className ?? ''}`} style={css({ '--tilt': `${tilt}deg` })} data-reveal>
      <i className="pp-tape is-l" aria-hidden="true" />
      <i className="pp-tape is-r" aria-hidden="true" />
      <div className="pp-sheet-in">{children}</div>
    </section>
  );
}

/** A burst of paper confetti, played once. */
function Confetti({ count = 18, className }: { count?: number; className?: string }) {
  const bits = useMemo(() => {
    const r = rng(count * 13);
    const colours = [P.coral, P.butter, P.mint, P.blush, P.teal, P.sky];
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + r() * 0.4;
      const d = 90 + r() * 110;
      return {
        x: Math.cos(a) * d,
        y: Math.sin(a) * d - 40,
        r: (r() - 0.5) * 720,
        c: colours[i % colours.length],
        h: i % 3 === 0,
        w: 7 + r() * 7,
      };
    });
  }, [count]);
  return (
    <span className={`pp-confetti ${className ?? ''}`} aria-hidden="true">
      {bits.map((b, i) => (
        <i
          key={i}
          className={b.h ? 'is-heart' : undefined}
          style={css({ '--x': `${b.x.toFixed(0)}px`, '--y': `${b.y.toFixed(0)}px`, '--r': `${b.r.toFixed(0)}deg`, '--w': `${b.w.toFixed(1)}px`, background: b.c, color: b.c, '--k': i })}
        />
      ))}
    </span>
  );
}

// ── The pop-up card ─────────────────────────────────────────────────────────

/** Names shrink to fit however long they are. */
const nameSize = (n: string) => `min(9.5cqw, ${(70 / Math.max(5, n.length * 0.78)).toFixed(2)}cqw)`;

function Banner() {
  const a = inv.couple.one.first;
  const b = inv.couple.two.first;
  const longest = a.length > b.length ? a : b;
  return (
    <div className="pp-banner">
      <span className="pp-banner-tail is-l" />
      <span className="pp-banner-tail is-r" />
      <span className="pp-banner-face">
        <span className="pp-banner-names" style={{ fontSize: nameSize(longest) }}>
          {a} <i>&amp;</i> {b}
        </span>
      </span>
    </div>
  );
}

function Card({ stage, onOpen }: { stage: Stage; onOpen: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const layers = useMemo(() => sceneLayers(<Banner />), []);

  // the whole card leans a little with the pointer (or the phone's tilt)
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const set = (x: number, y: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', x.toFixed(3));
        el.style.setProperty('--py', y.toFixed(3));
      });
    };
    const move = (e: PointerEvent) => set((e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2);
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      set(Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / 30)));
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('deviceorientation', tilt, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('deviceorientation', tilt);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className={`pp-stage is-${stage}`} ref={ref}>
      <div className="pp-card">
        <PopUp layers={layers} className={stage === 'closed' ? undefined : 'is-up'} />
        <div className="pp-cover" aria-hidden={stage !== 'closed'}>
          <CoverArt initials={inv.couple.initials} />
          <p className="pp-cover-title">{inv.wording.envelopeTitle}</p>
          {guest.name && (
            <span className="pp-tag">
              <span>{inv.wording.envelopeFor}</span>
              <b>{guest.name}</b>
            </span>
          )}
        </div>
      </div>
      {stage === 'opening' && <Confetti count={22} className="is-open" />}
      <button type="button" className="pp-pull" onClick={onOpen} disabled={stage !== 'closed'} aria-label={inv.wording.envelopeHint}>
        <span className="pp-pull-tape">
          <span>{inv.wording.envelopeHint}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12 H18 M13 7 L18 12 L13 17" />
          </svg>
        </span>
      </button>
    </div>
  );
}

function Hero({ stage, onOpen }: { stage: Stage; onOpen: () => void }) {
  const w = inv.wedding;
  const hello = greeting();
  return (
    <header className="pp-hero" id="pp-hero">
      <Card stage={stage} onOpen={onOpen} />
      <div className={`pp-hero-words${stage === 'closed' ? '' : ' is-on'}`}>
        {hello && <p className="pp-hand pp-hello">{hello}</p>}
        <p className="pp-caps">{inv.wording.together}</p>
        <h1 className="pp-names">
          <CutWord as="p" text={inv.couple.one.first} seed={3} className="is-one" />
          <span className="pp-amp">&amp;</span>
          <CutWord as="p" text={inv.couple.two.first} seed={5} className="is-two" />
        </h1>
        <p className="pp-lead">{inv.wording.invite}</p>
        <div className="pp-ticket">
          <span className="pp-caps">{w.weekday}</span>
          <b>
            {w.month} {w.day}
          </b>
          <span className="pp-caps">
            {w.year} · {clock()}
          </span>
          <span className="pp-ticket-venue">
            {w.venueShort}
            {w.cityShort ? `, ${w.cityShort}` : ''}
          </span>
        </div>
        <p className="pp-hand pp-scrollhint">{inv.wording.swipeHint} ↓</p>
      </div>
    </header>
  );
}

// ── Countdown ───────────────────────────────────────────────────────────────

function Countdown({ active }: { active: boolean }) {
  const c = useCountdown(inv.wedding.iso, active);
  const tiles: [number, string, string][] = [
    [c.days, 'days', 'coral'],
    [c.hours, 'hours', 'butter'],
    [c.minutes, 'minutes', 'mint'],
    [c.seconds, 'seconds', 'blush'],
  ];
  return (
    <Sheet id="date" tilt={-1.2}>
      <Tape>{inv.calendar.heading}</Tape>
      <CutWord text={`${inv.wedding.month} ${inv.wedding.day}`} seed={8} />
      <p className="pp-caps">
        {inv.wedding.weekday} · {inv.wedding.year}
      </p>
      {c.done ? (
        <p className="pp-lead">{inv.weddingDay.greeting}</p>
      ) : (
        <div className="pp-count">
          {tiles.map(([n, l, tone]) => (
            <div key={l} className={`pp-tile is-${tone}`}>
              <b key={String(n)} className="pp-tile-n">
                {l === 'days' ? n : two(n)}
              </b>
              <span className="pp-hand">{l}</span>
            </div>
          ))}
        </div>
      )}
      <div className="pp-row">
        <a className="pp-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
        <button type="button" className="pp-btn" onClick={downloadIcs}>
          Apple · Outlook
        </button>
      </div>
    </Sheet>
  );
}

// ── Story ───────────────────────────────────────────────────────────────────

function Story() {
  const s = inv.story;
  return (
    <section id="pp-story" className="pp-story">
      <div className="pp-story-head" data-reveal>
        <Tape tone="mint">{s.subheading}</Tape>
        <CutWord text={s.heading} seed={13} className="is-light" />
      </div>
      <ol>
        {s.moments.map((m, i) => (
          <li key={m.title} className={`pp-moment${i % 2 ? ' is-flip' : ''}`} data-reveal style={css({ '--tilt': `${[-2, 1.6, -1, 2][i % 4]}deg` })}>
            <div className="pp-moment-card">
              <div className="pp-moment-art">
                <Vignette kind={m.illustration} index={i} />
              </div>
              <div className="pp-moment-words">
                <Tape tone={['butter', 'blush', 'mint', 'sky'][i % 4]}>{m.when}</Tape>
                <h3>{m.title}</h3>
                <p className="pp-body">{m.text}</p>
                {m.note && <p className="pp-hand pp-moment-note">— {m.note}</p>}
              </div>
            </div>
            {i < s.moments.length - 1 && (
              <span className="pp-cutline" aria-hidden="true">
                <Scissors className="pp-snip" />
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── Snapshots ───────────────────────────────────────────────────────────────

function Snapshots() {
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
    <section id="pp-snaps" className="pp-snaps">
      <div data-reveal>
        <Tape tone="blush">kept in a shoebox</Tape>
        <CutWord text="Snapshots" seed={21} className="is-light" />
      </div>
      <div className="pp-board">
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            className="pp-snap"
            data-reveal
            style={css({ '--tilt': `${[-4, 3, -2, 5, -3, 2][i % 6]}deg`, '--k': i % 3 })}
            onClick={() => setOpen(i)}
            aria-label={`Open photo: ${p.title}`}
          >
            <i className={`pp-snap-tape is-${['butter', 'mint', 'blush'][i % 3]}`} aria-hidden="true" />
            <img src={p.src} alt="" loading="lazy" draggable={false} />
            <span className="pp-hand">{p.title}</span>
          </button>
        ))}
      </div>
      {film && (
        <figure className="pp-reel" data-reveal>
          <button type="button" onClick={() => setOpen(items.length - 1)} aria-label={`Play our film: ${film.title}`}>
            <video ref={video} src={film.video} poster={film.src} muted loop playsInline preload="none" />
            <span className="pp-play" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M9 7 L17 12 L9 17 Z" />
              </svg>
            </span>
          </button>
          <figcaption>
            <span className="pp-hand">{film.title}</span>
            {film.caption && <span className="pp-body">{film.caption}</span>}
          </figcaption>
        </figure>
      )}
      {open !== null && <Lightbox items={items} start={open} onClose={() => setOpen(null)} className="pp-lb" />}
    </section>
  );
}

// ── Venues & the day ────────────────────────────────────────────────────────

function Venues() {
  const d = inv.details;
  const w = inv.weddingDay;
  const pocket = (v: typeof d.ceremony, icon: ReactNode, tone: string) => (
    <div className={`pp-pocket is-${tone}`}>
      <div className="pp-pocket-card">
        <span className="pp-pocket-icon">{icon}</span>
        <p className="pp-caps">{v.label}</p>
        <h3>{v.name}</h3>
        <p className="pp-hand pp-time">{v.time}</p>
        <p className="pp-body">{v.address.join(', ')}</p>
        <a href={mapsLink(v)} target="_blank" rel="noreferrer" className="pp-btn is-small">
          <MapPin size={13} /> {d.directionsLabel}
        </a>
      </div>
      <span className="pp-pocket-front" aria-hidden="true" />
    </div>
  );
  return (
    <Sheet id="venues" tilt={1}>
      <Tape tone="blush">{phase === 'day' ? w.greeting : d.ceremony.date}</Tape>
      <CutWord text={d.heading} seed={34} />
      <div className="pp-pockets">
        {pocket(d.ceremony, <ChapelIcon />, 'mint')}
        {pocket(d.reception, <TentIcon />, 'butter')}
      </div>
      {w.schedule.length > 0 && (
        <>
          <p className="pp-caps pp-mt">{w.scheduleHeading}</p>
          <ol className="pp-strip">
            {w.schedule.map((s, i) => (
              <li key={s.time + s.title} style={css({ '--k': i })}>
                <b>{s.time}</b>
                <span>{s.title}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </Sheet>
  );
}

// ── The entourage ───────────────────────────────────────────────────────────

function People() {
  const e = inv.entourage;
  const group = (label: string, list: string[], tone: string) =>
    list.length > 0 && (
      <div className={`pp-group is-${tone}`}>
        <Tape tone={tone}>{label}</Tape>
        {list.map((n) => (
          <p key={n} className="pp-name">
            {n}
          </p>
        ))}
      </div>
    );
  return (
    <Sheet id="people" tilt={-0.8} tone="kraft">
      <CutWord text={e.heading} seed={55} />
      <div className="pp-grid">
        {group(e.parents.oneLabel, e.parents.one, 'mint')}
        {group(e.parents.twoLabel, e.parents.two, 'blush')}
      </div>
      <div className="pp-grid">
        {e.honor.one && group(e.honor.oneLabel, [e.honor.one], 'butter')}
        {e.honor.two && group(e.honor.twoLabel, [e.honor.two], 'butter')}
      </div>
      <div className="pp-grid">
        {group(e.attendants.oneLabel, e.attendants.one, 'sky')}
        {group(e.attendants.twoLabel, e.attendants.two, 'sky')}
      </div>
      {e.principalSponsors.length > 0 && (
        <>
          <Tape tone="coral">{e.principalSponsorsLabel}</Tape>
          <div className="pp-sponsors">
            {e.principalSponsors.map(([a, b]) => (
              <p key={a + b} className="pp-pair">
                <span>{a}</span>
                <svg viewBox="-10 -10 20 20" aria-hidden="true">
                  <path d={heart(0, 0, 0.55)} fill={P.coral} />
                </svg>
                <span>{b}</span>
              </p>
            ))}
          </div>
        </>
      )}
      <div className="pp-grid is-3">
        {e.secondarySponsors.map((s, i) => (
          <div key={s.role}>{group(s.role, s.names, ['mint', 'blush', 'butter'][i % 3])}</div>
        ))}
      </div>
    </Sheet>
  );
}

// ── Dress code ──────────────────────────────────────────────────────────────

function Attire() {
  const d = inv.dressCode;
  const n = d.palette.length;
  return (
    <Sheet id="attire" tilt={1.4}>
      <CutWord text={d.heading} seed={89} />
      <p className="pp-lead">{d.style}</p>
      {n > 0 && (
        <>
          <p className="pp-hand pp-chip-label">{d.paletteLabel}</p>
          <div className="pp-fan" style={css({ '--n': n })}>
            {d.palette.map((s, i) => (
              <div key={s.hex + s.name} className="pp-chip" style={css({ '--k': i, '--a': `${(i - (n - 1) / 2) * (n > 5 ? 9 : 12)}deg` })}>
                <span style={{ background: s.hex }} />
              </div>
            ))}
          </div>
          <p className="pp-legend">
            {d.palette.map((s) => (
              <span key={s.hex + s.name}>
                <i style={{ background: s.hex }} />
                {s.name}
              </span>
            ))}
          </p>
        </>
      )}
      {(d.ladies.text || d.gentlemen.text) && (
        <div className="pp-grid">
          {d.ladies.text && (
            <div>
              <Tape tone="blush">{d.ladies.label}</Tape>
              <p className="pp-body">{d.ladies.text}</p>
            </div>
          )}
          {d.gentlemen.text && (
            <div>
              <Tape tone="mint">{d.gentlemen.label}</Tape>
              <p className="pp-body">{d.gentlemen.text}</p>
            </div>
          )}
        </div>
      )}
      {d.avoid.length > 0 && (
        <div className="pp-avoid">
          <span className="pp-caps">{d.avoidLabel}</span>
          {d.avoid.map((s) => (
            <span key={s.hex + s.name} className="pp-nochip">
              <i style={{ background: s.hex }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      {d.note && <p className="pp-hand pp-note">{d.note}</p>}
    </Sheet>
  );
}

// ── RSVP ────────────────────────────────────────────────────────────────────

function Reply() {
  const r = inv.rsvp;
  const f = useRsvp();
  return (
    <Sheet id="rsvp" tilt={-1} className="is-lined">
      {r.deadline && <Tape tone="coral">Kindly reply by {r.deadline}</Tape>}
      <CutWord text={r.heading} seed={144} />
      {f.reply ? (
        <div className="pp-done">
          <span className={`pp-sticker${f.fresh ? ' is-fresh' : ''}`} aria-hidden="true">
            <svg viewBox="-30 -30 60 60">
              <path d={heart(0, 2, 2.6)} fill={f.reply.attending ? P.coral : P.teal} stroke={P.fibre} strokeWidth="3" />
            </svg>
          </span>
          {f.fresh && <Confetti count={16} />}
          <p className="pp-lead">{f.reply.attending ? r.thankYouAccept : r.thankYouDecline}</p>
          {!f.fresh && <p className="pp-body">{r.alreadyReplied}</p>}
          <p className="pp-hand">— {f.reply.name}</p>
        </div>
      ) : (
        <form
          className="pp-form"
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <label>
            <span className="pp-caps">Your name</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <div className="pp-choice" role="radiogroup" aria-label="Will you come?">
            <button type="button" role="radio" aria-checked={f.attending === true} onClick={() => f.setAttending(true)} className="is-yes">
              <i aria-hidden="true" />
              {r.acceptLabel}
            </button>
            <button type="button" role="radio" aria-checked={f.attending === false} onClick={() => f.setAttending(false)} className="is-no">
              <i aria-hidden="true" />
              {r.declineLabel}
            </button>
          </div>
          {f.errors.attending && <em>{f.errors.attending}</em>}
          {f.attending && f.maxGuests > 1 && (
            <div>
              <span className="pp-caps">Seats · up to {f.maxGuests}</span>
              <div className="pp-seats">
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
            <span className="pp-caps">A note for us (optional)</span>
            <textarea rows={2} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="pp-btn is-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Gluing…' : r.submitLabel}
          </button>
        </form>
      )}
    </Sheet>
  );
}

// ── Wishes ──────────────────────────────────────────────────────────────────

function Planes() {
  const g = inv.guestbook;
  const f = useGuestbook();
  const [flights, setFlights] = useState(0);
  useEffect(() => {
    if (f.sent) setFlights((x) => x + 1);
  }, [f.sent]);
  return (
    <Sheet id="wishes" tilt={1.2} tone="sky">
      {flights > 0 && <Plane key={flights} className="pp-flight" />}
      <Plane className="pp-parked" />
      <CutWord text={g.heading} seed={233} />
      <p className="pp-lead">{g.sub}</p>
      {f.sent || f.full ? (
        <div className="pp-done">
          <p className="pp-lead">{g.thanks}</p>
          {!f.full && (
            <button type="button" className="pp-link" onClick={() => f.setSent(false)}>
              Send another
            </button>
          )}
        </div>
      ) : (
        <form
          className="pp-form"
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <textarea rows={4} placeholder={g.placeholder} value={f.message} onChange={(e) => f.setMessage(e.target.value)} aria-label="Your wish" />
          {f.errors.message && <em>{f.errors.message}</em>}
          <label>
            <span className="pp-caps">Signed</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <label className="pp-check">
            <input type="checkbox" checked={f.shareable} onChange={(e) => f.setShareable(e.target.checked)} />
            <span className="pp-body">{g.shareLabel}</span>
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="pp-btn is-solid" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Folding…' : g.submitLabel}
          </button>
          <p className="pp-caps pp-faint">{g.privacyNote}</p>
        </form>
      )}
    </Sheet>
  );
}

// ── Farewell: one last little pop-up ────────────────────────────────────────

function Farewell() {
  const layers = useMemo(
    () =>
      sceneLayers(
        <div className="pp-banner is-small">
          <span className="pp-banner-tail is-l" />
          <span className="pp-banner-tail is-r" />
          <span className="pp-banner-face">
            <span className="pp-banner-names">{phase === 'after' ? inv.thankYou.heading : 'see you there!'}</span>
          </span>
        </div>,
      ),
    [],
  );
  return (
    <footer className="pp-farewell" id="pp-farewell" data-reveal>
      <div className="pp-mini" data-reveal>
        <PopUp layers={layers} />
      </div>
      <p className="pp-lead">{phase === 'after' ? inv.thankYou.message : inv.wording.closing}</p>
      <p className="pp-hand">{inv.wording.closingSignoff}</p>
      <CutWord as="p" text={`${inv.couple.one.first} & ${inv.couple.two.first}`} seed={377} className="pp-farewell-names is-light" />
      <p className="pp-caps">{inv.wedding.short}</p>
    </footer>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function PapelApp() {
  useFonts('family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,800;0,9..144,900;1,9..144,500&family=Caveat:wght@500;700&family=Work+Sans:wght@400;500;600');
  const [stage, setStage] = useState<Stage>('closed');
  const [countOn, setCountOn] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const music = useAmbientMusic();
  useReveal(scroller, [stage]);

  const open = () => {
    if (stage !== 'closed') return;
    if (inv.music.startOnOpen) music.play();
    setStage('opening');
    window.setTimeout(() => setStage('open'), 2600);
  };

  useEffect(() => {
    const el = scroller.current;
    const t = el?.querySelector('#pp-date');
    if (!el || !t) return;
    const io = new IntersectionObserver(([e]) => setCountOn(e.isIntersecting), { root: el });
    io.observe(t);
    return () => io.disconnect();
  }, []);

  // as you scroll past the card, its sheets drift apart for depth
  useEffect(() => {
    const el = scroller.current;
    if (!el || stage !== 'open') return;
    const book = el.querySelector<HTMLElement>('.pp-hero .pp-book');
    if (!book) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      raf = 0;
      const s = Math.min(1.2, el.scrollTop / Math.max(1, el.clientHeight));
      if (Math.abs(s - last) < 0.002) return;
      last = s;
      book.style.setProperty('--s', s.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [stage]);

  return (
    <div className={`pp-root is-${stage}`}>
      <div className="pp-mat" aria-hidden="true">
        <span className="pp-ruler is-top" />
        <span className="pp-ruler is-left" />
        <span className="pp-scrap is-a" />
        <span className="pp-scrap is-b" />
        <span className="pp-scrap is-c" />
      </div>
      <div className="pp-scroll" ref={scroller} data-track>
        <Hero stage={stage} onOpen={open} />
        <main className="pp-main">
          {phase === 'before' && <Countdown active={countOn} />}
          <Story />
          <Snapshots />
          <Venues />
          <People />
          <Attire />
          {phase !== 'after' && <Reply />}
          <Planes />
        </main>
        <Farewell />
      </div>
      <button
        type="button"
        className="pp-music"
        onClick={music.toggle}
        aria-pressed={music.playing}
        aria-label={`${music.playing ? 'Pause' : 'Play'} ${inv.music.title}`}
      >
        {music.playing ? <Pause size={16} /> : <Music2 size={16} />}
      </button>
    </div>
  );
}
