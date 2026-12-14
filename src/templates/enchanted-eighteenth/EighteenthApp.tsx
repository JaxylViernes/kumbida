/**
 * THE ENCHANTED EIGHTEENTH — a debut invitation made of torn paper.
 *
 *   The cover     two sheets joined by a wax seal; break it and they part
 *   Page one      a huge "18" die-cut through the paper, her kingdom behind it
 *   The pages     coloured stocks with torn edges, laid one over another,
 *                 with the painted pieces breaking out across the edges
 *
 * No photographs anywhere: paper, paintings and type carry the story.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { CalendarPlus, Check, ChevronLeft, ChevronRight, Copy, List, MapPin, Music2, Navigation, Pause, Play, X } from 'lucide-react';
import { downloadIcs, googleCalendarUrl, guest, invitation, mapsLink, two, useAmbientMusic, useCountdown, useFonts, useReveal } from '../../invitation/kit';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { isLive } from '../../invitation/lib/backend';
import { getDeviceReply, submitRsvp, validate, type StoredReply } from '../../invitation/lib/rsvp';
import { myEntries, signGuestbook, validateEntry } from '../../invitation/lib/guestbook';
import { BF, Butterfly, FAVICON, FIRST_ART, art, type Tone } from './art';
import { chime, setSoundEnabled } from './sound';
import { PROP, Png, SINGULAR, TRADITION_VIEWS, guestSlot, no } from './traditions';
import { DEFAULT_ORDER, SECTION_LABELS, enchantedEighteenthSample, type DebutConfig, type SectionId, type Tradition } from './sample';
import { Sec, Tear, reduced, scrollToId, type Stock } from './story';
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

/** Paper and foil, handed to the stylesheet as custom properties (base-path safe). */
const ART_VARS = Object.fromEntries(['paper-tile', 'paper-deckle', 'gold-foil', 'sky-night'].map((n) => [`--art-${n}`, `url("${art(n)}")`])) as CSSProperties;

// ── the cover ───────────────────────────────────────────────────────────────

function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const jobs: Promise<unknown>[] = FIRST_ART.map((n) => {
      const img = new Image();
      img.src = art(n);
      return img.decode().catch(() => undefined);
    });
    jobs.push(document.fonts?.ready ?? Promise.resolve());
    Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 4500))]).then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

function Cover({ onOpen, onSkip }: { onOpen: () => void; onSkip: () => void }) {
  const ready = useReady();
  const [opening, setOpening] = useState(false);
  const roles = useMemo(guestRoles, []);
  const open = () => {
    if (opening) return;
    setOpening(true);
    chime('open');
    setTimeout(onOpen, reduced() ? 120 : 1500);
  };
  return (
    <div className={`ee-cover ${opening ? 'is-open' : ''}`}>
      <div className="ee-leaf is-top">
        <Png n="floral-corner" className="ee-cover-floral" />
        <p className="ee-cover-for">{guest.name ? `${invitation.wording.envelopeFor} ${guest.name}` : 'You are invited to the debut of'}</p>
        <p className="ee-cover-name">{name()}</p>
        <Tear />
      </div>
      <div className="ee-leaf is-bottom">
        <Tear />
        <p className="ee-cover-line">{D.envelope.line}</p>
        {roles.length > 0 && (
          <p className="ee-cover-role">
            {D.envelope.special} You are {joinWords(roles)}.
          </p>
        )}
        <button className="ee-btn is-solid" onClick={open} disabled={opening || !ready}>
          {ready ? D.envelope.cta : D.loading.message}
        </button>
        <button className="ee-textbtn" onClick={onSkip}>
          {D.envelope.skip}
        </button>
      </div>
      <button className="ee-seal" onClick={open} disabled={opening || !ready} aria-label={D.envelope.cta}>
        <Png n={opening ? 'wax-seal-broken' : 'wax-seal'} />
      </button>
    </div>
  );
}

// ── page one: the die-cut eighteen ──────────────────────────────────────────

/** A high-contrast "18", drawn so the cut never depends on a font arriving. */
const ONE = 'M112 182 C222 170 292 122 338 42 H442 V664 C442 694 462 706 510 710 V728 H140 V710 C202 706 232 694 232 664 V214 C232 188 200 180 112 198 Z';
const EIGHT =
  'M750 32 C865 32 950 100 950 200 C950 275 910 325 850 355 C935 385 985 450 985 540 C985 655 885 732 750 732 C615 732 515 655 515 540 C515 450 565 385 650 355 C590 325 550 275 550 200 C550 100 635 32 750 32 Z ' +
  'M750 74 C705 74 690 127 690 207 C690 292 710 335 750 335 C790 335 810 292 810 207 C810 127 795 74 750 74 Z ' +
  'M750 380 C690 380 668 447 668 542 C668 637 695 690 750 690 C805 690 832 637 832 542 C832 447 810 380 750 380 Z';

