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
import { ArrowUp, BookOpen, ChevronDown, ChevronLeft, CalendarPlus, Check, Copy, Home, MapPin, Music2, Navigation, Pause, Play, Send, X } from 'lucide-react';
import { downloadIcs, googleCalendarUrl, guest, invitation, mapsLink, two, useAmbientMusic, useCountdown, useFonts, useReveal } from '../../invitation/kit';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { isLive } from '../../invitation/lib/backend';
import { getDeviceReply, submitRsvp, validate, type StoredReply } from '../../invitation/lib/rsvp';
import { myEntries, signGuestbook, validateEntry } from '../../invitation/lib/guestbook';
import { Balloon, Butterfly, ButterflyOutline, Candle, CastleLine, Emph, Envelope, FAVICON, FIRST_ART, Flourish, Frame, GiftCard, Glass, Metamorphosis, Rose, Scene, Sky, TREE_TIPS, VenueMap, WishTree, Wreath, art } from './art';
import { chime, setSoundEnabled } from './sound';
import { SINGULAR, TRADITION_VIEWS, guestSlot, no, visiblePeople } from './traditions';
import { boardKey, boardOpen, boardSlug, nameKey, refreshBoard, useBoard } from './board';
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
      if (s === 'board') return Boolean(boardSlug());
      if (s === 'names') return Boolean(D.guestList?.show) && D.traditions.some((t) => t.visible && visiblePeople(t).length > 0);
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

function Chapter({ kicker, title, sub }: { kicker?: string; title: string; sub?: ReactNode }) {
  return (
    <header className="ee-chap" data-reveal>
      {kicker && <p className="ee-kicker">{kicker}</p>}
      <h2 className="ee-chap-title" data-perch>
        <Emph>{title}</Emph>
      </h2>
      <Flourish className="ee-chap-fl" />
      {sub && <p className="ee-chap-sub">{sub}</p>}
    </header>
  );
}

/** One screen of a multi-screen chapter: each snaps into place like a page. */
const Screen = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`ee-screen ${className}`}>{children}</div>;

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

/** Gold dust thrown out by the breaking seal: angle, distance, size, delay. */
const DUST = Array.from({ length: 28 }, (_, i) => ({
  a: (i * 137.5) % 360,
  d: 70 + ((i * 53) % 150),
  s: 3 + (i % 4) * 1.5,
  t: (i % 5) * 0.03,
}));

/** The butterflies that escape when the envelope opens. */
const ESCAPE: { tone: 'lavender' | 'blush' | 'gold' | 'blue' | 'pearl'; x: number; y: number; r: number; d: number; w: number }[] = [
  { tone: 'gold', x: -34, y: -62, r: -18, d: 0, w: 46 },
  { tone: 'lavender', x: 30, y: -70, r: 16, d: 0.12, w: 38 },
  { tone: 'blush', x: -44, y: -38, r: -30, d: 0.25, w: 30 },
  { tone: 'pearl', x: 42, y: -44, r: 26, d: 0.32, w: 34 },
  { tone: 'blue', x: 8, y: -84, r: 4, d: 0.45, w: 26 },
];

/**
 * The sealed envelope. Break the seal and gold dust bursts out, the flap
 * folds back, butterflies escape, and the invitation itself rises out of the
 * envelope and unfolds to fill the screen, to be read before going in.
 */
