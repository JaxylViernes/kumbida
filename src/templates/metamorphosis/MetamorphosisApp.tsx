/**
 * METAMORPHOSIS — a modern debut invitation, told as a butterfly's becoming.
 *
 *   The pass         a holographic invitation that tilts, then opens into wings
 *   Metamorphosis    a pinned, scroll-scrubbed scene: chrysalis → wings → her name
 *   The specimen     her story drawn as a naturalist's butterfly diagram
 *   Her years        milestones that glide sideways as the guest scrolls down
 *   The date         a giant date and an odometer countdown
 *   The Eighteen     all seven debut traditions as grids of butterflies
 *   Tonight          an hour-by-hour clock that follows the program
 *   The way there    a drawn route to the venue, the real map on demand
 *   Wear the wings   the palette as a flower made of wings
 *   Wishes, RSVP     wishes set free as butterflies; a reply that bursts into wings
 *
 * It shares the debut content model with The Enchanted Eighteenth. No photos:
 * every butterfly is vector, every motion a transform or an opacity, and one
 * shared scroll loop drives all the scroll scenes. prefers-reduced-motion gets
 * a still, complete page.
 */
import { Fragment, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { ArrowUp, CalendarPlus, Check, Copy, List, MapPin, Menu, Music2, Navigation, Pause, Play, Send, X } from 'lucide-react';
import { downloadIcs, googleCalendarUrl, guest, invitation, mapsLink, two, useAmbientMusic, useCountdown, useFonts, useReveal } from '../../invitation/kit';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { isLive } from '../../invitation/lib/backend';
import { getDeviceReply, submitRsvp, validate, type StoredReply } from '../../invitation/lib/rsvp';
import { myEntries, signGuestbook, validateEntry } from '../../invitation/lib/guestbook';
import { DEFAULT_ORDER, SECTION_LABELS, type DebutConfig, type Participant, type SectionId, type Tradition } from '../enchanted-eighteenth/sample';
import { SINGULAR, guestSlot, no, visiblePeople } from '../enchanted-eighteenth/traditions';
import { Metamorphosis as Stage } from '../enchanted-eighteenth/art';
import { chime, setSoundEnabled } from '../enchanted-eighteenth/sound';
import { metamorphosisSample } from './sample';
import { Butterfly, ButterflyLine, Chrysalis, ICONS, WingDefs, type Tone } from './wings';
import { deepMerge } from '../../lib/merge';
import './metamorphosis.css';

/** What she would call them: "Tita Mylene", "Sofia". */
const HON = /^(mr|mrs|ms|miss|dr|dra|engr|atty|hon|tito|tita|ninong|ninang|lolo|lola|kuya|ate)\.?$/i;
const callName = (n: string) => {
  const w = n.trim().split(/\s+/);
  return HON.test(w[0]) && w[1] ? `${w[0]} ${w[1]}` : w[0];
};

// ── content ─────────────────────────────────────────────────────────────────

const D: DebutConfig = deepMerge(metamorphosisSample.debut, (invitation as unknown as { debut?: unknown }).debut);
const name = () => invitation.couple.one.first || 'The Debutante';
const fullName = () => invitation.couple.one.full || name();
const OPENED_KEY = () => `mm-opened:${getInvitationMeta()?.slug ?? 'demo'}`;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });

function clock() {
  const m = invitation.wedding.iso.match(/T(\d{2}):(\d{2})/);
  if (!m) return '';
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}
function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}
function birthdayWords(iso: string) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}
const joinWords = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const visibleTraditions = () => D.traditions.filter((t) => t.visible && t.participants.some((p) => !p.hidden && p.name.trim()));

/** The chapters of this design, in the organizer's order. The seven traditions share one chapter. */
type Block = 'hero' | 'intro' | 'interlude' | 'timeline' | 'event' | 'eighteen' | 'program' | 'film' | 'venue' | 'dress' | 'wishes' | 'rsvp' | 'finale';
const TRADITION_IDS = new Set<SectionId>(['treasures', 'roses', 'whiteRoses', 'candles', 'balloons', 'blueBills', 'bills', 'toasts']);
const LABEL: Record<Block, string> = {
  hero: 'Metamorphosis',
  intro: 'The specimen',
  interlude: SECTION_LABELS.interlude,
  timeline: 'Her years',
  event: 'The date',
  eighteen: 'The Eighteen',
  program: 'Tonight',
  film: SECTION_LABELS.film,
  venue: 'The way there',
  dress: 'Wear the wings',
  wishes: 'Wishes',
  rsvp: 'RSVP',
  finale: 'Fly',
};
/** Light and dark grounds alternate, so the page breathes. */
const DARK = new Set<Block>(['interlude', 'timeline', 'eighteen', 'film', 'wishes', 'finale']);

function useBlocks(): Block[] {
  return useMemo(() => {
    const order = (D.order?.length ? D.order : DEFAULT_ORDER).filter((s, i, a) => a.indexOf(s) === i && s in SECTION_LABELS);
    DEFAULT_ORDER.forEach((s) => !order.includes(s) && order.push(s));
    const out: Block[] = [];
    order.forEach((s) => {
      if (D.hidden?.includes(s)) return;
      if (TRADITION_IDS.has(s)) {
        if (!out.includes('eighteen') && visibleTraditions().length) out.push('eighteen');
        return;
      }
      if (s === 'film' && !(D.film.video || D.celebrant.messageVideo)) return;
      if (s === 'timeline' && !D.timeline.milestones.length) return;
      if (s === 'program' && !D.program.items.some((x) => !x.hidden && x.title.trim())) return;
      out.push(s as Block);
    });
    return out;
  }, []);
}

/** Which butterflies each tradition wears. */
const TONE: Record<Tradition['id'], Tone> = { roses: 'roses', whiteRoses: 'pearl', candles: 'amber', balloons: 'sky', blueBills: 'morpho', bills: 'gold', toasts: 'champagne' };
const WAKE: Record<Tradition['id'], string> = {
  roses: 'Begin the dance',
  whiteRoses: 'Wake the white roses',
  candles: 'Light every wish',
  balloons: 'Release the dreams',
  blueBills: 'Open every blessing',
  bills: 'Open every keepsake',
  toasts: 'Raise a toast',
};

// ── one scroll loop for every scene ─────────────────────────────────────────

const ScrollCtx = createContext<{ on: (fn: () => void) => () => void }>({ on: () => () => {} });

/** Runs `fn` on every animation frame in which the page has scrolled. */
function useScroll(fn: () => void) {
  const ctx = useContext(ScrollCtx);
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => ctx.on(() => ref.current()), [ctx]);
}

