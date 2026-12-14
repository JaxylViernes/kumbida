/**
 * THE ENCHANTED EIGHTEENTH — a fairytale-and-butterflies debut invitation.
 *
 * Designed as one storybook bound in night and gold:
 *   I.   The Invitation     loader → sealed envelope → a moonlit castle scene
 *   II.  Her Story          a storybook page, an interlude, her metamorphosis
 *   III. The Night          the invitation card, the seven treasures, the program
 *   IV.  The Celebration    venue, dress code, wishes, RSVP, a sunrise finale
 *
 * No photographs: the illustration carries the story, so every invitation
 * looks finished the moment its words are in. Motion is CSS + a few
 * rAF-throttled scroll readers, and honours prefers-reduced-motion.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { ArrowUp, BookOpen, CalendarPlus, Check, Copy, Home, MapPin, Music2, Navigation, Pause, Play, Send, X } from 'lucide-react';
import { downloadIcs, googleCalendarUrl, guest, invitation, mapsLink, two, useAmbientMusic, useCountdown, useFonts, useReveal } from '../../invitation/kit';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { isLive } from '../../invitation/lib/backend';
import { getDeviceReply, submitRsvp, validate, type StoredReply } from '../../invitation/lib/rsvp';
import { myEntries, signGuestbook, validateEntry } from '../../invitation/lib/guestbook';
import { Balloon, Butterfly, ButterflyOutline, Candle, CastleLine, Crown, Emph, Envelope, FAVICON, FIRST_ART, Flourish, Frame, GiftCard, Glass, Metamorphosis, Rose, Scene, Sky, TREE_TIPS, WishTree, Wreath, art } from './art';
import { chime, setSoundEnabled } from './sound';
import { SINGULAR, TRADITION_VIEWS, guestSlot, no } from './traditions';
import { DEFAULT_ORDER, SECTION_LABELS, enchantedEighteenthSample, type DebutConfig, type SectionId, type Tradition } from './sample';
import { deepMerge } from '../../lib/merge';
import './eighteenth.css';

// ── content ─────────────────────────────────────────────────────────────────

/** The debut block, filled with defaults for anything the organizer left out. */
const D: DebutConfig = deepMerge(enchantedEighteenthSample.debut, (invitation as unknown as { debut?: unknown }).debut);
const name = () => invitation.couple.one.first || 'The Debutante';
const fullName = () => invitation.couple.one.full || name();
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const OPENED_KEY = () => `ee-opened:${getInvitationMeta()?.slug ?? 'demo'}`;

/** "18:00" in the event's own time → "6:00 PM" */
function clock() {
  const m = invitation.wedding.iso.match(/T(\d{2}):(\d{2})/);
  if (!m) return '';
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Painted textures, handed to the stylesheet as custom properties (base-path safe). */
const ART_VARS = Object.fromEntries(
  ['sky-night', 'sparkles', 'paper-tile', 'gold-foil', 'envelope-pocket', 'envelope-flap', 'envelope-liner', 'floral-corner', 'floral-garland'].map((n) => [`--art-${n}`, `url("${art(n)}")`]),
) as CSSProperties;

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

// ── small pieces ────────────────────────────────────────────────────────────

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });

function Chapter({ kicker, title, sub, side = '' }: { kicker?: string; title: string; sub?: ReactNode; side?: 'l' | 'r' | '' }) {
  return (
    <header className="ee-chap" data-reveal>
      <span className="ee-crest" data-knot={side} aria-hidden="true">
        <Crown />
      </span>
      {kicker && <p className="ee-kicker">{kicker}</p>}
      <h2 className="ee-chap-title">
        <Emph>{title}</Emph>
      </h2>
      <Flourish className="ee-chap-fl" />
      {sub && <p className="ee-chap-sub">{sub}</p>}
    </header>
  );
}

const FIREFLIES = Array.from({ length: 14 }, (_, i) => ({
  x: (i * 37 + 11) % 100,
  y: 58 + ((i * 23) % 36),
  d: (i % 7) * 0.9,
  s: 5 + (i % 4) * 1.6,
}));

const Fireflies = () => (
  <div className="ee-fireflies" aria-hidden="true">
    {FIREFLIES.map((f, i) => (
      <i key={i} style={{ left: `${f.x}%`, top: `${f.y}%`, animationDelay: `-${f.d}s`, animationDuration: `${f.s}s` }} />
    ))}
  </div>
);

// ── Act I · loading ─────────────────────────────────────────────────────────

function Loader({ onDone }: { onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    let alive = true;
    // fonts plus the paintings on the first screens, so the gate never pops in
    const paint = FIRST_ART.map((n) => {
      const img = new Image();
      img.src = art(n);
      return img.decode().catch(() => undefined);
    });
    const jobs: Promise<unknown>[] = [document.fonts?.ready ?? Promise.resolve(), ...paint];
    let done = 0;
    // a gentle tick so the butterfly visibly draws itself while fonts arrive
    const tick = setInterval(() => alive && setPct((p) => Math.min(92, p + 7)), 120);
    jobs.forEach((j) => j.then(() => alive && (done += 1)));
    const minWait = new Promise((r) => setTimeout(r, reduced() ? 150 : 1500));
    const cap = new Promise((r) => setTimeout(r, 4500));
    Promise.race([Promise.all([...jobs, minWait]), cap]).then(() => {
      if (!alive) return;
      clearInterval(tick);
      setPct(100);
      setOpening(true);
      setTimeout(() => alive && onDone(), reduced() ? 50 : 900);
    });
    return () => {
      alive = false;
      clearInterval(tick);
    };
  }, [onDone]);
  return (
    <div className={`ee-loader ${opening ? 'is-opening' : ''}`} role="status" aria-live="polite" style={{ ['--p' as string]: pct / 100 } as CSSProperties}>
      <Sky />
      <div className="ee-loader-bf">
        <ButterflyOutline className="ee-loader-line" />
        <Butterfly tone="gold" className="ee-loader-fill" />
      </div>
      <p className="ee-loader-msg">{D.loading.message}</p>
      {D.loading.showPercent && <p className="ee-loader-pct">{pct}%</p>}
      <button className="ee-skip" onClick={onDone}>
        Continue
      </button>
    </div>
  );
}

