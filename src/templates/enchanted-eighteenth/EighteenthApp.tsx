/**
 * THE ENCHANTED EIGHTEENTH — a debut invitation told as an illustrated
 * fairy-tale gift book.
 *
 *   The envelope     a wax seal breaks, the flap lifts, the card rises
 *   The first plate  her kingdom at dusk; butterflies gather into her name
 *   Her story        ivory pages and night plates, joined by deckled edges
 *   The night        the invitation card, a moon-dial countdown, her treasures
 *   The ending       venue, attire, wishes, RSVP, and the castle at sunrise
 *
 * No photographs anywhere: the paintings and the type carry the story.
 * Motion animates only transform and opacity, and every moment has a calm,
 * fully usable fallback under prefers-reduced-motion.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { ArrowUp, BookOpen, CalendarPlus, Check, Copy, Home, MapPin, Music2, Navigation, Pause, Play, Send, X } from 'lucide-react';
import { downloadIcs, googleCalendarUrl, guest, invitation, mapsLink, two, useAmbientMusic, useCountdown, useFonts, useReveal } from '../../invitation/kit';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { isLive } from '../../invitation/lib/backend';
import { getDeviceReply, submitRsvp, validate, type StoredReply } from '../../invitation/lib/rsvp';
import { myEntries, signGuestbook, validateEntry } from '../../invitation/lib/guestbook';
import { BF, Butterfly, ButterflyOutline, CastleLine, FAVICON, FIRST_ART, Metamorphosis, RoseWindow, Rule, SIDE_BF, Scene, TREE_TIPS, WishTree, art, type Tone } from './art';
import { chime, setSoundEnabled } from './sound';
import { SINGULAR, TREASURE_ART, TRADITION_VIEWS, guestSlot, no } from './traditions';
import { DEFAULT_ORDER, SECTION_LABELS, enchantedEighteenthSample, type DebutConfig, type SectionId, type Tradition } from './sample';
import { Head, OrderProvider, Sec, reduced, scrollToId } from './story';
import { deepMerge } from '../../lib/merge';
import './eighteenth.css';

// ── content ─────────────────────────────────────────────────────────────────

/** The debut block, filled with defaults for anything the organizer left out. */
const D: DebutConfig = deepMerge(enchantedEighteenthSample.debut, (invitation as unknown as { debut?: unknown }).debut);
const name = () => invitation.couple.one.first || 'The Debutante';
const fullName = () => invitation.couple.one.full || name();
const OPENED_KEY = () => `ee-opened:${getInvitationMeta()?.slug ?? 'demo'}`;

/** "18:00" in the event's own time → "6:00 PM" */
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

/** Painted textures, handed to the stylesheet as custom properties (base-path safe). */
const ART_VARS = Object.fromEntries(['sky-night', 'moon', 'envelope-liner'].map((n) => [`--art-${n}`, `url("${art(n)}")`])) as CSSProperties;

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const traditionsById = () => new Map(D.traditions.map((t) => [t.id, t]));

/** Visible sections in the organizer's order, minus anything empty or retired. */
function useSections(): SectionId[] {
  return useMemo(() => {
    const byId = traditionsById();
    const order = (D.order?.length ? D.order : DEFAULT_ORDER).filter((s, i, a) => a.indexOf(s) === i && s in SECTION_LABELS);
    // anything new that an older saved order doesn't list goes in its default place
    DEFAULT_ORDER.forEach((s) => !order.includes(s) && order.push(s));
    return order.filter((s) => {
      if (D.hidden?.includes(s)) return false;
      const t = byId.get(s as Tradition['id']);
      if (t) return t.visible && t.participants.some((p) => !p.hidden && p.name.trim());
      if (s === 'treasures') return D.traditions.some((t) => t.visible && t.participants.some((p) => !p.hidden && p.name.trim()));
      if (s === 'film') return Boolean(D.film.video || D.celebrant.messageVideo);
      if (s === 'timeline') return D.timeline.milestones.length > 0;
      if (s === 'program') return D.program.items.some((x) => !x.hidden && x.title.trim());
      return true;
    });
  }, []);
}

const labelFor = (s: SectionId) => traditionsById().get(s as Tradition['id'])?.title ?? SECTION_LABELS[s];

/** Where a personal-link guest appears in the traditions: ["Rose No. 08", …]. */
function guestRoles(): string[] {
  return D.traditions
    .filter((t) => t.visible)
    .map((t) => [t, guestSlot(t)] as const)
    .filter(([, i]) => i >= 0)
    .map(([t, i]) => `${SINGULAR[t.id]} No. ${no(i)}`);
}

/** "a, b and c" */
const joinWords = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** A ring of light: two gold circles, one of them dotted, turning very slowly. */
const Halo = () => (
  <svg className="ee-halo" viewBox="0 0 200 200" fill="none" stroke="currentColor">
    <circle cx="100" cy="100" r="98" strokeWidth=".5" opacity=".45" />
    <circle className="ee-halo-dots" cx="100" cy="100" r="92" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="0.1 6" />
    <circle cx="100" cy="100" r="86" strokeWidth=".4" opacity=".3" />
  </svg>
);

// ── the loader ──────────────────────────────────────────────────────────────

function Loader({ onDone }: { onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    let alive = true;
    // fonts plus the paintings on the first screens, so nothing pops in later
    const paint = FIRST_ART.map((n) => {
      const img = new Image();
      img.src = art(n);
      return img.decode().catch(() => undefined);
    });
    const jobs: Promise<unknown>[] = [document.fonts?.ready ?? Promise.resolve(), ...paint];
    let done = 0;
    jobs.forEach((j) =>
      j.then(() => {
        if (!alive) return;
        done += 1;
        setPct(Math.round((done / jobs.length) * 100));
      }),
    );
    const minWait = new Promise((r) => setTimeout(r, reduced() ? 100 : 1100));
    const cap = new Promise((r) => setTimeout(r, 4500));
    Promise.race([Promise.all([...jobs, minWait]), cap]).then(() => {
      if (!alive) return;
      setPct(100);
      setLeaving(true);
      setTimeout(() => alive && onDone(), reduced() ? 50 : 650);
    });
    return () => {
      alive = false;
    };
  }, [onDone]);
  return (
    <div className={`ee-loader ${leaving ? 'is-leaving' : ''}`} role="status" aria-live="polite" style={{ ['--p' as string]: pct / 100 } as CSSProperties}>
      <ButterflyOutline className="ee-loader-bf" />
      <p className="ee-loader-msg">{D.loading.message}</p>
      {D.loading.showPercent && (
        <p className="ee-loader-pct" aria-label={`${pct} percent`}>
          {pct}%
        </p>
      )}
      <button className="ee-skip" onClick={onDone}>
        Continue
      </button>
    </div>
  );
}

// ── the envelope ────────────────────────────────────────────────────────────

const SHARDS = Array.from({ length: 12 }, (_, i) => ({ a: i * 30 + (i % 3) * 7, d: 46 + (i % 4) * 16 }));

function Gate({ onOpen, onSkip }: { onOpen: () => void; onSkip: () => void }) {
  const [step, setStep] = useState<'closed' | 'opening'>('closed');
  const roles = useMemo(guestRoles, []);
  const open = () => {
    if (step !== 'closed') return;
    setStep('opening');
    chime('open');
    setTimeout(onOpen, reduced() ? 120 : 2700);
  };
  return (
    <div className={`ee-gate is-${step}`}>
      <div className="ee-gate-sky" aria-hidden="true" />
      <Scene className="ee-gate-scene" eager />
      <div className="ee-gate-stage">
        <div className="ee-gate-halo" aria-hidden="true">
          <Halo />
          <div className="ee-gate-orbit">
            {(['blush', 'lavender', 'gold', 'blue', 'pearl'] as Tone[]).map((tone, i) => (
              <span key={tone} style={{ ['--a' as string]: `${i * 72}deg` } as CSSProperties}>
                <Butterfly tone={tone} flap eager />
              </span>
            ))}
          </div>
        </div>
        <p className="ee-gate-for">{guest.name ? `${invitation.wording.envelopeFor} ${guest.name}` : `The debut of ${name()}`}</p>
        <div className="ee-env">
          <div className="ee-env-back" />
          <div className="ee-env-card">
            <p className="ee-env-card-small">You are invited to the debut of</p>
            <p className="ee-env-card-name">{name()}</p>
            <p className="ee-env-card-date">{invitation.wedding.short}</p>
          </div>
          <img className="ee-env-pocket" src={art('envelope-pocket')} alt="" draggable={false} />
          <img className="ee-env-flap" src={art('envelope-flap')} alt="" draggable={false} />
          <Butterfly tone="gold" flap eager className="ee-seal-bf" />
          <button className="ee-seal" onClick={open} aria-label={D.envelope.cta} disabled={step !== 'closed'}>
            <img className="is-whole" src={art('wax-seal')} alt="" draggable={false} />
            <img className="is-broken" src={art('wax-seal-broken')} alt="" draggable={false} />
            <span className="ee-seal-shards" aria-hidden="true">
              {SHARDS.map((s, i) => (
                <i key={i} style={{ ['--a' as string]: `${s.a}deg`, ['--d' as string]: `${s.d}px` } as CSSProperties} />
              ))}
            </span>
          </button>
        </div>
        <p className="ee-gate-line">{D.envelope.line}</p>
        {roles.length > 0 && (
          <p className="ee-gate-special">
            {D.envelope.special} You are {joinWords(roles)}.
          </p>
        )}
        <button className="ee-gate-cta" onClick={open} disabled={step !== 'closed'}>
          {D.envelope.cta}
        </button>
      </div>
      <button className="ee-skip" onClick={onSkip}>
        {D.envelope.skip}
      </button>
    </div>
  );
}

