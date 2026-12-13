/**
 * PATISSERIE — the invitation arrives as a cake box tied with satin ribbon.
 * Untie the bow: the lid lifts, the box falls away and a three-tier cake builds
 * itself. Inside: the invitation on a scalloped card, a recipe-card love story,
 * the day as a dessert menu, macarons to bite, and an RSVP that plates a slice.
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
import { Confetti, Lightbox, RibbonWrap } from '../../invitation/stationery';
import { Cake, Macaron, Slice } from './Cake';
import './patisserie.css';

const RIBBON = { base: '#D9837B', light: '#F6C6BF', dark: '#A4524B' };
const CONFETTI = ['#F2B8B5', '#C6D7AE', '#F6E6C4', '#CDBFE0', '#AFC6E0', '#E8C878'];

type Stage = 'boxed' | 'untied' | 'baked';

// ── Opening: the cake box ───────────────────────────────────────────────────

function Box({ stage, onUntie }: { stage: Stage; onUntie: () => void }) {
  return (
    <div className={`pt-box-scene is-${stage}`}>
      <div className="pt-box">
        <RibbonWrap colors={RIBBON} untied={stage !== 'boxed'} onUntie={onUntie} bowAt={{ x: 50, y: 22 }} hint={inv.wording.envelopeHint}>
          <div className="pt-lid">
            <span className="pt-lid-scallops" />
          </div>
          <div className="pt-box-front">
            <div className="pt-label">
              <span className="pt-label-small">Pâtisserie</span>
              <span className="pt-label-mono">
                {inv.couple.initials[0]}
                <i>&amp;</i>
                {inv.couple.initials[1]}
              </span>
              <span className="pt-label-small">est. {inv.wedding.year}</span>
            </div>
          </div>
        </RibbonWrap>
        <div className="pt-tag" aria-hidden={stage !== 'boxed'}>
          <span className="pt-tag-string" />
          <span className="pt-tag-card">
            <small>{guest.name ? inv.wording.envelopeFor : 'A sweet invitation'}</small>
            <b>{guest.name || inv.wording.envelopeTitle}</b>
          </span>
        </div>
      </div>
    </div>
  );
}

function Hero({ stage, onUntie }: { stage: Stage; onUntie: () => void }) {
  const [cut, setCut] = useState(0);
  return (
    <section className={`pt-hero is-${stage}`} id="pt-hero">
      <div className="pt-hero-top">
        <p className="pt-caps">{inv.wording.together}</p>
      </div>
      <div className="pt-stage">
        <button
          type="button"
          className={`pt-cake-btn${cut ? ' is-cut' : ''}`}
          onClick={() => stage === 'baked' && setCut((c) => c + 1)}
          disabled={stage !== 'baked'}
          aria-label="Cut the cake"
        >
          <Cake initials={inv.couple.initials} />
          <span key={cut} className="pt-knife" aria-hidden="true" />
          <Confetti fire={cut} colors={CONFETTI} />
        </button>
        {stage !== 'baked' && <Box stage={stage} onUntie={onUntie} />}
      </div>
      <div className="pt-hero-names">
        <h1>
          <span className="st-foil st-foil-rose">{inv.couple.one.first}</span>
          <i>&amp;</i>
          <span className="st-foil st-foil-rose">{inv.couple.two.first}</span>
        </h1>
        <p className="pt-caps">
          are getting married · {inv.wedding.short}
        </p>
        <p className="pt-hint">{cut ? 'Shall we have another slice?' : 'Tap the cake to cut a slice · scroll for the menu ↓'}</p>
      </div>
    </section>
  );
}

// ── Inside ──────────────────────────────────────────────────────────────────

function Sec({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section id={`pt-${id}`} className={`pt-sec ${className}`}>
      {children}
    </section>
  );
}

const Piping = () => (
  <svg viewBox="0 0 240 16" className="pt-piping" aria-hidden="true">
    <path d="M0 8 q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    {Array.from({ length: 12 }, (_, i) => (
      <circle key={i} cx={10 + i * 20} cy="8" r="2" fill="currentColor" />
    ))}
  </svg>
);

function InvitationCard() {
  const w = inv.wedding;
  const after = phase === 'after';
  return (
    <Sec id="card">
      <div className="pt-card st-scallop" data-reveal>
        <div className="st-scallop-in pt-card-in">
          <span className="pt-belly" aria-hidden="true">
            <span className="pt-belly-seal">
              {inv.couple.initials[0]}
              <i>&amp;</i>
              {inv.couple.initials[1]}
            </span>
          </span>
          <p className="pt-caps st-press">{after ? inv.thankYou.heading : inv.wording.together}</p>
          <h2 className="pt-script">
            <span className="st-foil st-foil-rose">{inv.couple.one.first}</span>
            <small>and</small>
            <span className="st-foil st-foil-rose">{inv.couple.two.first}</span>
          </h2>
          <p className="pt-body st-press">{after ? inv.thankYou.message : inv.wording.invite}</p>
          <Piping />
          <div className="pt-date st-press">
            <span>{w.weekday}</span>
            <b>{w.day}</b>
            <span>
              {w.month} {w.year}
            </span>
          </div>
          <p className="pt-body pt-italic st-press">{w.timeWords}</p>
          <p className="pt-venue st-press">{w.venueShort}</p>
          <p className="pt-caps st-press">{w.cityShort}</p>
        </div>
      </div>
    </Sec>
  );
}

function Timer({ active }: { active: boolean }) {
  const c = useCountdown(inv.wedding.iso, active);
  return (
    <Sec id="timer">
      <p className="pt-caps" data-reveal>
        {inv.calendar.heading}
      </p>
      <h2 className="pt-h" data-reveal>
        Until we cut the cake
      </h2>
      <div className="pt-timer" data-reveal>
        <svg viewBox="-100 -100 200 200" aria-hidden="true">
          <circle r="94" className="pt-timer-rim" />
          <circle r="80" className="pt-timer-face" />
          {Array.from({ length: 60 }, (_, k) => (
            <line key={k} y1={-80} y2={k % 5 ? -74 : -68} transform={`rotate(${k * 6})`} className={k % 5 ? 'pt-tick' : 'pt-tick is-big'} />
          ))}
          {[0, 15, 30, 45].map((n) => (
            <text key={n} transform={`rotate(${n * 6}) translate(0 -56) rotate(${-n * 6})`} className="pt-timer-num">
              {n}
            </text>
          ))}
          <g style={{ transform: `rotate(${c.seconds * 6}deg)` }} className="pt-hand">
            <path d="M-2 10 L0 -66 L2 10 Z" />
          </g>
          <circle r="6" className="pt-hub" />
          <rect x="-12" y="-104" width="24" height="12" rx="4" className="pt-timer-knob" />
        </svg>
      </div>
      {c.done ? (
        <p className="pt-venue">{inv.weddingDay.greeting}</p>
      ) : (
        <div className="pt-count" data-reveal>
          {[
            [c.days, 'days'],
            [c.hours, 'hours'],
            [c.minutes, 'mins'],
            [c.seconds, 'secs'],
          ].map(([n, l]) => (
            <div key={l as string}>
              <b>{two(n as number)}</b>
              <span>{l}</span>
            </div>
          ))}
        </div>
      )}
      <div className="pt-row" data-reveal>
        <a className="pt-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
        <button type="button" className="pt-btn" onClick={downloadIcs}>
          Apple / Outlook
        </button>
      </div>
    </Sec>
  );
}

function Recipe() {
  const s = inv.story;
  return (
    <Sec id="recipe">
      <div className="pt-recipe" data-reveal>
        <span className="pt-stain" aria-hidden="true" />
        <span className="pt-flour" aria-hidden="true" />
        <span className="pt-tape" aria-hidden="true" />
        <p className="pt-recipe-from">from the kitchen of {inv.couple.one.first} &amp; {inv.couple.two.first}</p>
        <h2 className="pt-recipe-title">{s.heading}</h2>
        <p className="pt-recipe-meta">
          <span>Serves: everyone we love</span>
          <span>{s.subheading}</span>
        </p>
        <h3>Ingredients</h3>
        <ul>
          {s.moments.map((m) => (
            <li key={m.title}>
              <b>{m.when}</b> {m.title}
            </li>
          ))}
        </ul>
        <h3>Method</h3>
        <ol>
          {s.moments.map((m) => (
            <li key={m.title}>
              {m.text} <em>({m.note})</em>
            </li>
          ))}
        </ol>
      </div>
    </Sec>
  );
}

/** a scalloped paper doily (viewBox -50..50) */
const DOILY = (() => {
  let d = '';
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const p = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
    d += `${i ? 'L' : 'M'}${p(a0, 44)} Q${p(am, 52)} ${p(a1, 44)} `;
  }
  return d + 'Z';
})();