// ── Act I · the sealed invitation ───────────────────────────────────────────

function Gate({ onOpen, onSkip }: { onOpen: () => void; onSkip: () => void }) {
  const [step, setStep] = useState<'closed' | 'opening'>('closed');
  const roles = useMemo(guestRoles, []);
  const open = () => {
    if (step !== 'closed') return;
    setStep('opening');
    chime('open');
    setTimeout(onOpen, reduced() ? 100 : 2900);
  };
  return (
    <div className={`ee-gate is-${step}`}>
      <Sky moon />
      <Scene className="ee-gate-scene" />
      <div className="ee-gate-stage">
        {guest.name ? (
          <p className="ee-gate-dear">
            For <span>{guest.name}</span>
          </p>
        ) : (
          <p className="ee-kicker ee-gate-kicker">The Enchanted Eighteenth</p>
        )}
        <div className="ee-envelope">
          <div className="ee-envelope-back" />
          <div className="ee-envelope-card">
            <span className="ee-envelope-card-rule" aria-hidden="true" />
            <p className="ee-kicker">You are invited</p>
            <p className="ee-script ee-envelope-name">{name()}</p>
            <p className="ee-envelope-date">{invitation.wedding.short}</p>
          </div>
          <div className="ee-envelope-front">
            <span className="ee-envelope-rule" aria-hidden="true" />
            <p className="ee-envelope-to">{guest.name ? `${invitation.wording.envelopeFor} ${guest.name}` : `The debut of ${name()}`}</p>
          </div>
          <div className="ee-envelope-flap" />
          <button className="ee-seal" onClick={open} aria-label={D.envelope.cta}>
            <span className="ee-seal-wax">
              <img src={art('wax-seal')} alt="" draggable={false} />
              <img className="is-broken" src={art('wax-seal-broken')} alt="" draggable={false} />
            </span>
            <span className="ee-seal-shards" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ ['--a' as string]: `${i * 26}deg`, ['--d' as string]: `${40 + (i % 4) * 18}px` } as CSSProperties} />
              ))}
            </span>
          </button>
          <Butterfly tone="lavender" flap className="ee-gate-bf" />
        </div>
        <p className="ee-gate-line">{D.envelope.line}</p>
        {roles.length > 0 && (
          <p className="ee-gate-special">
            {D.envelope.special} <span>{roles.join(' · ')}</span>
          </p>
        )}
        <button className="ee-btn is-gold ee-gate-cta" onClick={open} disabled={step !== 'closed'}>
          {D.envelope.cta}
        </button>
      </div>
      <button className="ee-skip" onClick={onSkip}>
        {D.envelope.skip}
      </button>
    </div>
  );
}

// ── Act I · the moonlit castle ──────────────────────────────────────────────