function CutEighteen() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="ee-cut" viewBox="90 20 910 724" role="img" aria-label="18">
      <defs>
        <clipPath id={`c${id}`}>
          <path d={ONE} />
          <path d={EIGHT} clipRule="evenodd" />
        </clipPath>
        <filter id={`b${id}`} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <g clipPath={`url(#c${id})`}>
        <image href={art('sky-night')} x="-100" y="0" width="1350" height="760" preserveAspectRatio="xMidYMid slice" />
        <image className="ee-cut-moon" href={art('moon')} x="775" y="96" width="150" height="150" />
        <g className="ee-cut-land">
          <image href={art('castle-2-castle')} x="-240" y="160" width="1100" height="620" />
          <image href={art('castle-4-forest-right')} x="730" y="330" width="290" height="440" />
          <image href={art('castle-5-foreground')} x="80" y="590" width="960" height="196" />
        </g>
        {/* the shadow the top sheet casts into the cut */}
        <g className="ee-cut-shadow" filter={`url(#b${id})`} transform="translate(5 11)">
          <path d={ONE} />
          <path d={EIGHT} />
        </g>
      </g>
      <g className="ee-cut-edge">
        <path d={ONE} />
        <path d={EIGHT} />
      </g>
    </svg>
  );
}

function Hero() {
  const w = invitation.wedding;
  return (
    <Sec id="hero" stock="ivory" label={SECTION_LABELS.hero} className="ee-hero">
      <Png n="floral-corner" className="ee-hero-floral" />
      <div className="ee-hero-art">
        <CutEighteen />
        <Butterfly tone="lavender" flap eager className="ee-hero-bf a" />
        <Butterfly tone="gold" flap eager className="ee-hero-bf b" />
        <Butterfly tone="blush" flap eager className="ee-hero-bf c" />
      </div>
      <div className="ee-hero-words">
        <p className="ee-hero-once">
          {guest.name ? `${invitation.greeting.line.replace('{name}', guest.name)} ` : ''}
          {D.hero.kicker}
        </p>
        <h1 style={{ ['--len' as string]: Math.max(7, name().length) } as CSSProperties}>{name()}</h1>
        <p className="ee-hero-title">{D.hero.title}</p>
        <dl className="ee-hero-facts">
          <div>
            <dt>{w.weekday}</dt>
            <dd>
              {w.month} {Number(w.day)}, {w.year}
            </dd>
          </div>
          <div>
            <dt>{clock()}</dt>
            <dd>{w.venueShort}</dd>
          </div>
        </dl>
        <button className="ee-btn is-solid" onClick={() => scrollToId('ee-rsvp')}>
          Reply to the invitation
        </button>
      </div>
    </Sec>
  );
}

// ── her story ───────────────────────────────────────────────────────────────