/**
 * La Vitrine: the pâtisserie's glass display case. Each photo is a little
 * cake on its own stand with a hand-lettered tent card; the film is served
 * in a fluted tart frame. Tap anything to look closer.
 */
function Vitrine() {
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
  const shelves: typeof photos[] = [];
  photos.forEach((p, i) => (i % 2 ? shelves[shelves.length - 1].push(p) : shelves.push([p])));
  return (
    <Sec id="vitrine" className="pt-vitrine">
      <p className="pt-caps" data-reveal>
        Fresh from the oven
      </p>
      <h2 className="pt-h" data-reveal>
        La Vitrine
      </h2>
      {photos.length > 0 && (
        <div className="pt-case" data-reveal>
          <span className="pt-case-sign" aria-hidden="true">
            Pâtisserie · {inv.couple.initials[0]}&amp;{inv.couple.initials[1]}
          </span>
          {shelves.map((row, r) => (
            <div key={r} className="pt-shelf">
              {row.map((p, i) => {
                const k = r * 2 + i;
                return (
                  <button key={p.src} type="button" className="pt-cake-photo" style={{ ['--k' as string]: k }} onClick={() => setOpen(k)} aria-label={`Open photo: ${p.title}`}>
                    <span className="pt-dome">
                      <img src={p.src} alt="" loading="lazy" draggable={false} />
                    </span>
                    <span className="pt-stand" aria-hidden="true" />
                    <span className="pt-tent">
                      <small>No. {two(k + 1)}</small>
                      {p.title}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
          <span className="pt-glass" aria-hidden="true" />
        </div>
      )}
      {film && (
        <figure className="pt-tart" data-reveal>
          <button type="button" className="pt-tart-dish" onClick={() => setOpen(items.length - 1)} aria-label={`Play our film: ${film.title}`}>
            <svg viewBox="-50 -50 100 100" className="pt-lace" aria-hidden="true">
              <path d={DOILY} />
              <circle r="40" className="pt-lace-holes" />
            </svg>
            <span className="pt-tart-film">
              <video ref={video} src={film.video} poster={film.src} muted loop playsInline preload="none" />
              <span className="pt-tart-play" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M9 7 L17 12 L9 17 Z" />
                </svg>
              </span>
            </span>
          </button>
          <figcaption>
            <span className="pt-caps">Now serving</span>
            <span className="pt-tart-title">{film.title}</span>
            {film.caption && <span className="pt-tart-cap">{film.caption}</span>}
          </figcaption>
        </figure>
      )}
      {open !== null && <Lightbox items={items} start={open} onClose={() => setOpen(null)} className="pt-lb" />}
    </Sec>
  );
}

function Menu() {
  const d = inv.details;
  const w = inv.weddingDay;
  const label = (v: typeof d.ceremony) => (
    <div className="pt-boxlabel" data-reveal>
      <span className="pt-caps">{v.label}</span>
      <b>{v.name}</b>
      <span className="pt-body">
        {v.time} · {v.address.join(', ')}
      </span>
      <a href={mapsLink(v)} target="_blank" rel="noreferrer" className="pt-link">
        <MapPin size={13} /> {d.directionsLabel}
      </a>
    </div>
  );
  return (
    <Sec id="menu">
      <p className="pt-caps" data-reveal>
        {phase === 'day' ? w.greeting : d.heading}
      </p>
      <div className="pt-labels">
        {label(d.ceremony)}
        {label(d.reception)}
      </div>
      <div className="pt-menu" data-reveal>
        <p className="pt-menu-kicker">{d.ceremony.date}</p>
        <h2 className="pt-menu-title">{w.scheduleHeading}</h2>
        <Piping />
        <ul>
          {w.schedule.map((s, i) => (
            <li key={s.time}>
              <span className="pt-menu-course">{['Amuse-bouche', 'Entrée', 'Interlude', 'Plat principal', 'Dessert', 'Digestif'][i] ?? 'Encore'}</span>
              <span className="pt-menu-line">
                <i>{s.title}</i>
                <span className="pt-dots" />
                <b>{s.time}</b>
              </span>
              {s.note && <small>{s.note}</small>}
            </li>
          ))}
        </ul>
      </div>
    </Sec>
  );
}

function Bakers() {
  const e = inv.entourage;
  const names = (l: string[]) => l.map((n) => <p key={n}>{n}</p>);
  return (
    <Sec id="bakers">
      <h2 className="pt-h" data-reveal>
        {e.heading}
      </h2>
      <p className="pt-body pt-italic" data-reveal>
        the people who helped us rise
      </p>
      <div className="pt-pennants" data-reveal>
        <div className="pt-pennant">
          <span className="pt-caps">{e.honor.oneLabel}</span>
          <b>{e.honor.one}</b>
        </div>
        <div className="pt-pennant">
          <span className="pt-caps">{e.honor.twoLabel}</span>
          <b>{e.honor.two}</b>
        </div>
      </div>
      <div className="pt-cols" data-reveal>
        <div>
          <p className="pt-caps">{e.parents.oneLabel}</p>
          {names(e.parents.one)}
        </div>
        <div>
          <p className="pt-caps">{e.parents.twoLabel}</p>
          {names(e.parents.two)}
        </div>
        <div>
          <p className="pt-caps">{e.attendants.oneLabel}</p>
          {names(e.attendants.one)}
        </div>
        <div>
          <p className="pt-caps">{e.attendants.twoLabel}</p>
          {names(e.attendants.two)}
        </div>
      </div>
      <p className="pt-caps" data-reveal>
        {e.principalSponsorsLabel}
      </p>
      <div className="pt-sponsors" data-reveal>
        {e.principalSponsors.map(([a, b]) => (
          <p key={a}>
            <span>{a}</span>
            <i>♥</i>
            <span>{b}</span>
          </p>
        ))}
      </div>
      <div className="pt-cols is-3" data-reveal>
        {e.secondarySponsors.map((s) => (
          <div key={s.role}>
            <p className="pt-caps">{s.role}</p>
            {names(s.names)}
          </div>
        ))}
      </div>
    </Sec>
  );
}

function Macarons() {
  const d = inv.dressCode;
  const [bitten, setBitten] = useState<Record<string, boolean>>({});
  return (
    <Sec id="dress">
      <h2 className="pt-h" data-reveal>
        {d.heading}
      </h2>
      <p className="pt-body pt-italic" data-reveal>
        {d.style}
      </p>
      <div className="pt-macarons" data-reveal>
        {d.palette.map((s, i) => (
          <button
            key={s.hex}
            type="button"
            style={{ ['--i' as string]: i }}
            onClick={() => setBitten((b) => ({ ...b, [s.hex]: !b[s.hex] }))}
            aria-pressed={!!bitten[s.hex]}
            aria-label={`${s.name} macaron`}
          >
            <Macaron color={s.hex} bitten={!!bitten[s.hex]} />
            <span>{s.name}</span>
          </button>
        ))}
      </div>
      <p className="pt-caps pt-faint" data-reveal>
        {d.paletteLabel} — tap one for a taste
      </p>
      <div className="pt-cols" data-reveal>
        <div>
          <p className="pt-caps">{d.ladies.label}</p>
          <p>{d.ladies.text}</p>
        </div>
        <div>
          <p className="pt-caps">{d.gentlemen.label}</p>
          <p>{d.gentlemen.text}</p>
        </div>
      </div>
      <p className="pt-note" data-reveal>
        {d.note}
      </p>
    </Sec>
  );
}

function Rsvp() {
  const r = inv.rsvp;
  const f = useRsvp();
  const [fire, setFire] = useState(0);
  useEffect(() => {
    if (f.reply && f.fresh) setFire((x) => x + 1);
  }, [f.reply, f.fresh]);
  return (
    <Sec id="rsvp">
      <h2 className="pt-h" data-reveal>
        {r.heading}
      </h2>
      <p className="pt-body pt-italic" data-reveal>
        kindly reply by {r.deadline}
      </p>
      <div className="pt-rsvp st-scallop" data-reveal>
        <div className="st-scallop-in pt-rsvp-in">
          <Confetti fire={fire} colors={CONFETTI} />
          {f.reply ? (
            <div className="pt-plated">
              <Slice name={f.reply.name} />
              <p className="pt-venue">{f.reply.attending ? r.thankYouAccept : r.thankYouDecline}</p>
              {!f.fresh && <p className="pt-body">{r.alreadyReplied}</p>}
            </div>
          ) : (
            <form
              className="pt-form"
              onSubmit={(e) => {
                e.preventDefault();
                f.submit();
              }}
              noValidate
            >
              <label>
                <span className="pt-caps">Your name</span>
                <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" />
                {f.errors.name && <em>{f.errors.name}</em>}
              </label>
              <div className="pt-choice" role="radiogroup">
                <button type="button" role="radio" aria-checked={f.attending === true} onClick={() => f.setAttending(true)}>
                  {r.acceptLabel}
                </button>
                <button type="button" role="radio" aria-checked={f.attending === false} onClick={() => f.setAttending(false)}>
                  {r.declineLabel}
                </button>
              </div>
              {f.errors.attending && <em>{f.errors.attending}</em>}
              {f.attending && f.maxGuests > 1 && (
                <div>
                  <span className="pt-caps">Slices to save · up to {f.maxGuests}</span>
                  <div className="pt-seats">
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
                <span className="pt-caps">A note for us (optional)</span>
                <textarea rows={2} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
              </label>
              {f.errors.form && <em>{f.errors.form}</em>}
              <button type="submit" className="pt-btn is-solid" disabled={f.status === 'sending'}>
                {f.status === 'sending' ? 'Plating your slice…' : r.submitLabel}
              </button>
            </form>
          )}
        </div>
      </div>
    </Sec>
  );
}

function Notes() {
  const g = inv.guestbook;
  const f = useGuestbook();
  return (
    <Sec id="notes">
      <h2 className="pt-h" data-reveal>
        {g.heading}
      </h2>
      <p className="pt-body pt-italic" data-reveal>
        {g.sub}
      </p>
      <div className="pt-doily" data-reveal>
        <div className="pt-doily-in">
          {f.sent || f.full ? (
            <div className="pt-plated">
              <p className="pt-venue">{g.thanks}</p>
              {!f.full && (
                <button type="button" className="pt-link" onClick={() => f.setSent(false)}>
                  Write another
                </button>
              )}
            </div>
          ) : (
            <form
              className="pt-form"
              onSubmit={(e) => {
                e.preventDefault();
                f.submit();
              }}
              noValidate
            >
              <textarea rows={4} placeholder={g.placeholder} value={f.message} onChange={(e) => f.setMessage(e.target.value)} aria-label="Your note" />
              {f.errors.message && <em>{f.errors.message}</em>}
              <label>
                <span className="pt-caps">Signed</span>
                <input value={f.name} onChange={(e) => f.setName(e.target.value)} autoComplete="name" />
                {f.errors.name && <em>{f.errors.name}</em>}
              </label>
              <label className="pt-check">
                <input type="checkbox" checked={f.shareable} onChange={(e) => f.setShareable(e.target.checked)} />
                <span>{g.shareLabel}</span>
              </label>
              {f.errors.form && <em>{f.errors.form}</em>}
              <button type="submit" className="pt-btn is-solid" disabled={f.status === 'sending'}>
                {f.status === 'sending' ? 'Sending…' : g.submitLabel}
              </button>
            </form>
          )}
        </div>
      </div>
    </Sec>
  );
}

function Farewell() {
  return (
    <Sec id="farewell" className="pt-farewell">
      <p className="pt-script-lg" data-reveal>
        Let them eat cake
      </p>
      <p className="pt-body" data-reveal>
        {inv.wording.closing}
      </p>
      <p className="pt-caps" data-reveal>
        {inv.wording.closingSignoff}
      </p>
      <h2 className="pt-script" data-reveal>
        <span className="st-foil st-foil-rose">{inv.couple.one.first}</span>
        <small>and</small>
        <span className="st-foil st-foil-rose">{inv.couple.two.first}</span>
      </h2>
      <p className="pt-caps" data-reveal>
        {inv.wedding.short}
      </p>
    </Sec>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function PatisserieApp() {
  useFonts('family=Figtree:wght@400;500&family=Gloock&family=Mrs+Saint+Delafield');
  const [stage, setStage] = useState<Stage>('boxed');
  const [timerOn, setTimerOn] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const music = useAmbientMusic();
  useReveal(scroller, [stage]);

  const untie = () => {
    if (stage !== 'boxed') return;
    setStage('untied');
    if (inv.music.startOnOpen) music.play();
    window.setTimeout(() => setStage('baked'), 5600);
  };

  useEffect(() => {
    const el = scroller.current;
    const t = el?.querySelector('#pt-timer');
    if (!el || !t) return;
    const io = new IntersectionObserver(([e]) => setTimerOn(e.isIntersecting), { root: el });
    io.observe(t);
    return () => io.disconnect();
  }, []);

  return (
    <div className={`pt-root is-${stage}`}>
      <div className="pt-marble" aria-hidden="true" />
      <div className="pt-scroll" ref={scroller} data-track>
        <Hero stage={stage} onUntie={untie} />
        <InvitationCard />
        {phase === 'before' && <Timer active={timerOn} />}
        <Recipe />
        <Vitrine />
        <Menu />
        <Bakers />
        <Macarons />
        {phase !== 'after' && <Rsvp />}
        <Notes />
        <Farewell />
      </div>
      <button
        type="button"
        className="pt-music"
        onClick={music.toggle}
        aria-pressed={music.playing}
        aria-label={`${music.playing ? 'Pause' : 'Play'} ${inv.music.title}`}
      >
        {music.playing ? <Pause size={15} /> : <Music2 size={15} />}
      </button>
    </div>
  );
}