// ── the first plate: her kingdom, and butterflies that gather into her name ─

const GATHER_TONES: Tone[] = ['lavender', 'blush', 'gold', 'blue', 'pearl', 'blush', 'lavender', 'gold', 'blue'];
const GATHER = GATHER_TONES.map((tone, i, a) => {
  const n = a.length;
  const ang = (i / n) * Math.PI * 2 + 0.6;
  return {
    tone,
    x: 6 + (i / (n - 1)) * 88,
    y: i % 2 ? -22 : 18,
    sx: `${(Math.cos(ang) * 70).toFixed(1)}vw`,
    sy: `${(Math.sin(ang) * 60 + 20).toFixed(1)}vh`,
    ex: `${(((i * 37) % 50) - 25).toFixed(1)}vw`,
    ey: `${(-60 - (i % 3) * 12).toFixed(1)}vh`,
    d: (i * 0.07).toFixed(2),
  };
});

function Hero({ scroller, play }: { scroller: React.RefObject<HTMLDivElement>; play: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const w = invitation.wedding;

  // pointer depth on desktop, gentle scroll depth everywhere
  useEffect(() => {
    const el = ref.current;
    const sc = scroller.current;
    if (!el || !sc || reduced()) return;
    let raf = 0;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => el.style.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3)));
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => el.style.setProperty('--hs', Math.min(1, sc.scrollTop / Math.max(1, el.offsetHeight)).toFixed(3)));
    };
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    sc.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      sc.removeEventListener('scroll', onScroll);
    };
  }, [scroller]);

  const words = name().split(/\s+/);
  const longest = Math.max(6, ...words.map((x) => x.length));
  let k = 0;
  return (
    <Sec id="hero" label={SECTION_LABELS.hero} className={`ee-hero ${play ? 'is-playing' : ''}`} innerRef={ref}>
      <div className="ee-moonhalo" aria-hidden="true">
        <Halo />
        <img className="ee-moon" src={art('moon')} alt="" decoding="async" />
      </div>
      <Scene className="ee-hero-scene" eager />
      <div className="ee-hero-words">
        {guest.name && <p className="ee-hero-dear">For {guest.name}</p>}
        <p className="ee-hero-once">{D.hero.kicker}</p>
        <div className="ee-hero-namebox">
          <h1 className="ee-hero-name" aria-label={name()} style={{ ['--len' as string]: longest } as CSSProperties}>
            {words.map((word, wi) => (
              <Fragment key={wi}>
                <span className="ee-hero-word" aria-hidden="true">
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
          <i className="ee-perch is-hero" data-perch aria-hidden="true" />
          {!reduced() && (
            <div className="ee-gather" aria-hidden="true">
              {GATHER.map((b, i) => (
                <span
                  key={i}
                  className={`ee-gather-bf ${i === 0 ? 'is-perch' : ''}`}
                  style={{ left: `${b.x}%`, top: `calc(50% + ${b.y}%)`, ['--sx' as string]: b.sx, ['--sy' as string]: b.sy, ['--ex' as string]: b.ex, ['--ey' as string]: b.ey, animationDelay: `${b.d}s` } as CSSProperties}
                >
                  <Butterfly tone={b.tone} flap eager />
                </span>
              ))}
            </div>
          )}
        </div>
        <p className="ee-hero-title">{D.hero.title}</p>
        <p className="ee-hero-date">
          {w.weekday}, the {ordinal(Number(w.day))} of {w.month} {w.year}
          <br />
          {invitation.wedding.venueShort}
        </p>
        <button className="ee-btn is-light ee-hero-reply" onClick={() => scrollToId('ee-rsvp')}>
          Reply to the invitation
        </button>
      </div>
      <button className="ee-scrollhint" onClick={() => scrollToId(document.querySelector('#ee-hero + .ee-sec')?.id ?? 'ee-rsvp')}>
        <span>{D.hero.scrollHint}</span>
        <Butterfly tone="pearl" flap className="ee-scrollhint-bf" />
      </button>
    </Sec>
  );
}

// ── her story ───────────────────────────────────────────────────────────────

function Intro() {
  const c = D.celebrant;
  const text = c.intro.trim();
  const first = text.charAt(0);
  const loves = c.interests.filter(Boolean);
  return (
    <Sec id="intro" label={SECTION_LABELS.intro} className="ee-intro">
      <div className="ee-wrap is-narrow">
        <Head kicker="Her story" title={D.introTitle} className="is-center" />
        {/* her tower window: it lights up as the guest arrives, flowers on the sill */}
        <article className="ee-arch ee-story" data-reveal="window">
          <RoseWindow className="ee-arch-rose" />
          <p className="ee-story-name">{fullName()}</p>
          {(c.nickname || c.birthday) && (
            <p className="ee-story-meta">
              {c.nickname && <>Known as “{c.nickname}”</>}
              {c.nickname && c.birthday && <br />}
              {c.birthday && <>Born {birthdayWords(c.birthday)}</>}
            </p>
          )}
          {text && (
            <p className="ee-lede">
              <span className="ee-dropcap" aria-hidden="true">
                {first}
              </span>
              <span className="ee-sr">{first}</span>
              {text.slice(1)}
            </p>
          )}
          {(loves.length > 0 || c.dreams) && (
            <dl className="ee-facts">
              {loves.length > 0 && (
                <div>
                  <dt>She loves</dt>
                  <dd>
                    <ul className="ee-loves">
                      {loves.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              {c.dreams && (
                <div>
                  <dt>She dreams</dt>
                  <dd>{c.dreams}</dd>
                </div>
              )}
            </dl>
          )}
          {c.quote && (
            <figure className="ee-quote">
              <blockquote>
                <p>{c.quote}</p>
              </blockquote>
              {c.quoteBy && <figcaption>{c.quoteBy}</figcaption>}
            </figure>
          )}
          {c.message && <p className="ee-story-msg">{c.message}</p>}
          <div className="ee-sign">
            <p className="ee-signature" aria-label={`Signed, ${c.signature || name()}`}>
              {c.signature || name()}
            </p>
            <img className="ee-sign-seal" src={art('wax-seal')} alt="" loading="lazy" decoding="async" />
          </div>
          <img className="ee-sill" src={art('floral-garland')} alt="" loading="lazy" decoding="async" aria-hidden="true" />
        </article>
      </div>
    </Sec>
  );
}

const RISERS = [
  { n: 'butterfly-02', x: 12, s: 0.9, k: 1.3 },
  { n: 'butterfly-05', x: 78, s: 1.1, k: 0.8 },
  { n: 'butterfly-08', x: 30, s: 0.6, k: 1.8 },
  { n: 'butterfly-07', x: 88, s: 0.7, k: 1.5 },
  { n: 'butterfly-01', x: 56, s: 0.5, k: 2.2 },
];

const WORD_TONES: Tone[] = ['blush', 'lavender', 'gold', 'pearl', 'blue'];

function Interlude() {
  const words = D.interlude.line.trim().split(/\s+/);
  return (
    <Sec id="interlude" label={SECTION_LABELS.interlude} className="ee-interlude">
      <div className="ee-risers" aria-hidden="true">
        {RISERS.map((r) => (
          <img key={r.n} src={art(r.n)} alt="" loading="lazy" decoding="async" style={{ left: `${r.x}%`, ['--s' as string]: r.s, ['--k' as string]: r.k } as CSSProperties} />
        ))}
      </div>
      <p className="ee-inter-line" data-reveal aria-label={D.interlude.line}>
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="ee-iw" aria-hidden="true" style={{ ['--i' as string]: i, ['--dir' as string]: i % 2 ? 1 : -1 } as CSSProperties}>
              <span className="ee-iw-t">{w}</span>
              <Butterfly tone={WORD_TONES[i % WORD_TONES.length]} flap className="ee-iw-bf" />
            </span>
            {i < words.length - 1 ? ' ' : ''}
          </Fragment>
        ))}
      </p>
    </Sec>
  );
}

function Timeline({ scroller }: { scroller: React.RefObject<HTMLDivElement> }) {
  const tl = D.timeline;
  const box = useRef<HTMLDivElement>(null);

  // the spine fills with gold as she grows; each year lights as the gold reaches it
  useEffect(() => {
    const el = box.current;
    const sc = scroller.current;
    if (!el || !sc) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const reach = window.innerHeight * 0.6 - r.top;
      el.style.setProperty('--fill', Math.max(0, Math.min(1, reach / r.height)).toFixed(4));
      el.querySelectorAll<HTMLElement>('.ee-mt').forEach((m) => m.classList.toggle('is-reached', m.offsetTop + 30 < reach));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    sc.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      sc.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, [scroller]);

  const n = tl.milestones.length;
  return (
    <Sec id="timeline" label={SECTION_LABELS.timeline} className="ee-growth">
      <div className="ee-wrap">
        <Head kicker="Her metamorphosis" title={tl.title} sub={tl.subtitle} className="is-center" />
        <div className="ee-mt-wrap" ref={box}>
          <span className="ee-mt-spine" aria-hidden="true">
            <i />
          </span>
          <ol className="ee-mt-list">
            {tl.milestones.map((m, i) => (
              <li key={i} className={`ee-mt ${i % 2 ? 'is-r' : 'is-l'}`} data-reveal>
                <span className="ee-mt-medal" aria-hidden="true">
                  <i className="ee-perch is-medal" data-perch />
                  <Metamorphosis i={i} count={n} />
                </span>
                <div className="ee-mt-text ee-arch is-small">
                  <p className="ee-mt-age">{m.age}</p>
                  <h3 className="ee-mt-title">{m.title}</h3>
                  <p className="ee-mt-body">{m.text}</p>
                  {m.quote && <p className="ee-mt-quote">“{m.quote}”</p>}
                  {m.family && <p className="ee-mt-family">{m.family}</p>}
                </div>
              </li>
            ))}
            <li className="ee-mt is-finale" data-reveal>
              <span className="ee-mt-medal is-open" aria-hidden="true">
                <Butterfly tone="gold" flap />
              </span>
              <p className="ee-mt-fly">{tl.finale}</p>
            </li>
          </ol>
        </div>
      </div>
    </Sec>
  );
}

// ── the night ───────────────────────────────────────────────────────────────

const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i * 6 * Math.PI) / 180;
  return { x: 50 + 45 * Math.sin(a), y: 50 - 45 * Math.cos(a), big: i % 5 === 0 };
});