function Intro() {
  const c = D.celebrant;
  const loves = c.interests.filter(Boolean);
  return (
    <Sec id="intro" stock="lilac" label={SECTION_LABELS.intro} className="ee-intro">
      <Png n="butterfly-06" className="ee-intro-bf" />
      <div className="ee-in">
        <h2 className="ee-title" data-reveal>
          {D.introTitle}
        </h2>
        <div className="ee-intro-grid">
          <div data-reveal>
            <p className="ee-intro-lede">{c.intro}</p>
            {c.message && <p>{c.message}</p>}
            <div className="ee-sign">
              <p className="ee-signature">{c.signature || name()}</p>
              <Png n="wax-seal" />
            </div>
          </div>
          <div className="ee-note" data-reveal>
            <h3>{fullName()}</h3>
            <dl>
              {c.nickname && (
                <div>
                  <dt>Called</dt>
                  <dd>{c.nickname}</dd>
                </div>
              )}
              {c.birthday && (
                <div>
                  <dt>Born</dt>
                  <dd>{birthdayWords(c.birthday)}</dd>
                </div>
              )}
              {loves.length > 0 && (
                <div>
                  <dt>Loves</dt>
                  <dd>
                    <ul>
                      {loves.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              {c.dreams && (
                <div>
                  <dt>Dreams</dt>
                  <dd>{c.dreams}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
        {c.quote && (
          <figure className="ee-quote" data-reveal>
            <blockquote>{c.quote}</blockquote>
            {c.quoteBy && <figcaption>{c.quoteBy}</figcaption>}
          </figure>
        )}
      </div>
    </Sec>
  );
}

function Interlude() {
  return (
    <Sec id="interlude" stock="night" label={SECTION_LABELS.interlude} className="ee-interlude">
      <Png n="moon" className="ee-inter-moon" />
      <p className="ee-inter-line" data-reveal>
        {D.interlude.line}
      </p>
      <Png n="butterfly-05" className="ee-inter-bf a" />
      <Png n="butterfly-07" className="ee-inter-bf b" />
      <div className="ee-inter-land" aria-hidden="true">
        <Png n="castle-1-mountains" className="m" />
        <Png n="castle-3-forest-left" className="l" />
        <Png n="castle-4-forest-right" className="r" />
      </div>
    </Sec>
  );
}

const GROW: Tone[] = ['pearl', 'lavender', 'blue', 'blush', 'lavender', 'gold'];

/** Eighteen years on one long strip; the butterfly grows with her. */
function Timeline() {
  const tl = D.timeline;
  const n = tl.milestones.length;
  const track = useRef<HTMLOListElement>(null);
  const slide = (d: number) => track.current?.scrollBy({ left: d * track.current.clientWidth * 0.75, behavior: reduced() ? 'auto' : 'smooth' });
  return (
    <Sec id="timeline" stock="ivory" label={SECTION_LABELS.timeline} className="ee-growth">
      <div className="ee-in">
        <header className="ee-growth-head" data-reveal>
          <h2 className="ee-title">{tl.title}</h2>
          <p>{tl.subtitle}</p>
          <div className="ee-arrows">
            <button onClick={() => slide(-1)} aria-label="Earlier years">
              <ChevronLeft size={22} />
            </button>
            <button onClick={() => slide(1)} aria-label="Later years">
              <ChevronRight size={22} />
            </button>
          </div>
        </header>
      </div>
      <ol className="ee-strip" ref={track} tabIndex={0} aria-label={tl.title}>
        {tl.milestones.map((m, i) => (
          <li key={i} style={{ ['--g' as string]: n < 2 ? 1 : i / (n - 1) } as CSSProperties}>
            <div className="ee-strip-bf" aria-hidden="true">
              <Png n={BF[GROW[i % GROW.length]]} />
            </div>
            <div className="ee-strip-card">
              <p className="ee-strip-age">{m.age}</p>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
              {m.quote && <blockquote>{m.quote}</blockquote>}
              {m.family && <p className="ee-strip-family">{m.family}</p>}
            </div>
          </li>
        ))}
        <li className="ee-strip-end">
          <Butterfly tone="gold" flap />
          <p>{tl.finale}</p>
        </li>
      </ol>
    </Sec>
  );
}

// ── the night ───────────────────────────────────────────────────────────────

/** Four pages of a tear-off calendar. */
function TearOff() {
  const cd = useCountdown(invitation.wedding.iso);
  if (cd.done) return <p className="ee-arrived">{D.event.arrived}</p>;
  const parts = [
    [String(cd.days), cd.days === 1 ? 'day' : 'days'],
    [two(cd.hours), 'hours'],
    [two(cd.minutes), 'minutes'],
    [two(cd.seconds), 'seconds'],
  ];
  return (
    <div className="ee-tearoff" role="timer" aria-label={`${cd.days} days and ${cd.hours} hours to go`}>
      {parts.map(([v, u], i) => (
        <div key={i}>
          <b>{v}</b>
          <span>{u}</span>
        </div>
      ))}
    </div>
  );
}

function EventPage() {
  const w = invitation.wedding;
  const v = invitation.details.ceremony;
  const rec = invitation.details.reception;
  return (
    <Sec id="event" stock="plum" label={SECTION_LABELS.event} className="ee-event">
      <Png n="moon" className="ee-event-moon" />
      <Png n="floral-garland" className="ee-event-garland" />
      <div className="ee-in">
        <h2 className="ee-title" data-reveal>
          {D.event.title}
        </h2>
        <p className="ee-event-ask">
          {invitation.wording.together}, {fullName()} {invitation.wording.invite}.
        </p>
        <div className="ee-date" data-reveal>
          <strong>{Number(w.day)}</strong>
          <p>
            <b>{w.month}</b>
            <span>
              {w.weekday}, {w.year}
            </span>
            <span>{w.timeWords}</span>
          </p>
        </div>
        <dl className="ee-facts">
          <div>
            <dt>Where</dt>
            <dd>
              {v.name}
              <small>{v.address.join(', ')}</small>
            </dd>
          </div>
          {D.event.arrival && (
            <div>
              <dt>Guests arrive</dt>
              <dd>{D.event.arrival}</dd>
            </div>
          )}
          <div>
            <dt>The program begins</dt>
            <dd>
              {clock()}
              {D.event.timezone && <small>{D.event.timezone}</small>}
            </dd>
          </div>
          {rec.name && (
            <div>
              <dt>{rec.label || 'Reception'}</dt>
              <dd>{rec.name}</dd>
            </div>
          )}
        </dl>
        <TearOff />
        <div className="ee-actions">
          <a className="ee-btn is-solid" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
            <CalendarPlus size={16} /> Add to Google Calendar
          </a>
          <button className="ee-btn" onClick={downloadIcs}>
            <CalendarPlus size={16} /> Apple or Outlook calendar
          </button>
        </div>
      </div>
    </Sec>
  );
}

/** Her court, standing in a row on one shelf: tap an object to turn to its page. */
function Treasures() {
  const list = D.traditions.filter((t) => t.visible && t.participants.some((p) => !p.hidden && p.name.trim()));
  return (
    <Sec id="treasures" stock="ivory" label={SECTION_LABELS.treasures} className="ee-court">
      <div className="ee-in">
        <header data-reveal>
          <h2 className="ee-title">{D.treasures.title}</h2>
          <p>{D.treasures.text}</p>
        </header>
        <ul className="ee-shelf" data-reveal>
          {list.map((t) => (
            <li key={t.id}>
              <button className={`is-${t.id}`} onClick={() => scrollToId(`ee-${t.id}`)}>
                <span className="ee-shelf-art">
                  <Png n={PROP[t.id]} />
                </span>
                <b>{t.title}</b>
                <span>{t.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Sec>
  );
}

const isTradition = (title: string) => /\b18\b/.test(title);

function Program() {
  const items = D.program.items.filter((x) => !x.hidden && x.title.trim());
  return (
    <Sec id="program" stock="blush" label={SECTION_LABELS.program} className="ee-program">
      <Png n="butterfly-07" className="ee-program-bf" />
      <div className="ee-in ee-split">
        <header data-reveal>
          <h2 className="ee-title">{D.program.title}</h2>
          <p>{D.program.subtitle}</p>
        </header>
        <ol className="ee-times">
          {items.map((x, i) => (
            <li key={i} className={isTradition(x.title) ? 'is-tradition' : ''}>
              <time>{x.time}</time>
              <span>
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

// ── film (only when a video is uploaded) ────────────────────────────────────

function Film() {
  const f = D.film;
  const c = D.celebrant;
  const [open, setOpen] = useState<{ src: string; title: string; captions?: string } | null>(null);
  return (
    <Sec id="film" stock="night" label={SECTION_LABELS.film} className="ee-film">
      <div className="ee-in">
        <h2 className="ee-title">{f.title}</h2>
        <p>{f.description}</p>
        <div className="ee-actions">
          {f.video && (
            <button className="ee-btn is-solid" onClick={() => setOpen({ src: f.video, title: f.title, captions: f.captions })}>
              <Play size={16} /> Watch the film{f.duration ? ` (${f.duration})` : ''}
            </button>
          )}
          {c.messageVideo && (
            <button className="ee-btn" onClick={() => setOpen({ src: c.messageVideo, title: `A message from ${name()}`, captions: c.messageVideoCaption })}>
              <Play size={16} /> A message from {name()}
            </button>
          )}
        </div>
        {open && (
          <div className="ee-screen" role="region" aria-label={open.title}>
            <video key={open.src} src={open.src} controls autoPlay playsInline>
              {open.captions && <track kind="captions" src={open.captions} srcLang="en" label="English" default />}
            </video>
            <button className="ee-textbtn" onClick={() => setOpen(null)}>
              Close the film
            </button>
          </div>
        )}
      </div>
    </Sec>
  );
}

// ── the practical pages ─────────────────────────────────────────────────────

function Venue() {
  const v = invitation.details.ceremony;
  const x = D.venue;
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
    <Sec id="venue" stock="ivory" label={SECTION_LABELS.venue} className="ee-venue">
      <div className="ee-in">
        <h2 className="ee-title" data-reveal>
          {invitation.details.heading || 'Where the Magic Happens'}
        </h2>
        <div className="ee-postcard" data-reveal>
          <div className="ee-postcard-view" aria-hidden="true">
            <Png n="castle-1-mountains-dawn" className="m" />
            <Png n="castle-2-castle-dawn" className="c" />
          </div>
          <Png n={BF.gold} className="ee-postcard-stamp" />
          <div className="ee-postcard-back">
            <p>{x.hall || v.label}</p>
            <h3>{v.name}</h3>
            <p>{v.address.join(', ')}</p>
          </div>
        </div>
        <div className="ee-actions">
          <a className="ee-btn is-solid" href={mapsLink(v)} target="_blank" rel="noreferrer">
            <MapPin size={16} /> Open in Maps
          </a>
          <a className="ee-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer">
            <Navigation size={16} /> Directions
          </a>
          <button className="ee-btn" onClick={copy}>
            {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Address copied' : 'Copy address'}
          </button>
          {x.map && (
            <button className="ee-btn" onClick={() => setMap((m) => !m)} aria-expanded={map}>
              {map ? 'Hide the map' : 'Show the map'}
            </button>
          )}
        </div>
        {map && <iframe className="ee-map" title={`Map of ${v.name}`} loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`} />}
        {(extras.length > 0 || x.website) && (
          <dl className="ee-facts">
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
    </Sec>
  );
}

function Dress() {
  const dc = invitation.dressCode;
  const x = D.dress;
  const groups = [dc.ladies, dc.gentlemen, ...x.groups].filter((g) => g.text);
  const reminders = x.reminders.filter(Boolean);
  const chips = (list: { name: string; hex: string }[]) => (
    <dd className="ee-chips">
      {list.map((s) => (
        <span key={s.name}>
          <i style={{ background: s.hex }} aria-hidden="true" />
          {s.name}
        </span>
      ))}
    </dd>
  );
  return (
    <Sec id="dress" stock="lilac" label={SECTION_LABELS.dress} className="ee-dress">
      <div className="ee-in">
        <header data-reveal>
          <h2 className="ee-title">{dc.heading}</h2>
          <p>{dc.style}</p>
        </header>
        {dc.palette.length > 0 && (
          <ul className="ee-swatches" data-reveal aria-label={dc.paletteLabel || 'The palette'}>
            {dc.palette.map((s, i) => (
              <li key={s.name} style={{ ['--c' as string]: s.hex, ['--k' as string]: i } as CSSProperties}>
                <span>{s.name}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="ee-split">
          <dl className="ee-facts">
            {groups.map((g) => (
              <div key={g.label}>
                <dt>{g.label}</dt>
                <dd>{g.text}</dd>
              </div>
            ))}
          </dl>
          <div>
            <dl className="ee-facts">
              {x.reserved.length > 0 && (
                <div>
                  <dt>{x.reservedNote}</dt>
                  {chips(x.reserved)}
                </div>
              )}
              {dc.avoid.length > 0 && (
                <div>
                  <dt>{dc.avoidLabel}</dt>
                  {chips(dc.avoid)}
                </div>
              )}
            </dl>
            {dc.note && <p>{dc.note}</p>}
            {reminders.length > 0 && (
              <ul className="ee-reminders">
                {reminders.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Sec>
  );
}

// ── wishes, pinned to the page ──────────────────────────────────────────────

const WINGS: { id: Tone; label: string }[] = [
  { id: 'lavender', label: 'Lavender' },
  { id: 'blush', label: 'Blush' },
  { id: 'blue', label: 'Moonlight blue' },
  { id: 'gold', label: 'Champagne' },
];

function Wishes() {
  const gb = invitation.guestbook;
  const [mine, setMine] = useState(myEntries);
  const [nm, setNm] = useState(guest.name);
  const [rel, setRel] = useState('');
  const [msg, setMsg] = useState('');
  const [share, setShare] = useState(false);
  const [wing, setWing] = useState<Tone>('lavender');
  const [errs, setErrs] = useState<{ name?: string; message?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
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
    chime('done');
    setMsg('');
    setSent(true);
    setMine(myEntries());
  };

  return (
    <Sec id="wishes" stock="blush" label={SECTION_LABELS.wishes} className="ee-wishes">
      <div className="ee-in ee-split">
        <div>
          <header data-reveal>
            <h2 className="ee-title">{gb.heading}</h2>
            <p>{gb.sub}</p>
          </header>
          <ul className="ee-pinned" aria-label="Your wishes">
            {mine.map((m, i) => (
              <li key={i}>
                <Butterfly tone={i === mine.length - 1 && sent ? wing : WINGS[i % WINGS.length].id} flap />
                <p>{m.message}</p>
                <span>{m.name}</span>
              </li>
            ))}
            {mine.length === 0 && (
              <li className="is-blank">
                <p>Your wish will be pinned here.</p>
              </li>
            )}
          </ul>
        </div>
        <form className="ee-card" onSubmit={submit} noValidate>
          {full ? (
            <p className="ee-card-msg">You’ve left her some beautiful wishes. Thank you.</p>
          ) : (
            <>
              <label className="ee-field">
                <span>Your name</span>
                <input value={nm} onChange={(e) => setNm(e.target.value)} maxLength={60} autoComplete="name" aria-invalid={!!errs.name} />
                {errs.name && <em role="alert">{errs.name}</em>}
              </label>
              <label className="ee-field">
                <span>How you know her</span>
                <input value={rel} onChange={(e) => setRel(e.target.value)} maxLength={30} placeholder="Tita, classmate, choir mate…" />
              </label>
              <label className="ee-field">
                <span>Your wish</span>
                <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} maxLength={600} placeholder={gb.placeholder} aria-invalid={!!errs.message} />
                {errs.message && <em role="alert">{errs.message}</em>}
              </label>
              <fieldset className="ee-wings">
                <legend>Choose your butterfly</legend>
                {WINGS.map((c) => (
                  <label key={c.id} className={wing === c.id ? 'is-on' : ''}>
                    <input type="radio" name="wing" checked={wing === c.id} onChange={() => setWing(c.id)} aria-label={c.label} />
                    <Butterfly tone={c.id} />
                  </label>
                ))}
              </fieldset>
              <label className="ee-check">
                <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
                <span>{gb.shareLabel}</span>
              </label>
              {errs.form && <em role="alert">{errs.form}</em>}
              <button className="ee-btn is-solid" disabled={busy}>
                {busy ? 'Sending your wish…' : gb.submitLabel}
              </button>
              <p className="ee-fine">{gb.privacyNote}</p>
            </>
          )}
          {sent && (
            <p className="ee-card-msg" role="status">
              {gb.thanks}
            </p>
          )}
        </form>
      </div>
    </Sec>
  );
}

// ── RSVP: one reply card ────────────────────────────────────────────────────

function Rsvp() {
  const r = invitation.rsvp;
  const o = D.rsvpOptions;
  const max = Math.max(1, guest.seats);
  const [reply, setReply] = useState<StoredReply | null>(getDeviceReply);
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

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (attending === null) return setErrs({ attending: 'Choose whether you can attend.' });
    const input = { name: nm, attending, guests: count, message: composed() };
    const er: Record<string, string> = { ...validate(input, max) };
    if (er.message) er.message = 'Your notes are a little long. Please shorten them.';
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const res = await submitRsvp(input);
    setBusy(false);
    if (!res.ok) return setErrs({ form: res.message.replace('the couple', 'her family') });
    chime('done');
    setReply(res.reply);
    requestAnimationFrame(() => scrollToId('ee-rsvp'));
  };
  const setN = (n: number) => {
    setCount(n);
    setCompanions((c) => Array.from({ length: n - 1 }, (_, i) => c[i] ?? ''));
  };

  return (
    <Sec id="rsvp" stock="plum" label={SECTION_LABELS.rsvp} className="ee-rsvp">
      <Png n="butterfly-05" className="ee-rsvp-bf" />
      <div className="ee-in ee-split">
        <header data-reveal>
          <h2 className="ee-title">{r.heading}</h2>
          {r.deadline && <p>Kindly reply by {r.deadline}</p>}
        </header>
        <form className="ee-card is-reply" onSubmit={send} noValidate>
          <Png n={reply ? 'wax-seal' : 'wax-seal-broken'} className="ee-card-seal" />
          {!isLive() && <p className="ee-fine">{o.demoNote}</p>}
          {reply ? (
            <div role="status">
              <p className="ee-card-msg">{(reply.attending ? r.thankYouAccept : r.thankYouDecline).replace('{name}', reply.name.split(' ')[0])}</p>
              <p>{reply.attending ? `${reply.guests} ${reply.guests === 1 ? 'seat' : 'seats'} saved for you` : r.alreadyReplied}</p>
            </div>
          ) : (
            <>
              <label className="ee-field">
                <span>Your full name</span>
                <input value={nm} onChange={(e) => setNm(e.target.value)} readOnly={!!guest.name} maxLength={80} autoComplete="name" aria-invalid={!!errs.name} />
                {errs.name && <em role="alert">{errs.name}</em>}
              </label>
              {o.askContact && (
                <label className="ee-field">
                  <span>Email or mobile number</span>
                  <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={80} autoComplete="email" />
                </label>
              )}
              <fieldset className="ee-attend">
                <legend>Will you attend?</legend>
                {[true, false].map((a) => (
                  <label key={String(a)} className={attending === a ? 'is-on' : ''}>
                    <input type="radio" name="attend" checked={attending === a} onChange={() => setAttending(a)} />
                    {a ? r.acceptLabel : r.declineLabel}
                  </label>
                ))}
                {errs.attending && <em role="alert">{errs.attending}</em>}
              </fieldset>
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
                    {errs.guests && <em role="alert">{errs.guests}</em>}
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
                {errs.message && <em role="alert">{errs.message}</em>}
              </label>
              {errs.form && <em role="alert">{errs.form}</em>}
              <button className="ee-btn is-solid" disabled={busy}>
                {busy ? 'Sending your reply…' : r.submitLabel}
              </button>
            </>
          )}
        </form>
      </div>
    </Sec>
  );
}

// ── the last page ───────────────────────────────────────────────────────────

const FLOCK: Tone[] = ['gold', 'blush', 'lavender', 'blue', 'pearl', 'blush'];

function Finale() {
  const f = D.finale;
  const [flock, setFlock] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const release = () => {
    setFlock(Date.now());
    chime('done');
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlock(0), 5800);
  };
  return (
    <Sec id="finale" stock="ivory" label={SECTION_LABELS.finale} className="ee-finale">
      <div className="ee-in">
        <h2 className="ee-title" data-reveal>
          {f.title}
        </h2>
        <div className="ee-fin-lines" data-reveal>
          {f.lines.filter(Boolean).map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
        <p className="ee-fin-closing">{invitation.wording.closing}</p>
        <p className="ee-signature">{name()}</p>
        <p className="ee-fine">
          {f.subtitle}, {invitation.wedding.short}
        </p>
        <div className="ee-actions">
          <button className="ee-btn is-solid" onClick={() => scrollToId('ee-rsvp')}>
            Reply to the invitation
          </button>
          {!reduced() && (
            <button className="ee-btn" onClick={release} disabled={flock > 0}>
              Set eighteen butterflies free
            </button>
          )}
          <button className="ee-btn" onClick={() => scrollToId('ee-hero')}>
            Back to page one
          </button>
        </div>
      </div>
      <div className="ee-dawn" aria-hidden="true">
        <Png n="castle-1-mountains-dawn" className="m" />
        <Png n="castle-2-castle-dawn" className="c" />
        <Png n="castle-3-forest-left" className="l" />
        <Png n="castle-4-forest-right" className="r" />
        <Png n="castle-5-foreground" className="f" />
      </div>
      {flock > 0 && (
        <div className="ee-flock" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={`${flock}-${i}`} style={{ left: `${(i * 53) % 92}%`, width: 34 + (i % 3) * 16, animationDelay: `${i * 90}ms`, ['--dx' as string]: `${((i * 29) % 40) - 20}vw` } as CSSProperties}>
              <Butterfly tone={FLOCK[i % FLOCK.length]} flap eager />
            </span>
          ))}
        </div>
      )}
    </Sec>
  );
}

// ── navigation ──────────────────────────────────────────────────────────────

/** The paper each page is cut from, so the contents list reads as index tabs. */
const STOCK: Record<SectionId, Stock> = {
  hero: 'ivory', intro: 'lilac', interlude: 'night', timeline: 'ivory', event: 'plum', treasures: 'ivory',
  roses: 'rose', whiteRoses: 'sage', candles: 'ink', balloons: 'powder', blueBills: 'sapphire', bills: 'gold', toasts: 'wine',
  program: 'blush', film: 'night', venue: 'ivory', dress: 'lilac', wishes: 'blush', rsvp: 'plum', finale: 'ivory',
};

function Nav({ sections, current, onMusic, playing }: { sections: SectionId[]; current: SectionId; onMusic: () => void; playing: boolean }) {
  const [menu, setMenu] = useState(false);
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
  const byId = traditionsById();
  return (
    <>
      <nav className="ee-bar-nav" aria-label="Invitation">
        <button onClick={() => setMenu(true)} aria-expanded={menu} aria-label={`Contents. Now on ${labelFor(current)}`}>
          <List size={18} />
          <span>{labelFor(current)}</span>
        </button>
        <button onClick={onMusic} aria-pressed={playing} aria-label={playing ? 'Pause music' : 'Play music'}>
          {playing ? <Pause size={17} /> : <Music2 size={17} />}
        </button>
        <button className="is-rsvp" onClick={() => go('rsvp')}>
          RSVP
        </button>
      </nav>
      {menu && (
        <div className="ee-veil is-index" onClick={() => setMenu(false)}>
          <div className="ee-index" role="dialog" aria-modal="true" aria-label="Contents" onClick={(e) => e.stopPropagation()}>
            <button className="ee-x" onClick={() => setMenu(false)} aria-label="Close contents" autoFocus>
              <X size={18} />
            </button>
            <p>{fullName()}</p>
            <ol>
              {sections.map((s) => (
                <li key={s} className={`on-${STOCK[s]}`} style={{ ['--acc' as string]: byId.get(s as Tradition['id'])?.accent } as CSSProperties}>
                  <button onClick={() => go(s)} aria-current={s === current ? 'location' : undefined}>
                    {labelFor(s)}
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

// ── the app ─────────────────────────────────────────────────────────────────

export default function EighteenthApp() {
  useFonts('family=Rozha+One&family=Figtree:ital,wght@0,400;0,500;0,600;1,500&family=Pinyon+Script');
  const sections = useSections();
  const scroller = useRef<HTMLDivElement>(null);
  const music = useAmbientMusic();
  const [open, setOpen] = useState(() => {
    try {
      return sessionStorage.getItem(OPENED_KEY()) === '1';
    } catch {
      return false;
    }
  });
  const [current, setCurrent] = useState<SectionId>('hero');
  useReveal(scroller, []);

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

  const enter = useCallback(() => {
    try {
      sessionStorage.setItem(OPENED_KEY(), '1');
    } catch {
      /* private mode */
    }
    setOpen(true);
  }, []);
  const openCover = () => {
    // breaking the seal is a user gesture, so music may start here if wanted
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

  // lay the pages over one another: each sheet holds still once its foot reaches
  // the bottom of the screen, while the next slides across it
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const sheets = [...sc.querySelectorAll<HTMLElement>('.ee-sheet')];
    const set = () => sheets.forEach((s) => (s.style.top = `${Math.min(0, sc.clientHeight - s.offsetHeight)}px`));
    const ro = new ResizeObserver(set);
    ro.observe(sc);
    sheets.forEach((s) => ro.observe(s));
    return () => ro.disconnect();
  }, [sections]);

  // which page is on top
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      let now: SectionId = 'hero';
      sc.querySelectorAll<HTMLElement>('.ee-anchor').forEach((a) => {
        if (a.getBoundingClientRect().top <= window.innerHeight * 0.5) now = a.dataset.sec as SectionId;
      });
      setCurrent(now);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    sc.addEventListener('scroll', on, { passive: true });
    return () => {
      sc.removeEventListener('scroll', on);
      cancelAnimationFrame(raf);
    };
  }, []);

  const byId = traditionsById();
  const render = (s: SectionId) => {
    const t = byId.get(s as Tradition['id']);
    if (t) {
      const View = TRADITION_VIEWS[t.id];
      return <View key={s} t={t} />;
    }
    switch (s) {
      case 'hero':
        return <Hero key={s} />;
      case 'intro':
        return <Intro key={s} />;
      case 'interlude':
        return <Interlude key={s} />;
      case 'timeline':
        return <Timeline key={s} />;
      case 'event':
        return <EventPage key={s} />;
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
    <div className={`ee-root ${open ? 'is-open' : 'is-gate'}`} style={ART_VARS}>
      <div className="ee-scroll" ref={scroller}>
        {/* kept out of reach of the keyboard while the cover is shut */}
        <main style={open ? undefined : { visibility: 'hidden' }}>{sections.map(render)}</main>
      </div>
      {open && <Nav sections={sections} current={current} onMusic={toggleMusic} playing={music.playing} />}
      {!open && <Cover onOpen={openCover} onSkip={enter} />}
    </div>
  );
}