function Gate({ onBreak, onEnter }: { onBreak: () => void; onEnter: () => void }) {
  const [step, setStep] = useState<'closed' | 'breaking' | 'revealed' | 'leaving'>('closed');
  const roles = useMemo(guestRoles, []);
  const timers = useRef<number[]>([]);
  const enterBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (step === 'revealed') timers.current.push(window.setTimeout(() => enterBtn.current?.focus({ preventScroll: true }), 900));
  }, [step]);
  const w = invitation.wedding;
  const v = invitation.details.ceremony;

  const breakSeal = () => {
    if (step !== 'closed') return;
    onBreak();
    chime('open');
    if (reduced()) return setStep('revealed');
    setStep('breaking');
    timers.current.push(window.setTimeout(() => setStep('revealed'), 2700));
  };
  const enter = () => {
    if (step === 'leaving') return;
    if (reduced()) return onEnter();
    setStep('leaving');
    timers.current.push(window.setTimeout(onEnter, 850));
  };

  return (
    <div className={`ee-gate is-${step}`}>
      <Sky moon />
      <Scene className="ee-gate-scene" />
      <span className="ee-gate-glow" aria-hidden="true" />

      <div className="ee-gate-stage" aria-hidden={step === 'revealed'}>
        <header className="ee-gate-top">
          <p className="ee-kicker">By royal invitation</p>
          {guest.name ? (
            <p className="ee-gate-for">
              <span>Prepared for</span>
              <b>{guest.name}</b>
            </p>
          ) : (
            <p className="ee-gate-for">
              <span>The Enchanted Eighteenth</span>
            </p>
          )}
        </header>

        <div className="ee-roy">
          <div className="ee-roy-float">
            <div className="ee-roy-back" />
            <div className="ee-roy-card" aria-hidden="true">
              <span className="ee-roy-card-rule" />
              <p className="ee-kicker">You are invited</p>
              <p className="ee-script">{name()}</p>
              <p className="ee-roy-card-date">{w.short}</p>
            </div>
            <div className="ee-roy-pocket">
              <p className="ee-roy-name">
                <span className="ee-script">{name()}</span>
                <small>is turning eighteen</small>
              </p>
            </div>
            <div className="ee-roy-flap">
              <span className="ee-roy-flap-in" />
            </div>
            <div className="ee-roy-escape" aria-hidden="true">
              {ESCAPE.map((b, i) => (
                <span
                  key={i}
                  style={{ ['--x' as string]: `${b.x}vw`, ['--y' as string]: `${b.y}vh`, ['--r' as string]: `${b.r}deg`, ['--d' as string]: `${b.d}s`, width: b.w } as CSSProperties}
                >
                  <Butterfly tone={b.tone} flap />
                </span>
              ))}
            </div>
            <button className="ee-roy-seal" onClick={breakSeal} disabled={step !== 'closed'} aria-label={`${D.envelope.cta} and open the invitation`}>
              <span className="ee-roy-ring" aria-hidden="true" />
              <img className="is-whole" src={art('wax-seal')} alt="" draggable={false} />
              <img className="is-left" src={art('wax-seal-broken')} alt="" draggable={false} />
              <img className="is-right" src={art('wax-seal-broken')} alt="" draggable={false} />
              <span className="ee-roy-dust" aria-hidden="true">
                {DUST.map((p, i) => (
                  <i
                    key={i}
                    style={{ ['--a' as string]: `${p.a}deg`, ['--d' as string]: `${p.d}px`, ['--s' as string]: `${p.s}px`, ['--t' as string]: `${p.t}s` } as CSSProperties}
                  />
                ))}
              </span>
            </button>
          </div>
          <span className="ee-roy-shadow" aria-hidden="true" />
        </div>

        <div className="ee-gate-foot">
          <p className="ee-gate-line">{D.envelope.line}</p>
          <button className="ee-btn is-gold ee-gate-cta" onClick={breakSeal} disabled={step !== 'closed'}>
            {D.envelope.cta}
          </button>
          <p className="ee-gate-hint">or press the wax seal</p>
        </div>
      </div>

      {/* the invitation, unfolded */}
      <div className="ee-reveal" role="dialog" aria-modal="true" aria-hidden={step !== 'revealed' && step !== 'leaving'} aria-labelledby="ee-reveal-name">
        <article className="ee-reveal-card">
          <img className="ee-reveal-flora is-tl" src={art('floral-corner')} alt="" draggable={false} />
          <img className="ee-reveal-flora is-br" src={art('floral-corner')} alt="" draggable={false} />
          <span className="ee-reveal-rule" aria-hidden="true" />
          <Butterfly tone="gold" className="ee-reveal-crest" />
          <p className="ee-reveal-together">{invitation.wording.together}</p>
          <h1 id="ee-reveal-name" className="ee-reveal-name">
            <span className="ee-script">{name()}</span>
            {fullName() !== name() && <small>{fullName()}</small>}
          </h1>
          <p className="ee-reveal-invite">{invitation.wording.invite}</p>
          <div className="ee-reveal-date" aria-label={`${w.weekday}, ${w.month} ${w.day}, ${w.year}`}>
            <span>{w.weekday}</span>
            <b>{w.day}</b>
            <span>
              {w.month} {w.year}
            </span>
          </div>
          <p className="ee-reveal-time">{w.timeWords}</p>
          <p className="ee-reveal-venue">{v.name}</p>
          {v.address[0] && <p className="ee-reveal-addr">{v.address.join(', ')}</p>}
          {(guest.name || roles.length > 0) && (
            <p className="ee-reveal-you">
              {guest.name && <span>Reserved for {guest.name}</span>}
              {roles.length > 0 && <b>{roles.join(' · ')}</b>}
            </p>
          )}
          <button ref={enterBtn} className="ee-btn is-gold ee-reveal-go" onClick={enter} tabIndex={step === 'revealed' ? 0 : -1}>
            Enter her fairytale
          </button>
        </article>
      </div>

      {step === 'closed' && (
        <button className="ee-skip" onClick={onEnter}>
          {D.envelope.skip}
        </button>
      )}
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
          {/* no reply button here: guests read the story first, the RSVP waits at the end */}
          <button className="ee-hero-down" onClick={() => scrollToId(document.querySelector('.ee-sec + .ee-sec')?.id ?? 'ee-rsvp')}>
            <span>{D.hero.scrollHint}</span>
            <ChevronDown size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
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
  return (
    <section id="ee-intro" className="ee-sec ee-intro is-multi" data-chapter={SECTION_LABELS.intro} data-tone="blush">
      <Screen>
      <article className="ee-page" data-reveal>
        <Frame>
          <div className="ee-emblem">
            <Wreath />
            <span className="ee-emblem-num">XVIII</span>
          </div>
          <Chapter kicker="Act II · Her Story" title={D.introTitle} />
          <p className="ee-intro-name">{fullName()}</p>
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
          <p className="ee-page-no" aria-hidden="true">
            — i —
          </p>
        </Frame>
      </article>
      </Screen>
      <Screen>
      <article className="ee-page is-second" data-reveal>
        <Frame>
          {c.interests.filter(Boolean).length > 0 && (
            <div className="ee-intro-block">
              <p className="ee-kicker">She loves</p>
              <ul className="ee-loves">
                {c.interests.filter(Boolean).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {c.dreams && (
            <div className="ee-intro-block">
              <p className="ee-kicker">She dreams</p>
              <p className="ee-intro-dream">{c.dreams}</p>
            </div>
          )}
          {c.quote && (
            <blockquote className="ee-quote">
              <p>{c.quote}</p>
              {c.quoteBy && <cite>{c.quoteBy}</cite>}
            </blockquote>
          )}
          {c.message && <p className="ee-intro-msg">{c.message}</p>}
          <p className="ee-signature" aria-label={`Signed, ${c.signature || name()}`}>
            {c.signature || name()}
          </p>
          <p className="ee-page-no" aria-hidden="true">
            — ii —
          </p>
        </Frame>
      </article>
      </Screen>
    </section>
  );
}

function Interlude() {
  return (
    <section id="ee-interlude" className="ee-sec ee-interlude" data-chapter={SECTION_LABELS.interlude} data-tone="pearl">
      <Sky />
      <Butterfly tone="pearl" flap className="ee-inter-bf" />
      <p className="ee-inter-line" data-reveal data-perch>
        {D.interlude.line}
      </p>
    </section>
  );
}

// ── Act II · the metamorphosis ──────────────────────────────────────────────

function Timeline({ scroller }: { scroller: React.RefObject<HTMLDivElement> }) {
  const tl = D.timeline;
  const box = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const flyer = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<{ d: string; w: number; h: number }>({ d: '', w: 1, h: 1 });

  // a flowing flight path down through every medallion
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      // offsets, not client rects, so the reveal transforms don't bend the path
      const at = (d: HTMLElement) => {
        let x = d.offsetWidth / 2;
        let y = d.offsetHeight / 2;
        for (let n: HTMLElement | null = d; n && n !== el; n = n.offsetParent as HTMLElement | null) {
          x += n.offsetLeft;
          y += n.offsetTop;
        }
        return [x, y] as const;
      };
      const r = { width: el.offsetWidth, height: el.offsetHeight };
      const pts = [...el.querySelectorAll<HTMLElement>('.ee-ms-dot')].map(at);
      if (pts.length < 2) return;
      let d = `M ${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1];
        const [x1, y1] = pts[i];
        const k = (y1 - y0) * 0.42;
        const sway = (i % 2 ? 1 : -1) * Math.min(34, r.width * 0.06);
        d += ` C ${x0 + sway} ${y0 + k}, ${x1 + sway} ${y1 - k}, ${x1} ${y1}`;
      }
      setGeo({ d, w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the line draws itself and a butterfly rides it as the guest reads down
  useEffect(() => {
    const sc = scroller.current;
    const el = box.current;
    const path = pathRef.current;
    if (!sc || !el || !path || !geo.d) return;
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    const items = [...el.querySelectorAll<HTMLElement>('.ee-ms')];
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const eye = window.innerHeight * 0.55;
      const p = Math.max(0, Math.min(1, (eye - r.top) / Math.max(1, r.height)));
      items.forEach((m) => m.classList.toggle('is-reached', m.getBoundingClientRect().top < eye));
      const target = Math.max(0.001, len * p);
      path.style.strokeDashoffset = `${len - target}`;
      const pt = path.getPointAtLength(target);
      const ahead = path.getPointAtLength(Math.min(len, target + 4));
      const ang = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI - 90;
      if (flyer.current) flyer.current.style.transform = `translate(${pt.x}px, ${pt.y}px) rotate(${ang * 0.35}deg)`;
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
  }, [geo, scroller]);

  const n = tl.milestones.length;
  return (
    <section id="ee-timeline" className="ee-sec ee-timeline" data-chapter={SECTION_LABELS.timeline} data-tone="lavender">
      <Sky />
      <Chapter kicker="Her Metamorphosis" title={tl.title} sub={tl.subtitle} />
      <div className="ee-tl" ref={box}>
        <svg className="ee-tl-path" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`} aria-hidden="true">
          <path d={geo.d} className="ee-tl-ghost" />
          <path ref={pathRef} d={geo.d} className="ee-tl-line" />
        </svg>
        <div className="ee-tl-flyer" ref={flyer} aria-hidden="true">
          <Butterfly tone="gold" flap />
        </div>
        <ol className="ee-ms-list">
          {tl.milestones.map((m, i) => (
            <li key={i} className={`ee-ms ${i % 2 ? 'is-b' : 'is-a'}`} data-reveal>
              <div className="ee-ms-medal" aria-hidden="true">
                <Metamorphosis i={i} count={n} />
                <span className="ee-ms-dot" />
              </div>
              <div className="ee-ms-text">
                <p className="ee-ms-age">{m.age}</p>
                <h3 className="ee-ms-title">{m.title}</h3>
                <p className="ee-ms-body">{m.text}</p>
                {m.quote && <p className="ee-ms-quote">“{m.quote}”</p>}
                {m.family && <p className="ee-ms-family">{m.family}</p>}
              </div>
            </li>
          ))}
          <li className="ee-ms is-finale" data-reveal>
            <div className="ee-ms-medal is-open" aria-hidden="true">
              <Butterfly tone="gold" flap className="ee-tl-big" />
              <span className="ee-ms-dot" />
            </div>
            <div className="ee-ms-text">
              <p className="ee-tl-fly">{tl.finale}</p>
            </div>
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
    <section id="ee-event" className="ee-sec ee-event is-multi" data-chapter={SECTION_LABELS.event} data-tone="blue">
      <Sky />
      <Screen>
      <p className="ee-kicker ee-card-kicker" data-reveal>
        Act III · The Night
      </p>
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
      </Screen>
      <Screen className="is-count">
      <Chapter kicker="Until the night" title={D.event.title} />
      <div className="ee-count" data-reveal>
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
      </Screen>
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
  const [act, setAct] = useState<Tradition['id']>(list[0]?.id ?? 'roses');
  const cur = list.find((t) => t.id === act) ?? list[0];
  return (
    <section id="ee-treasures" className="ee-sec ee-treasures" data-chapter={SECTION_LABELS.treasures} data-tone="gold">
      <Sky />
      <Chapter kicker="The Enchanted Entourage" title={D.treasures.title} sub={D.treasures.text} />
      <div className="ee-cabinet" role="list">
        {list.map((t, i) => (
          <div key={t.id} role="listitem" className={`ee-niche is-${t.id} ${cur?.id === t.id ? 'is-on' : ''}`} style={{ ['--k' as string]: i, ['--acc' as string]: t.accent } as CSSProperties} data-reveal>
            <button
              className="ee-niche-btn"
              onClick={() => (cur?.id === t.id ? scrollToId(`ee-${t.id}`) : setAct(t.id))}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setAct(t.id)}
              aria-pressed={cur?.id === t.id}
              aria-controls="ee-niche-panel"
            >
              <span className="ee-niche-arch">
                <span className="ee-niche-art">{TREASURE_ART[t.id]}</span>
              </span>
              <span className="ee-niche-no">{ROMAN[i] ?? i + 1}</span>
              <span className="ee-niche-name">{t.title}</span>
            </button>
          </div>
        ))}
      </div>
      {cur && (
        <div id="ee-niche-panel" className="ee-niche-panel" aria-live="polite">
          <div key={cur.id} className="ee-niche-info">
            <p className="ee-kicker">
              {cur.chapter} · {cur.name}
            </p>
            <p className="ee-niche-sub">{cur.subtitle}</p>
            <button className="ee-btn is-gold" onClick={() => scrollToId(`ee-${cur.id}`)}>
              Open this chapter
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

// ── Act III · the program ───────────────────────────────────────────────────

/** Splits the evening into pages that each fit one screen. */
function pagesOf<T>(items: T[], first: number, rest: number): T[][] {
  const out: T[][] = [items.slice(0, first)];
  for (let i = first; i < items.length; i += rest) out.push(items.slice(i, i + rest));
  return out.filter((p) => p.length);
}

function Program() {
  const items = D.program.items.filter((x) => !x.hidden && x.title.trim());
  const pages = pagesOf(items, 7, 9);
  let k = 0;
  return (
    <section id="ee-program" className={`ee-sec ee-program ${pages.length > 1 ? 'is-multi' : ''}`} data-chapter={SECTION_LABELS.program} data-tone="blue">
      <Sky />
      {pages.map((page, pi) => {
        const list = (
          <ol className="ee-prog" start={k + 1}>
            {page.map((x) => {
              const i = k++;
              return (
                <li key={i} data-reveal style={{ ['--k' as string]: i % 7 } as CSSProperties}>
                  <span className="ee-prog-time">{x.time}</span>
                  <span className="ee-prog-star" aria-hidden="true" />
                  <span className="ee-prog-what">
                    {x.title}
                    {x.note && <small>{x.note}</small>}
                  </span>
                </li>
              );
            })}
          </ol>
        );
        const body = (
          <>
            {pi === 0 ? (
              <Chapter kicker="The Order of the Evening" title={D.program.title} sub={D.program.subtitle} />
            ) : (
              <p className="ee-kicker ee-prog-more" data-reveal>
                The evening continues
              </p>
            )}
            {list}
          </>
        );
        return pages.length > 1 ? <Screen key={pi}>{body}</Screen> : <div key={pi} className="ee-prog-page">{body}</div>;
      })}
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
      <Sky />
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
  const w = invitation.wedding;
  const x = D.venue;
  const [more, setMore] = useState(false);
  const [map, setMap] = useState(false);
  const [copied, setCopied] = useState(false);
  const address = [v.name, ...v.address].filter(Boolean).join(', ');
  const region = v.address.filter(Boolean).join(' · ');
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
  const hall = x.hall && x.hall !== v.name ? x.hall : '';
  return (
    <section id="ee-venue" className="ee-sec ee-venue" data-chapter={SECTION_LABELS.venue} data-tone="lavender">
      <Sky />
      <Chapter kicker="The Celebration" title={invitation.details.heading || 'Where the Magic Happens'} sub="Follow the golden road to the ball" />
      <div className="ee-vcard" data-reveal>
        <img className="ee-vcard-flora" src={art('floral-corner')} alt="" draggable={false} />
        <span className="ee-vcard-rule" aria-hidden="true" />
        <VenueMap place={v.name} region={region} still={reduced()} />
      </div>
      <div className="ee-vinfo" data-reveal>
        {hall && <p className="ee-kicker">{hall}</p>}
        <h3 className="ee-vinfo-name">{v.name}</h3>
        {region && <p className="ee-vinfo-addr">{v.address.join(', ')}</p>}
        <p className="ee-vinfo-when">
          <span>{w.weekday}</span>
          <i aria-hidden="true" />
          <span>
            {w.month} {w.day}, {w.year}
          </span>
          <i aria-hidden="true" />
          <span>{clock()}</span>
        </p>
        <div className="ee-actions is-center">
          <a className="ee-btn is-gold" href={mapsLink(v)} target="_blank" rel="noreferrer">
            <MapPin size={14} /> Open in Maps
          </a>
          <a className="ee-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">
            <Navigation size={14} /> Directions
          </a>
          <button className="ee-btn" onClick={copy}>
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy address'}
          </button>
        </div>
        <div className="ee-vinfo-links">
          {(extras.length > 0 || x.website) && (
            <button className="ee-link" onClick={() => setMore((m) => !m)} aria-expanded={more}>
              {more ? 'Fewer details' : 'Venue details'}
            </button>
          )}
          {x.map && !map && (
            <button className="ee-link" onClick={() => setMap(true)}>
              Show the real map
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
      </div>
    </section>
  );
}

// ── the family page: a sky of guests, and the letters they sent ────────────

type Person = { key: string; name: string; status: 'yes' | 'no' | 'wait'; seats: number; note?: string | null; at?: string };
type Letter = { name: string; text: string; at?: string; kind: 'wish' | 'reply'; shareable?: boolean };
type FbTab = 'all' | 'yes' | 'no' | 'wait' | 'letters';

const when = (iso?: string) => {
  const d = iso ? new Date(iso) : null;
  return d && !isNaN(+d) ? d.toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
};
const STATUS_WORD = { yes: 'Coming', no: 'Can’t come', wait: 'Waiting' } as const;

function GuestBoard() {
  const { board, failed, updated } = useBoard();
  const [tab, setTab] = useState<FbTab>('all');
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<string | null>(null);

  const people = useMemo<Person[]>(() => {
    if (!board) return [];
    const byKey = new Map<string, Person>();
    // everyone on her lists starts out waiting…
    D.traditions
      .filter((t) => t.visible)
      .forEach((t) =>
        visiblePeople(t).forEach((p) => {
          const k = nameKey(p.name);
          if (p.pending || !k || byKey.has(k)) return;
          byKey.set(k, { key: k, name: p.name, status: 'wait', seats: 0 });
        }),
      );
    // …and moves to coming / can't come when their reply arrives (the newest reply wins)
    const seen = new Set<string>();
    [...board.rsvps]
      .sort((a, b) => (b.at || '').localeCompare(a.at || ''))
      .forEach((r) => {
        const k = nameKey(r.name);
        if (!k || seen.has(k)) return;
        seen.add(k);
        byKey.set(k, { key: k, name: byKey.get(k)?.name ?? r.name, status: r.attending ? 'yes' : 'no', seats: r.attending ? Math.max(1, r.guests || 1) : 0, note: r.message, at: r.at });
      });
    return [...byKey.values()];
  }, [board]);

  const letters = useMemo<Letter[]>(() => {
    if (!board) return [];
    const out: Letter[] = [
      ...board.wishes.map((w) => ({ name: w.name, text: w.message, at: w.at, kind: 'wish' as const, shareable: w.shareable })),
      ...board.rsvps.filter((r) => r.message?.trim()).map((r) => ({ name: r.name, text: r.message!.trim(), at: r.at, kind: 'reply' as const })),
    ];
    return out.sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  }, [board]);

  if (!board) {
    return (
      <section id="ee-board" className="ee-sec ee-board ee-fb" data-chapter={SECTION_LABELS.board} data-tone="lavender">
        <Sky />
        <div className="ee-fb-wrap">
          <Chapter kicker="Private · for the family" title="Her Guest Book" />
          <p className="ee-fb-wait" data-reveal>
            {!boardKey() && !boardOpen()
              ? 'This page is private. Please open it with the full link you were given.'
              : failed
                ? 'The replies couldn’t load. Please check the link, or try again in a moment.'
                : 'Gathering the replies…'}
          </p>
        </div>
      </section>
    );
  }

  const yes = people.filter((p) => p.status === 'yes');
  const no = people.filter((p) => p.status === 'no');
  const wait = people.filter((p) => p.status === 'wait').sort((a, b) => a.name.localeCompare(b.name));
  const seats = yes.reduce((n, p) => n + p.seats, 0);
  const replied = yes.length + no.length;
  const pct = people.length ? Math.round((replied / people.length) * 100) : 0;
  const replies = [...yes, ...no].sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  const sky = [...yes, ...no, ...wait];
  const picked = people.find((p) => p.key === pick);

  const needle = nameKey(q);
  const rows = (tab === 'yes' ? yes : tab === 'no' ? no : tab === 'wait' ? wait : [...replies, ...wait])
    .slice()
    .sort((a, b) => (tab === 'yes' || tab === 'no' ? (b.at || '').localeCompare(a.at || '') : 0))
    .filter((p) => !needle || nameKey(p.name).includes(needle));
  const tabs: [FbTab, string, number][] = [
    ['all', 'Everyone', people.length],
    ['yes', 'Coming', yes.length],
    ['no', 'Can’t come', no.length],
    ['wait', 'Waiting', wait.length],
    ['letters', 'Letters', letters.length],
  ];

  return (
    <section id="ee-board" className="ee-sec ee-board ee-fb" data-chapter={SECTION_LABELS.board} data-tone="lavender">
      <Sky />
      <div className="ee-fb-wrap">
        <Chapter kicker="Private · for the family" title="Her Guest Book" sub="Updated as replies arrive. Please don’t share this link." />

        <div className="ee-fb-sky" data-reveal>
          <div className="ee-fb-nums">
            <div>
              <b>{yes.length}</b>
              <span>coming</span>
            </div>
            <div>
              <b>{seats}</b>
              <span>seats</span>
            </div>
            <div>
              <b>{no.length}</b>
              <span>can’t come</span>
            </div>
            <div>
              <b>{wait.length}</b>
              <span>waiting</span>
            </div>
          </div>
          <div className="ee-fb-meter" aria-hidden="true">
            <i style={{ width: `${pct}%` }} />
          </div>
          <p className="ee-fb-metertxt">
            {replied} of {people.length} have replied
          </p>
          <div className="ee-fb-stars" role="group" aria-label="Every guest, as a star">
            {sky.map((p, i) => (
              <button
                key={p.key}
                className={`ee-star is-${p.status} ${pick === p.key ? 'is-pick' : ''}`}
                style={{ ['--d' as string]: i % 11 } as CSSProperties}
                onClick={() => setPick(pick === p.key ? null : p.key)}
                onMouseEnter={() => setPick(p.key)}
                aria-label={`${p.name}: ${STATUS_WORD[p.status].toLowerCase()}`}
              >
                <i />
              </button>
            ))}
          </div>
          <p className="ee-fb-cap" aria-live="polite">
            {picked ? (
              <>
                {picked.name}
                <small className={`is-${picked.status}`}>
                  {STATUS_WORD[picked.status]}
                  {picked.status === 'yes' && picked.seats > 1 ? ` · ${picked.seats} seats` : ''}
                </small>
              </>
            ) : (
              <small className="ee-fb-hint">Gold is coming · rose can’t come · faint is waiting. Touch a star.</small>
            )}
          </p>
        </div>

        <div className="ee-fb-tabs" role="tablist" aria-label="Show">
          {tabs.map(([id, label, n]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={`ee-fb-tab ${tab === id ? 'is-on' : ''}`} onClick={() => setTab(id)}>
              {label}
              <b>{n}</b>
            </button>
          ))}
        </div>

        {tab !== 'letters' && (
          <>
            <input className="ee-fb-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a name…" aria-label="Find a guest by name" />
            {rows.length ? (
              <ul className="ee-fb-list">
                {rows.map((p) => (
                  <li key={p.key} className={`is-${p.status}`}>
                    <i className="ee-fb-dot" aria-hidden="true" />
                    <span className="ee-fb-name">
                      {p.name}
                      {p.status === 'yes' && p.seats > 1 && <em> +{p.seats - 1}</em>}
                    </span>
                    <span className="ee-fb-chip">{STATUS_WORD[p.status]}</span>
                    {p.note?.trim() && <q className="ee-fb-note">{p.note.trim()}</q>}
                    {p.at && <time>{when(p.at)}</time>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ee-fb-empty">{q ? 'No one with that name.' : 'No one here yet.'}</p>
            )}
          </>
        )}

        {tab === 'letters' &&
          (letters.length ? (
            <ul className="ee-fb-letters">
              {letters.map((l, i) => (
                <li key={`${l.kind}-${l.at}-${i}`} className={`ee-letter ${i % 2 ? 'is-b' : ''}`}>
                  <span className="ee-letter-seal" aria-hidden="true" />
                  <p className="ee-letter-kind">{l.kind === 'wish' ? 'A wish for her' : 'Sent with their reply'}</p>
                  <p className="ee-letter-text">{l.text}</p>
                  <p className="ee-letter-from">— {l.name}</p>
                  <p className="ee-letter-meta">
                    {when(l.at)}
                    {l.kind === 'wish' && l.shareable ? ' · may be shared' : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ee-fb-empty">No letters yet. Wishes and notes from guests will appear here.</p>
          ))}

        <p className="ee-fb-foot">
          {updated ? `Updated ${new Date(updated).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}` : ''}
          <button onClick={() => refreshBoard()}>Refresh</button>
        </p>
      </div>
    </section>
  );
}

/** Every name from her traditions on one sheet of paper: no art, just the guests. */
function GuestNames() {
  const gl = D.guestList;
  const groups = D.traditions.filter((t) => t.visible).map((t) => ({ t, people: visiblePeople(t) })).filter((g) => g.people.length > 0);
  return (
    <section id="ee-names" className="ee-sec ee-names" data-chapter={SECTION_LABELS.names} data-tone="blush">
      <Sky />
      <div className="ee-dance ee-names-paper" data-reveal>
        <span className="ee-dance-rule" aria-hidden="true" />
        <header className="ee-dance-head">
          <p className="ee-dance-kicker">{gl.kicker}</p>
          <p className="ee-dance-her">{name()}</p>
          {gl.note && <p className="ee-dance-sub">{gl.note}</p>}
        </header>
        {groups.map(({ t, people }) => (
          <div key={t.id} className="ee-names-group">
            <h3 className="ee-names-title">{t.title}</h3>
            <ol className="ee-names-list">
              {people.map((p, i) => (
                <li key={p.id} className={p.pending ? 'is-pending' : ''}>
                  <span className="ee-names-no">{no(i)}</span>
                  {p.name}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Act IV · dress code ─────────────────────────────────────────────────────

function Dress() {
  const dc = invitation.dressCode;
  const x = D.dress;
  const groups = [dc.ladies, dc.gentlemen, ...x.groups].filter((g) => g.text);
  const reminders = x.reminders.filter(Boolean);
  return (
    <section id="ee-dress" className="ee-sec ee-dress is-multi" data-chapter={SECTION_LABELS.dress} data-tone="blush">
      <Sky />
      <Screen className="is-attire">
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
        {/* the guests' colours, and the debutante's own, together on one card */}
        {(dc.palette.length > 0 || x.reserved.length > 0) && (
          <div className="ee-attire" data-reveal>
            {dc.palette.length > 0 && (
              <div className="ee-attire-guests">
                <p className="ee-kicker">{dc.paletteLabel || 'The colours'}</p>
                <div className="ee-ribbons">
                  {dc.palette.map((s, i) => (
                    <figure key={s.name} className="ee-ribbon" style={{ ['--c' as string]: s.hex, ['--k' as string]: i } as CSSProperties}>
                      <span className="ee-ribbon-silk" aria-hidden="true" />
                      <figcaption>{s.name}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}
            {dc.palette.length > 0 && x.reserved.length > 0 && (
              <div className="ee-attire-sep" aria-hidden="true">
                <i />
                <Butterfly tone="gold" className="ee-attire-bf" />
                <i />
              </div>
            )}
            {x.reserved.length > 0 && (
              <div className="ee-attire-reserved">
                <p className="ee-kicker">{x.reservedNote}</p>
                <div className="ee-gems">
                  {x.reserved.map((s, i) => (
                    <figure key={s.name} className="ee-gem" style={{ ['--c' as string]: s.hex, ['--k' as string]: i } as CSSProperties}>
                      <span className="ee-gem-stone" aria-hidden="true" />
                      <figcaption>{s.name}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {dc.avoid.length > 0 && (
          <div className="ee-dress-notes" data-reveal>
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
          </div>
        )}
        {dc.note && (
          <p className="ee-dress-note" data-reveal>
            {dc.note}
          </p>
        )}
        {reminders.length > 0 && (
          <div className="ee-reminders" data-reveal>
            <p className="ee-kicker">A few gentle reminders</p>
            <ul>
              {reminders.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </Screen>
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
    tree.current.closest('.ee-screen')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    <section id="ee-wishes" className="ee-sec ee-wishes is-multi" data-chapter={SECTION_LABELS.wishes} data-tone="blue">
      <Sky />
      <Screen className="is-tree">
      <Chapter kicker="The Wish Tree" title={gb.heading} sub={gb.sub} />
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
      </Screen>
      <Screen className="is-form">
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
      </Screen>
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
      <Sky />
      <div className="ee-page is-rsvp" data-reveal>
        <Frame>
          <Chapter kicker="Répondez s’il vous plaît" title={r.heading} sub={r.deadline ? `Kindly reply by ${r.deadline}` : undefined} />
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

function Finale({ scroller }: { scroller: React.RefObject<HTMLDivElement> }) {
  const f = D.finale;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    const sc = scroller.current;
    if (!el || !sc) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight - r.top) / (r.height + window.innerHeight * 0.1)));
      el.style.setProperty('--dawn', p.toFixed(3));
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
    <section id="ee-finale" ref={ref} className="ee-sec ee-finale is-multi" data-chapter={SECTION_LABELS.finale} data-tone="gold">
      <Sky />
      <span className="ee-sun" aria-hidden="true" />
      <Scene className="ee-finale-scene" sunrise />
      <Screen className="is-dusk">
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
      </Screen>
      <Screen className="is-dawn">
        <Butterfly tone="gold" flap className="ee-fin-bf" />
        <p className="ee-fin-msg" data-reveal>
          {invitation.wording.closing}
        </p>
        <div className="ee-actions is-center" data-reveal>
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
        <button className="ee-link ee-fin-top" onClick={() => scrollToId('ee-hero')}>
          <ArrowUp size={13} /> Return to the beginning
        </button>
      </Screen>
    </section>
  );
}

// ── navigation, companion, video manager ────────────────────────────────────

function Nav({ sections, current, music, playing }: { sections: SectionId[]; current: SectionId; music: { toggle: () => void; setLevel: (n: number) => void }; playing: boolean }) {
  const [menu, setMenu] = useState(false);
  const [vol, setVol] = useState(100);
  const hasTrove = sections.includes('treasures');
  const inTradition = hasTrove && traditionsById().has(current as Tradition['id']);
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
        <button className="ee-mono" onClick={() => go(sections[0] ?? 'hero')} aria-label="Back to the beginning">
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
          {sections.includes('rsvp') && (
            <button className="ee-navlink is-rsvp ee-hide-sm" onClick={() => go('rsvp')}>
              RSVP
            </button>
          )}
          {!boardSlug() && (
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
          )}
        </div>
        <span className="ee-progress" aria-hidden="true" />
      </nav>
      {inTradition && (
        <button className="ee-back-trove" onClick={() => go('treasures')}>
          ‹ All treasures
        </button>
      )}
      <nav className="ee-dock" aria-label="Quick links">
        {inTradition ? (
          <button onClick={() => go('treasures')}>
            <ChevronLeft size={15} strokeWidth={1.5} />
            <span>Treasures</span>
          </button>
        ) : (
          <button onClick={() => go(sections[0] ?? 'hero')}>
            <Home size={15} strokeWidth={1.5} />
            <span>Begin</span>
          </button>
        )}
        <button onClick={() => setMenu(true)}>
          <BookOpen size={15} strokeWidth={1.5} />
          <span>Chapters</span>
        </button>
        {sections.includes('rsvp') && (
          <button onClick={() => go('rsvp')} className="is-rsvp">
            <Send size={15} strokeWidth={1.5} />
            <span>RSVP</span>
          </button>
        )}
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

/** The luminous companion: perches beside the current chapter's heading. */
function Companion({ scroller, current }: { scroller: React.RefObject<HTMLDivElement>; current: SectionId }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tone, setTone] = useState<'lavender' | 'blush' | 'gold' | 'blue' | 'pearl'>('gold');
  useEffect(() => {
    const sc = scroller.current;
    const el = ref.current;
    if (!sc || !el) return;
    const sec = document.getElementById(`ee-${current}`);
    const perch = current === 'hero' ? null : sec?.querySelector<HTMLElement>('[data-perch]');
    setTone(((sec?.dataset.tone as 'gold') || 'gold') as 'gold');
    let raf = 0;
    const place = () => {
      raf = 0;
      if (!perch) return el.classList.remove('is-on');
      // perch on the end of the heading's last line of text
      const range = document.createRange();
      range.selectNodeContents(perch);
      const rects = range.getClientRects();
      const r = rects[rects.length - 1] ?? perch.getBoundingClientRect();
      const vh = window.innerHeight;
      const vis = r.bottom > 70 && r.top < vh - 90;
      el.classList.toggle('is-on', vis);
      if (!vis) return;
      const x = Math.min(window.innerWidth - 40, r.right + 6);
      const y = r.top - 14;
      el.style.transform = `translate(${x}px, ${y}px)`;
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    place();
    sc.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      sc.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, [current, scroller]);
  return (
    <div ref={ref} className="ee-companion" aria-hidden="true">
      <Butterfly tone={tone} flap />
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
  const music = useAmbientMusic();
  const opened = (() => {
    try {
      return sessionStorage.getItem(OPENED_KEY()) === '1';
    } catch {
      return false;
    }
  })();
  // the family's private replies page opens straight to the list, no envelope
  const skipGate = Boolean(boardSlug());
  const [stage, setStage] = useState<Stage>('loading');
  const [entering, setEntering] = useState(false);
  const [current, setCurrent] = useState<SectionId>('hero');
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

  const loaded = useCallback(() => setStage(opened || skipGate ? 'open' : 'gate'), [opened, skipGate]);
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
  const breakSeal = () => {
    // the seal tap is a user gesture, so music may start here if wanted
    let pref: string | null = null;
    try {
      pref = sessionStorage.getItem('ee-music');
    } catch {
      /* ignore */
    }
    if (pref === 'on' || (pref === null && invitation.music.startOnOpen)) music.play();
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
        // straight onto the bar: a state change here would re-render every section on each scroll frame
        const bar = sc.parentElement?.querySelector<HTMLElement>('.ee-progress');
        if (bar) bar.style.transform = `scaleX(${(sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight)).toFixed(4)})`;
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
      case 'board':
        return <GuestBoard key={s} />;
      case 'names':
        return <GuestNames key={s} />;
      case 'dress':
        return <Dress key={s} />;
      case 'wishes':
        return <Wishes key={s} />;
      case 'rsvp':
        return <Rsvp key={s} />;
      case 'finale':
        return <Finale key={s} scroller={scroller} />;
      default:
        return null;
    }
  };

  // built once: moving the chapter indicator or the music button must not re-render every section
  const content = useMemo(() => sections.map(render), [sections]);

  return (
    <div className={`ee-root is-${stage} ${entering ? 'is-entering' : ''}`} style={ART_VARS}>
      <div className="ee-scroll" ref={scroller}>
        <main>{content}</main>
        <footer className="ee-foot">
          <ButterflyOutline className="ee-foot-bf" />
          <p>
            {fullName()} · {invitation.wedding.short}
          </p>
        </footer>
      </div>
      {stage === 'open' && (
        <>
          <Nav sections={sections} current={current} music={{ toggle: toggleMusic, setLevel: music.setLevel }} playing={music.playing} />
          <Companion scroller={scroller} current={current} />
        </>
      )}
      {stage === 'gate' && <Gate onBreak={breakSeal} onEnter={enter} />}
      {stage === 'loading' && <Loader onDone={loaded} />}
    </div>
  );
}