/** The countdown as a moon dial: a butterfly orbits once a minute, lighting the stars it passes. */
function MoonDial() {
  const cd = useCountdown(invitation.wedding.iso);
  if (cd.done) return <p className="ee-dial-done">{D.event.arrived}</p>;
  const remaining = cd.days * 86400 + cd.hours * 3600 + cd.minutes * 60 + cd.seconds;
  const passed = (60 - cd.seconds) % 60;
  const big = cd.days > 0 ? cd.days : cd.hours;
  const unit = cd.days > 0 ? (cd.days === 1 ? 'night to go' : 'nights to go') : cd.hours === 1 ? 'hour to go' : 'hours to go';
  const rest =
    cd.days > 0
      ? `${cd.hours} ${cd.hours === 1 ? 'hour' : 'hours'}, ${cd.minutes} ${cd.minutes === 1 ? 'minute' : 'minutes'} and ${two(cd.seconds)} seconds`
      : `${cd.minutes} ${cd.minutes === 1 ? 'minute' : 'minutes'} and ${two(cd.seconds)} seconds`;
  return (
    <div className="ee-dial" data-reveal="bloom">
      <div className="ee-dial-face">
        <svg viewBox="0 0 100 100" className="ee-dial-ticks" aria-hidden="true">
          {TICKS.map((t, i) => (
            <circle key={i} cx={t.x} cy={t.y} r={t.big ? 0.95 : 0.55} className={i < passed || passed === 0 ? '' : 'is-dim'} />
          ))}
          {['XII', 'III', 'VI', 'IX'].map((n, i) => {
            const a = (i * Math.PI) / 2;
            return (
              <text key={n} x={50 + 36 * Math.sin(a)} y={50 - 36 * Math.cos(a) + 2.2} textAnchor="middle" className="ee-dial-num">
                {n}
              </text>
            );
          })}
        </svg>
        <span className="ee-dial-orbit" style={{ transform: `rotate(${-remaining * 6}deg)` }} aria-hidden="true">
          <Butterfly tone="gold" flap className="ee-dial-bf" />
        </span>
        <p className="ee-dial-center">
          <span className="ee-dial-n">{big}</span>
          <span className="ee-dial-unit">{unit}</span>
        </p>
      </div>
      <p className="ee-dial-rest">and {rest}</p>
    </div>
  );
}