function Hero({ scroller }: { scroller: React.RefObject<HTMLDivElement> }) {
  const ref = useRef<HTMLElement>(null);
  const cd = useCountdown(invitation.wedding.iso);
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
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty('--py', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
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

  return (
    <section id="ee-hero" ref={ref} className="ee-sec ee-hero" data-chapter={SECTION_LABELS.hero} data-tone="gold">
      <Sky moon />
      <Scene className="ee-hero-scene" />
      <Fireflies />
      <div className="ee-hero-flight" aria-hidden="true">
        <Butterfly tone="lavender" flap className="f1" />
        <Butterfly tone="blush" flap className="f2" />
      </div>
      <div className="ee-hero-words">
        {guest.name && <p className="ee-hero-dear">For {guest.name}</p>}
        <Crown className="ee-hero-crown" />
        <p className="ee-script ee-hero-once">{D.hero.kicker}</p>
        <h1 className="ee-hero-name" data-perch aria-label={name()}>
          {name()
            .split('')
            .map((ch, i) => (
              <span key={i} aria-hidden="true" style={{ ['--i' as string]: i } as CSSProperties}>
                {ch}
              </span>
            ))}
        </h1>
        <p className="ee-hero-title">
          <span>{D.hero.title}</span>
        </p>
        <p className="ee-hero-date">
          {w.weekday}, the {ordinal(Number(w.day))} of {w.month} {w.year}
        </p>
        <div className="ee-hero-cta">
          {!cd.done && (
            <p className="ee-hero-count" aria-label={`${cd.days} days to go`}>
              <b>{cd.days}</b> days <i aria-hidden="true">·</i> <b>{two(cd.hours)}</b> hours <i aria-hidden="true">·</i> <b>{two(cd.minutes)}</b> minutes
            </p>
          )}
          <button className="ee-btn is-gold" onClick={() => scrollToId('ee-rsvp')}>
            Reply to the invitation
          </button>
        </div>
      </div>
      <button className="ee-scrollhint" onClick={() => scrollToId(document.querySelector('.ee-sec + .ee-sec')?.id ?? 'ee-rsvp')}>
        <span>{D.hero.scrollHint}</span>
        <i aria-hidden="true" data-knot />
      </button>
    </section>
  );
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

// ── Act II · the girl behind the fairytale ──────────────────────────────────

function birthdayWords(iso: string) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

function Intro() {
  const c = D.celebrant;
  const text = c.intro.trim();
  const first = text.charAt(0);
  const loves = c.interests.filter(Boolean);
  return (
    <section id="ee-intro" className="ee-sec ee-story" data-chapter={SECTION_LABELS.intro} data-tone="blush">
      <Chapter kicker="Her Story" title={D.introTitle} />
      <article className="ee-decree" data-reveal>
        <img className="ee-decree-garland" src={art('floral-garland')} alt="" loading="lazy" decoding="async" />
        <div className="ee-decree-sheet">
          <div className="ee-emblem">
            <Wreath />
            <span className="ee-emblem-num">XVIII</span>
          </div>
          <p className="ee-decree-name">{fullName()}</p>
          {(c.nickname || c.birthday) && (
            <p className="ee-intro-nick">
              {c.nickname && <>“{c.nickname}”</>}
              {c.nickname && c.birthday && ' · '}
              {c.birthday && <>born {birthdayWords(c.birthday)}</>}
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
            <div className="ee-decree-cols">
              {loves.length > 0 && (
                <div>
                  <p className="ee-kicker">She loves</p>
                  <ul className="ee-loves">
                    {loves.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              )}
              {c.dreams && (
                <div>
                  <p className="ee-kicker">She dreams</p>
                  <p className="ee-intro-dream">{c.dreams}</p>
                </div>
              )}
            </div>
          )}
          {c.quote && (
            <blockquote className="ee-quote">
              <p>{c.quote}</p>
              {c.quoteBy && <cite>{c.quoteBy}</cite>}
            </blockquote>
          )}
          {c.message && <p className="ee-intro-msg">{c.message}</p>}
          <div className="ee-decree-sign">
            <p className="ee-signature" aria-label={`Signed, ${c.signature || name()}`}>
              {c.signature || name()}
            </p>
            <img className="ee-decree-seal" src={art('wax-seal')} alt="" loading="lazy" decoding="async" />
          </div>
        </div>
      </article>
    </section>
  );
}

const FLUTTER = [5, 2, 7, 1, 6, 4];

function Interlude() {
  return (
    <section id="ee-interlude" className="ee-sec ee-interlude" data-chapter={SECTION_LABELS.interlude} data-tone="pearl">
      <div className="ee-flutter" aria-hidden="true">
        {FLUTTER.map((n, i) => (
          <img key={n} className={`f${i}`} src={art(`butterfly-0${n}`)} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
      <span className="ee-crest is-quiet" data-knot aria-hidden="true">
        <Butterfly tone="pearl" flap />
      </span>
      <p className="ee-inter-line" data-reveal>
        {D.interlude.line}
      </p>
    </section>
  );
}

// ── Act II · the metamorphosis ──────────────────────────────────────────────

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
      const reach = window.innerHeight * 0.62 - r.top;
      el.style.setProperty('--fill', Math.max(0, Math.min(1, reach / r.height)).toFixed(4));
      el.querySelectorAll<HTMLElement>('.ee-mt').forEach((m) => m.classList.toggle('is-reached', m.offsetTop + 34 < reach));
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
    <section id="ee-timeline" className="ee-sec ee-growth" data-chapter={SECTION_LABELS.timeline} data-tone="lavender">
      <Chapter kicker="Her Metamorphosis" title={tl.title} sub={tl.subtitle} side="r" />
      <div className="ee-mt-wrap" ref={box}>
        <span className="ee-mt-spine" aria-hidden="true">
          <i />
        </span>
        <ol className="ee-mt-list">
          {tl.milestones.map((m, i) => (
            <li key={i} className="ee-mt" data-reveal>
              <div className="ee-mt-medal" aria-hidden="true">
                <Metamorphosis i={i} count={n} />
              </div>
              <div className="ee-mt-text">
                <p className="ee-mt-age">{m.age}</p>
                <h3 className="ee-mt-title">{m.title}</h3>
                <p className="ee-mt-body">{m.text}</p>
                {m.quote && <p className="ee-mt-quote">“{m.quote}”</p>}
                {m.family && <p className="ee-mt-family">{m.family}</p>}
              </div>
            </li>
          ))}
          <li className="ee-mt is-finale" data-reveal>
            <div className="ee-mt-medal is-open" aria-hidden="true">
              <Butterfly tone="gold" flap />
            </div>
            <p className="ee-mt-fly">{tl.finale}</p>
          </li>
        </ol>
      </div>
    </section>
  );
}

// ── Act III · the night ─────────────────────────────────────────────────────

function EventCard() {
  const w = invitation.wedding;
  const v = invitation.details.ceremony;
  const rec = invitation.details.reception;
  const cd = useCountdown(w.iso);
  return (
    <section id="ee-event" className="ee-sec ee-event" data-chapter={SECTION_LABELS.event} data-tone="blue">
      <Chapter kicker="The Night" title={D.event.title} />
      <div className="ee-card" data-reveal>
        <Frame>
          <Butterfly tone="gold" className="ee-card-crest" />
          <p className="ee-card-together">{invitation.wording.together}</p>
          <p className="ee-script ee-card-name">{name()}</p>
          <p className="ee-card-invite">{invitation.wording.invite}</p>
          <div className="ee-datebar" aria-label={`${w.weekday}, ${w.month} ${w.day}, ${w.year}`}>
            <span className="ee-datebar-side">{w.weekday}</span>
            <span className="ee-datebar-day">{w.day}</span>
            <span className="ee-datebar-side">
              {w.month}
              <br />
              {w.year}
            </span>
          </div>
          <p className="ee-card-time">{w.timeWords}</p>
          <p className="ee-card-venue">{v.name}</p>
          <p className="ee-card-addr">{v.address.join(', ')}</p>
          <dl className="ee-card-facts">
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
          {D.event.timezone && <p className="ee-card-tz">All times in {D.event.timezone}</p>}
        </Frame>
      </div>
      <div className="ee-count" data-reveal aria-label="Countdown">
        {cd.done ? (
          <p className="ee-count-done">{D.event.arrived}</p>
        ) : (
          (
            [
              ['Days', cd.days],
              ['Hours', cd.hours],
              ['Minutes', cd.minutes],
              ['Seconds', cd.seconds],
            ] as const
          ).map(([l, n]) => (
            <div key={l} className="ee-count-u">
              <span className="ee-count-n">{l === 'Days' ? n : two(n)}</span>
              <span className="ee-count-l">{l}</span>
            </div>
          ))
        )}
      </div>
      <div className="ee-actions is-center" data-reveal>
        <a className="ee-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          <CalendarPlus size={14} /> Google Calendar
        </a>
        <button className="ee-btn" onClick={downloadIcs}>
          <CalendarPlus size={14} /> Apple · Outlook
        </button>
      </div>
    </section>
  );
}

// ── Act III · the cabinet of treasures ──────────────────────────────────────

const TREASURE_ART: Record<Tradition['id'], ReactNode> = {
  roses: <Rose />,
  whiteRoses: <Rose white />,
  candles: <Candle lit />,
  balloons: <Balloon hue={0} />,
  blueBills: <Envelope no={18} />,
  bills: <GiftCard no={18} />,
  toasts: <Glass />,
};

function Treasures() {
  const list = D.traditions.filter((t) => t.visible && t.participants.some((p) => !p.hidden && p.name.trim()));
  return (
    <section id="ee-treasures" className="ee-sec ee-court" data-chapter={SECTION_LABELS.treasures} data-tone="gold">
      <Chapter kicker="Her Court" title={D.treasures.title} sub={D.treasures.text} />
      <ul className="ee-court-list">
        {list.map((t, i) => (
          <li key={t.id} data-reveal style={{ ['--k' as string]: i, ['--acc' as string]: t.accent } as CSSProperties}>
            <button className={`ee-door is-${t.id}`} onClick={() => scrollToId(`ee-${t.id}`)}>
              <span className="ee-door-arch">
                <span className="ee-door-art">{TREASURE_ART[t.id]}</span>
              </span>
              <span className="ee-door-no">{ROMAN[i] ?? i + 1}</span>
              <span className="ee-door-name">{t.title}</span>
              <span className="ee-door-sub">{t.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── Act III · the program ───────────────────────────────────────────────────

function Program() {
  const items = D.program.items.filter((x) => !x.hidden && x.title.trim());
  return (
    <section id="ee-program" className="ee-sec ee-program" data-chapter={SECTION_LABELS.program} data-tone="blue">
      <Chapter kicker="The Order of the Evening" title={D.program.title} sub={D.program.subtitle} />
      <ol className="ee-prog">
        {items.map((x, i) => (
          <li key={i} data-reveal style={{ ['--k' as string]: i % 6 } as CSSProperties}>
            <span className="ee-prog-time">{x.time}</span>
            <span className="ee-prog-star" aria-hidden="true" />
            <span className="ee-prog-what">
              {x.title}
              {x.note && <small>{x.note}</small>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── film (optional, only when a video is uploaded) ──────────────────────────

function FilmModal({ src, poster, title, captions, onClose }: { src: string; poster?: string; title: string; captions?: string; onClose: () => void }) {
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
        <video src={src} poster={poster || undefined} controls autoPlay playsInline>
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
  const card = (kind: 'film' | 'message', label: string, poster?: string) => (
    <button className="ee-film-card" onClick={() => setOpen(kind)} data-reveal>
      <span className="ee-film-thumb">
        {poster ? <img src={poster} alt="" loading="lazy" /> : <ButterflyOutline className="ee-film-bf" />}
        <span className="ee-film-play">
          <Play size={20} />
        </span>
      </span>
      <span className="ee-kicker">{label}</span>
    </button>
  );
  return (
    <section id="ee-film" className="ee-sec ee-film" data-chapter={SECTION_LABELS.film} data-tone="gold">
      <Chapter title={f.title} sub={f.description} />
      <div className="ee-films">
        {f.video && card('film', `The film${f.duration ? ` · ${f.duration}` : ''}`, f.poster)}
        {c.messageVideo && card('message', `A message from ${name()}`)}
      </div>
      {open === 'film' && <FilmModal src={f.video} poster={f.poster} title={f.title} captions={f.captions} onClose={() => setOpen(null)} />}
      {open === 'message' && <FilmModal src={c.messageVideo} title={`A message from ${name()}`} captions={c.messageVideoCaption} onClose={() => setOpen(null)} />}
    </section>
  );
}

// ── Act IV · venue ──────────────────────────────────────────────────────────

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
    <section id="ee-venue" className="ee-sec ee-venue" data-chapter={SECTION_LABELS.venue} data-tone="lavender">
      <Chapter kicker="The Celebration" title={invitation.details.heading || 'Where the Magic Happens'} />
      <div className="ee-page is-venue" data-reveal>
        <Frame>
          <CastleLine className="ee-venue-art" />
          {(x.hall || v.label) && <p className="ee-kicker ee-venue-hall">{x.hall || v.label}</p>}
          <h3 className="ee-venue-name">{v.name}</h3>
          <p className="ee-venue-addr">{v.address.join(', ')}</p>
          <div className="ee-actions is-center">
            <a className="ee-btn is-ink" href={mapsLink(v)} target="_blank" rel="noreferrer">
              <MapPin size={14} /> Open in Maps
            </a>
            <a className="ee-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">
              <Navigation size={14} /> Directions
            </a>
            <button className="ee-btn" onClick={copy}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy address'}
            </button>
          </div>
          {(extras.length > 0 || x.website) && (
            <button className="ee-link" onClick={() => setMore((m) => !m)} aria-expanded={more}>
              {more ? 'Fewer details' : 'Venue details'}
            </button>
          )}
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
          {x.map &&
            (map ? (
              <iframe className="ee-map" title={`Map of ${v.name}`} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`} />
            ) : (
              <button className="ee-link" onClick={() => setMap(true)}>
                Show the map
              </button>
            ))}
        </Frame>
      </div>
    </section>
  );
}

// ── Act IV · dress code ─────────────────────────────────────────────────────

function Dress() {
  const dc = invitation.dressCode;
  const x = D.dress;
  const groups = [dc.ladies, dc.gentlemen, ...x.groups].filter((g) => g.text);
  return (
    <section id="ee-dress" className="ee-sec ee-dress" data-chapter={SECTION_LABELS.dress} data-tone="blush">
      <Chapter kicker="Attire" title={dc.heading} sub={dc.style} />
      {groups.length > 0 && (
        <div className="ee-dress-groups" data-reveal>
          {groups.map((g) => (
            <div key={g.label}>
              <p className="ee-kicker">{g.label}</p>
              <p>{g.text}</p>
            </div>
          ))}
        </div>
      )}
      {dc.palette.length > 0 && (
        <div className="ee-ribbons" data-reveal>
          {dc.palette.map((s, i) => (
            <figure key={s.name} className="ee-ribbon" style={{ ['--c' as string]: s.hex, ['--k' as string]: i } as CSSProperties}>
              <span className="ee-ribbon-silk" aria-hidden="true" />
              <figcaption>{s.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {(x.reserved.length > 0 || dc.avoid.length > 0) && (
        <div className="ee-dress-notes" data-reveal>
          {x.reserved.length > 0 && (
            <div>
              <p className="ee-kicker">{x.reservedNote}</p>
              <p className="ee-dots">
                {x.reserved.map((s) => (
                  <span key={s.name}>
                    <i style={{ background: s.hex }} aria-hidden="true" />
                    {s.name}
                  </span>
                ))}
              </p>
            </div>
          )}
          {dc.avoid.length > 0 && (
            <div>
              <p className="ee-kicker">{dc.avoidLabel}</p>
              <p className="ee-dots is-avoid">
                {dc.avoid.map((s) => (
                  <span key={s.name}>
                    <i style={{ background: s.hex }} aria-hidden="true" />
                    {s.name}
                  </span>
                ))}
              </p>
            </div>
          )}
        </div>
      )}
      {dc.note && (
        <p className="ee-dress-note" data-reveal>
          {dc.note}
        </p>
      )}
      {x.reminders.filter(Boolean).length > 0 && (
        <div className="ee-reminders" data-reveal>
          <p className="ee-kicker">A few gentle reminders</p>
          <ul>
            {x.reminders.filter(Boolean).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

// ── Act IV · the butterfly wish tree ────────────────────────────────────────

const WING_COLORS = [
  { id: 'lavender', label: 'Lavender', hex: '#B5A0D9' },
  { id: 'blush', label: 'Blush', hex: '#EBCBD8' },
  { id: 'blue', label: 'Moonlight blue', hex: '#A8C4E8' },
  { id: 'gold', label: 'Champagne', hex: '#D4B886' },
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
  const [flight, setFlight] = useState<{ from: DOMRect; to: { x: number; y: number }; tone: string } | null>(null);
  const tree = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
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
    // turn back to the tree page, then let the butterfly fly to its branch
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
    <section id="ee-wishes" className="ee-sec ee-wishes" data-chapter={SECTION_LABELS.wishes} data-tone="blue">
      <Chapter kicker="The Wish Tree" title={gb.heading} sub={gb.sub} />
      <div className="ee-wish-grid">
      <div className="ee-wish-side">
        <div className="ee-wish-tree" ref={tree} data-reveal>
          <WishTree lit={mine.length} />
          {mine.map((_, i) => {
            const [x, y] = TREE_TIPS[i % TREE_TIPS.length];
            return (
              <span key={i} className="ee-tree-bf" style={{ left: `${(x / 320) * 100}%`, top: `${(y / 300) * 100}%` }} aria-hidden="true">
                <Butterfly tone={(['lavender', 'blush', 'blue', 'gold'] as const)[i % 4]} flap />
              </span>
            );
          })}
        </div>
        {mine.length > 0 && (
          <div className="ee-wish-list" data-reveal>
            <p className="ee-kicker">Your wishes on her tree</p>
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
        <form ref={form} className="ee-wish-form" onSubmit={submit} noValidate data-reveal>
          {full ? (
            <p className="ee-wish-thanks">You’ve left her some beautiful wishes — thank you.</p>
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
                <legend>Your butterfly</legend>
                {WING_COLORS.map((c) => (
                  <label key={c.id} className={wing === c.id ? 'is-on' : ''}>
                    <input type="radio" name="wing" value={c.id} checked={wing === c.id} onChange={() => setWing(c.id)} />
                    <i style={{ background: c.hex }} aria-hidden="true" />
                    <span className="ee-sr">{c.label}</span>
                  </label>
                ))}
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
              <button className="ee-btn is-gold" disabled={busy}>
                <Send size={13} /> {busy ? 'Sending…' : gb.submitLabel}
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
      {flight && <FlyingWish {...flight} onDone={() => setFlight(null)} />}
    </section>
  );
}

function FlyingWish({ from, to, tone, onDone }: { from: DOMRect; to: { x: number; y: number }; tone: string; onDone: () => void }) {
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
      <Butterfly tone={tone as 'lavender'} flap />
    </div>
  );
}

// ── Act IV · RSVP ───────────────────────────────────────────────────────────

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

  const next = () => {
    if (step === 1) {
      const e = validate({ name: nm, attending: false, guests: 0, message: '' }, max);
      if (e.name) return setErrs({ name: e.name });
    }
    if (step === 2 && attending === null) return setErrs({ attending: 'Please choose one.' });
    if (step === 3) {
      const e = validate({ name: nm, attending: !!attending, guests: count, message: composed() }, max);
      if (e.guests || e.message) return setErrs({ guests: e.guests ?? '', message: e.message ? 'Your notes are a little long — please shorten them.' : '' });
    }
    setErrs({});
    setStep((s) => s + 1);
  };
  const back = () => {
    setErrs({});
    setStep((s) => Math.max(1, s - 1));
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
    <section id="ee-rsvp" className="ee-sec ee-rsvp" data-chapter={SECTION_LABELS.rsvp} data-tone="lavender">
      <Chapter kicker="Répondez s’il vous plaît" title={r.heading} sub={r.deadline ? `Kindly reply by ${r.deadline}` : undefined} />
      <div className="ee-page is-rsvp" data-reveal>
        <Frame>
          {!isLive() && <p className="ee-demo">{o.demoNote}</p>}
          {reply ? (
            <div className={`ee-rsvp-done ${fresh ? 'is-fresh' : ''}`} role="status">
              <Butterfly tone={reply.attending ? 'gold' : 'lavender'} flap className="ee-rsvp-bf" />
              <p className="ee-rsvp-msg">{(reply.attending ? r.thankYouAccept : r.thankYouDecline).replace('{name}', reply.name.split(' ')[0])}</p>
              {!fresh && <p className="ee-fine">{r.alreadyReplied}</p>}
              {reply.attending && (
                <p className="ee-fine">
                  {reply.guests} {reply.guests === 1 ? 'seat' : 'seats'} saved
                </p>
              )}
            </div>
          ) : (
            <>
              <ol className="ee-steps" aria-label="Steps">
                {['You', 'Attendance', 'Details', 'Confirm'].map((s, i) => (
                  <li key={s} className={step === i + 1 ? 'is-on' : step > i + 1 ? 'is-done' : ''} aria-current={step === i + 1 ? 'step' : undefined}>
                    <span>{ROMAN[i]}</span>
                    {s}
                  </li>
                ))}
              </ol>
              {step === 1 && (
                <div className="ee-step">
                  <label className="ee-field">
                    <span>Full name</span>
                    <input value={nm} onChange={(e) => setNm(e.target.value)} readOnly={!!guest.name} maxLength={80} autoComplete="name" aria-invalid={!!errs.name} aria-describedby={errs.name ? 'ee-r-n' : undefined} />
                    {errs.name && <em id="ee-r-n">{errs.name}</em>}
                  </label>
                  {o.askContact && (
                    <label className="ee-field">
                      <span>Email or mobile number</span>
                      <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={80} autoComplete="email" />
                    </label>
                  )}
                </div>
              )}
              {step === 2 && (
                <fieldset className="ee-step ee-attend">
                  <legend className="ee-sr">Will you attend?</legend>
                  {[true, false].map((a) => (
                    <label key={String(a)} className={attending === a ? 'is-on' : ''}>
                      <input type="radio" name="attend" checked={attending === a} onChange={() => setAttending(a)} />
                      <span className="ee-attend-mark" aria-hidden="true">
                        {a ? <Butterfly tone="gold" /> : <ButterflyOutline />}
                      </span>
                      <span className="ee-attend-word">{a ? r.acceptLabel : r.declineLabel}</span>
                    </label>
                  ))}
                  {errs.attending && <em className="ee-err">{errs.attending}</em>}
                </fieldset>
              )}
              {step === 3 && (
                <div className="ee-step">
                  {attending ? (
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
                            <span>Guest {i + 2} name</span>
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
                  ) : null}
                  <label className="ee-field">
                    <span>A personal message</span>
                    <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={300} placeholder="Optional" />
                    {errs.message && <em>{errs.message}</em>}
                  </label>
                </div>
              )}
              {step === 4 && (
                <div className="ee-step ee-summary">
                  <dl>
                    <div>
                      <dt>Name</dt>
                      <dd>{nm}</dd>
                    </div>
                    <div>
                      <dt>Reply</dt>
                      <dd>{attending ? `${r.acceptLabel} · ${count} ${count === 1 ? 'seat' : 'seats'}` : r.declineLabel}</dd>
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
                  <button className="ee-btn is-ink" onClick={send} disabled={busy}>
                    {busy ? 'Sending…' : r.submitLabel}
                  </button>
                )}
              </div>
            </>
          )}
        </Frame>
      </div>
    </section>
  );
}

// ── Act IV · finale: sunrise over the castle ────────────────────────────────

function Finale() {
  const f = D.finale;
  return (
    <section id="ee-finale" className="ee-sec ee-finale" data-chapter={SECTION_LABELS.finale} data-tone="gold">
      <Chapter kicker="The End · and a Beginning" title={f.title} />
      <div className="ee-fin-lines">
        {f.lines.filter(Boolean).map((l, i) => (
          <p key={i} data-reveal style={{ ['--k' as string]: i } as CSSProperties}>
            {l}
          </p>
        ))}
      </div>
      <p className="ee-script ee-fin-name" data-reveal>
        {name()}
      </p>
      <p className="ee-fin-sub" data-reveal>
        {f.subtitle} · {invitation.wedding.short}
      </p>
      <div className="ee-dawn">
        <span className="ee-sun" aria-hidden="true" />
        <div className="ee-dawn-flight" aria-hidden="true">
          {[3, 2, 1, 4, 8].map((n, i) => (
            <img key={n} className={`d${i}`} src={art(`butterfly-0${n}`)} alt="" loading="lazy" decoding="async" />
          ))}
        </div>
        <div className="ee-dawn-card" data-reveal>
          <p className="ee-fin-msg">{invitation.wording.closing}</p>
          <div className="ee-actions is-center">
            <button className="ee-btn is-gold" onClick={() => scrollToId('ee-rsvp')}>
              Confirm attendance
            </button>
            <button className="ee-btn" onClick={() => scrollToId('ee-wishes')}>
              Leave a wish
            </button>
            <button className="ee-btn" onClick={downloadIcs}>
              Save the date
            </button>
          </div>
        </div>
        <Scene className="ee-finale-scene" sunrise />
      </div>
      <button className="ee-link ee-fin-top" onClick={() => scrollToId('ee-hero')}>
        <ArrowUp size={13} /> Return to the beginning
      </button>
    </section>
  );
}

// ── navigation, companion, video manager ────────────────────────────────────

function Nav({ sections, current, progress, music, playing }: { sections: SectionId[]; current: SectionId; progress: number; music: { toggle: () => void; setLevel: (n: number) => void }; playing: boolean }) {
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
        <button className="ee-mono" onClick={() => go('hero')} aria-label="Back to the beginning">
          <span className="ee-mono-letter">{name()[0]}</span>
          <Butterfly tone="gold" className="ee-mono-bf" />
        </button>
        <span className="ee-nav-label" aria-live="polite">
          {labelFor(current)}
        </span>
        <div className="ee-nav-r">
          <button className="ee-navlink ee-hide-sm" onClick={() => setMenu(true)}>
            Chapters
          </button>
          <button className="ee-navlink is-rsvp ee-hide-sm" onClick={() => go('rsvp')}>
            RSVP
          </button>
          <div className="ee-music">
            <button className={`ee-musicbtn ${playing ? 'is-playing' : ''}`} onClick={music.toggle} aria-pressed={playing} aria-label={playing ? 'Pause music' : 'Play music'}>
              {playing ? <Pause size={14} /> : <Music2 size={14} />}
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
        <span className="ee-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      </nav>
      <nav className="ee-dock" aria-label="Quick links">
        <button onClick={() => go('hero')}>
          <Home size={15} strokeWidth={1.5} />
          <span>Begin</span>
        </button>
        <button onClick={() => setMenu(true)}>
          <BookOpen size={15} strokeWidth={1.5} />
          <span>Chapters</span>
        </button>
        <button onClick={() => go('rsvp')} className="is-rsvp">
          <Send size={15} strokeWidth={1.5} />
          <span>RSVP</span>
        </button>
      </nav>
      {menu && (
        <div className="ee-contents-wrap" onClick={() => setMenu(false)}>
          <div className="ee-contents" role="dialog" aria-modal="true" aria-label="Contents" onClick={(e) => e.stopPropagation()}>
            <button className="ee-dialog-x" onClick={() => setMenu(false)} aria-label="Close contents" autoFocus>
              <X size={18} />
            </button>
            <p className="ee-kicker">The story of</p>
            <p className="ee-script ee-contents-name">{name()}</p>
            <Flourish className="ee-contents-fl" />
            <ol>
              {sections.map((s, i) => (
                <li key={s}>
                  <button onClick={() => go(s)} className={s === current ? 'is-on' : ''}>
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

/**
 * The golden thread: one gilded ribbon that ties every chapter's crest
 * together, sweeping out to the page's edge between them. It draws itself
 * as the guest reads, and a painted butterfly rides its tip.
 */
function Thread({ scroller, main }: { scroller: React.RefObject<HTMLDivElement>; main: React.RefObject<HTMLElement> }) {
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const guide = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState({ d: '', w: 1, h: 1 });

  // trace the thread through every crest
  useEffect(() => {
    const host = main.current;
    if (!host) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const w = host.clientWidth;
      const h = host.scrollHeight;
      // layout offsets, not screen rects: reveal animations mustn't bend the thread
      const at = (el: HTMLElement) => {
        let x = el.offsetWidth / 2;
        let y = el.offsetHeight / 2;
        let n: HTMLElement | null = el;
        while (n && n !== host) {
          x += n.offsetLeft;
          y += n.offsetTop;
          n = n.offsetParent as HTMLElement | null;
        }
        return { x, y };
      };
      const knots = [...host.querySelectorAll<HTMLElement>('[data-knot]')]
        .filter((k) => k.offsetParent)
        .map((k) => ({ ...at(k), side: k.dataset.knot }))
        .filter((k, i, a) => i === 0 || k.y > a[i - 1].y + 40);
      if (knots.length < 2) return;
      const edge = w < 720 ? 11 : Math.max(36, w / 2 - Math.min(560, w * 0.42));
      let d = `M ${knots[0].x.toFixed(1)} ${knots[0].y.toFixed(1)}`;
      let right = false;
      for (let i = 1; i < knots.length; i++) {
        const a = knots[i - 1];
        const b = knots[i];
        right = a.side === 'r' ? true : a.side === 'l' ? false : !right;
        const sx = right ? w - edge : edge;
        const gap = b.y - a.y;
        const out = Math.min(170, gap * 0.28);
        const inn = Math.min(130, gap * 0.22);
        // slip out sideways from the crest, run down the margin, drop into the next crest from above
        d += ` C ${(a.x + (sx - a.x) * 0.6).toFixed(1)} ${a.y.toFixed(1)}, ${sx} ${(a.y + out * 0.2).toFixed(1)}, ${sx} ${(a.y + out).toFixed(1)}`;
        if (b.y - inn > a.y + out) d += ` L ${sx} ${(b.y - inn).toFixed(1)}`;
        d += ` C ${sx} ${(b.y - inn * 0.25).toFixed(1)}, ${b.x.toFixed(1)} ${(b.y - inn * 0.9).toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
      setGeo({ d, w, h });
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    const ro = new ResizeObserver(on);
    ro.observe(host);
    // fonts and paintings settle the layout a moment later
    const t = window.setTimeout(on, 1200);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [main]);

  // draw to the reader's eye line; the butterfly glides there
  useEffect(() => {
    const sc = scroller.current;
    const path = line.current;
    const bf = guide.current;
    if (!sc || !path || !bf || !geo.d) return;
    const len = path.getTotalLength();
    // sample the path once so "where is y?" is a quick lookup
    const step = 6;
    const ys: number[] = [];
    for (let l = 0; l <= len; l += step) ys.push(path.getPointAtLength(l).y);
    const lengthAt = (y: number) => {
      let lo = 0;
      let hi = ys.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (ys[mid] < y) lo = mid + 1;
        else hi = mid;
      }
      return Math.min(len, lo * step);
    };
    path.style.strokeDasharray = `${len} ${len}`;
    const still = reduced();
    let cur = lengthAt(sc.scrollTop + sc.clientHeight * 0.55);
    let raf = 0;
    const frame = () => {
      const goal = lengthAt(sc.scrollTop + sc.clientHeight * 0.55);
      cur += still ? goal - cur : (goal - cur) * 0.14;
      if (Math.abs(goal - cur) < 0.5) cur = goal;
      path.style.strokeDashoffset = `${len - cur}`;
      const p = path.getPointAtLength(cur);
      const q = path.getPointAtLength(Math.min(len, cur + 8));
      const heading = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
      const bank = Math.max(-38, Math.min(38, (90 - heading) * -0.5));
      bf.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${bank.toFixed(1)}deg)`;
      bf.classList.toggle('is-moving', Math.abs(goal - cur) > 2);
      raf = cur === goal ? 0 : requestAnimationFrame(frame);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    frame();
    sc.addEventListener('scroll', on, { passive: true });
    return () => {
      sc.removeEventListener('scroll', on);
      cancelAnimationFrame(raf);
    };
  }, [geo, scroller]);

  return (
    <div className="ee-thread" aria-hidden="true">
      <svg ref={svg} width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`}>
        <defs>
          <linearGradient id="ee-thread-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F4E4BD" />
            <stop offset=".5" stopColor="#D4B886" />
            <stop offset="1" stopColor="#F4E4BD" />
          </linearGradient>
        </defs>
        <path d={geo.d} className="ee-thread-ghost" />
        <path ref={line} d={geo.d} className="ee-thread-line" />
      </svg>
      <div ref={guide} className="ee-guide">
        <Butterfly tone="gold" flap />
      </div>
    </div>
  );
}

/** The sky behind the whole story: night that turns, page by page, toward dawn. */
const DRIFTERS = [
  { n: 5, cls: 'a' },
  { n: 2, cls: 'b' },
  { n: 7, cls: 'c' },
  { n: 4, cls: 'd' },
];

function Heaven({ scroller }: { scroller: React.RefObject<HTMLDivElement> }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sc = scroller.current;
    const el = ref.current;
    if (!sc || !el) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      el.style.setProperty('--prog', (sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight)).toFixed(4));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    sc.addEventListener('scroll', on, { passive: true });
    return () => {
      sc.removeEventListener('scroll', on);
      cancelAnimationFrame(raf);
    };
  }, [scroller]);
  return (
    <div ref={ref} className="ee-heaven" aria-hidden="true">
      <span className="ee-heaven-dusk" />
      <span className="ee-heaven-rose" />
      <span className="ee-heaven-stars">
        <span className="ee-stars" />
        <span className="ee-stars is-b" />
      </span>
      <span className="ee-heaven-dust" />
      <div className="ee-drift">
        {DRIFTERS.map((b) => (
          <img key={b.cls} className={b.cls} src={art(`butterfly-0${b.n}`)} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
    </div>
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
  useFonts('family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..500&family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400;1,500&family=Pinyon+Script&family=Jost:wght@400;500');
  const sections = useSections();
  const scroller = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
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
  const [progress, setProgress] = useState(0);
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
    setTimeout(() => setEntering(false), 2400);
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

  // which chapter is on screen, and how far through the story we are
  useEffect(() => {
    const sc = scroller.current;
    if (!sc || stage !== 'open') return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setCurrent((e.target.id.replace('ee-', '') as SectionId) || 'hero')),
      { root: sc, rootMargin: '-45% 0px -50% 0px' },
    );
    sc.querySelectorAll('.ee-sec').forEach((s) => io.observe(s));
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setProgress(sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight));
      });
    };
    sc.addEventListener('scroll', on, { passive: true });
    return () => {
      io.disconnect();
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
        return <Hero key={s} scroller={scroller} />;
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
    <div className={`ee-root is-${stage} ${entering ? 'is-entering' : ''}`} style={ART_VARS}>
      <Heaven scroller={scroller} />
      <div className="ee-scroll" ref={scroller}>
        <main ref={mainRef}>
          {stage === 'open' && <Thread scroller={scroller} main={mainRef} />}
          {sections.map(render)}
        </main>
        <footer className="ee-foot">
          <ButterflyOutline className="ee-foot-bf" />
          <p>
            {fullName()} · {invitation.wedding.short}
          </p>
        </footer>
      </div>
      {stage === 'open' && (
        <>
          <Nav sections={sections} current={current} progress={progress} music={{ toggle: toggleMusic, setLevel: music.setLevel }} playing={music.playing} />
        </>
      )}
      {stage === 'gate' && <Gate onOpen={openGate} onSkip={enter} />}
      {stage === 'loading' && <Loader onDone={loaded} />}
    </div>
  );
}
