/**
 * THE ENCHANTED EIGHTEENTH — a fairytale-and-butterflies debut invitation.
 *
 * Four acts, one scrolling storybook:
 *   I.   The Invitation        loader → sealed envelope → cinematic hero
 *   II.  The Girl Behind…      introduction, film interlude, life timeline
 *   III. The Celebration       the night, the seven treasures, the program
 *   IV.  A New Beginning       gallery, film, venue, dress code, wishes, RSVP, finale
 *
 * Motion is CSS + IntersectionObserver + a few rAF-throttled scroll readers
 * (no animation library, so the invitation stays light on phones). Everything
 * honours prefers-reduced-motion. A single luminous butterfly companion
 * perches beside each chapter's heading and changes colour as the story moves.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { ArrowUp, BookOpen, CalendarPlus, Check, Copy, Home, Images, MapPin, Music2, Navigation, Pause, Play, Send, X } from 'lucide-react';
import { downloadIcs, googleCalendarUrl, guest, invitation, mapsLink, two, useAmbientMusic, useCountdown, useFonts, useReveal } from '../../invitation/kit';
import { Lightbox } from '../../invitation/stationery';
import type { Shot } from '../../invitation/kit';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { isLive } from '../../invitation/lib/backend';
import { getDeviceReply, submitRsvp, validate, type StoredReply } from '../../invitation/lib/rsvp';
import { myEntries, signGuestbook, validateEntry } from '../../invitation/lib/guestbook';
import { Balloon, Butterfly, ButterflyOutline, Candle, Castle, Envelope, FAVICON, GiftCard, Glass, Hills, Placeholder, Rose, TREE_TIPS, WishTree } from './art';
import { chime, setSoundEnabled } from './sound';
import { SINGULAR, TRADITION_VIEWS, guestSlot, no } from './traditions';
import { DEFAULT_ORDER, SECTION_LABELS, enchantedEighteenthSample, type DebutConfig, type GalleryItem, type SectionId, type Tradition } from './sample';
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

const traditionsById = () => new Map(D.traditions.map((t) => [t.id, t]));

/** Visible sections in the organizer's order, minus anything empty. */
function useSections(): SectionId[] {
  return useMemo(() => {
    const byId = traditionsById();
    const order = (D.order?.length ? D.order : DEFAULT_ORDER).filter((s, i, a) => a.indexOf(s) === i);
    // anything new that an older saved order doesn't list goes in its default place
    DEFAULT_ORDER.forEach((s) => !order.includes(s) && order.push(s));
    return order.filter((s) => {
      if (D.hidden?.includes(s)) return false;
      const t = byId.get(s as Tradition['id']);
      if (t) return t.visible && t.participants.some((p) => !p.hidden && p.name.trim());
      if (s === 'treasures') return D.traditions.some((t) => t.visible);
      if (s === 'film') return Boolean(D.film.video || D.celebrant.messageVideo);
      if (s === 'gallery') return D.gallery.items.length > 0;
      if (s === 'timeline') return D.timeline.milestones.length > 0;
      if (s === 'program') return D.program.items.some((x) => !x.hidden);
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

function Chapter({ act, title, sub, center = true }: { act?: string; title: ReactNode; sub?: ReactNode; center?: boolean }) {
  return (
    <header className={`ee-chap ${center ? 'is-center' : ''}`} data-reveal>
      {act && <p className="ee-caps ee-chap-act">{act}</p>}
      <h2 className="ee-chap-title" data-perch>
        {title}
      </h2>
      {sub && <p className="ee-chap-sub">{sub}</p>}
    </header>
  );
}

function Photo({ src, label, focus, className = '', tone, alt = '' }: { src?: string; label: string; focus?: string; className?: string; tone?: 'light' | 'dark'; alt?: string }) {
  if (!src) return <Placeholder label={label} className={className} tone={tone} />;
  return <img src={src} alt={alt} loading="lazy" decoding="async" className={className} style={focus ? { objectPosition: focus } : undefined} />;
}

/** A muted clip that only plays while on screen (see the video manager). */
const Clip = ({ src, poster, className = '' }: { src: string; poster?: string; className?: string }) => (
  <video className={className} src={src} poster={poster || undefined} muted loop playsInline preload="none" data-autoplay aria-hidden="true" />
);

// ── Act I · loading ─────────────────────────────────────────────────────────

function Loader({ onDone }: { onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    let alive = true;
    const urls = [D.celebrant.heroPhoto, D.celebrant.heroBackground === 'photo' ? D.celebrant.heroBackgroundImage : '', D.celebrant.heroBackground === 'video' ? D.interlude.poster : ''].filter(Boolean);
    const jobs: Promise<unknown>[] = [
      document.fonts?.ready ?? Promise.resolve(),
      ...urls.map(
        (u) =>
          new Promise((res) => {
            const im = new Image();
            im.onload = im.onerror = res; // a failed asset never blocks the guest
            im.src = u;
          }),
      ),
    ];
    let done = 0;
    jobs.forEach((j) => j.then(() => alive && setPct(Math.round((++done / jobs.length) * 100))));
    const minWait = new Promise((r) => setTimeout(r, reduced() ? 150 : 1100));
    const cap = new Promise((r) => setTimeout(r, 4500));
    Promise.race([Promise.all([...jobs, minWait]), cap]).then(() => {
      if (!alive) return;
      setPct(100);
      setOpening(true);
      setTimeout(() => alive && onDone(), reduced() ? 50 : 900);
    });
    return () => {
      alive = false;
    };
  }, [onDone]);
  return (
    <div className={`ee-loader ${opening ? 'is-opening' : ''}`} role="status" aria-live="polite" style={{ ['--p' as string]: pct / 100 } as CSSProperties}>
      <div className="ee-loader-bf">
        <ButterflyOutline className="ee-loader-line" />
        <Butterfly tone="lavender" className="ee-loader-fill" />
      </div>
      <p className="ee-loader-msg">{D.loading.message}</p>
      {D.loading.showPercent && <p className="ee-caps ee-loader-pct">{pct}%</p>}
      <div className="ee-dust" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} style={{ ['--a' as string]: `${i * 30}deg` } as CSSProperties} />
        ))}
      </div>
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
    setTimeout(onOpen, reduced() ? 100 : 3000);
  };
  return (
    <div className={`ee-gate is-${step}`}>
      <div className="ee-gate-sky" aria-hidden="true">
        <span className="ee-moon" />
      </div>
      <div className="ee-gate-stage">
        {guest.name && (
          <p className="ee-gate-dear">
            Dear <span>{guest.name}</span>,
          </p>
        )}
        <div className="ee-envelope">
          <div className="ee-envelope-back" />
          <div className="ee-envelope-card">
            <p className="ee-caps">The Enchanted Eighteenth</p>
            <p className="ee-script ee-envelope-name">{name()}</p>
            <p className="ee-caps ee-envelope-date">{invitation.wedding.short}</p>
          </div>
          <div className="ee-envelope-front">
            <span className="ee-envelope-shadow" aria-hidden="true" />
            {guest.name && <p className="ee-envelope-for">{invitation.wording.envelopeFor} {guest.name}</p>}
          </div>
          <div className="ee-envelope-flap" />
          <button className="ee-seal" onClick={open} aria-label={D.envelope.cta}>
            <span className="ee-seal-wax">
              <Butterfly tone="gold" className="ee-seal-bf" />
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

// ── Act I · hero ────────────────────────────────────────────────────────────

function Hero({ scroller }: { scroller: React.RefObject<HTMLDivElement> }) {
  const ref = useRef<HTMLElement>(null);
  const c = D.celebrant;
  const bg = c.heroBackground;
  const cd = useCountdown(invitation.wedding.iso);

  // pointer depth on desktop, gentle scroll depth on phones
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
    <section id="ee-hero" ref={ref} className={`ee-sec ee-hero bg-${bg}`} data-chapter={SECTION_LABELS.hero} data-tone="lavender">
      <div className="ee-hero-bg" aria-hidden="true">
        {bg === 'video' && D.celebrant.heroVideo ? (
          <Clip src={D.celebrant.heroVideo} poster={D.celebrant.heroBackgroundImage} className="ee-hero-media" />
        ) : bg === 'photo' && c.heroBackgroundImage ? (
          <img src={c.heroBackgroundImage} alt="" className="ee-hero-media" fetchPriority="high" />
        ) : null}
        {(bg === 'castle' || bg === 'twilight') && <Castle className="ee-hero-castle" />}
        {(bg === 'garden' || bg === 'landscape') && <Hills className="ee-hero-hills" />}
        <span className="ee-hero-glow" />
        <span className="ee-stars" />
      </div>
      <div className="ee-hero-portrait">
        <Butterfly tone="pearl" className="ee-hero-wings" />
        <span className="ee-halo" aria-hidden="true" />
        <div className="ee-hero-frame">
          <Photo src={c.heroPhoto} label="Hero portrait" focus={c.heroFocus} className="ee-hero-img" tone="dark" alt={fullName()} />
        </div>
      </div>
      <div className="ee-hero-words">
        {guest.name && <p className="ee-hero-dear">Dear {guest.name},</p>}
        <p className="ee-script ee-hero-kicker">{D.hero.kicker}</p>
        <h1 className="ee-hero-name" data-perch>
          {name()
            .split('')
            .map((ch, i) => (
              <span key={i} style={{ ['--i' as string]: i } as CSSProperties}>
                {ch}
              </span>
            ))}
        </h1>
        <p className="ee-caps ee-hero-title">{D.hero.title}</p>
        <p className="ee-hero-date">
          {invitation.wedding.weekday} · {invitation.wedding.month} {invitation.wedding.day}, {invitation.wedding.year}
        </p>
        <p className="ee-hero-line">{D.hero.line}</p>
        <div className="ee-hero-cta">
          {!cd.done && (
            <span className="ee-caps ee-hero-count">
              {cd.days} days · {two(cd.hours)} h · {two(cd.minutes)} m
            </span>
          )}
          <button className="ee-btn is-gold" onClick={() => scrollToId('ee-rsvp')}>
            RSVP
          </button>
        </div>
      </div>
      <div className="ee-hero-fore" aria-hidden="true">
        <Butterfly tone="blush" flap className="f1" />
        <Butterfly tone="blue" flap className="f2" />
        <Butterfly tone="gold" flap className="f3" />
      </div>
      <button className="ee-scrollhint" onClick={() => scrollToId('ee-intro')}>
        <span>{D.hero.scrollHint}</span>
        <i aria-hidden="true" />
      </button>
    </section>
  );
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
  return (
    <section id="ee-intro" className="ee-sec ee-intro" data-chapter={SECTION_LABELS.intro} data-tone="blush">
      <Chapter act="Act II" title={D.introTitle} center={false} />
      <div className="ee-intro-grid">
        <figure className="ee-intro-portrait" data-reveal>
          <div className="ee-arch-frame">
            <Photo src={c.portrait} label="Portrait" focus={c.portraitFocus} className="ee-intro-img" alt={fullName()} />
            <span className="ee-curtain l" aria-hidden="true" />
            <span className="ee-curtain r" aria-hidden="true" />
          </div>
          <span className="ee-outline-num" aria-hidden="true">
            18
          </span>
          {(c.clip || c.candid) && (
            <div className="ee-intro-candid">{c.clip ? <Clip src={c.clip} poster={c.candid} /> : <img src={c.candid} alt="" loading="lazy" />}</div>
          )}
        </figure>
        <div className="ee-intro-text">
          <p className="ee-caps" data-reveal>
            {fullName()}
          </p>
          {c.nickname && (
            <p className="ee-intro-nick" data-reveal>
              “{c.nickname}” · born {birthdayWords(c.birthday)}
            </p>
          )}
          <p className="ee-lede" data-reveal>
            {c.intro}
          </p>
          {c.interests.length > 0 && (
            <div className="ee-intro-block" data-reveal>
              <p className="ee-caps">She loves</p>
              <ul className="ee-tags">
                {c.interests.filter(Boolean).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {c.dreams && (
            <div className="ee-intro-block" data-reveal>
              <p className="ee-caps">She dreams</p>
              <p>{c.dreams}</p>
            </div>
          )}
          {c.quote && (
            <blockquote className="ee-quote" data-reveal>
              <p>“{c.quote}”</p>
              {c.quoteBy && <cite>— {c.quoteBy}</cite>}
            </blockquote>
          )}
          {c.message && (
            <p className="ee-intro-msg" data-reveal>
              {c.message}
            </p>
          )}
          <p className="ee-signature" data-reveal aria-label={`Signed, ${c.signature || name()}`}>
            {c.signature || name()}
          </p>
        </div>
      </div>
    </section>
  );
}

function Interlude() {
  const it = D.interlude;
  return (
    <section id="ee-interlude" className="ee-sec ee-interlude" data-chapter={SECTION_LABELS.interlude} data-tone="pearl">
      {it.video ? <Clip src={it.video} poster={it.poster} className="ee-inter-media" /> : it.poster ? <img src={it.poster} alt="" loading="lazy" className="ee-inter-media" /> : null}
      <div className="ee-inter-veil" aria-hidden="true" />
      <p className="ee-inter-line" data-reveal data-perch>
        {it.line}
      </p>
    </section>
  );
}

// ── Act II · the transformation timeline ────────────────────────────────────

function Timeline({ scroller }: { scroller: React.RefObject<HTMLDivElement> }) {
  const tl = D.timeline;
  const box = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const flyer = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<{ d: string; w: number; h: number }>({ d: '', w: 1, h: 1 });

  // a flowing flight path through every milestone's dot
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const pts = [...el.querySelectorAll<HTMLElement>('.ee-ms-dot')].map((d) => {
        const b = d.getBoundingClientRect();
        return [b.left + b.width / 2 - r.left, b.top + b.height / 2 - r.top] as const;
      });
      if (pts.length < 2) return;
      let d = `M ${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1];
        const [x1, y1] = pts[i];
        const my = (y0 + y1) / 2;
        const sway = (i % 2 ? 1 : -1) * Math.min(60, r.width * 0.08);
        d += ` C ${x0 + sway} ${my}, ${x1 - sway} ${my}, ${x1} ${y1}`;
      }
      setGeo({ d, w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the little butterfly follows the path as the guest scrolls
  useEffect(() => {
    const sc = scroller.current;
    const el = box.current;
    const path = pathRef.current;
    if (!sc || !el || !path || !geo.d) return;
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight * 0.62 - r.top) / Math.max(1, r.height)));
      path.style.strokeDashoffset = `${len * (1 - p)}`;
      const pt = path.getPointAtLength(len * p);
      const ahead = path.getPointAtLength(Math.min(len, len * p + 4));
      const ang = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;
      if (flyer.current) flyer.current.style.transform = `translate(${pt.x}px, ${pt.y}px) rotate(${(ang - 90) * 0.25}deg)`;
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

  return (
    <section id="ee-timeline" className="ee-sec ee-timeline" data-chapter={SECTION_LABELS.timeline} data-tone="lavender">
      <Chapter title={tl.title} sub={tl.subtitle} />
      <div className="ee-tl" ref={box}>
        <svg className="ee-tl-path" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`} aria-hidden="true">
          <path d={geo.d} className="ee-tl-ghost" />
          <path ref={pathRef} d={geo.d} className="ee-tl-line" />
        </svg>
        <div className="ee-tl-flyer" ref={flyer} aria-hidden="true">
          <Butterfly tone="lavender" flap />
        </div>
        <ol className="ee-ms-list">
          {tl.milestones.map((m, i) => (
            <li key={i} className={`ee-ms ${i % 2 ? 'is-right' : 'is-left'}`} data-reveal>
              <span className="ee-ms-dot" aria-hidden="true" />
              <div className="ee-ms-media">
                {m.video ? <Clip src={m.video} poster={m.photo} /> : <Photo src={m.photo} label={m.age} />}
              </div>
              <div className="ee-ms-text">
                <p className="ee-caps ee-ms-age">{m.age}</p>
                <h3 className="ee-ms-title">{m.title}</h3>
                <p>{m.text}</p>
                {m.quote && <p className="ee-ms-quote">“{m.quote}”</p>}
                {m.family && <p className="ee-ms-family">{m.family}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="ee-tl-finale" data-reveal>
        <Butterfly tone="gold" flap className="ee-tl-big" />
        <div className="ee-tl-now">
          <Photo src={tl.finalePhoto || D.celebrant.portrait} label="Today" focus={D.celebrant.portraitFocus} alt={fullName()} />
        </div>
        <p className="ee-tl-fly">{tl.finale}</p>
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
      <Chapter act="Act III" title={D.event.title} />
      <div className="ee-event-card" data-reveal>
        <p className="ee-script ee-event-name">{name()}</p>
        <p className="ee-caps">{invitation.wording.invite}</p>
        <div className="ee-bigdate" aria-label={`${w.weekday}, ${w.month} ${w.day}, ${w.year}`}>
          <span className="ee-bigdate-m">{w.month}</span>
          <span className="ee-bigdate-d">{w.day}</span>
          <span className="ee-bigdate-y">
            {w.weekday} · {w.year}
          </span>
        </div>
        <dl className="ee-event-facts">
          <div>
            <dt>Begins</dt>
            <dd>{clock()}</dd>
          </div>
          {D.event.arrival && (
            <div>
              <dt>Guests arrive</dt>
              <dd>{D.event.arrival}</dd>
            </div>
          )}
          <div>
            <dt>Venue</dt>
            <dd>
              {v.name}
              <small>{v.address.join(', ')}</small>
            </dd>
          </div>
          {rec.name && (
            <div>
              <dt>{rec.label || 'Reception'}</dt>
              <dd>
                {rec.name}
                {rec.time && <small>{rec.time}</small>}
              </dd>
            </div>
          )}
        </dl>
        {D.event.timezone && <p className="ee-caps ee-tz">All times in {D.event.timezone}</p>}
      </div>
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
          ).map(([l, n], i) => (
            <div key={l} className="ee-count-u">
              {i > 0 && <span className="ee-count-div" aria-hidden="true" />}
              <span className="ee-count-n">{l === 'Days' ? n : two(n)}</span>
              <span className="ee-caps">{l}</span>
            </div>
          ))
        )}
      </div>
      <div className="ee-row-btns" data-reveal>
        <a className="ee-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          <CalendarPlus size={15} /> Google Calendar
        </a>
        <button className="ee-btn" onClick={downloadIcs}>
          <CalendarPlus size={15} /> Apple · Outlook (.ics)
        </button>
      </div>
    </section>
  );
}

// ── Act III · the treasures (chapter selector) ──────────────────────────────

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
  const [act, setAct] = useState<Tradition['id'] | null>(null);
  const cur = list.find((t) => t.id === act);
  return (
    <section id="ee-treasures" className="ee-sec ee-treasures" data-chapter={SECTION_LABELS.treasures} data-tone="gold">
      <Chapter title={D.treasures.title} sub={D.treasures.text} />
      <div className="ee-trove" role="list">
        {list.map((t, i) => (
          <div key={t.id} role="listitem" className={`ee-gem is-${t.id} ${act === t.id ? 'is-on' : ''}`} style={{ ['--k' as string]: i, ['--acc' as string]: t.accent } as CSSProperties} data-reveal>
            <button
              className="ee-gem-btn"
              onClick={() => setAct(t.id)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setAct(t.id)}
              aria-expanded={act === t.id}
              aria-controls="ee-gem-panel"
            >
              <span className="ee-gem-art">{TREASURE_ART[t.id]}</span>
              <Butterfly tone="pearl" flap className="ee-gem-bf" />
              <span className="ee-gem-name">{t.title}</span>
            </button>
          </div>
        ))}
      </div>
      <div id="ee-gem-panel" className="ee-gem-panel" aria-live="polite">
        {cur ? (
          <div key={cur.id} className="ee-gem-info">
            <p className="ee-caps">
              {cur.chapter} · {cur.symbol}
            </p>
            <p className="ee-gem-title">{cur.name}</p>
            <p>{cur.subtitle}</p>
            <button className="ee-btn is-gold" onClick={() => scrollToId(`ee-${cur.id}`)}>
              Enter the chapter
            </button>
          </div>
        ) : (
          <p className="ee-spot-hint">Choose a treasure to open its chapter.</p>
        )}
      </div>
    </section>
  );
}

// ── Act III · the program ───────────────────────────────────────────────────

function Program() {
  const items = D.program.items.filter((x) => !x.hidden && x.title.trim());
  return (
    <section id="ee-program" className="ee-sec ee-program" data-chapter={SECTION_LABELS.program} data-tone="blue">
      <span className="ee-stars" aria-hidden="true" />
      <Chapter title={D.program.title} sub={D.program.subtitle} />
      <ol className="ee-prog">
        {items.map((x, i) => (
          <li key={i} data-reveal>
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

// ── Act IV · gallery ────────────────────────────────────────────────────────

function Gallery() {
  const g = D.gallery;
  const cats = useMemo(() => [...new Set(g.items.map((x) => x.category))], [g.items]);
  const [cat, setCat] = useState<string>('All');
  const [open, setOpen] = useState<number | null>(null);
  const real = g.items.filter((x) => x.photo);
  const shots: Shot[] = real.map((x) => ({ src: x.photo, title: x.caption, caption: [x.category, x.credit && `Photo: ${x.credit}`].filter(Boolean).join(' · '), video: x.video }));
  const tile = (x: GalleryItem, cls = '', i = 0) => {
    const k = real.indexOf(x);
    const body = (
      <>
        <Photo src={x.photo} label={x.caption || x.category} className="ee-g-img" />
        {x.video && <span className="ee-g-play" aria-hidden="true"><Play size={14} /></span>}
      </>
    );
    return k >= 0 ? (
      <button key={`${x.caption}${i}`} className={`ee-g ${cls}`} onClick={() => setOpen(k)} aria-label={`Open photo: ${x.caption}`}>
        {body}
        <span className="ee-g-cap">{x.caption}</span>
      </button>
    ) : (
      <figure key={`${x.caption}${i}`} className={`ee-g ${cls}`}>
        {body}
        <figcaption className="ee-g-cap">{x.caption}</figcaption>
      </figure>
    );
  };
  const items = g.items;
  const filtered = cat === 'All' ? null : items.filter((x) => x.category === cat);
  const [lead, ...rest] = items;
  const collage = rest.slice(0, 3);
  const polaroids = rest.slice(3, 6);
  const strip = rest.slice(6);
  return (
    <section id="ee-gallery" className="ee-sec ee-gallery" data-chapter={SECTION_LABELS.gallery} data-tone="blush">
      <Chapter act="Act IV" title={g.title} sub={g.subtitle} />
      {cats.length > 1 && (
        <div className="ee-chips" role="tablist" aria-label="Filter photos">
          {['All', ...cats].map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? 'is-on' : ''} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
      )}
      {filtered ? (
        <div className="ee-g-grid">{filtered.map((x, i) => tile(x, '', i))}</div>
      ) : (
        <>
          {lead && (
            <div className="ee-g-lead" data-reveal>
              {tile(lead, 'is-lead')}
              <p className="ee-g-lead-type" aria-hidden="true">
                <span className="ee-script">{name()}</span>
                <span className="ee-caps">Eighteen &amp; Enchanted</span>
              </p>
            </div>
          )}
          {collage.length > 0 && (
            <div className="ee-g-collage" data-reveal>
              {collage.map((x, i) => tile(x, `c${i}`, i))}
              <Butterfly tone="lavender" className="ee-g-bf b1" />
              <Butterfly tone="blush" className="ee-g-bf b2" />
            </div>
          )}
          {polaroids.length > 0 && (
            <div className="ee-g-polaroids" data-reveal>
              {polaroids.map((x, i) => tile(x, `ee-polaroid p${i}`, i))}
            </div>
          )}
          {strip.length > 0 && (
            <div className="ee-g-strip" data-reveal>
              <div className="ee-g-strip-track">{strip.map((x, i) => tile(x, 'ee-frame', i))}</div>
            </div>
          )}
          <div className="ee-g-princess" data-reveal>
            <div className="ee-arch-frame is-tall">
              <Photo src={g.princessPhoto} label="The princess portrait" focus={D.celebrant.portraitFocus} alt={fullName()} />
            </div>
          </div>
        </>
      )}
      {open !== null && <Lightbox items={shots} start={open} onClose={() => setOpen(null)} className="ee-lb" />}
    </section>
  );
}

// ── Act IV · film ───────────────────────────────────────────────────────────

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
  return (
    <section id="ee-film" className="ee-sec ee-film" data-chapter={SECTION_LABELS.film} data-tone="gold">
      <Chapter title={f.title} sub={f.description} />
      <div className="ee-films">
        {f.video && (
          <button className="ee-film-card" onClick={() => setOpen('film')} data-reveal>
            <span className="ee-film-thumb">
              <Photo src={f.poster} label="Film" tone="dark" />
              <span className="ee-film-play">
                <Play size={22} />
              </span>
            </span>
            <span className="ee-film-meta">
              <span className="ee-caps">The pre-debut film{f.duration && ` · ${f.duration}`}</span>
            </span>
          </button>
        )}
        {c.messageVideo && (
          <button className="ee-film-card is-small" onClick={() => setOpen('message')} data-reveal>
            <span className="ee-film-thumb">
              <Photo src={c.portrait} label="Message" tone="dark" />
              <span className="ee-film-play">
                <Play size={18} />
              </span>
            </span>
            <span className="ee-film-meta">
              <span className="ee-caps">A message from {name()}</span>
            </span>
          </button>
        )}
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
  const extras = ([
    ['Arrival', x.arrival],
    ['Parking', x.parking],
    ['Getting there', x.transport],
    ['Accessibility', x.accessibility],
    ['Contact', x.contact],
  ] as const).filter(([, t]) => t);
  return (
    <section id="ee-venue" className="ee-sec ee-venue" data-chapter={SECTION_LABELS.venue} data-tone="lavender">
      <Chapter title="Where the Magic Happens" />
      <div className="ee-venue-card" data-reveal>
        <div className="ee-venue-photo">
          {x.photo ? <img src={x.photo} alt={v.name} loading="lazy" /> : <div className="ee-venue-art"><Castle /></div>}
        </div>
        <div className="ee-venue-body">
          <p className="ee-caps">{x.hall || v.label}</p>
          <h3 className="ee-venue-name">{v.name}</h3>
          <p className="ee-venue-addr">{v.address.join(', ')}</p>
          <div className="ee-row-btns">
            <a className="ee-btn is-gold" href={mapsLink(v)} target="_blank" rel="noreferrer">
              <MapPin size={15} /> Open in Google Maps
            </a>
            <a className="ee-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">
              <Navigation size={15} /> Get directions
            </a>
            <button className="ee-btn" onClick={copy}>
              {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy address'}
            </button>
            {(extras.length > 0 || x.website) && (
              <button className="ee-btn" onClick={() => setMore((m) => !m)} aria-expanded={more}>
                {more ? 'Hide venue details' : 'View venue details'}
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
          {x.map &&
            (map ? (
              <iframe className="ee-map" title={`Map of ${v.name}`} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`} />
            ) : (
              <button className="ee-link" onClick={() => setMap(true)}>
                Show the map here
              </button>
            ))}
        </div>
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
      <Chapter title={dc.heading} sub={dc.style} />
      {groups.length > 0 && (
        <div className="ee-dress-groups" data-reveal>
          {groups.map((g) => (
            <div key={g.label}>
              <p className="ee-caps">{g.label}</p>
              <p>{g.text}</p>
            </div>
          ))}
        </div>
      )}
      {dc.palette.length > 0 && (
        <div className="ee-fabrics" data-reveal>
          {dc.palette.map((s, i) => (
            <figure key={s.name} className="ee-fabric" style={{ ['--c' as string]: s.hex, ['--k' as string]: i } as CSSProperties}>
              <span className="ee-fabric-cloth" aria-hidden="true" />
              <figcaption>{s.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {x.reserved.length > 0 && (
        <div className="ee-reserved" data-reveal>
          <p className="ee-caps">{x.reservedNote}</p>
          <div className="ee-dots">
            {x.reserved.map((s) => (
              <span key={s.name}>
                <i style={{ background: s.hex }} aria-hidden="true" />
                {s.name}
              </span>
            ))}
          </div>
        </div>
      )}
      {dc.avoid.length > 0 && (
        <div className="ee-avoid" data-reveal>
          <p className="ee-caps">{dc.avoidLabel}</p>
          <div className="ee-dots">
            {dc.avoid.map((s) => (
              <span key={s.name}>
                <i style={{ background: s.hex }} aria-hidden="true" />
                {s.name}
              </span>
            ))}
          </div>
        </div>
      )}
      {dc.note && (
        <p className="ee-dress-note" data-reveal>
          {dc.note}
        </p>
      )}
      {x.inspiration.length > 0 && (
        <div className="ee-inspo" data-reveal>
          {x.inspiration.map((p, i) => (
            <figure key={i}>
              <img src={p.photo} alt={p.caption} loading="lazy" />
              <figcaption>{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {x.reminders.filter(Boolean).length > 0 && (
        <div className="ee-reminders" data-reveal>
          <p className="ee-caps">A few gentle reminders</p>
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
    const tb = tree.current?.getBoundingClientRect();
    const fb = form.current?.getBoundingClientRect();
    if (tb && fb && !reduced()) setFlight({ from: fb, to: { x: tb.left + (tip[0] / 320) * tb.width, y: tb.top + (tip[1] / 300) * tb.height }, tone: wing });
    chime('done');
    setMine(now);
    setMsg('');
    setSent(true);
  };

  return (
    <section id="ee-wishes" className="ee-sec ee-wishes" data-chapter={SECTION_LABELS.wishes} data-tone="blue">
      <span className="ee-stars" aria-hidden="true" />
      <Chapter title={gb.heading} sub={gb.sub} />
      <div className="ee-wish-grid">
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
                <span>How you know her (optional)</span>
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
              {errs.form && <p className="ee-err" role="alert">{errs.form}</p>}
              <button className="ee-btn is-gold" disabled={busy}>
                <Send size={14} /> {busy ? 'Sending…' : gb.submitLabel}
              </button>
              <p className="ee-fine">{gb.privacyNote}</p>
            </>
          )}
          {sent && <p className="ee-wish-thanks" role="status">{gb.thanks}</p>}
        </form>
      </div>
      {mine.length > 0 && (
        <div className="ee-wish-list" data-reveal>
          <p className="ee-caps">Your wishes on her tree</p>
          <ul>
            {mine.map((m, i) => (
              <li key={i}>
                <p>{m.message}</p>
                <span>— {m.name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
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
      <Chapter title={r.heading} sub={r.deadline ? `Kindly reply by ${r.deadline}` : undefined} />
      <div className="ee-rsvp-card" data-reveal>
        <span className="ee-rsvp-seal" aria-hidden="true">
          <Butterfly tone="gold" />
        </span>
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
                  <span>{i + 1}</span>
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
                      <span>How many will attend (including you)?</span>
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
                        <span>Dietary requirements (optional)</span>
                        <input value={diet} onChange={(e) => setDiet(e.target.value)} maxLength={120} />
                      </label>
                    )}
                    {o.askAccessibility && (
                      <label className="ee-field">
                        <span>Accessibility requests (optional)</span>
                        <input value={access} onChange={(e) => setAccess(e.target.value)} maxLength={120} />
                      </label>
                    )}
                  </>
                ) : null}
                <label className="ee-field">
                  <span>A personal message (optional)</span>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={300} />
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
              {step > 1 && (
                <button className="ee-btn" onClick={back} disabled={busy}>
                  Back
                </button>
              )}
              {step < 4 ? (
                <button className="ee-btn is-gold" onClick={next}>
                  Continue
                </button>
              ) : (
                <button className="ee-btn is-gold" onClick={send} disabled={busy}>
                  {busy ? 'Sending…' : r.submitLabel}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// ── Act IV · finale ─────────────────────────────────────────────────────────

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
      const p = Math.max(0, Math.min(1, (window.innerHeight - r.top) / (r.height + window.innerHeight * 0.2)));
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
    <section id="ee-finale" ref={ref} className="ee-sec ee-finale" data-chapter={SECTION_LABELS.finale} data-tone="gold">
      <span className="ee-stars" aria-hidden="true" />
      <span className="ee-sunrise" aria-hidden="true" />
      <Chapter title={f.title} />
      <div className="ee-fin-portrait" data-reveal>
        {f.video ? <Clip src={f.video} poster={f.photo} /> : <Photo src={f.photo || D.celebrant.portrait} label="Final portrait" focus={D.celebrant.portraitFocus} tone="dark" alt={fullName()} />}
      </div>
      <Butterfly tone="gold" className="ee-fin-bf" />
      <div className="ee-fin-lines">
        {f.lines.map((l, i) => (
          <p key={i} data-reveal style={{ ['--k' as string]: i } as CSSProperties}>
            {l}
          </p>
        ))}
      </div>
      <p className="ee-script ee-fin-name" data-reveal>
        {name()}
      </p>
      <p className="ee-caps ee-fin-sub" data-reveal>
        {f.subtitle} · {invitation.wedding.short}
      </p>
      <p className="ee-fin-msg" data-reveal>
        {invitation.wording.closing}
      </p>
      <div className="ee-row-btns is-center" data-reveal>
        <button className="ee-btn is-gold" onClick={() => scrollToId('ee-rsvp')}>
          Confirm attendance
        </button>
        <button className="ee-btn" onClick={() => scrollToId('ee-wishes')}>
          Leave a wish
        </button>
        <button className="ee-btn" onClick={downloadIcs}>
          Save the date
        </button>
        <button className="ee-btn" onClick={() => scrollToId('ee-hero')}>
          <ArrowUp size={14} /> Return to the beginning
        </button>
      </div>
      <p className="ee-signature is-small" data-reveal>
        {D.celebrant.signature || name()}
      </p>
      <Butterfly tone="pearl" className="ee-fin-emblem" />
    </section>
  );
}

// ── navigation, companion, video manager ────────────────────────────────────

const TONES: Record<string, 'lavender' | 'blush' | 'gold' | 'blue' | 'pearl' | 'ember'> = {
  lavender: 'lavender',
  blush: 'blush',
  gold: 'gold',
  blue: 'blue',
  pearl: 'pearl',
  ember: 'ember',
};

function Nav({
  sections,
  current,
  progress,
  music,
  playing,
}: {
  sections: SectionId[];
  current: SectionId;
  progress: number;
  music: { toggle: () => void; setLevel: (n: number) => void };
  playing: boolean;
}) {
  const [menu, setMenu] = useState(false);
  const [vol, setVol] = useState(100);
  const inTradition = traditionsById().has(current as Tradition['id']);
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
  const label = labelFor(current);
  return (
    <>
      <nav className="ee-nav" aria-label="Invitation">
        <button className="ee-mono" onClick={() => go('hero')} aria-label="Back to the beginning">
          <Butterfly tone="gold" />
          <span>{name()[0]}</span>
        </button>
        <span className="ee-nav-label" aria-live="polite">
          {label}
        </span>
        <div className="ee-nav-r">
          <button className="ee-navbtn ee-hide-sm" onClick={() => setMenu(true)}>
            <BookOpen size={15} /> Chapters
          </button>
          <button className="ee-navbtn is-rsvp ee-hide-sm" onClick={() => go('rsvp')}>
            RSVP
          </button>
          <div className="ee-music">
            <button className={`ee-navbtn is-icon ${playing ? 'is-playing' : ''}`} onClick={music.toggle} aria-pressed={playing} aria-label={playing ? 'Pause music' : 'Play music'}>
              {playing ? <Pause size={15} /> : <Music2 size={15} />}
              {playing && (
                <span className="ee-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              )}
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
      {inTradition && (
        <button className="ee-back-trove" onClick={() => go('treasures')}>
          ‹ All treasures
        </button>
      )}
      <nav className="ee-dock" aria-label="Quick links">
        <button onClick={() => go('hero')}>
          <Home size={17} />
          <span>Home</span>
        </button>
        <button onClick={() => setMenu(true)}>
          <BookOpen size={17} />
          <span>Chapters</span>
        </button>
        {sections.includes('gallery') && (
          <button onClick={() => go('gallery')}>
            <Images size={17} />
            <span>Gallery</span>
          </button>
        )}
        <button onClick={() => go('rsvp')} className="is-rsvp">
          <Send size={17} />
          <span>RSVP</span>
        </button>
      </nav>
      {menu && (
        <div className="ee-contents-wrap" onClick={() => setMenu(false)}>
          <div className="ee-contents" role="dialog" aria-modal="true" aria-label="Contents" onClick={(e) => e.stopPropagation()}>
            <button className="ee-dialog-x" onClick={() => setMenu(false)} aria-label="Close contents" autoFocus>
              <X size={18} />
            </button>
            <p className="ee-caps">The story of</p>
            <p className="ee-script ee-contents-name">{name()}</p>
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
  const [tone, setTone] = useState<keyof typeof TONES>('lavender');
  useEffect(() => {
    const sc = scroller.current;
    const el = ref.current;
    if (!sc || !el) return;
    const sec = document.getElementById(`ee-${current}`);
    const perch = sec?.querySelector<HTMLElement>('[data-perch]');
    setTone((sec?.dataset.tone as keyof typeof TONES) || 'lavender');
    let raf = 0;
    const place = () => {
      raf = 0;
      if (!perch) return el.classList.remove('is-on');
      const r = perch.getBoundingClientRect();
      const vh = window.innerHeight;
      const vis = r.bottom > 40 && r.top < vh - 60;
      el.classList.toggle('is-on', vis);
      if (!vis) return;
      const x = Math.min(window.innerWidth - 44, r.right + 8);
      const y = Math.max(56, r.top - 18);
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
      <Butterfly tone={TONES[tone]} flap />
    </div>
  );
}

/** Plays at most one muted clip at a time, only while it's on screen. */
function useVideoManager(root: React.RefObject<HTMLElement>, active: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!el || !active) return;
    const vids = [...el.querySelectorAll<HTMLVideoElement>('video[data-autoplay], video[data-pause-offscreen]')];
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
  useFonts('family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400&family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Pinyon+Script&family=Jost:wght@300;400;500');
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
      case 'gallery':
        return <Gallery key={s} />;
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
        return <Finale key={s} scroller={scroller} />;
      default:
        return null;
    }
  };

  return (
    <div className={`ee-root is-${stage} ${entering ? 'is-entering' : ''}`}>
      <div className="ee-scroll" ref={scroller}>
        <main>{sections.map(render)}</main>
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
          <Companion scroller={scroller} current={current} />
        </>
      )}
      {stage === 'gate' && <Gate onOpen={openGate} onSkip={enter} />}
      {stage === 'loading' && <Loader onDone={loaded} />}
    </div>
  );
}