function EventCard() {
  const w = invitation.wedding;
  const v = invitation.details.ceremony;
  const rec = invitation.details.reception;
  const [open, setOpen] = useState(reduced);
  const doors = useRef<HTMLDivElement>(null);
  // the doors swing open by themselves the first time the guest reaches them
  useEffect(() => {
    const el = doors.current;
    if (!el || open) return;
    let t = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        t = window.setTimeout(() => {
          setOpen(true);
          chime('open');
        }, 350);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Sec id="event" label={SECTION_LABELS.event} className="ee-event">
      <div className="ee-wrap">
        <Head kicker="The night" title={D.event.title} className="is-center" />
        <div className={`ee-doors ${open ? 'is-open' : ''}`} ref={doors}>
          <article className="ee-doors-arch">
            <RoseWindow className="ee-arch-rose" />
            <p className="ee-invite-together">{invitation.wording.together}</p>
            <p className="ee-invite-name">{fullName()}</p>
            <p className="ee-invite-ask">{invitation.wording.invite}</p>
            <div className="ee-datebar" aria-label={`${w.weekday}, ${w.month} ${w.day}, ${w.year}`}>
              <span>{w.weekday}</span>
              <strong>{w.day}</strong>
              <span>
                {w.month} {w.year}
              </span>
            </div>
            <p className="ee-invite-time">{w.timeWords}</p>
            <p className="ee-invite-venue">{v.name}</p>
            <p className="ee-invite-addr">{v.address.join(', ')}</p>
            <dl className="ee-invite-facts">
              {D.event.arrival && (
                <div>
                  <dt>Guests arrive</dt>
                  <dd>{D.event.arrival}</dd>
                </div>
              )}
              <div>
                <dt>The program begins</dt>
                <dd>{clock()}</dd>
              </div>
              {rec.name && (
                <div>
                  <dt>{rec.label || 'Reception'}</dt>
                  <dd>{rec.name}</dd>
                </div>
              )}
            </dl>
            {D.event.timezone && <p className="ee-invite-tz">All times in {D.event.timezone}</p>}
            <span className="ee-door is-l" aria-hidden="true">
              <i className="ee-door-ring" />
            </span>
            <span className="ee-door is-r" aria-hidden="true">
              <i className="ee-door-ring" />
            </span>
            <span className="ee-door-bf" aria-hidden="true">
              <Butterfly tone="gold" flap />
            </span>
          </article>
          <button className="ee-link ee-doors-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? 'Close the doors' : 'Open the doors'}
          </button>
        </div>
        <MoonDial />
        <div className="ee-actions" data-reveal>
          <a className="ee-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
            <CalendarPlus size={16} strokeWidth={1.6} /> Add to Google Calendar
          </a>
          <button className="ee-btn" onClick={downloadIcs}>
            <CalendarPlus size={16} strokeWidth={1.6} /> Apple or Outlook calendar
          </button>
        </div>
      </div>
    </Sec>
  );
}

function Treasures() {
  const list = D.traditions.filter((t) => t.visible && t.participants.some((p) => !p.hidden && p.name.trim()));
  return (
    <Sec id="treasures" label={SECTION_LABELS.treasures} className="ee-treasures">
      <div className="ee-wrap">
        <Head kicker="Her court" title={D.treasures.title} sub={D.treasures.text} className="is-center" />
        {/* the hall of treasures: one lit alcove for each tradition */}
        <ol className="ee-niches" data-reveal="ink">
          {list.map((t, i) => (
            <li key={t.id} style={{ ['--k' as string]: i } as CSSProperties}>
              <button className="ee-niche" onClick={() => scrollToId(`ee-${t.id}`)}>
                <span className="ee-niche-no">{ROMAN[i] ?? i + 1}</span>
                <span className="ee-niche-arch" aria-hidden="true">
                  <span className="ee-niche-art">{TREASURE_ART[t.id]()}</span>
                </span>
                <span className="ee-niche-title">{t.title}</span>
                <span className="ee-niche-name">{t.name}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Sec>
  );
}

const isTradition = (title: string) => /\b18\b/.test(title);

function Program() {
  const items = D.program.items.filter((x) => !x.hidden && x.title.trim());
  return (
    <Sec id="program" label={SECTION_LABELS.program} className="ee-program">
      <div className="ee-wrap is-narrow">
        <Head kicker={D.program.subtitle} title={D.program.title} className="is-center" />
        <ol className="ee-prog" data-reveal="ink">
          {items.map((x, i) => (
            <li key={i} className={isTradition(x.title) ? 'is-tradition' : ''} style={{ ['--k' as string]: i } as CSSProperties}>
              <span className="ee-prog-time">{x.time}</span>
              <span className="ee-prog-star" aria-hidden="true">
                {isTradition(x.title) && <Butterfly tone="pearl" />}
              </span>
              <span className="ee-prog-what">
                {x.title}
                {x.note && <small>{x.note}</small>}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Sec>
  );
}

// ── film (optional, only when a video is uploaded) ──────────────────────────

function FilmModal({ src, title, captions, onClose }: { src: string; title: string; captions?: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button')?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => {
      window.removeEventListener('keydown', k);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="ee-dialog-wrap is-film" onClick={onClose}>
      <div ref={ref} className="ee-film-modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <button className="ee-dialog-x" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <video src={src} controls autoPlay playsInline>
          {captions && <track kind="captions" src={captions} srcLang="en" label="English" default />}
        </video>
      </div>
    </div>
  );
}

function Film() {
  const f = D.film;
  const c = D.celebrant;
  const [open, setOpen] = useState<'film' | 'message' | null>(null);
  const card = (kind: 'film' | 'message', label: string) => (
    <button className="ee-film-card" onClick={() => setOpen(kind)} data-reveal>
      <span className="ee-film-thumb" aria-hidden="true">
        <ButterflyOutline className="ee-film-bf" />
        <span className="ee-film-play">
          <Play size={18} />
        </span>
      </span>
      <span className="ee-film-label">{label}</span>
    </button>
  );
  return (
    <Sec id="film" label={SECTION_LABELS.film} className="ee-film">
      <div className="ee-wrap">
        <Head title={f.title} sub={f.description} className="is-center" />
        <div className="ee-films">
          {f.video && card('film', `Watch the film${f.duration ? ` (${f.duration})` : ''}`)}
          {c.messageVideo && card('message', `A message from ${name()}`)}
        </div>
      </div>
      {open === 'film' && <FilmModal src={f.video} title={f.title} captions={f.captions} onClose={() => setOpen(null)} />}
      {open === 'message' && <FilmModal src={c.messageVideo} title={`A message from ${name()}`} captions={c.messageVideoCaption} onClose={() => setOpen(null)} />}
    </Sec>
  );
}

// ── the celebration ─────────────────────────────────────────────────────────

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
    <Sec id="venue" label={SECTION_LABELS.venue} className="ee-venue">
      <div className="ee-wrap is-narrow">
        <Head kicker="The celebration" title={invitation.details.heading || 'Where the Magic Happens'} className="is-center" />
        <article className="ee-arch ee-venue-win" data-reveal="window">
          <span className="ee-venue-art" aria-hidden="true">
            <CastleLine />
            <span className="ee-rule-bf ee-venue-perch" data-perch>
              <ButterflyOutline />
            </span>
          </span>
          {(x.hall || v.label) && <p className="ee-venue-hall">{x.hall || v.label}</p>}
          <h3 className="ee-venue-name">{v.name}</h3>
          <p className="ee-venue-addr">{v.address.join(', ')}</p>
          <div className="ee-actions">
            <a className="ee-btn is-light" href={mapsLink(v)} target="_blank" rel="noreferrer">
              <MapPin size={16} strokeWidth={1.6} /> Open in Maps
            </a>
            <a className="ee-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">
              <Navigation size={16} strokeWidth={1.6} /> Directions
            </a>
            <button className={`ee-btn ${copied ? 'is-done' : ''}`} onClick={copy}>
              {copied ? <Check size={16} strokeWidth={1.6} /> : <Copy size={16} strokeWidth={1.6} />} {copied ? 'Address copied' : 'Copy address'}
            </button>
          </div>
          <div className="ee-venue-links">
            {(extras.length > 0 || x.website) && (
              <button className="ee-link" onClick={() => setMore((m) => !m)} aria-expanded={more}>
                {more ? 'Hide venue details' : 'Venue details'}
              </button>
            )}
            {x.map && !map && (
              <button className="ee-link" onClick={() => setMap(true)}>
                Show the map here
              </button>
            )}
          </div>
          {more && (
            <dl className="ee-venue-more">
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
          {x.map && map && <iframe className="ee-map" title={`Map of ${v.name}`} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`} />}
        </article>
      </div>
    </Sec>
  );
}

function Dress() {
  const dc = invitation.dressCode;
  const x = D.dress;
  const groups = [dc.ladies, dc.gentlemen, ...x.groups].filter((g) => g.text);
  const reminders = x.reminders.filter(Boolean);
  return (
    <Sec id="dress" label={SECTION_LABELS.dress} className="ee-dress">
      <div className="ee-wrap">
        <Head kicker="Attire" title={dc.heading} sub={dc.style} className="is-center" />
        {/* her wardrobe: the palette hangs as silk ribbons from a gilded rod */}
        {dc.palette.length > 0 && (
          <div className="ee-wardrobe" data-reveal="ink" role="list" aria-label={dc.paletteLabel || 'The palette'}>
            <span className="ee-rod" aria-hidden="true" />
            {dc.palette.map((s, i) => (
              <figure key={s.name} role="listitem" className="ee-ribbon" style={{ ['--c' as string]: s.hex, ['--k' as string]: i } as CSSProperties}>
                <span className="ee-ribbon-sway" aria-hidden="true">
                  <span className="ee-ribbon-ring" />
                  <span className="ee-ribbon-silk" />
                </span>
                <figcaption>{s.name}</figcaption>
              </figure>
            ))}
          </div>
        )}
        <div className="ee-wrap is-narrow">
          {groups.length > 0 && (
            <dl className="ee-dress-groups" data-reveal="ink">
              {groups.map((g, i) => (
                <div key={g.label} style={{ ['--k' as string]: i } as CSSProperties}>
                  <dt>{g.label}</dt>
                  <dd>{g.text}</dd>
                </div>
              ))}
            </dl>
          )}
          {(x.reserved.length > 0 || dc.avoid.length > 0) && (
            <dl className="ee-dress-notes" data-reveal>
              {x.reserved.length > 0 && (
                <div>
                  <dt>{x.reservedNote}</dt>
                  <dd className="ee-chips">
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
                  <dd className="ee-chips is-avoid">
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
            <p className="ee-dress-note" data-reveal>
              {dc.note}
            </p>
          )}
          {reminders.length > 0 && (
            <div className="ee-reminders" data-reveal>
              <p className="ee-reminders-title">A few gentle reminders</p>
              <ul>
                {reminders.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Sec>
  );
}

// ── the wish tree ───────────────────────────────────────────────────────────

const WING_COLORS = [
  { id: 'lavender', label: 'Lavender', hex: '#B5A0D9' },
  { id: 'blush', label: 'Blush', hex: '#E8C6C0' },
  { id: 'blue', label: 'Moonlight blue', hex: '#A8C4E8' },
  { id: 'gold', label: 'Champagne', hex: '#D9BE8A' },
] as const;

function Wishes() {
  const gb = invitation.guestbook;
  const [mine, setMine] = useState(myEntries);
  const [nm, setNm] = useState(guest.name);
  const [rel, setRel] = useState('');
  const [msg, setMsg] = useState('');
  const [share, setShare] = useState(false);
  const [wing, setWing] = useState<(typeof WING_COLORS)[number]['id']>('lavender');
  const [errs, setErrs] = useState<{ name?: string; message?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [flight, setFlight] = useState<{ from: DOMRect; to: { x: number; y: number }; tone: Tone } | null>(null);
  const tree = useRef<HTMLDivElement>(null);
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
    // only now that it's saved does the butterfly fly to the tree
    const now = myEntries();
    const tip = TREE_TIPS[(now.length - 1) % TREE_TIPS.length];
    chime('done');
    setMsg('');
    setSent(true);
    if (reduced() || !tree.current) return setMine(now);
    tree.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      const tb = tree.current?.getBoundingClientRect();
      if (tb) {
        const from = new DOMRect(window.innerWidth / 2 - 20, window.innerHeight - 40, 40, 1);
        setFlight({ from, to: { x: tb.left + (tip[0] / 320) * tb.width, y: tb.top + (tip[1] / 300) * tb.height }, tone: wing });
      }
      setTimeout(() => setMine(now), 1500);
    }, 750);
  };

  return (
    <Sec id="wishes" label={SECTION_LABELS.wishes} className="ee-wishes">
      <div className="ee-wrap">
        <Head kicker="The wish tree" title={gb.heading} sub={gb.sub} className="is-center" />
        <div className="ee-wish-grid">
          <div className="ee-wish-side">
            <div className="ee-wish-tree" ref={tree} data-reveal="bloom">
              <WishTree lit={mine.length} />
              {mine.map((_, i) => {
                const [x, y] = TREE_TIPS[i % TREE_TIPS.length];
                return (
                  <span key={i} className="ee-tree-bf" style={{ left: `${(x / 320) * 100}%`, top: `${(y / 300) * 100}%` }} aria-hidden="true">
                    <Butterfly tone={(['lavender', 'blush', 'blue', 'gold'] as const)[i % 4]} flap />
                  </span>
                );
              })}
              {!full &&
                TREE_TIPS.slice(mine.length, gb.maxPerDevice).map(([x, y], i) => (
                  <span key={`w${i}`} className="ee-tree-wait" style={{ left: `${(x / 320) * 100}%`, top: `${(y / 300) * 100}%`, ['--k' as string]: i } as CSSProperties} aria-hidden="true">
                    <ButterflyOutline />
                  </span>
                ))}
            </div>
            {mine.length === 0 && <p className="ee-tree-note">Each wish you leave settles on one of these branches as a butterfly.</p>}
            {mine.length > 0 && (
              <div className="ee-wish-list" data-reveal>
                <p className="ee-wish-list-title">Your wishes on her tree</p>
                <ul>
                  {mine.map((m, i) => (
                    <li key={i}>
                      <p>{m.message}</p>
                      <span>{m.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <form className="ee-mirror ee-wish-form" onSubmit={submit} noValidate data-reveal="window">
            <span className="ee-mirror-crest" aria-hidden="true">
              <span className="ee-rule-bf" data-perch>
                <ButterflyOutline />
              </span>
            </span>
            {full ? (
              <p className="ee-wish-thanks">You’ve left her some beautiful wishes. Thank you.</p>
            ) : (
              <>
                <label className="ee-field">
                  <span>Your name</span>
                  <input value={nm} onChange={(e) => setNm(e.target.value)} maxLength={60} autoComplete="name" aria-invalid={!!errs.name} aria-describedby={errs.name ? 'ee-w-n' : undefined} />
                  {errs.name && <em id="ee-w-n">{errs.name}</em>}
                </label>
                <label className="ee-field">
                  <span>How you know her</span>
                  <input value={rel} onChange={(e) => setRel(e.target.value)} maxLength={30} placeholder="Tita, classmate, choir mate…" />
                </label>
                <label className="ee-field">
                  <span>Your wish</span>
                  <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} maxLength={600} placeholder={gb.placeholder} aria-invalid={!!errs.message} aria-describedby={errs.message ? 'ee-w-m' : undefined} />
                  {errs.message && <em id="ee-w-m">{errs.message}</em>}
                </label>
                <fieldset className="ee-wings">
                  <legend>Choose your butterfly</legend>
                  <div>
                    {WING_COLORS.map((c) => (
                      <label key={c.id} className={wing === c.id ? 'is-on' : ''}>
                        <input type="radio" name="wing" value={c.id} checked={wing === c.id} onChange={() => setWing(c.id)} />
                        <Butterfly tone={c.id} className="ee-wing-bf" />
                        <span className="ee-sr">{c.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="ee-check">
                  <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
                  <span>{gb.shareLabel}</span>
                </label>
                {errs.form && (
                  <p className="ee-err" role="alert">
                    {errs.form}
                  </p>
                )}
                <button className={`ee-btn is-ink ${busy ? 'is-busy' : ''}`} disabled={busy}>
                  <Send size={15} strokeWidth={1.6} /> {busy ? 'Sending your wish…' : gb.submitLabel}
                </button>
                <p className="ee-fine">{gb.privacyNote}</p>
              </>
            )}
            {sent && (
              <p className="ee-wish-thanks" role="status">
                {gb.thanks}
              </p>
            )}
          </form>
        </div>
      </div>
      {flight && <FlyingWish {...flight} onDone={() => setFlight(null)} />}
    </Sec>
  );
}

function FlyingWish({ from, to, tone, onDone }: { from: DOMRect; to: { x: number; y: number }; tone: Tone; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = `translate(${from.left + from.width / 2}px, ${from.top + from.height * 0.7}px) scale(1.4)`;
    const r = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        el.style.transform = `translate(${to.x}px, ${to.y}px) scale(.6)`;
      }),
    );
    const t = setTimeout(onDone, 1900);
    return () => {
      cancelAnimationFrame(r);
      clearTimeout(t);
    };
  }, [from, to, onDone]);
  return (
    <div ref={ref} className="ee-flying" aria-hidden="true">
      <Butterfly tone={tone} flap eager />
    </div>
  );
}

// ── RSVP ────────────────────────────────────────────────────────────────────

const STEPS = ['You', 'Attendance', 'Details', 'Confirm'];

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
    // keep the step's first field in view on small screens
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
    <Sec id="rsvp" label={SECTION_LABELS.rsvp} className="ee-rsvp">
      <div className="ee-wrap is-narrow">
        <Head kicker="Répondez, s’il vous plaît" title={r.heading} sub={r.deadline ? `Kindly reply by ${r.deadline}` : undefined} className="is-center" />
        <div className="ee-letter ee-rsvp-card" ref={top} data-reveal="window">
          <span className={`ee-letter-seal ${reply ? 'is-sealed' : ''} ${fresh ? 'is-fresh' : ''}`} aria-hidden="true">
            <img src={art(reply ? 'wax-seal' : 'wax-seal-broken')} alt="" loading="lazy" decoding="async" key={reply ? 'whole' : 'broken'} />
          </span>
          {!isLive() && <p className="ee-demo">{o.demoNote}</p>}
          {reply ? (
            <div className={`ee-rsvp-done ${fresh ? 'is-fresh' : ''}`} role="status">
              <span className="ee-rsvp-flight" aria-hidden="true">
                <Butterfly tone={reply.attending ? 'gold' : 'lavender'} flap eager />
              </span>
              <p className="ee-rsvp-msg">{(reply.attending ? r.thankYouAccept : r.thankYouDecline).replace('{name}', reply.name.split(' ')[0])}</p>
              {!fresh && <p className="ee-fine">{r.alreadyReplied}</p>}
              {reply.attending && (
                <p className="ee-rsvp-seats">
                  {reply.guests} {reply.guests === 1 ? 'seat' : 'seats'} saved for you
                </p>
              )}
            </div>
          ) : (
            <>
              <ol className="ee-steps" aria-label="Steps">
                {STEPS.map((s, i) => (
                  <li key={s} className={step === i + 1 ? 'is-on' : step > i + 1 ? 'is-done' : ''} aria-current={step === i + 1 ? 'step' : undefined}>
                    <span className="ee-step-dot" aria-hidden="true" />
                    {s}
                  </li>
                ))}
              </ol>
              <div className="ee-step" key={step}>
                {step === 1 && (
                  <>
                    <label className="ee-field">
                      <span>Your full name</span>
                      <input value={nm} onChange={(e) => setNm(e.target.value)} readOnly={!!guest.name} maxLength={80} autoComplete="name" aria-invalid={!!errs.name} aria-describedby={errs.name ? 'ee-r-n' : undefined} />
                      {errs.name && <em id="ee-r-n">{errs.name}</em>}
                    </label>
                    {o.askContact && (
                      <label className="ee-field">
                        <span>Email or mobile number</span>
                        <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={80} autoComplete="email" />
                      </label>
                    )}
                  </>
                )}
                {step === 2 && (
                  <fieldset className="ee-attend">
                    <legend className="ee-sr">Will you attend?</legend>
                    {[true, false].map((a) => (
                      <label key={String(a)} className={attending === a ? 'is-on' : ''}>
                        <input type="radio" name="attend" checked={attending === a} onChange={() => setAttending(a)} />
                        <span className="ee-attend-mark" aria-hidden="true">
                          {a ? <Butterfly tone="gold" flap={attending === true} /> : <ButterflyOutline />}
                        </span>
                        <span className="ee-attend-word">{a ? r.acceptLabel : r.declineLabel}</span>
                      </label>
                    ))}
                    {errs.attending && <em className="ee-err">{errs.attending}</em>}
                  </fieldset>
                )}
                {step === 3 && (
                  <>
                    {attending && (
                      <>
                        <label className="ee-field">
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
                            <label key={i} className="ee-field">
                              <span>Guest {i + 2}’s name</span>
                              <input value={c} onChange={(e) => setCompanions((cs) => cs.map((x, k) => (k === i ? e.target.value : x)))} maxLength={60} />
                            </label>
                          ))}
                        {o.askDietary && (
                          <label className="ee-field">
                            <span>Dietary requirements</span>
                            <input value={diet} onChange={(e) => setDiet(e.target.value)} maxLength={120} placeholder="Optional" />
                          </label>
                        )}
                        {o.askAccessibility && (
                          <label className="ee-field">
                            <span>Accessibility requests</span>
                            <input value={access} onChange={(e) => setAccess(e.target.value)} maxLength={120} placeholder="Optional" />
                          </label>
                        )}
                      </>
                    )}
                    <label className="ee-field">
                      <span>A personal message for {name()}</span>
                      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={300} placeholder="Optional" />
                      {errs.message && <em>{errs.message}</em>}
                    </label>
                  </>
                )}
                {step === 4 && (
                  <div className="ee-summary">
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
                      <p className="ee-err" role="alert">
                        {errs.form}
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div className="ee-step-nav">
                {step > 1 ? (
                  <button className="ee-btn is-quiet" onClick={back} disabled={busy}>
                    Back
                  </button>
                ) : (
                  <span />
                )}
                {step < 4 ? (
                  <button className="ee-btn is-ink" onClick={next}>
                    Continue
                  </button>
                ) : (
                  <button className={`ee-btn is-ink ee-send ${busy ? 'is-busy' : ''}`} onClick={send} disabled={busy}>
                    <span className="ee-send-bf" aria-hidden="true">
                      <Butterfly tone="pearl" flap={busy} eager />
                    </span>
                    {busy ? 'Sending your reply…' : r.submitLabel}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </Sec>
  );
}

// ── finale: sunrise over the castle ─────────────────────────────────────────

interface Flock {
  id: number;
  x: number;
  y: number;
}
const FLOCK_TONES: Tone[] = ['gold', 'blush', 'lavender', 'blue', 'pearl', 'blush'];

/** Eighteen butterflies, one for each year, rising from where the guest let them go. */
function FlockFlight({ flock }: { flock: Flock }) {
  return (
    <div className="ee-flock" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => {
        const spread = (i / 17 - 0.5) * 2;
        const j = ((flock.id >> (i % 8)) % 13) - 6;
        return (
          <span
            key={`${flock.id}${i}`}
            style={
              {
                left: flock.x,
                top: flock.y,
                ['--dx' as string]: `${(spread * 52 + j).toFixed(1)}vw`,
                ['--dy' as string]: `${-(78 + (i % 5) * 9)}vh`,
                ['--mx' as string]: `${(spread * 18 - j * 1.5).toFixed(1)}vw`,
                ['--my' as string]: `${-(22 + (i % 4) * 7)}vh`,
                ['--dur' as string]: `${3.4 + (i % 4) * 0.35}s`,
                animationDelay: `${i * 70}ms`,
                width: `${26 + (i % 3) * 8}px`,
              } as CSSProperties
            }
          >
            <Butterfly tone={FLOCK_TONES[i % FLOCK_TONES.length]} flap eager />
          </span>
        );
      })}
    </div>
  );
}

function Finale() {
  const f = D.finale;
  const [flock, setFlock] = useState<Flock | null>(null);
  const release = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setFlock({ id: Date.now(), x: r.left + r.width / 2, y: r.top + r.height / 2 });
    chime('done');
    window.setTimeout(() => setFlock(null), 5600);
  };
  return (
    <Sec id="finale" label={SECTION_LABELS.finale} className="ee-finale">
      <div className="ee-fin-words">
        <Head kicker="The end, and a beginning" title={f.title} className="is-center" />
        <div className="ee-fin-lines" data-reveal="ink">
          {f.lines.filter(Boolean).map((l, i) => (
            <p key={i} style={{ ['--k' as string]: i } as CSSProperties}>
              {l}
            </p>
          ))}
        </div>
        <p className="ee-fin-name" data-reveal="bloom">
          <i className="ee-perch is-hero" data-perch aria-hidden="true" />
          {name()}
        </p>
        <p className="ee-fin-sub" data-reveal>
          {f.subtitle}
          <br />
          {invitation.wedding.short}
        </p>
        <p className="ee-fin-msg" data-reveal>
          {invitation.wording.closing}
        </p>
        {!reduced() && (
          <button className="ee-release" onClick={release} disabled={!!flock} data-reveal="bloom">
            <span className="ee-release-bfs" aria-hidden="true">
              <Butterfly tone="gold" flap />
              <Butterfly tone="blush" flap />
              <Butterfly tone="lavender" flap />
            </span>
            <span>{flock ? 'Eighteen years, set free' : 'Set eighteen butterflies free'}</span>
          </button>
        )}
        {flock && <FlockFlight flock={flock} />}
        <div className="ee-actions" data-reveal>
          <button className="ee-btn is-light" onClick={() => scrollToId('ee-rsvp')}>
            Reply to the invitation
          </button>
          <button className="ee-btn" onClick={() => scrollToId('ee-wishes')}>
            Leave a wish
          </button>
          <button className="ee-btn" onClick={downloadIcs}>
            Save the date
          </button>
        </div>
      </div>
      <div className="ee-dawn" aria-hidden="true">
        <span className="ee-sun" />
        <div className="ee-dawn-flight">
          {['butterfly-03', 'butterfly-07', 'butterfly-02', 'butterfly-05', 'butterfly-08'].map((n, i) => (
            <img key={n} className={`d${i}`} src={art(n)} alt="" loading="lazy" decoding="async" />
          ))}
        </div>
        <Scene className="ee-finale-scene" sunrise />
      </div>
      <button className="ee-link ee-fin-top" onClick={() => scrollToId('ee-hero')}>
        <ArrowUp size={14} /> Back to the first page
      </button>
    </Sec>
  );
}

// ── the sky behind every plate ──────────────────────────────────────────────

const DRIFTERS = [
  { n: SIDE_BF[0], cls: 'a' },
  { n: BF.blush, cls: 'b' },
  { n: SIDE_BF[2], cls: 'c' },
];

/** One painted night for the whole book; it warms toward dawn as the guest reads (`--read`). */
const Heaven = ({ innerRef }: { innerRef: React.RefObject<HTMLDivElement> }) => (
  <div className="ee-heaven" ref={innerRef} aria-hidden="true">
    <span className="ee-heaven-night" />
    <span className="ee-heaven-dawn" />
    <span className="ee-stars" />
    <div className="ee-drift">
      {DRIFTERS.map((b) => (
        <span key={b.cls} className={b.cls}>
          <img src={art(b.n)} alt="" loading="lazy" decoding="async" />
        </span>
      ))}
    </div>
  </div>
);

// ── the guide: one golden butterfly that travels through the whole book ──────

/**
 * It rests on the butterfly in each chapter's rule, on the timeline's medals,
 * on the invitation and the reply card; as the guest scrolls it lifts off and
 * flies to whichever resting place is nearest their eye line, trailing gold
 * dust. Where it has rested, the ornament stays gilded. Tap it to be led to
 * the next chapter. Every move is a single transform on one fixed element.
 */
function Guide({ scroller, active, wakeAfter }: { scroller: React.RefObject<HTMLDivElement>; active: boolean; wakeAfter: number }) {
  const bf = useRef<HTMLButtonElement>(null);
  const dustBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sc = scroller.current;
    const g = bf.current;
    const box = dustBox.current;
    if (!sc || !g || !box || !active || reduced()) return;
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))), { root: sc, rootMargin: '-60px 0px -90px 0px' });
    const watch = () => sc.querySelectorAll('[data-perch]').forEach((p) => io.observe(p));
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(sc, { childList: true, subtree: true });

    const dust = [...box.children] as HTMLElement[];
    let d = 0;
    let x = window.innerWidth / 2;
    let y = window.innerHeight * 0.3;
    let vx = 0;
    let vy = 0;
    let raf = 0;
    let still = 0;
    let lastDust = 0;
    let awake = false;
    let home: Element | null = null;

    const pick = () => {
      const H = window.innerHeight;
      const eye = H * 0.44;
      let best: Element | null = null;
      let bd = Infinity;
      let bx = 0;
      let by = 0;
      seen.forEach((p) => {
        const r = p.getBoundingClientRect();
        const cy = r.top + r.height / 2;
        const dist = Math.abs(cy - eye);
        if (dist < bd) {
          bd = dist;
          best = p;
          bx = r.left + r.width / 2;
          by = cy;
        }
      });
      return best ? { p: best as Element, x: bx, y: by } : null;
    };

    const sprinkle = (now: number) => {
      if (now - lastDust < 55 || !dust.length) return;
      lastDust = now;
      const el = dust[d++ % dust.length];
      const jx = (Math.random() - 0.5) * 16;
      el.animate(
        [
          { transform: `translate3d(${x}px, ${y}px, 0) scale(1)`, opacity: 0.95 },
          { transform: `translate3d(${x + jx}px, ${y + 26 + Math.random() * 18}px, 0) scale(0.2)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' },
      );
    };

    const frame = (now: number) => {
      raf = 0;
      if (!awake) return;
      const t = now / 1000;
      const target = pick();
      let tx: number;
      let ty: number;
      if (target) {
        tx = target.x;
        ty = target.y;
      } else {
        // nothing to rest on: drift along the margin at the reader's eye line
        tx = window.innerWidth - (window.innerWidth < 760 ? 26 : window.innerWidth * 0.07);
        ty = window.innerHeight * 0.44 + Math.sin(t * 1.4) * 22;
      }
      const next = target?.p ?? null;
      if (next !== home) {
        if (home) {
          home.classList.remove('is-perched');
          home.classList.add('is-visited');
        }
        home = next;
      }
      vx = (vx + (tx - x) * 0.05) * 0.8;
      vy = (vy + (ty - y) * 0.05) * 0.8;
      x += vx;
      y += vy;
      const speed = Math.hypot(vx, vy);
      const flying = speed > 0.35 || Math.hypot(tx - x, ty - y) > 2;
      const bob = flying ? Math.sin(t * 10) * Math.min(4, speed) : 0;
      const bank = flying ? Math.max(-38, Math.min(38, vx * 2.4)) : 0;
      g.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + bob).toFixed(1)}px, 0) rotate(${bank.toFixed(1)}deg)`;
      g.classList.toggle('is-flying', flying);
      if (flying && speed > 2.5) sprinkle(now);
      if (!flying) home?.classList.add('is-perched');
      still = flying ? 0 : still + 1;
      // rest the loop once it has landed; scrolling or resizing wakes it again
      if (target ? still < 20 : true) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!raf && awake) raf = requestAnimationFrame(frame);
    };
    const t = window.setTimeout(() => {
      const first = pick();
      if (first) {
        x = first.x;
        y = first.y;
      }
      awake = true;
      g.classList.add('is-awake');
      wake();
    }, wakeAfter);
    sc.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => {
      clearTimeout(t);
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
      sc.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
    };
    // the guide wakes once, when the book first opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scroller, active]);

  // tapped, it leads the guest on to the next chapter
  const lead = () => {
    const sc = scroller.current;
    if (!sc) return;
    const next = [...sc.querySelectorAll<HTMLElement>('.ee-sec')].find((s) => s.getBoundingClientRect().top > 90);
    if (!next) return;
    chime('rise');
    next.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!active || reduced()) return null;
  return (
    <>
      <div className="ee-dust" ref={dustBox} aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <button ref={bf} className="ee-guide" onClick={lead} tabIndex={-1} aria-hidden="true">
        <Butterfly tone="gold" flap eager />
      </button>
    </>
  );
}

// ── butterflies that scatter where a guest taps the night ───────────────────

interface Burst {
  id: number;
  x: number;
  y: number;
}
const SCATTER_TONES: Tone[] = ['lavender', 'blush', 'gold'];

function Scatter({ scroller, on }: { scroller: React.RefObject<HTMLDivElement>; on: boolean }) {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const trail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sc = scroller.current;
    const box = trail.current;
    if (!sc || !box || !on || reduced()) return;
    const motes = [...box.children] as HTMLElement[];
    let k = 0;
    let last = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.timeStamp - last < 40) return;
      const t = e.target as Element;
      if (!t.closest('.ee-sec') || t.closest('.ee-arch, .ee-doors, .ee-letter, .ee-mirror, .ee-dancecard, .ee-spot-card, .ee-blessing, form')) return;
      last = e.timeStamp;
      const m = motes[k++ % motes.length];
      const drift = (Math.random() - 0.5) * 30;
      m.animate(
        [
          { transform: `translate3d(${e.clientX}px, ${e.clientY}px, 0) scale(1)`, opacity: 0.9 },
          { transform: `translate3d(${e.clientX + drift}px, ${e.clientY + 30 + Math.random() * 20}px, 0) scale(0.1)`, opacity: 0 },
        ],
        { duration: 1000 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' },
      );
    };
    sc.addEventListener('pointermove', move, { passive: true });
    const off = () => sc.removeEventListener('pointermove', move);
    const down = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!t.closest('.ee-sec') || t.closest('button, a, input, textarea, select, label, summary, details, video, iframe, form, [role="dialog"], .ee-arch, .ee-doors, .ee-letter, .ee-mirror, .ee-dancecard')) return;
      const id = Date.now();
      setBursts((b) => [...b.slice(-2), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1600);
    };
    sc.addEventListener('pointerdown', down, { passive: true });
    return () => {
      off();
      sc.removeEventListener('pointerdown', down);
    };
  }, [scroller, on]);
  return (
    <div className="ee-scatter" aria-hidden="true">
      <div className="ee-motes" ref={trail}>
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      {bursts.map((b) =>
        SCATTER_TONES.map((tone, i) => (
          <span
            key={`${b.id}${i}`}
            style={{ left: b.x, top: b.y, ['--dx' as string]: `${(i - 1) * 70 + ((b.id >> i) % 30) - 15}px`, ['--dy' as string]: `${-110 - i * 34}px`, ['--r' as string]: `${(i - 1) * 24}deg` } as CSSProperties}
          >
            <Butterfly tone={tone} flap eager />
          </span>
        )),
      )}
    </div>
  );
}

// ── navigation ──────────────────────────────────────────────────────────────

function Nav({ sections, current, music, playing }: { sections: SectionId[]; current: SectionId; music: { toggle: () => void; setLevel: (n: number) => void }; playing: boolean }) {
  const [menu, setMenu] = useState(false);
  const [vol, setVol] = useState(100);
  const go = (s: SectionId) => {
    setMenu(false);
    scrollToId(`ee-${s}`);
  };
  useEffect(() => {
    if (!menu) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [menu]);
  return (
    <>
      <nav className={`ee-nav ${current === 'hero' ? 'is-top' : ''}`} aria-label="Invitation">
        <button className="ee-mono" onClick={() => go('hero')} aria-label="Back to the first page">
          {name()[0]}
        </button>
        <span className="ee-nav-label" aria-live="polite">
          {labelFor(current)}
        </span>
        <div className="ee-nav-r">
          <button className="ee-navlink ee-hide-sm" onClick={() => setMenu(true)}>
            Contents
          </button>
          <button className="ee-navlink ee-hide-sm" onClick={() => go('rsvp')}>
            RSVP
          </button>
          <div className="ee-music">
            <button className={`ee-musicbtn ${playing ? 'is-playing' : ''}`} onClick={music.toggle} aria-pressed={playing} aria-label={playing ? 'Pause music' : 'Play music'}>
              {playing ? <Pause size={15} /> : <Music2 size={15} />}
            </button>
            <input
              className="ee-vol"
              type="range"
              min={0}
              max={100}
              value={vol}
              aria-label="Music volume"
              onChange={(e) => {
                setVol(Number(e.target.value));
                music.setLevel(Number(e.target.value) / 100);
              }}
            />
          </div>
        </div>
        <span className="ee-progress" aria-hidden="true">
          <i />
        </span>
      </nav>
      <nav className={`ee-dock ${current === 'hero' ? 'is-resting' : ''}`} aria-label="Quick links">
        <button onClick={() => go('hero')}>
          <Home size={17} strokeWidth={1.5} />
          <span>Begin</span>
        </button>
        <button onClick={() => setMenu(true)}>
          <BookOpen size={17} strokeWidth={1.5} />
          <span>Contents</span>
        </button>
        <button onClick={() => go('rsvp')} className="is-rsvp">
          <Send size={17} strokeWidth={1.5} />
          <span>RSVP</span>
        </button>
      </nav>
      {menu && (
        <div className="ee-contents-wrap" onClick={() => setMenu(false)}>
          <div className="ee-contents" role="dialog" aria-modal="true" aria-label="Contents" onClick={(e) => e.stopPropagation()}>
            <button className="ee-dialog-x" onClick={() => setMenu(false)} aria-label="Close contents" autoFocus>
              <X size={18} />
            </button>
            <p className="ee-contents-of">The story of</p>
            <p className="ee-contents-name">{name()}</p>
            <Rule />
            <ol>
              {sections.map((s, i) => (
                <li key={s}>
                  <button onClick={() => go(s)} className={s === current ? 'is-on' : ''} aria-current={s === current ? 'location' : undefined}>
                    <span className="ee-contents-title">{labelFor(s)}</span>
                    <span className="ee-contents-dots" aria-hidden="true" />
                    <span className="ee-contents-no">{i + 1}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </>
  );
}

/** Plays at most one muted clip at a time, only while it's on screen. */
function useVideoManager(root: React.RefObject<HTMLElement>, active: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!el || !active) return;
    const vids = [...el.querySelectorAll<HTMLVideoElement>('video[data-autoplay]')];
    if (!vids.length) return;
    const visible = new Map<HTMLVideoElement, number>();
    const settle = () => {
      let best: HTMLVideoElement | null = null;
      let ratio = 0.45;
      visible.forEach((r, v) => {
        if (r > ratio) {
          best = v;
          ratio = r;
        }
      });
      vids.forEach((v) => {
        if (v === best && !reduced()) v.play().catch(() => {});
        else if (!v.paused) v.pause();
      });
    };
    const io = new IntersectionObserver(
      (es) => {
        es.forEach((e) => (e.isIntersecting ? visible.set(e.target as HTMLVideoElement, e.intersectionRatio) : visible.delete(e.target as HTMLVideoElement)));
        settle();
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    vids.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, [root, active]);
}

// ── the app ─────────────────────────────────────────────────────────────────

type Stage = 'loading' | 'gate' | 'open';

export default function EighteenthApp() {
  useFonts('family=Ibarra+Real+Nova:ital,wght@0,400;0,500;1,400;1,500&family=Albert+Sans:wght@400;500;600');
  const sections = useSections();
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
  const [entering, setEntering] = useState(false);
  const [current, setCurrent] = useState<SectionId>('hero');
  const heaven = useRef<HTMLDivElement>(null);
  useReveal(scroller, [stage]);
  useVideoManager(scroller, stage === 'open');

  // page identity: title, butterfly favicon, private by default
  useEffect(() => {
    document.title = `${name()} · The Enchanted Eighteenth`;
    let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!icon) {
      icon = document.createElement('link');
      icon.rel = 'icon';
      document.head.appendChild(icon);
    }
    icon.href = FAVICON;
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
    setEntering(true);
    setStage('open');
    setTimeout(() => setEntering(false), 1600);
  }, []);
  const openGate = () => {
    // the seal tap is a user gesture, so music may start here if wanted
    let pref: string | null = null;
    try {
      pref = sessionStorage.getItem('ee-music');
    } catch {
      /* ignore */
    }
    if (pref === 'on' || (pref === null && invitation.music.startOnOpen)) music.play();
    enter();
  };
  const toggleMusic = () => {
    try {
      sessionStorage.setItem('ee-music', music.playing ? 'off' : 'on');
    } catch {
      /* ignore */
    }
    music.toggle();
  };

  // which chapter is on screen, and how far through the book we are
  useEffect(() => {
    const sc = scroller.current;
    const root = rootRef.current;
    if (!sc || !root || stage !== 'open') return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setCurrent((e.target.id.replace('ee-', '') as SectionId) || 'hero')), {
      root: sc,
      rootMargin: '-45% 0px -50% 0px',
    });
    sc.querySelectorAll('.ee-sec').forEach((s) => io.observe(s));
    const inView = new Set<HTMLElement>();
    const near = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) inView.add(el);
          else inView.delete(el);
          // rooms out of sight pause their decorative loops (cheaper on phones)
          el.classList.toggle('is-away', !e.isIntersecting);
        }),
      { root: sc },
    );
    if (!reduced()) sc.querySelectorAll('.ee-sec').forEach((s) => near.observe(s));
    let raf = 0;
    const tick = () => {
      raf = 0;
      // written only where it is read, so a scroll frame never restyles the whole page
      const read = (sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight)).toFixed(4);
      heaven.current?.style.setProperty('--read', read);
      root.querySelector<HTMLElement>('.ee-progress')?.style.setProperty('--read', read);
      const H = window.innerHeight;
      inView.forEach((el) => {
        const r = el.getBoundingClientRect();
        const sp = Math.max(0, Math.min(1, (H - r.top) / (H + r.height))).toFixed(4);
        (el.querySelector<HTMLElement>(':scope > .ee-folio') ?? null)?.style.setProperty('--sp', sp);
        if (el.classList.contains('ee-interlude')) el.style.setProperty('--sp', sp);
      });
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    sc.addEventListener('scroll', on, { passive: true });
    const settle = window.setTimeout(tick, 400);
    return () => {
      io.disconnect();
      near.disconnect();
      clearTimeout(settle);
      sc.removeEventListener('scroll', on);
      cancelAnimationFrame(raf);
    };
  }, [stage]);

  const byId = traditionsById();
  const render = (s: SectionId) => {
    const t = byId.get(s as Tradition['id']);
    if (t) {
      const View = TRADITION_VIEWS[t.id];
      return <View key={s} t={t} />;
    }
    switch (s) {
      case 'hero':
        return <Hero key={s} scroller={scroller} play={stage === 'open'} />;
      case 'intro':
        return <Intro key={s} />;
      case 'interlude':
        return <Interlude key={s} />;
      case 'timeline':
        return <Timeline key={s} scroller={scroller} />;
      case 'event':
        return <EventCard key={s} />;
      case 'treasures':
        return <Treasures key={s} />;
      case 'program':
        return <Program key={s} />;
      case 'film':
        return <Film key={s} />;
      case 'venue':
        return <Venue key={s} />;
      case 'dress':
        return <Dress key={s} />;
      case 'wishes':
        return <Wishes key={s} />;
      case 'rsvp':
        return <Rsvp key={s} />;
      case 'finale':
        return <Finale key={s} />;
      default:
        return null;
    }
  };

  return (
    <div ref={rootRef} className={`ee-root is-${stage} ${entering ? 'is-entering' : ''}`} style={ART_VARS}>
      <Heaven innerRef={heaven} />
      <div className="ee-scroll" ref={scroller}>
        <OrderProvider value={sections}>
          <main>{sections.map(render)}</main>
        </OrderProvider>
        <footer className="ee-foot">
          <ButterflyOutline className="ee-foot-bf" />
          <p className="ee-foot-name">{fullName()}</p>
          <p>{invitation.wedding.short}</p>
        </footer>
      </div>
      {stage === 'open' && <Nav sections={sections} current={current} music={{ toggle: toggleMusic, setLevel: music.setLevel }} playing={music.playing} />}
      <Scatter scroller={scroller} on={stage === 'open'} />
      <Guide scroller={scroller} active={stage === 'open'} wakeAfter={3300} />
      {stage === 'gate' && <Gate onOpen={openGate} onSkip={enter} />}
      {stage === 'loading' && <Loader onDone={loaded} />}
    </div>
  );
}