/** A headline whose words rise out of a mask, one after another. */
const Words = ({ text }: { text: string }) => (
  <>
    {text
      .trim()
      .split(/\s+/)
      .map((w, i, a) => (
        <Fragment key={i}>
          <span className="mm-w">
            <span style={{ ['--i' as string]: i } as CSSProperties}>{w}</span>
          </span>
          {i < a.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
  </>
);

function Head({ kicker, title, sub, className = '' }: { kicker?: ReactNode; title: string; sub?: ReactNode; className?: string }) {
  return (
    <header className={`mm-head ${className}`} data-reveal="split">
      {kicker && <p className="mm-kicker">{kicker}</p>}
      <h2 className="mm-h2">
        <Words text={title} />
      </h2>
      {sub && <p className="mm-sub">{sub}</p>}
    </header>
  );
}

// ── the loader ──────────────────────────────────────────────────────────────

function Loader({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    let alive = true;
    const min = new Promise((r) => setTimeout(r, reduced() ? 80 : 900));
    const cap = new Promise((r) => setTimeout(r, 3500));
    Promise.race([Promise.all([document.fonts?.ready ?? Promise.resolve(), min]), cap]).then(() => {
      if (!alive) return;
      setLeaving(true);
      setTimeout(() => alive && onDone(), reduced() ? 30 : 500);
    });
    return () => {
      alive = false;
    };
  }, [onDone]);
  return (
    <div className={`mm-loader ${leaving ? 'is-leaving' : ''}`} role="status">
      <ButterflyLine className="mm-loader-bf" />
      <p>{D.loading.message}</p>
    </div>
  );
}

// ── the pass: a holographic invitation that opens into wings ────────────────

function Pass({ onOpen, onSkip }: { onOpen: () => void; onSkip: () => void }) {
  const [step, setStep] = useState<'closed' | 'opening'>('closed');
  const card = useRef<HTMLDivElement>(null);
  const w = invitation.wedding;
  const roles = useMemo(
    () =>
      D.traditions
        .filter((t) => t.visible)
        .map((t) => [t, guestSlot(t)] as const)
        .filter(([, i]) => i >= 0)
        .map(([t, i]) => `${SINGULAR[t.id]} No. ${no(i)}`),
    [],
  );

  // the pass leans toward the pointer; the foil catches the light as it turns
  useEffect(() => {
    const el = card.current;
    if (!el || reduced() || !window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = e.clientX / window.innerWidth - 0.5;
        const y = e.clientY / window.innerHeight - 0.5;
        el.style.setProperty('--ry', `${(x * 22).toFixed(2)}deg`);
        el.style.setProperty('--rx', `${(-y * 16).toFixed(2)}deg`);
        el.style.setProperty('--sx', `${(x * 120).toFixed(1)}%`);
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  const open = () => {
    if (step !== 'closed') return;
    setStep('opening');
    chime('open');
    setTimeout(onOpen, reduced() ? 80 : 2300);
  };
  const face = (
    <div className="mm-pass-face">
      <div className="mm-pass-row">
        <span>{guest.name ? `${invitation.wording.envelopeFor} ${guest.name}` : 'You are invited'}</span>
        <span>No. 18</span>
      </div>
      <p className="mm-pass-of">The debut of</p>
      <p className="mm-pass-name">{name()}</p>
      <p className="mm-pass-18">18</p>
      <div className="mm-pass-row is-foot">
        <span>{w.short}</span>
        <span>{w.cityShort || w.venueShort}</span>
      </div>
    </div>
  );
  return (
    <div className={`mm-gate is-${step}`}>
      <div className="mm-gate-stage">
        <div className="mm-pass-wrap">
          <div className="mm-pass" ref={card} onClick={open}>
            <div className="mm-pass-half is-l">{face}</div>
            <div className="mm-pass-half is-r" aria-hidden="true">
              {face}
            </div>
            <span className="mm-pass-body" aria-hidden="true" />
          </div>
        </div>
        <p className="mm-gate-line">{D.envelope.line}</p>
        {roles.length > 0 && (
          <p className="mm-gate-roles">
            {D.envelope.special} You are {joinWords(roles)}.
          </p>
        )}
        <button className="mm-btn is-solid mm-gate-cta" onClick={open} disabled={step !== 'closed'}>
          Open the invitation
        </button>
      </div>
      <button className="mm-skip" onClick={onSkip}>
        {D.envelope.skip}
      </button>
    </div>
  );
}

// ── metamorphosis: the pinned scroll scene ──────────────────────────────────

function Hero() {
  const sec = useRef<HTMLElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const w = invitation.wedding;
  useScroll(() => {
    const el = sec.current;
    const s = stick.current;
    if (!el || !s || reduced()) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < -50 || r.top > window.innerHeight) return;
    const p = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
    s.style.setProperty('--p', p.toFixed(4));
    s.dataset.stage = p < 0.2 ? '0' : p < 0.55 ? '1' : '2';
  });
  const words = name().split(/\s+/);
  const longest = Math.max(5, ...words.map((x) => x.length));
  let k = 0;
  return (
    <section id="mm-hero" className="mm-sec mm-hero" ref={sec}>
      <div className="mm-hero-stick" ref={stick} data-stage={reduced() ? '2' : '0'}>
        <span className="mm-hero-18" aria-hidden="true">
          18
        </span>
        <ol className="mm-stages" aria-hidden="true">
          <li>Chrysalis</li>
          <li>Unfolding</li>
          <li>Flight</li>
        </ol>
        <div className="mm-hero-a">
          {guest.name && <p className="mm-hero-dear">For {guest.name}</p>}
          <p className="mm-hero-once">{D.hero.kicker}</p>
        </div>
        <div className="mm-hero-stage" aria-hidden="true">
          <Chrysalis className="mm-hero-chrys" />
          <Butterfly tone="morpho" className="mm-hero-bf" flap />
        </div>
        <p className="mm-hero-b">{D.hero.line}</p>
        <div className="mm-hero-c">
          <h1 className="mm-hero-name" aria-label={name()} style={{ ['--len' as string]: longest } as CSSProperties}>
            {words.map((word, wi) => (
              <Fragment key={wi}>
                <span className="mm-hero-word" aria-hidden="true">
                  {word.split('').map((ch, ci) => (
                    <span key={ci} style={{ ['--i' as string]: k++ } as CSSProperties}>
                      {ch}
                    </span>
                  ))}
                </span>
                {wi < words.length - 1 ? ' ' : ''}
              </Fragment>
            ))}
          </h1>
          <div className="mm-hero-rest">
            <p className="mm-hero-title">{D.hero.title}</p>
            <p className="mm-hero-date">
              {w.weekday}, the {ordinal(Number(w.day))} of {w.month} {w.year}
              <span> · </span>
              {w.venueShort}
            </p>
            <button className="mm-btn is-solid" onClick={() => scrollToId('mm-rsvp')}>
              Reply to the invitation
            </button>
          </div>
        </div>
        <p className="mm-hero-hint" aria-hidden="true">
          <span>{D.hero.scrollHint}</span>
          <i />
        </p>
      </div>
    </section>
  );
}

// ── marquees: bands of type that speed up with the scroll ───────────────────

function Marquee({ children, slow = false, className = '' }: { children: ReactNode; slow?: boolean; className?: string }) {
  return (
    <div className={`mm-marquee ${className}`} aria-hidden="true">
      <div className={`mm-marquee-track ${slow ? 'is-slow' : ''}`}>
        <div className="mm-marquee-set">{children}</div>
        <div className="mm-marquee-set">{children}</div>
      </div>
    </div>
  );
}

const NameBand = () => (
  <>
    {[0, 1].map((i) => (
      <Fragment key={i}>
        <span className="mm-mq-name">{name()}</span>
        <Butterfly tone={i ? 'blush' : 'morpho'} className="mm-mq-bf" flap />
        <span className="mm-mq-word">eighteen</span>
        <Butterfly tone={i ? 'lilac' : 'sky'} className="mm-mq-bf" flap />
        <span className="mm-mq-date">{invitation.wedding.short}</span>
        <Butterfly tone="gold" className="mm-mq-bf" flap />
      </Fragment>
    ))}
  </>
);

function Interlude() {
  return (
    <section id="mm-interlude" className="mm-sec mm-interlude is-dark">
      <p className="mm-sr">{D.interlude.line}</p>
      <Marquee>
        <span className="mm-mq-line">{D.interlude.line}</span>
        <Butterfly tone="morpho" className="mm-mq-bf is-big" flap />
      </Marquee>
      <Marquee slow className="is-reverse">
        <NameBand />
      </Marquee>
    </section>
  );
}

// ── the specimen: her story as a butterfly diagram ──────────────────────────

const CALLOUTS = [
  { at: [14, 10], to: [36, 36] },
  { at: [86, 10], to: [64, 36] },
  { at: [14, 90], to: [40, 62] },
  { at: [86, 90], to: [60, 62] },
];

function Specimen() {
  const c = D.celebrant;
  const loves = c.interests.filter(Boolean).slice(0, 4);
  return (
    <section id="mm-intro" className="mm-sec mm-specimen">
      <div className="mm-wrap mm-spec-grid">
        <figure className="mm-spec-fig" data-reveal="draw">
          <div className="mm-spec-board">
            <svg className="mm-spec-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {loves.map((_, i) => (
                <line key={i} x1={CALLOUTS[i].at[0]} y1={CALLOUTS[i].at[1] + (i < 2 ? 6 : -6)} x2={CALLOUTS[i].to[0]} y2={CALLOUTS[i].to[1]} pathLength={1} />
              ))}
            </svg>
            <Butterfly tone="morpho" className="mm-spec-bf" />
            <i className="mm-spec-pin" aria-hidden="true" />
            {loves.length > 0 && <p className="mm-spec-loves">She loves</p>}
            {loves.map((x, i) => (
              <p key={x} className={`mm-spec-label l${i}`} style={{ ['--k' as string]: i } as CSSProperties}>
                <span className="mm-spec-key">{'abcd'[i]}</span>
                {x}
              </p>
            ))}
          </div>
          <figcaption>
            <dl className="mm-spec-tag">
              <div>
                <dt>Specimen</dt>
                <dd>No. 18</dd>
              </div>
              <div>
                <dt>Name</dt>
                <dd>{fullName()}</dd>
              </div>
              {c.nickname && (
                <div>
                  <dt>Known as</dt>
                  <dd>“{c.nickname}”</dd>
                </div>
              )}
              {c.birthday && (
                <div>
                  <dt>Emerged</dt>
                  <dd>{birthdayWords(c.birthday)}</dd>
                </div>
              )}
            </dl>
          </figcaption>
        </figure>
        <div className="mm-spec-text">
          <Head kicker="Her story" title={D.introTitle} />
          {c.intro && (
            <p className="mm-lede" data-reveal>
              {c.intro}
            </p>
          )}
          {c.dreams && (
            <div className="mm-dream" data-reveal>
              <p className="mm-kicker">She dreams of</p>
              <p>{c.dreams}</p>
            </div>
          )}
          {c.quote && (
            <figure className="mm-quote" data-reveal>
              <blockquote>{c.quote}</blockquote>
              {c.quoteBy && <figcaption>{c.quoteBy}</figcaption>}
            </figure>
          )}
          {c.message && (
            <p className="mm-note" data-reveal>
              {c.message}
            </p>
          )}
          <p className="mm-sign" data-reveal>
            {c.signature || name()}
          </p>
        </div>
      </div>
    </section>
  );
}

// ── her years: a sideways journey, steered by the vertical scroll ───────────

function Years() {
  const tl = D.timeline;
  const sec = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const n = tl.milestones.length;
  const still = reduced();

  // the section is exactly as tall as the sideways distance the track travels
  useEffect(() => {
    const el = sec.current;
    const t = track.current;
    if (!el || !t || still) return;
    const size = () => {
      el.style.height = `${t.scrollWidth - window.innerWidth + window.innerHeight}px`;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(t);
    window.addEventListener('resize', size);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', size);
    };
  }, [still]);

  useScroll(() => {
    const el = sec.current;
    const t = track.current;
    const s = stick.current;
    if (!el || !t || !s || still) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < -50 || r.top > window.innerHeight) return;
    const p = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
    t.style.transform = `translate3d(${(-p * (t.scrollWidth - window.innerWidth)).toFixed(1)}px, 0, 0)`;
    s.style.setProperty('--p', p.toFixed(4));
    const at = Math.min(n, Math.max(1, Math.round(p * n + 0.5)));
    if (count.current && count.current.textContent !== two(at)) count.current.textContent = two(at);
  });

  return (
    <section id="mm-timeline" className={`mm-sec mm-years is-dark ${still ? 'is-still' : ''}`} ref={sec}>
      <div className="mm-years-stick" ref={stick}>
        <div className="mm-years-sky" aria-hidden="true">
          <Butterfly tone="sky" className="mm-years-flier" flap />
          <i className="mm-years-path" />
        </div>
        <p className="mm-years-count" aria-hidden="true">
          <span ref={count}>01</span> / {two(n)}
        </p>
        <div className="mm-years-track" ref={track}>
          <div className="mm-year is-intro">
            <p className="mm-kicker">Her metamorphosis</p>
            <h2 className="mm-h2">{tl.title}</h2>
            <p className="mm-sub">{tl.subtitle}</p>
            {!still && <p className="mm-years-cue">Keep scrolling</p>}
          </div>
          {tl.milestones.map((m, i) => (
            <article key={i} className="mm-year" style={{ ['--k' as string]: i } as CSSProperties}>
              <span className="mm-year-stage" aria-hidden="true">
                <Stage i={i} count={n} />
              </span>
              <p className="mm-year-age">{m.age}</p>
              <h3 className="mm-year-title">{m.title}</h3>
              <p className="mm-year-text">{m.text}</p>
              {m.quote && <p className="mm-year-quote">“{m.quote}”</p>}
              {m.family && <p className="mm-year-family">{m.family}</p>}
            </article>
          ))}
          <div className="mm-year is-flight">
            <Butterfly tone="morpho" className="mm-year-bf" flap />
            <p className="mm-year-fly">{tl.finale}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── the date: a giant date and an odometer countdown ────────────────────────

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

function Odometer({ value, min = 2 }: { value: number; min?: number }) {
  const s = String(value).padStart(min, '0');
  return (
    <span className="mm-odo">
      {s.split('').map((d, i) => (
        <span key={`${s.length}-${i}`} className="mm-odo-col">
          <span className="mm-odo-strip" style={{ transform: `translate3d(0, ${-Number(d) * 10}%, 0)` }}>
            {DIGITS.map((x) => (
              <span key={x}>{x}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

function TheDate() {
  const w = invitation.wedding;
  const v = invitation.details.ceremony;
  const rec = invitation.details.reception;
  const cd = useCountdown(w.iso);
  return (
    <section id="mm-event" className="mm-sec mm-date">
      <div className="mm-wrap">
        <Head kicker="The night" title={D.event.title} className="is-center" />
        <div className="mm-bigdate" data-reveal="rise" aria-label={`${w.weekday}, ${w.month} ${w.day}, ${w.year}`}>
          <span className="mm-bd-day">{w.day}</span>
          <span className="mm-bd-side">
            <span className="mm-bd-month">{w.month}</span>
            <span className="mm-bd-year">{w.year}</span>
            <span className="mm-bd-week">{w.weekday}</span>
          </span>
          <Butterfly tone="morpho" className="mm-bd-bf" flap />
        </div>
        {cd.done ? (
          <p className="mm-arrived">{D.event.arrived}</p>
        ) : (
          <div className="mm-count" role="timer" aria-label={`${cd.days} days, ${cd.hours} hours and ${cd.minutes} minutes to go`} data-reveal>
            {(
              [
                ['days', cd.days, 2],
                ['hours', cd.hours, 2],
                ['minutes', cd.minutes, 2],
                ['seconds', cd.seconds, 2],
              ] as const
            ).map(([l, val, m]) => (
              <div key={l} className="mm-count-u">
                <Odometer value={val} min={m} />
                <span className="mm-count-l">{l}</span>
              </div>
            ))}
          </div>
        )}
        <dl className="mm-facts" data-reveal="ink">
          <div style={{ ['--k' as string]: 0 } as CSSProperties}>
            <dt>When</dt>
            <dd>
              {w.weekday}, {w.month} {Number(w.day)}
              <small>{w.timeWords}</small>
            </dd>
          </div>
          <div style={{ ['--k' as string]: 1 } as CSSProperties}>
            <dt>Where</dt>
            <dd>
              {v.name}
              <small>{v.address.join(', ')}</small>
            </dd>
          </div>
          {D.event.arrival && (
            <div style={{ ['--k' as string]: 2 } as CSSProperties}>
              <dt>Guests arrive</dt>
              <dd>{D.event.arrival}</dd>
            </div>
          )}
          <div style={{ ['--k' as string]: 3 } as CSSProperties}>
            <dt>The program begins</dt>
            <dd>{clock()}</dd>
          </div>
          {rec.name && (
            <div style={{ ['--k' as string]: 4 } as CSSProperties}>
              <dt>{rec.label || 'Reception'}</dt>
              <dd>{rec.name}</dd>
            </div>
          )}
        </dl>
        {D.event.timezone && <p className="mm-tz">All times in {D.event.timezone}</p>}
        <div className="mm-actions" data-reveal>
          <a className="mm-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
            <CalendarPlus size={16} strokeWidth={1.7} /> Add to Google Calendar
          </a>
          <button className="mm-btn" onClick={downloadIcs}>
            <CalendarPlus size={16} strokeWidth={1.7} /> Apple or Outlook calendar
          </button>
        </div>
      </div>
    </section>
  );
}

// ── the eighteen: every tradition as a grid of butterflies ──────────────────

function Person({ t, p, i }: { t: Tradition; p: Participant; i: number }) {
  return (
    <div className="mm-person" key={`${t.id}${p.id}`}>
      <p className="mm-person-no">
        {SINGULAR[t.id]} No. {no(i)}
        {i === guestSlot(t) && <span className="mm-you-chip">You</span>}
      </p>
      <p className="mm-person-name">{p.name}</p>
      {p.nickname && <p className="mm-person-nick">“{p.nickname}”</p>}
      {p.relation && <p className="mm-person-rel">{p.relation}</p>}
      {p.video && <video className="mm-person-video" src={p.video} controls playsInline preload="none" />}
      {p.message && <blockquote className="mm-person-msg">{p.message}</blockquote>}
      {p.song && (
        <p className="mm-person-meta">
          Their dance: <i>{p.song}</i>
        </p>
      )}
      {t.showAmounts && p.amount && <p className="mm-person-meta">Blessing: {p.amount}</p>}
    </div>
  );
}

function Eighteen() {
  const list = useMemo(visibleTraditions, []);
  // a guest on a personal link opens on the tradition they're part of
  const first = list.find((t) => guestSlot(t) >= 0) ?? list[0];
  const [tab, setTab] = useState<Tradition['id']>(first.id);
  const t = list.find((x) => x.id === tab) ?? list[0];
  const people = useMemo(() => visiblePeople(t), [t]);
  const me = guestSlot(t);
  const [sel, setSel] = useState<number | null>(me >= 0 ? me : null);
  const [wave, setWave] = useState(0);
  const [listOpen, setListOpen] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  const pick = (id: Tradition['id']) => {
    if (id === tab) return;
    const nt = list.find((x) => x.id === id)!;
    setTab(id);
    const s = guestSlot(nt);
    setSel(s >= 0 ? s : null);
    setWave(0);
  };
  const choose = (i: number) => {
    setSel(i);
    chime(t.id === 'candles' ? 'light' : t.id === 'toasts' ? 'toast' : t.id === 'balloons' ? 'rise' : 'open');
    // on phones the card sits below the grid: bring it into view
    requestAnimationFrame(() => {
      const el = card.current;
      if (!el || window.innerWidth >= 900) return;
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight - 120) el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' });
    });
  };
  const tone = TONE[t.id];
  const Ico = ICONS[t.id];

  return (
    <section id="mm-eighteen" className="mm-sec mm-eighteen is-dark">
      <div className="mm-wrap">
        <Head kicker="Her court" title="The Eighteen" sub={D.treasures.text} className="is-center" />
        <div className="mm-tabs" role="tablist" aria-label="The debut traditions" data-reveal="ink">
          {list.map((x, i) => {
            const I = ICONS[x.id];
            return (
              <button
                key={x.id}
                role="tab"
                id={`mm-tab-${x.id}`}
                aria-selected={x.id === tab}
                aria-controls="mm-tabpanel"
                className={`mm-tab ${x.id === tab ? 'is-on' : ''}`}
                onClick={() => pick(x.id)}
                style={{ ['--k' as string]: i } as CSSProperties}
              >
                <I className="mm-tab-ico" />
                {x.title}
                {guestSlot(x) >= 0 && <i className="mm-tab-you" aria-label="You are part of this tradition" />}
              </button>
            );
          })}
        </div>
        <div className="mm-tr" id="mm-tabpanel" role="tabpanel" aria-labelledby={`mm-tab-${t.id}`} key={t.id}>
          <header className="mm-tr-head">
            <Ico className="mm-tr-ico" />
            <p className="mm-tr-name">{t.name}</p>
            <p className="mm-tr-sub">{t.subtitle}</p>
            {t.description && <p className="mm-tr-desc">{t.description}</p>}
          </header>
          {me >= 0 && (
            <p className="mm-you">
              <Butterfly tone={tone} flap className="mm-you-bf" />
              <span>
                You are {SINGULAR[t.id]} No. {no(me)}. You have a special place in her story.
              </span>
            </p>
          )}
          <div className="mm-tr-body">
            <div className="mm-tr-grid-wrap">
              <div className={`mm-grid is-${t.id}`} key={wave} role="group" aria-label={`${t.title}: tap a butterfly to meet them`}>
                {people.map((p, i) => (
                  <button
                    key={p.id}
                    className={`mm-cell ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''} ${p.featured ? 'is-featured' : ''}`}
                    style={{ ['--i' as string]: i, ['--r' as string]: `${((i * 47) % 60) - 30}deg` } as CSSProperties}
                    aria-pressed={sel === i}
                    aria-label={`${SINGULAR[t.id]} ${i + 1}: ${p.name}`}
                    onClick={() => choose(i)}
                  >
                    <Butterfly tone={tone} flap={sel === i} className="mm-cell-bf" />
                    <span className="mm-cell-name">{callName(p.name)}</span>
                  </button>
                ))}
              </div>
              <div className="mm-tr-actions">
                <button
                  className="mm-btn is-glow"
                  onClick={() => {
                    setWave((v) => v + 1);
                    chime('done');
                  }}
                >
                  {WAKE[t.id]}
                </button>
                <button className="mm-link" onClick={() => setListOpen((o) => !o)} aria-expanded={listOpen}>
                  <List size={15} /> {listOpen ? 'Hide the list' : `See all ${people.length} names`}
                </button>
              </div>
            </div>
            <div className="mm-tr-card" ref={card} aria-live="polite">
              {sel !== null && people[sel] ? <Person t={t} p={people[sel]} i={sel} /> : <p className="mm-tr-hint">Tap a butterfly to meet who it belongs to.</p>}
            </div>
          </div>
          {listOpen && (
            <ol className="mm-names">
              {people.map((p, i) => (
                <li key={p.id}>
                  <button onClick={() => choose(i)} className={sel === i ? 'is-on' : ''}>
                    <span className="mm-names-no">{no(i)}</span>
                    <span className="mm-names-name">{p.name}</span>
                    {p.relation && <span className="mm-names-rel">{p.relation}</span>}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}

// ── tonight, hour by hour ───────────────────────────────────────────────────

const isTradition = (title: string) => /\b18\b/.test(title);

function Program() {
  const items = D.program.items.filter((x) => !x.hidden && x.title.trim());
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        }),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    el.querySelectorAll('li').forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, []);
  const now = items[active] ?? items[0];
  return (
    <section id="mm-program" className="mm-sec mm-program">
      <div className="mm-wrap">
        <Head kicker={D.program.subtitle} title={D.program.title} />
        <div className="mm-prog">
          <div className="mm-prog-clock" aria-hidden="true">
            <span className="mm-prog-time" key={now.time}>
              {now.time}
            </span>
            <span className="mm-prog-now" key={now.title}>
              {now.title}
            </span>
            <span className="mm-prog-bar">
              <i style={{ transform: `scaleX(${(active + 1) / items.length})` }} />
            </span>
          </div>
          <ol className="mm-prog-list" ref={list}>
            {items.map((x, i) => (
              <li key={i} data-i={i} className={`${i === active ? 'is-on' : ''} ${i < active ? 'is-past' : ''} ${isTradition(x.title) ? 'is-tradition' : ''}`}>
                <span className="mm-prog-li-time">{x.time}</span>
                <span className="mm-prog-li-what">
                  {x.title}
                  {x.note && <small>{x.note}</small>}
                </span>
                {isTradition(x.title) && <Butterfly tone="morpho" className="mm-prog-li-bf" flap={i === active} />}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

// ── film (only when there is a video) ───────────────────────────────────────

function Film() {
  const f = D.film;
  const c = D.celebrant;
  const [open, setOpen] = useState<'film' | 'message' | null>(null);
  const src = open === 'film' ? f.video : open === 'message' ? c.messageVideo : '';
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  return (
    <section id="mm-film" className="mm-sec mm-film is-dark">
      <div className="mm-wrap">
        <Head title={f.title} sub={f.description} className="is-center" />
        <div className="mm-films">
          {f.video && (
            <button className="mm-film-card" onClick={() => setOpen('film')}>
              <span className="mm-film-play">
                <Play size={20} />
              </span>
              <span>Watch the film{f.duration ? ` (${f.duration})` : ''}</span>
            </button>
          )}
          {c.messageVideo && (
            <button className="mm-film-card" onClick={() => setOpen('message')}>
              <span className="mm-film-play">
                <Play size={20} />
              </span>
              <span>A message from {name()}</span>
            </button>
          )}
        </div>
      </div>
      {open && (
        <div className="mm-modal" onClick={() => setOpen(null)}>
          <div className="mm-modal-box" role="dialog" aria-modal="true" aria-label={open === 'film' ? f.title : `A message from ${name()}`} onClick={(e) => e.stopPropagation()}>
            <button className="mm-modal-x" onClick={() => setOpen(null)} aria-label="Close" autoFocus>
              <X size={20} />
            </button>
            <video src={src} controls autoPlay playsInline>
              {open === 'film' && f.captions && <track kind="captions" src={f.captions} srcLang="en" label="English" default />}
              {open === 'message' && c.messageVideoCaption && <track kind="captions" src={c.messageVideoCaption} srcLang="en" label="English" default />}
            </video>
          </div>
        </div>
      )}
    </section>
  );
}

// ── the way there ───────────────────────────────────────────────────────────

/** A drawn map: a few streets, a river, a park, and a dotted route to a butterfly. */
const RouteMap = () => (
  <div className="mm-route" aria-hidden="true">
    <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice">
      <path className="mm-route-park" d="M250 40 C300 30 352 58 346 104 C340 140 290 150 262 130 C236 112 220 60 250 40 Z" />
      <path className="mm-route-river" d="M-10 250 C70 230 110 280 190 262 C270 244 300 200 410 210" />
      <g className="mm-route-streets">
        <path d="M0 70 H400 M0 150 H400 M0 205 C120 196 260 196 400 190 M60 0 V320 M150 0 V320 M232 0 C226 110 240 220 226 320 M330 0 V320" />
      </g>
      <path className="mm-route-way" d="M44 296 C60 240 120 236 150 196 C176 160 150 120 200 104 C238 92 268 92 300 76" />
      <circle className="mm-route-you" cx="44" cy="296" r="6" />
    </svg>
    <span className="mm-route-pin">
      <i />
      <Butterfly tone="morpho" flap className="mm-route-bf" />
    </span>
  </div>
);

function Venue() {
  const v = invitation.details.ceremony;
  const x = D.venue;
  const [more, setMore] = useState(false);
  const [map, setMap] = useState(false);
  const [copied, setCopied] = useState(false);
  const address = [v.name, ...v.address].filter(Boolean).join(', ');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy the address:', address);
    }
  };
  const extras = (
    [
      ['Arrival', x.arrival],
      ['Parking', x.parking],
      ['Getting there', x.transport],
      ['Accessibility', x.accessibility],
      ['Contact', x.contact],
    ] as const
  ).filter(([, t]) => t);
  return (
    <section id="mm-venue" className="mm-sec mm-venue">
      <div className="mm-wrap mm-venue-grid">
        <div className="mm-venue-text">
          <Head kicker="The way there" title={invitation.details.heading || 'Where the Magic Happens'} />
          <div data-reveal>
            {(x.hall || v.label) && <p className="mm-kicker">{x.hall || v.label}</p>}
            <h3 className="mm-venue-name">{v.name}</h3>
            <p className="mm-venue-addr">{v.address.join(', ')}</p>
            <div className="mm-actions is-left">
              <a className="mm-btn is-solid" href={mapsLink(v)} target="_blank" rel="noreferrer">
                <MapPin size={16} strokeWidth={1.7} /> Open in Maps
              </a>
              <a className="mm-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">
                <Navigation size={16} strokeWidth={1.7} /> Directions
              </a>
              <button className={`mm-btn ${copied ? 'is-done' : ''}`} onClick={copy}>
                {copied ? <Check size={16} strokeWidth={1.7} /> : <Copy size={16} strokeWidth={1.7} />} {copied ? 'Address copied' : 'Copy address'}
              </button>
            </div>
            {(extras.length > 0 || x.website) && (
              <button className="mm-link" onClick={() => setMore((m) => !m)} aria-expanded={more}>
                {more ? 'Hide venue details' : 'Venue details'}
              </button>
            )}
            {more && (
              <dl className="mm-venue-more">
                {extras.map(([k, t]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{t}</dd>
                  </div>
                ))}
                {x.website && (
                  <div>
                    <dt>Website</dt>
                    <dd>
                      <a href={x.website} target="_blank" rel="noreferrer">
                        {x.website.replace(/^https?:\/\//, '')}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        </div>
        <div className="mm-map" data-reveal="draw">
          {map ? <iframe title={`Map of ${v.name}`} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`} /> : <RouteMap />}
          {x.map && !map && (
            <button className="mm-btn is-solid mm-map-btn" onClick={() => setMap(true)}>
              <MapPin size={16} strokeWidth={1.7} /> Show the real map
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// ── wear the wings: the palette as a flower of wings ────────────────────────

function Dress() {
  const dc = invitation.dressCode;
  const x = D.dress;
  const groups = [dc.ladies, dc.gentlemen, ...x.groups].filter((g) => g.text);
  const reminders = x.reminders.filter(Boolean);
  const [on, setOn] = useState(0);
  const pal = dc.palette;
  return (
    <section id="mm-dress" className="mm-sec mm-dress">
      <div className="mm-wrap mm-dress-grid">
        <div>
          <Head kicker="Wear the wings" title={dc.heading} sub={dc.style} />
          {groups.length > 0 && (
            <dl className="mm-dress-groups" data-reveal="ink">
              {groups.map((g, i) => (
                <div key={g.label} style={{ ['--k' as string]: i } as CSSProperties}>
                  <dt>{g.label}</dt>
                  <dd>{g.text}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {pal.length > 0 && (
          <div className="mm-bloom-wrap">
            <div className="mm-bloom" data-reveal="bloom" style={{ ['--n' as string]: pal.length } as CSSProperties} role="group" aria-label={dc.paletteLabel || 'The palette'}>
              {pal.map((s, i) => (
                <button
                  key={s.name}
                  className={`mm-petal ${on === i ? 'is-on' : ''}`}
                  style={{ ['--i' as string]: i, ['--c' as string]: s.hex } as CSSProperties}
                  onClick={() => setOn(i)}
                  aria-pressed={on === i}
                  aria-label={s.name}
                >
                  <svg viewBox="0 0 60 100" aria-hidden="true">
                    <path d="M30 100 C6 82 -2 44 9 18 C16 2 44 2 51 18 C62 44 54 82 30 100 Z" />
                    <path className="mm-petal-vein" d="M30 96 C28 70 26 40 30 12 M30 70 C20 56 16 40 18 26 M30 70 C40 56 44 40 42 26" />
                  </svg>
                </button>
              ))}
              <span className="mm-bloom-heart" aria-hidden="true">
                <Butterfly tone="morpho" flap />
              </span>
            </div>
            <p className="mm-bloom-name" aria-live="polite">
              <i style={{ background: pal[on]?.hex }} aria-hidden="true" />
              {pal[on]?.name}
            </p>
          </div>
        )}
      </div>
      <div className="mm-wrap mm-dress-notes">
        {(x.reserved.length > 0 || dc.avoid.length > 0) && (
          <dl className="mm-chips-wrap" data-reveal>
            {x.reserved.length > 0 && (
              <div>
                <dt>{x.reservedNote}</dt>
                <dd className="mm-chips">
                  {x.reserved.map((s) => (
                    <span key={s.name}>
                      <i style={{ background: s.hex }} aria-hidden="true" />
                      {s.name}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            {dc.avoid.length > 0 && (
              <div>
                <dt>{dc.avoidLabel}</dt>
                <dd className="mm-chips is-avoid">
                  {dc.avoid.map((s) => (
                    <span key={s.name}>
                      <i style={{ background: s.hex }} aria-hidden="true" />
                      {s.name}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        )}
        {dc.note && (
          <p className="mm-dress-note" data-reveal>
            {dc.note}
          </p>
        )}
        {reminders.length > 0 && (
          <div className="mm-reminders" data-reveal>
            <p className="mm-kicker">A few gentle reminders</p>
            <ul>
              {reminders.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

// ── wishes, set free as butterflies ─────────────────────────────────────────

const WING_CHOICES: { id: Tone; label: string }[] = [
  { id: 'lilac', label: 'Lilac' },
  { id: 'blush', label: 'Blush' },
  { id: 'sky', label: 'Sky' },
  { id: 'gold', label: 'Gold' },
];
/** Where each released wish settles in the sky (percent). */
const SKY_SPOTS: [number, number][] = [
  [18, 38], [72, 26], [46, 62], [86, 64], [30, 78], [58, 18], [10, 66], [64, 80], [38, 22], [90, 36], [24, 54], [52, 42],
];

function Wishes() {
  const gb = invitation.guestbook;
  const [mine, setMine] = useState(myEntries);
  const [tones, setTones] = useState<Tone[]>(() => myEntries().map((_, i) => WING_CHOICES[i % 4].id));
  const [nm, setNm] = useState(guest.name);
  const [rel, setRel] = useState('');
  const [msg, setMsg] = useState('');
  const [share, setShare] = useState(false);
  const [wing, setWing] = useState<Tone>('lilac');
  const [errs, setErrs] = useState<{ name?: string; message?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [flight, setFlight] = useState<{ from: { x: number; y: number }; to: { x: number; y: number }; tone: Tone } | null>(null);
  const sky = useRef<HTMLDivElement>(null);
  const sendBtn = useRef<HTMLButtonElement>(null);
  const full = mine.length >= gb.maxPerDevice;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er = validateEntry(nm, msg);
    if (er.message) er.message = `Write a few words for ${name()}.`;
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const signed = rel.trim() ? `${nm.trim()} (${rel.trim().slice(0, 30)})` : nm.trim();
    const res = await signGuestbook({ name: signed.slice(0, 80), message: msg, shareable: share });
    setBusy(false);
    if (!res.ok) return setErrs({ form: res.message });
    const now = myEntries();
    chime('done');
    setMsg('');
    setSent(true);
    const settle = () => {
      setMine(now);
      setTones((t) => [...t, wing]);
    };
    const b = sendBtn.current?.getBoundingClientRect();
    const s = sky.current?.getBoundingClientRect();
    if (reduced() || !b || !s) return settle();
    const spot = SKY_SPOTS[(now.length - 1) % SKY_SPOTS.length];
    setFlight({ from: { x: b.left + b.width / 2, y: b.top }, to: { x: s.left + (spot[0] / 100) * s.width, y: s.top + (spot[1] / 100) * s.height }, tone: wing });
    setTimeout(settle, 1500);
  };

  return (
    <section id="mm-wishes" className="mm-sec mm-wishes is-dark">
      <div className="mm-wrap">
        <Head kicker="Wishes" title={gb.heading} sub={gb.sub} className="is-center" />
        <div className="mm-sky" ref={sky} aria-hidden="true">
          {mine.map((_, i) => {
            const [x, y] = SKY_SPOTS[i % SKY_SPOTS.length];
            return (
              <span key={i} className="mm-sky-bf" style={{ left: `${x}%`, top: `${y}%`, ['--k' as string]: i } as CSSProperties}>
                <Butterfly tone={tones[i] ?? 'lilac'} flap />
              </span>
            );
          })}
          {!full &&
            SKY_SPOTS.slice(mine.length, gb.maxPerDevice).map(([x, y], i) => (
              <span key={`w${i}`} className="mm-sky-wait" style={{ left: `${x}%`, top: `${y}%` }}>
                <ButterflyLine />
              </span>
            ))}
          <p className="mm-sky-note">{mine.length ? `${mine.length} of your wishes ${mine.length === 1 ? 'is' : 'are'} flying for her` : 'Your wishes will fly here'}</p>
        </div>
        <div className="mm-wish-grid">
          <form className="mm-wish-form" onSubmit={submit} noValidate data-reveal="rise">
            {full ? (
              <p className="mm-wish-thanks">You’ve sent her some beautiful wishes. Thank you.</p>
            ) : (
              <>
                <div className="mm-row2">
                  <label className="mm-field">
                    <span>Your name</span>
                    <input value={nm} onChange={(e) => setNm(e.target.value)} maxLength={60} autoComplete="name" aria-invalid={!!errs.name} aria-describedby={errs.name ? 'mm-w-n' : undefined} />
                    {errs.name && <em id="mm-w-n">{errs.name}</em>}
                  </label>
                  <label className="mm-field">
                    <span>How you know her</span>
                    <input value={rel} onChange={(e) => setRel(e.target.value)} maxLength={30} placeholder="Tita, classmate, choir mate…" />
                  </label>
                </div>
                <label className="mm-field">
                  <span>Your wish</span>
                  <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} maxLength={600} placeholder={gb.placeholder} aria-invalid={!!errs.message} aria-describedby={errs.message ? 'mm-w-m' : undefined} />
                  {errs.message && <em id="mm-w-m">{errs.message}</em>}
                </label>
                <fieldset className="mm-wings">
                  <legend>Its wings</legend>
                  <div>
                    {WING_CHOICES.map((c) => (
                      <label key={c.id} className={wing === c.id ? 'is-on' : ''}>
                        <input type="radio" name="wing" value={c.id} checked={wing === c.id} onChange={() => setWing(c.id)} />
                        <Butterfly tone={c.id} flap={wing === c.id} className="mm-wings-bf" />
                        <span className="mm-sr">{c.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="mm-check">
                  <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
                  <span>{gb.shareLabel}</span>
                </label>
                {errs.form && (
                  <p className="mm-err" role="alert">
                    {errs.form}
                  </p>
                )}
                <button ref={sendBtn} className="mm-btn is-solid is-wide" disabled={busy}>
                  <Send size={15} strokeWidth={1.7} /> {busy ? 'Sending your wish…' : gb.submitLabel}
                </button>
                <p className="mm-fine">{gb.privacyNote}</p>
              </>
            )}
            {sent && (
              <p className="mm-wish-thanks" role="status">
                {gb.thanks}
              </p>
            )}
          </form>
          {mine.length > 0 && (
            <ul className="mm-wish-list" data-reveal>
              {mine.map((m, i) => (
                <li key={i}>
                  <p>{m.message}</p>
                  <span>{m.name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {flight && <Flight {...flight} onDone={() => setFlight(null)} />}
    </section>
  );
}

function Flight({ from, to, tone, onDone }: { from: { x: number; y: number }; to: { x: number; y: number }; tone: Tone; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const a = el.animate(
      [
        { transform: `translate3d(${from.x}px, ${from.y}px, 0) scale(1.6)`, opacity: 0 },
        { transform: `translate3d(${(from.x + to.x) / 2 + 60}px, ${(from.y + to.y) / 2}px, 0) scale(1.2) rotate(-14deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate3d(${to.x}px, ${to.y}px, 0) scale(0.8)`, opacity: 1 },
      ],
      { duration: 1500, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' },
    );
    a.onfinish = onDone;
    return () => a.cancel();
  }, [from, to, onDone]);
  return (
    <div ref={ref} className="mm-flight" aria-hidden="true">
      <Butterfly tone={tone} flap />
    </div>
  );
}

// ── RSVP ────────────────────────────────────────────────────────────────────

const STEPS = ['You', 'Attendance', 'Details', 'Confirm'];
const BURST = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  return { x: Math.cos(a) * (120 + (i % 3) * 50), y: Math.sin(a) * (90 + (i % 4) * 30) - 60, r: (i % 2 ? 1 : -1) * (20 + i * 5), tone: (['morpho', 'blush', 'lilac', 'sky', 'gold'] as Tone[])[i % 5] };
});

function Rsvp() {
  const r = invitation.rsvp;
  const o = D.rsvpOptions;
  const max = Math.max(1, guest.seats);
  const [reply, setReply] = useState<StoredReply | null>(getDeviceReply);
  const [step, setStep] = useState(1);
  const [nm, setNm] = useState(guest.name);
  const [contact, setContact] = useState('');
  const [attending, setAttending] = useState<boolean | null>(null);
  const [count, setCount] = useState(1);
  const [companions, setCompanions] = useState<string[]>([]);
  const [diet, setDiet] = useState('');
  const [access, setAccess] = useState('');
  const [note, setNote] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const composed = () =>
    [
      o.askContact && contact.trim() && `Contact: ${contact.trim()}`,
      attending && o.askCompanions && companions.filter((c) => c.trim()).length && `With: ${companions.filter((c) => c.trim()).join(', ')}`,
      attending && o.askDietary && diet.trim() && `Dietary: ${diet.trim()}`,
      attending && o.askAccessibility && access.trim() && `Access: ${access.trim()}`,
      note.trim() && `Note: ${note.trim()}`,
    ]
      .filter(Boolean)
      .join(' · ');

  const goTo = (s: number) => {
    setStep(s);
    requestAnimationFrame(() => {
      const el = top.current;
      if (el && el.getBoundingClientRect().top < 60) el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    });
  };
  const next = () => {
    if (step === 1) {
      const e = validate({ name: nm, attending: false, guests: 0, message: '' }, max);
      if (e.name) return setErrs({ name: e.name });
    }
    if (step === 2 && attending === null) return setErrs({ attending: 'Choose whether you can attend.' });
    if (step === 3) {
      const e = validate({ name: nm, attending: !!attending, guests: count, message: composed() }, max);
      if (e.guests || e.message) return setErrs({ guests: e.guests ?? '', message: e.message ? 'Your notes are a little long. Please shorten them.' : '' });
    }
    setErrs({});
    goTo(step + 1);
  };
  const back = () => {
    setErrs({});
    goTo(Math.max(1, step - 1));
  };
  const send = async () => {
    setBusy(true);
    const res = await submitRsvp({ name: nm, attending: !!attending, guests: count, message: composed() });
    setBusy(false);
    if (!res.ok) return setErrs({ form: res.message.replace('the couple', 'her family') });
    chime('done');
    setReply(res.reply);
    setFresh(true);
  };
  const setN = (n: number) => {
    setCount(n);
    setCompanions((c) => Array.from({ length: n - 1 }, (_, i) => c[i] ?? ''));
  };

  return (
    <section id="mm-rsvp" className="mm-sec mm-rsvp">
      <div className="mm-wrap is-narrow">
        <Head kicker="Répondez, s’il vous plaît" title={r.heading} sub={r.deadline ? `Kindly reply by ${r.deadline}` : undefined} className="is-center" />
        <div className="mm-rsvp-card" ref={top} data-reveal="rise">
          {!isLive() && <p className="mm-demo">{o.demoNote}</p>}
          {reply ? (
            <div className={`mm-rsvp-done ${fresh ? 'is-fresh' : ''}`} role="status">
              {fresh && !reduced() && (
                <div className="mm-burst" aria-hidden="true">
                  {BURST.map((b, i) => (
                    <span key={i} style={{ ['--x' as string]: `${b.x}px`, ['--y' as string]: `${b.y}px`, ['--r' as string]: `${b.r}deg`, animationDelay: `${i * 25}ms` } as CSSProperties}>
                      <Butterfly tone={b.tone} flap />
                    </span>
                  ))}
                </div>
              )}
              <Butterfly tone={reply.attending ? 'morpho' : 'lilac'} flap className="mm-rsvp-bf" />
              <p className="mm-rsvp-msg">{(reply.attending ? r.thankYouAccept : r.thankYouDecline).replace('{name}', reply.name.split(' ')[0])}</p>
              {!fresh && <p className="mm-fine">{r.alreadyReplied}</p>}
              {reply.attending && (
                <p className="mm-rsvp-seats">
                  {reply.guests} {reply.guests === 1 ? 'seat' : 'seats'} saved for you
                </p>
              )}
            </div>
          ) : (
            <>
              <ol className="mm-steps" aria-label="Steps">
                {STEPS.map((s, i) => (
                  <li key={s} className={step === i + 1 ? 'is-on' : step > i + 1 ? 'is-done' : ''} aria-current={step === i + 1 ? 'step' : undefined}>
                    <span>{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <div className="mm-step" key={step}>
                {step === 1 && (
                  <>
                    <p className="mm-q">What is your name?</p>
                    <label className="mm-field">
                      <span>Your full name</span>
                      <input value={nm} onChange={(e) => setNm(e.target.value)} readOnly={!!guest.name} maxLength={80} autoComplete="name" aria-invalid={!!errs.name} aria-describedby={errs.name ? 'mm-r-n' : undefined} />
                      {errs.name && <em id="mm-r-n">{errs.name}</em>}
                    </label>
                    {o.askContact && (
                      <label className="mm-field">
                        <span>Email or mobile number</span>
                        <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={80} autoComplete="email" />
                      </label>
                    )}
                  </>
                )}
                {step === 2 && (
                  <fieldset className="mm-attend">
                    <legend className="mm-q">Will you be there?</legend>
                    <div>
                      {[true, false].map((a) => (
                        <label key={String(a)} className={attending === a ? 'is-on' : ''}>
                          <input type="radio" name="attend" checked={attending === a} onChange={() => setAttending(a)} />
                          <span className="mm-attend-mark" aria-hidden="true">
                            {a ? <Butterfly tone="morpho" flap={attending === true} /> : <ButterflyLine />}
                          </span>
                          <span className="mm-attend-word">{a ? r.acceptLabel : r.declineLabel}</span>
                        </label>
                      ))}
                    </div>
                    {errs.attending && <em className="mm-err">{errs.attending}</em>}
                  </fieldset>
                )}
                {step === 3 && (
                  <>
                    <p className="mm-q">{attending ? 'A few details' : 'A note for her'}</p>
                    {attending && (
                      <>
                        <label className="mm-field">
                          <span>How many will attend, including you?</span>
                          <select value={count} onChange={(e) => setN(Number(e.target.value))}>
                            {Array.from({ length: max }, (_, i) => (
                              <option key={i} value={i + 1}>
                                {i + 1}
                              </option>
                            ))}
                          </select>
                          {errs.guests && <em>{errs.guests}</em>}
                          <small>Your invitation has room for {max}.</small>
                        </label>
                        {o.askCompanions &&
                          companions.map((c, i) => (
                            <label key={i} className="mm-field">
                              <span>Guest {i + 2}’s name</span>
                              <input value={c} onChange={(e) => setCompanions((cs) => cs.map((x, k) => (k === i ? e.target.value : x)))} maxLength={60} />
                            </label>
                          ))}
                        {o.askDietary && (
                          <label className="mm-field">
                            <span>Dietary requirements</span>
                            <input value={diet} onChange={(e) => setDiet(e.target.value)} maxLength={120} placeholder="Optional" />
                          </label>
                        )}
                        {o.askAccessibility && (
                          <label className="mm-field">
                            <span>Accessibility requests</span>
                            <input value={access} onChange={(e) => setAccess(e.target.value)} maxLength={120} placeholder="Optional" />
                          </label>
                        )}
                      </>
                    )}
                    <label className="mm-field">
                      <span>A personal message for {name()}</span>
                      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={300} placeholder="Optional" />
                      {errs.message && <em>{errs.message}</em>}
                    </label>
                  </>
                )}
                {step === 4 && (
                  <div className="mm-summary">
                    <p className="mm-q">Does this look right?</p>
                    <dl>
                      <div>
                        <dt>Name</dt>
                        <dd>{nm}</dd>
                      </div>
                      <div>
                        <dt>Reply</dt>
                        <dd>{attending ? `${r.acceptLabel}, ${count} ${count === 1 ? 'seat' : 'seats'}` : r.declineLabel}</dd>
                      </div>
                      {composed() && (
                        <div>
                          <dt>Notes</dt>
                          <dd>{composed()}</dd>
                        </div>
                      )}
                    </dl>
                    {errs.form && (
                      <p className="mm-err" role="alert">
                        {errs.form}
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div className="mm-step-nav">
                {step > 1 ? (
                  <button className="mm-link" onClick={back} disabled={busy}>
                    Back
                  </button>
                ) : (
                  <span />
                )}
                {step < 4 ? (
                  <button className="mm-btn is-solid" onClick={next}>
                    Continue
                  </button>
                ) : (
                  <button className={`mm-btn is-solid ${busy ? 'is-busy' : ''}`} onClick={send} disabled={busy}>
                    <Send size={15} strokeWidth={1.7} /> {busy ? 'Sending your reply…' : r.submitLabel}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// ── the finale: fly ─────────────────────────────────────────────────────────

interface FlockT {
  id: number;
  x: number;
  y: number;
}
const FLOCK_TONES: Tone[] = ['morpho', 'blush', 'lilac', 'sky', 'gold', 'roses', 'amber', 'champagne', 'pearl'];

function Flock({ f }: { f: FlockT }) {
  return (
    <div className="mm-flock" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => {
        const spread = (i / 17 - 0.5) * 2;
        const j = ((f.id >> (i % 8)) % 13) - 6;
        return (
          <span
            key={`${f.id}${i}`}
            style={
              {
                left: f.x,
                top: f.y,
                width: `${30 + (i % 3) * 10}px`,
                ['--dx' as string]: `${(spread * 52 + j).toFixed(1)}vw`,
                ['--dy' as string]: `${-(78 + (i % 5) * 9)}vh`,
                ['--mx' as string]: `${(spread * 18 - j * 1.5).toFixed(1)}vw`,
                ['--my' as string]: `${-(22 + (i % 4) * 7)}vh`,
                ['--dur' as string]: `${3.2 + (i % 4) * 0.35}s`,
                animationDelay: `${i * 60}ms`,
              } as CSSProperties
            }
          >
            <Butterfly tone={FLOCK_TONES[i % FLOCK_TONES.length]} flap />
          </span>
        );
      })}
    </div>
  );
}

function Finale() {
  const f = D.finale;
  const [flock, setFlock] = useState<FlockT | null>(null);
  const release = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setFlock({ id: Date.now(), x: r.left + r.width / 2, y: r.top + r.height / 2 });
    chime('done');
    window.setTimeout(() => setFlock(null), 5400);
  };
  return (
    <section id="mm-finale" className="mm-sec mm-finale is-dark">
      <Marquee className="is-giant">
        <span className="mm-mq-giant">{name()}</span>
        <Butterfly tone="morpho" className="mm-mq-bf is-big" flap />
      </Marquee>
      <div className="mm-wrap is-narrow mm-fin">
        <Head kicker="The end, and a beginning" title={f.title} className="is-center" />
        <div className="mm-fin-lines" data-reveal="ink">
          {f.lines.filter(Boolean).map((l, i) => (
            <p key={i} style={{ ['--k' as string]: i } as CSSProperties}>
              {l}
            </p>
          ))}
        </div>
        <p className="mm-fin-msg" data-reveal>
          {invitation.wording.closing}
        </p>
        <p className="mm-fin-sub" data-reveal>
          {f.subtitle}, {invitation.wedding.short}
        </p>
        {!reduced() && (
          <button className="mm-release" onClick={release} disabled={!!flock} data-reveal="rise">
            <Butterfly tone="morpho" flap className="mm-release-bf" />
            {flock ? 'Eighteen years, set free' : 'Set eighteen butterflies free'}
          </button>
        )}
        {flock && <Flock f={flock} />}
        <div className="mm-actions" data-reveal>
          <button className="mm-btn is-solid" onClick={() => scrollToId('mm-rsvp')}>
            Reply to the invitation
          </button>
          <button className="mm-btn" onClick={() => scrollToId('mm-wishes')}>
            Leave a wish
          </button>
          <button className="mm-btn" onClick={downloadIcs}>
            Save the date
          </button>
        </div>
        <button className="mm-link mm-top" onClick={() => scrollToId('mm-hero')}>
          <ArrowUp size={14} /> Back to the beginning
        </button>
      </div>
    </section>
  );
}

// ── navigation, cursor ──────────────────────────────────────────────────────

function Nav({ blocks, current, music, playing }: { blocks: Block[]; current: Block; music: { toggle: () => void }; playing: boolean }) {
  const [menu, setMenu] = useState(false);
  const go = (b: Block) => {
    setMenu(false);
    scrollToId(`mm-${b === 'eighteen' ? 'eighteen' : b}`);
  };
  useEffect(() => {
    if (!menu) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [menu]);
  return (
    <>
      <nav className={`mm-nav ${DARK.has(current) ? 'on-dark' : ''}`} aria-label="Invitation">
        <button className="mm-mono" onClick={() => go('hero')} aria-label="Back to the beginning">
          {name()[0]}
          <sup>18</sup>
        </button>
        <span className="mm-nav-label" aria-live="polite">
          {LABEL[current]}
        </span>
        <div className="mm-nav-r">
          <button className="mm-pill" onClick={() => go('rsvp')}>
            RSVP
          </button>
          <button className={`mm-round ${playing ? 'is-on' : ''}`} onClick={music.toggle} aria-pressed={playing} aria-label={playing ? 'Pause music' : 'Play music'}>
            {playing ? <Pause size={16} /> : <Music2 size={16} />}
          </button>
          <button className="mm-round" onClick={() => setMenu(true)} aria-label="Open the contents" aria-expanded={menu}>
            <Menu size={17} />
          </button>
        </div>
        <span className="mm-progress" aria-hidden="true" />
      </nav>
      {menu && (
        <div className="mm-menu" role="dialog" aria-modal="true" aria-label="Contents">
          <button className="mm-menu-x mm-round" onClick={() => setMenu(false)} aria-label="Close the contents" autoFocus>
            <X size={20} />
          </button>
          <p className="mm-kicker">The story of {name()}</p>
          <ol>
            {blocks.map((b, i) => (
              <li key={b} style={{ ['--k' as string]: i } as CSSProperties}>
                <button onClick={() => go(b)} className={b === current ? 'is-on' : ''} aria-current={b === current ? 'location' : undefined}>
                  <span className="mm-menu-no">{two(i + 1)}</span>
                  {LABEL[b]}
                </button>
              </li>
            ))}
          </ol>
          <Butterfly tone="morpho" flap className="mm-menu-bf" />
        </div>
      )}
    </>
  );
}

/** On desktop a small butterfly trails the pointer, and opens its wings over anything you can press. */
function Cursor({ on }: { on: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !on || reduced() || !window.matchMedia('(pointer: fine)').matches) return;
    let x = -100;
    let y = -100;
    let tx = -100;
    let ty = -100;
    let raf = 0;
    const loop = () => {
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      const vx = tx - x;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${Math.max(-30, Math.min(30, vx * 0.6)).toFixed(1)}deg)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    const move = (e: PointerEvent) => {
      tx = e.clientX + 18;
      ty = e.clientY + 20;
      el.classList.toggle('is-hover', !!(e.target as Element).closest?.('button, a, label, input, textarea, select'));
      // it appears only once the pointer has moved, already in place
      if (!el.classList.contains('is-on')) {
        x = tx;
        y = ty;
        el.classList.add('is-on');
      }
      if (!raf) raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, [on]);
  return (
    <div className="mm-cursor" ref={ref} aria-hidden="true">
      <Butterfly tone="morpho" flap />
    </div>
  );
}

// ── the app ─────────────────────────────────────────────────────────────────

type Stage = 'loading' | 'gate' | 'open';

export default function MetamorphosisApp() {
  useFonts('family=Instrument+Serif:ital@0;1&family=Syne:wght@600;700;800&family=Geist:wght@400;500;600');
  const blocks = useBlocks();
  const rootRef = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const music = useAmbientMusic();
  const opened = (() => {
    try {
      return sessionStorage.getItem(OPENED_KEY()) === '1';
    } catch {
      return false;
    }
  })();
  const [stage, setStage] = useState<Stage>('loading');
  const [current, setCurrent] = useState<Block>('hero');
  useReveal(scroller, [stage]);

  // one scroll loop drives every scene, the progress line and the marquees
  const subs = useRef(new Set<() => void>());
  const ctx = useMemo(
    () => ({
      on: (fn: () => void) => {
        subs.current.add(fn);
        return () => subs.current.delete(fn);
      },
    }),
    [],
  );
  useEffect(() => {
    const sc = scroller.current;
    const root = rootRef.current;
    if (!sc || !root) return;
    let raf = 0;
    let last = sc.scrollTop;
    let rate = 1;
    const tracks = () => [...root.querySelectorAll<HTMLElement>('.mm-marquee-track')].flatMap((t) => t.getAnimations());
    let anims = tracks();
    const tick = () => {
      raf = 0;
      const v = sc.scrollTop - last;
      last = sc.scrollTop;
      subs.current.forEach((f) => f());
      root.querySelector<HTMLElement>('.mm-progress')?.style.setProperty('--read', (sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight)).toFixed(4));
      // the marquees race while the guest scrolls, then ease back
      const goal = 1 + Math.min(5, Math.abs(v) / 14);
      rate += (goal - rate) * 0.25;
      if (Math.abs(rate - 1) > 0.02) {
        if (!anims.length) anims = tracks();
        anims.forEach((a) => a.updatePlaybackRate(rate));
        raf = requestAnimationFrame(tick);
      } else if (rate !== 1) {
        rate = 1;
        anims.forEach((a) => a.updatePlaybackRate(1));
      }
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    on();
    sc.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    const t = window.setTimeout(() => {
      anims = tracks();
      on();
    }, 600);
    return () => {
      sc.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [stage]);

  // the chapter on screen names the nav; chapters out of sight pause their loops
  useEffect(() => {
    const sc = scroller.current;
    if (!sc || stage !== 'open') return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setCurrent(e.target.id.replace('mm-', '') as Block)), { root: sc, rootMargin: '-45% 0px -50% 0px' });
    const away = new IntersectionObserver((es) => es.forEach((e) => (e.target as HTMLElement).classList.toggle('is-away', !e.isIntersecting)), { root: sc, rootMargin: '10% 0px' });
    sc.querySelectorAll('.mm-sec').forEach((s) => {
      io.observe(s);
      away.observe(s);
    });
    return () => {
      io.disconnect();
      away.disconnect();
    };
  }, [stage]);

  useEffect(() => {
    document.title = `${name()} · Metamorphosis`;
    if (D.noindex) {
      const m = document.createElement('meta');
      m.name = 'robots';
      m.content = 'noindex, nofollow';
      document.head.appendChild(m);
      return () => m.remove();
    }
  }, []);
  useEffect(() => setSoundEnabled(music.playing && D.sounds), [music.playing]);

  const loaded = useCallback(() => setStage(opened ? 'open' : 'gate'), [opened]);
  const enter = useCallback(() => {
    try {
      sessionStorage.setItem(OPENED_KEY(), '1');
    } catch {
      /* private mode */
    }
    setStage('open');
  }, []);
  const openGate = () => {
    let pref: string | null = null;
    try {
      pref = sessionStorage.getItem('mm-music');
    } catch {
      /* ignore */
    }
    if (pref === 'on' || (pref === null && invitation.music.startOnOpen)) music.play();
    enter();
  };
  const toggleMusic = () => {
    try {
      sessionStorage.setItem('mm-music', music.playing ? 'off' : 'on');
    } catch {
      /* ignore */
    }
    music.toggle();
  };

  const render = (b: Block) => {
    switch (b) {
      case 'hero':
        return <Hero key={b} />;
      case 'intro':
        return <Specimen key={b} />;
      case 'interlude':
        return <Interlude key={b} />;
      case 'timeline':
        return <Years key={b} />;
      case 'event':
        return <TheDate key={b} />;
      case 'eighteen':
        return <Eighteen key={b} />;
      case 'program':
        return <Program key={b} />;
      case 'film':
        return <Film key={b} />;
      case 'venue':
        return <Venue key={b} />;
      case 'dress':
        return <Dress key={b} />;
      case 'wishes':
        return <Wishes key={b} />;
      case 'rsvp':
        return <Rsvp key={b} />;
      case 'finale':
        return <Finale key={b} />;
    }
  };

  return (
    <div ref={rootRef} className={`mm-root is-${stage}`}>
      <WingDefs />
      <span className="mm-grain" aria-hidden="true" />
      <ScrollCtx.Provider value={ctx}>
        <div className="mm-scroll" ref={scroller}>
          <main>{blocks.map(render)}</main>
          <footer className="mm-foot">
            <ButterflyLine className="mm-foot-bf" />
            <p className="mm-foot-name">{fullName()}</p>
            <p>{invitation.wedding.short}</p>
          </footer>
        </div>
      </ScrollCtx.Provider>
      {stage === 'open' && <Nav blocks={blocks} current={current} music={{ toggle: toggleMusic }} playing={music.playing} />}
      <Cursor on={stage === 'open'} />
      {stage === 'gate' && <Pass onOpen={openGate} onSkip={enter} />}
      {stage === 'loading' && <Loader onDone={loaded} />}
    </div>
  );
}
