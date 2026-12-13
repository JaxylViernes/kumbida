/**
 * THE EDIT — the wedding as a fashion magazine.
 * Opening: a magazine cover ("The Wedding Issue") that swings open like a real issue.
 * Inside: a free-scrolling editorial — contents, a letter from the couple, an
 * interview, a photo shoot, "What to Wear", credits and a tear-off reply card.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowUpRight, Music2, Pause, Scissors } from 'lucide-react';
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
import './edit.css';

const MONTH = () => inv.wedding.month.toUpperCase();
const issueTitle = () => (phase === 'after' ? inv.thankYou.envelopeTitle : inv.wording.envelopeTitle);

/** A barcode made of stripes, seeded by the date so every issue has its own. */
function Barcode({ label }: { label: string }) {
  const bars = useMemo(() => {
    let x = 7;
    const seed = label.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return Array.from({ length: 34 }, (_, i) => {
      const w = ((seed * (i + 3)) % 3) + 1;
      const bar = { x, w };
      x += w + (((seed + i) % 2) + 1);
      return bar;
    });
  }, [label]);
  const width = bars[bars.length - 1].x + 8;
  return (
    <div className="ed-barcode" aria-hidden="true">
      <svg viewBox={`0 0 ${width} 40`} preserveAspectRatio="none">
        {bars.map((b, i) => (
          <rect key={i} x={b.x} y="0" width={b.w} height="40" />
        ))}
      </svg>
      <span>{label}</span>
    </div>
  );
}

// ── Cover ───────────────────────────────────────────────────────────────────

/**
 * The cover. Swipe it from the right edge like a real magazine (it follows your
 * finger), or just tap — past a quarter of the way, it swings open.
 */
function Cover({ stage, onOpen }: { stage: 'closed' | 'opening' | 'open'; onOpen: () => void }) {
  const [a, b] = inv.couple.initials;
  const ref = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; p: number; moved: boolean } | null>(null);

  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (stage !== 'closed') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, p: 0, moved: false };
    e.currentTarget.style.transition = 'none';
  };
  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = d.x - e.clientX;
    if (Math.abs(dx) > 6) d.moved = true;
    d.p = Math.max(0, Math.min(1, dx / (e.currentTarget.clientWidth * 0.75)));
    e.currentTarget.style.transform = `rotateY(${(-d.p * 100).toFixed(1)}deg)`;
    e.currentTarget.style.boxShadow = `${(d.p * 40).toFixed(0)}px 0 ${(d.p * 80).toFixed(0)}px rgb(0 0 0 / ${(d.p * 0.5).toFixed(2)})`;
  };
  const up = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const el = e.currentTarget;
    el.style.transition = '';
    el.style.transform = '';
    el.style.boxShadow = '';
    if (!d.moved || d.p > 0.25) onOpen();
  };

  return (
    <div className={`ed-cover-wrap is-${stage}`}>
      <span className="ed-pages" aria-hidden="true" />
      <button
        ref={ref}
        type="button"
        data-open
        className="ed-cover"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={(e) => e.detail === 0 && onOpen()}
        disabled={stage !== 'closed'}
        aria-label="Open the issue"
      >
        <img src={inv.intro.poster} alt="" className="ed-cover-photo" draggable={false} />
        <span className="ed-cover-shade" />
        <span className="ed-strip">
          <span>{issueTitle()}</span>
          <span>No. 01</span>
          <span>
            {MONTH()} {inv.wedding.year}
          </span>
        </span>
        <span className="ed-masthead">
          {a}
          <i>&amp;</i>
          {b}
        </span>
        <span className="ed-lines ed-lines-left">
          <span>
            <b>Exclusive</b> The proposal, in their own words
          </span>
          <span>
            <b>What to wear</b> {inv.dressCode.style}
          </span>
          <span>
            <b>Where</b> {inv.wedding.venueShort}, {inv.wedding.cityShort}
          </span>
        </span>
        <span className="ed-sticker">
          <span>You’re</span>
          <span>invited</span>
        </span>
        <span className="ed-coverline">
          <span className="ed-coverline-names">
            {inv.couple.one.first} &amp; {inv.couple.two.first}
          </span>
          <span className="ed-coverline-big">Say yes.</span>
        </span>
        <span className="ed-cover-foot">
          <Barcode label={inv.wedding.short} />
          <span className="ed-open-hint">← Swipe to open</span>
        </span>
        <span className="ed-belly" aria-hidden="true">
          <span>Collector’s edition</span>
          <b>{guest.name ? `Reserved for ${guest.name}` : 'Strictly by invitation'}</b>
          <span>No. 001 / 150</span>
        </span>
        <span className="ed-gloss" aria-hidden="true" />
      </button>
    </div>
  );
}

/** A scrolling news ticker. */
function Ticker({ tone = 'red' }: { tone?: 'red' | 'ink' }) {
  const c = inv.couple;
  const items = [
    `Breaking: ${c.one.first} & ${c.two.first} to wed`,
    `${inv.wedding.weekday} ${inv.wedding.month} ${inv.wedding.day}`,
    `${inv.wedding.venueShort}, ${inv.wedding.cityShort}`,
    `Dress code: ${inv.dressCode.style}`,
    phase === 'after' ? 'Thank you for coming' : `RSVP by ${inv.rsvp.deadline}`,
  ];
  const line = items.join('   ✦   ') + '   ✦   ';
  return (
    <div className={`ed-ticker is-${tone}`} aria-hidden="true">
      <div className="ed-ticker-track">
        <span>{line}</span>
        <span>{line}</span>
      </div>
    </div>
  );
}

// ── Inside ──────────────────────────────────────────────────────────────────

function Section({ id, n, kicker, title, children, dark = false }: { id: string; n: string; kicker: string; title?: ReactNode; children: ReactNode; dark?: boolean }) {
  return (
    <section id={`ed-${id}`} className={`ed-section${dark ? ' is-dark' : ''}`}>
      <span className="ed-folio" aria-hidden="true">
        {n} — {issueTitle()} — {inv.couple.one.first} &amp; {inv.couple.two.first}
      </span>
      <header className="ed-sec-head" data-reveal>
        <span className="ed-mono">{n}</span>
        <span className="ed-mono">{kicker}</span>
      </header>
      {title && (
        <h2 className="ed-title" data-reveal>
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

type Entry = { id: string; label: string; page: string };

function Contents({ entries }: { entries: Entry[] }) {
  return (
    <section className="ed-section ed-contents">
      <p className="ed-mono" data-reveal>
        {issueTitle()} · No. 01 · {MONTH()} {inv.wedding.year}
      </p>
      <h2 className="ed-title ed-title-xl" data-reveal>
        In this issue
      </h2>
      <ol className="ed-toc">
        {entries.map((e, i) => (
          <li key={e.id} data-reveal style={{ ['--i' as string]: i }}>
            <button type="button" onClick={() => document.getElementById(`ed-${e.id}`)?.scrollIntoView({ behavior: 'smooth' })}>
              <span className="ed-toc-page">{e.page}</span>
              <span className="ed-toc-label">{e.label}</span>
              <ArrowUpRight size={16} />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Letter() {
  const w = inv.wedding;
  const greet = guest.name ? `Dear ${guest.name},` : 'Dear reader,';
  return (
    <Section id="letter" n="04" kicker="Editor’s letter" title={<>A letter from the couple</>}>
      <div className="ed-letter" data-reveal>
        <p className="ed-greet">{greet}</p>
        <p className="ed-dropcap">
          {inv.wording.together}, {inv.couple.one.full} and {inv.couple.two.full} {inv.wording.invite} on {w.weekday}, {w.month}{' '}
          {w.day}, {w.year} — {w.timeWords} — at {w.venueShort}, {w.cityShort}.
        </p>
        <p>{phase === 'after' ? inv.thankYou.message : inv.wording.closing}</p>
        <p className="ed-sign">
          {inv.wording.closingSignoff}
          <br />
          <span>
            {inv.couple.one.first} &amp; {inv.couple.two.first}
          </span>
        </p>
      </div>
    </Section>
  );
}

function TheDate({ active }: { active: boolean }) {
  const c = useCountdown(inv.wedding.iso, active);
  const [mm, dd, yy] = inv.wedding.short.split('.');
  const day = phase === 'day';
  return (
    <Section id="date" n="08" kicker={inv.calendar.heading} dark>
      <p className="ed-bigdate" data-reveal aria-label={inv.calendar.eventTitle}>
        <span>{mm}</span>
        <span>{dd}</span>
        <span>{yy}</span>
      </p>
      {day ? (
        <div data-reveal>
          <p className="ed-title">{inv.weddingDay.greeting}</p>
          <p className="ed-body">{inv.weddingDay.sub}</p>
        </div>
      ) : (
        !c.done && (
          <p className="ed-mono ed-tminus" data-reveal>
            T-minus {c.days}d {two(c.hours)}h {two(c.minutes)}m {two(c.seconds)}s
          </p>
        )
      )}
      <p className="ed-body" data-reveal>
        {inv.wedding.weekday}, {inv.wedding.month} {inv.wedding.day} · {inv.details.ceremony.time} · {inv.wedding.venueShort}
      </p>
      <div className="ed-row" data-reveal>
        <a className="ed-btn is-light" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
        <button type="button" className="ed-btn is-light" onClick={downloadIcs}>
          Apple / Outlook
        </button>
      </div>
    </Section>
  );
}

function Interview() {
  const s = inv.story;
  return (
    <Section id="interview" n="12" kicker="The cover story" title={s.heading}>
      <p className="ed-standfirst" data-reveal>
        {s.subheading}
      </p>
      <div className="ed-qa">
        {s.moments.map((m, i) => (
          <div key={m.title} className="ed-q" data-reveal>
            <p className="ed-qq">
              <span>Q.</span> {m.title}
            </p>
            <p className="ed-body">
              <span className="ed-who">{m.when}:</span> {m.text}
            </p>
            {i % 2 === 1 && m.note && <blockquote className="ed-pull">{m.note}</blockquote>}
          </div>
        ))}
      </div>
    </Section>
  );
}

/** Photo prints — tap one to flip it and read the note on the back. */
function Shoot() {
  const photos = [
    ...inv.story.collage.filter((c) => c.photo).map((c) => ({ src: c.photo!, cap: c.caption })),
    ...inv.story.film.filter((f) => f.photo).map((f) => ({ src: f.photo!, cap: f.title, note: f.caption })),
  ].slice(0, 5) as { src: string; cap: string; note?: string }[];
  const [flipped, setFlipped] = useState<number | null>(null);
  return (
    <Section id="shoot" n="18" kicker="The shoot" title={<>Off-duty</>}>
      <p className="ed-mono ed-hint" data-reveal>
        Tap a print to turn it over
      </p>
      <div className="ed-shoot">
        {photos.map((p, i) => (
          <figure key={p.src + i} className={`ed-fig ed-fig-${i}`} data-reveal>
            <button type="button" className={`ed-print${flipped === i ? ' is-flipped' : ''}`} onClick={() => setFlipped(flipped === i ? null : i)} aria-pressed={flipped === i} aria-label={`Photo: ${p.cap}. Tap to flip.`}>
              <span className="ed-print-front">
                <img src={p.src} alt={p.cap} loading="lazy" draggable={false} />
              </span>
              <span className="ed-print-back">
                <span className="ed-hand">{p.note ?? p.cap}</span>
                <span className="ed-mono">
                  {p.cap} · {inv.wedding.short}
                </span>
                <span className="ed-hand-sig">
                  {inv.couple.initials[0]} &amp; {inv.couple.initials[1]} ♡
                </span>
              </span>
            </button>
            <figcaption className="ed-mono">
              Fig. {two(i + 1)} — {p.cap}
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

/** "00:00:07:12" — hours, minutes, seconds, frames (24 fps) */
const timecode = (t: number) => {
  const f = Math.floor((t % 1) * 24);
  const sec = Math.floor(t);
  return `00:${two(Math.floor(sec / 60))}:${two(sec % 60)}:${two(f)}`;
};

/**
 * Behind the scenes: the couple's film in a widescreen letterbox with a
 * running timecode, and a 35mm contact sheet the editor marked up in red.
 */
function Film() {
  const { photos, film } = useMemo(gallery, []);
  const [open, setOpen] = useState<number | null>(null);
  const [tc, setTc] = useState('00:00:00:00');
  const video = useRef<HTMLVideoElement>(null);
  const items = film ? [...photos, film] : photos;

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.4 });
    io.observe(v);
    let raf = 0;
    const tick = () => {
      setTc(timecode(v.currentTime));
      raf = requestAnimationFrame(tick);
    };
    const on = () => (raf = requestAnimationFrame(tick));
    const off = () => cancelAnimationFrame(raf);
    v.addEventListener('play', on);
    v.addEventListener('pause', off);
    return () => {
      io.disconnect();
      off();
      v.removeEventListener('play', on);
      v.removeEventListener('pause', off);
    };
  }, []);

  if (!items.length) return null;
  const pick = Math.min(1, photos.length - 1);
  return (
    <Section id="film" n="20" kicker="Behind the scenes" title={<>The Film</>} dark>
      {film && (
        <figure className="ed-reel" data-reveal>
          <button type="button" className="ed-reel-screen" onClick={() => setOpen(items.length - 1)} aria-label={`Play: ${film.title}`}>
            <video ref={video} src={film.video} poster={film.src} muted loop playsInline preload="none" />
            <span className="ed-reel-hud ed-mono" aria-hidden="true">
              <span className="ed-rec">REC</span>
              <span>{tc}</span>
            </span>
            <span className="ed-reel-hud is-bottom ed-mono" aria-hidden="true">
              <span>SC. 01 — TK. 03</span>
              <span>▶ PLAY WITH SOUND</span>
            </span>
          </button>
          <figcaption>
            <span className="ed-mono">{film.title}</span>
            {film.caption && <span className="ed-reel-cap">{film.caption}</span>}
          </figcaption>
        </figure>
      )}
      {photos.length > 0 && (
        <>
          <p className="ed-mono ed-hint" data-reveal>
            Contact sheet — tap a frame
          </p>
          <div className="ed-sheet" data-reveal>
            <div className="ed-strip-35">
              {photos.map((p, i) => (
                <button key={p.src} type="button" className={`ed-neg${i === pick ? ' is-pick' : ''}`} onClick={() => setOpen(i)} aria-label={`Frame ${i + 1}: ${p.title}`}>
                  <span className="ed-neg-no ed-mono" aria-hidden="true">
                    {12 + i * 2}
                    {i % 2 ? 'A' : ''} ▸
                  </span>
                  <img src={p.src} alt="" loading="lazy" draggable={false} />
                  {i === pick && (
                    <svg className="ed-grease" viewBox="0 0 100 80" aria-hidden="true">
                      <path d="M52 4 C 18 2, 2 22, 6 44 C 10 70, 48 80, 76 72 C 98 64, 100 32, 84 14 C 74 4, 58 2, 40 6" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
            <span className="ed-hand ed-sheet-note" aria-hidden="true">this one ♡</span>
          </div>
        </>
      )}
      {open !== null && <Lightbox items={items} start={open} onClose={() => setOpen(null)} className="ed-lb" />}
    </Section>
  );
}

/** A horoscope column, magazine-style. */
function Forecast() {
  const d = inv.dressCode;
  const last = inv.weddingDay.schedule[inv.weddingDay.schedule.length - 1];
  const rows: [string, string][] = [
    ['Love', '100%, with scattered happy tears'],
    ['Lucky colour', (d.palette[2] ?? d.palette[0])?.name ?? '—'],
    ['Lucky number', inv.wedding.day],
    ['Wear', d.style],
    ['Advice', last ? `Comfortable shoes — ${last.title.toLowerCase()} starts at ${last.time}.` : 'Comfortable shoes.'],
    ['Compatibility', `${inv.couple.one.first} + ${inv.couple.two.first}: off the charts`],
  ];
  return (
    <Section id="forecast" n="28" kicker="Horoscope" title="The Forecast">
      <div className="ed-forecast" data-reveal>
        <div className="ed-forecast-sun" aria-hidden="true">
          <svg viewBox="-50 -50 100 100">
            {Array.from({ length: 16 }, (_, k) => (
              <line key={k} x1="0" y1="-26" x2="0" y2={k % 2 ? -36 : -44} transform={`rotate(${k * 22.5})`} />
            ))}
            <circle r="20" />
            <path d="M-8 -3 q3 -3 6 0 M2 -3 q3 -3 6 0 M-7 7 q7 6 14 0" />
          </svg>
          <p className="ed-mono">
            For {inv.wedding.month} {inv.wedding.day}
            <br />
            All signs
          </p>
        </div>
        <dl>
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt className="ed-mono">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

function WhereWhen() {
  const d = inv.details;
  const venue = (v: typeof d.ceremony) => (
    <div className="ed-venue" data-reveal>
      <p className="ed-mono">{v.label}</p>
      <p className="ed-time">{v.time.split(' ')[0]}</p>
      <p className="ed-vname">{v.name}</p>
      <p className="ed-body">{v.address.join(', ')}</p>
      <a href={mapsLink(v)} target="_blank" rel="noreferrer" className="ed-link">
        {d.directionsLabel} <ArrowUpRight size={14} />
      </a>
    </div>
  );
  return (
    <Section id="where" n="22" kicker="The details" title={d.heading}>
      <div className="ed-venues">
        {venue(d.ceremony)}
        {venue(d.reception)}
      </div>
      <div className="ed-order" data-reveal>
        <p className="ed-mono">{inv.weddingDay.scheduleHeading}</p>
        <ul>
          {inv.weddingDay.schedule.map((s) => (
            <li key={s.time}>
              <span className="ed-mono">{s.time}</span>
              <span>{s.title}</span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/** Readable ink for any background color. */
const inkOn = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.6 ? '#111' : '#f1ede4';
};

function WhatToWear() {
  const d = inv.dressCode;
  const looks = [
    { label: d.ladies.label, text: d.ladies.text, bg: d.palette[0]?.hex ?? '#111' },
    { label: d.gentlemen.label, text: d.gentlemen.text, bg: d.palette[2]?.hex ?? '#d9432b' },
    { label: d.paletteLabel, text: d.palette.map((p) => p.name).join(' · '), bg: d.palette[1]?.hex ?? '#f1ede4' },
  ];
  return (
    <Section id="wear" n="26" kicker="Fashion" title={d.heading}>
      <p className="ed-standfirst" data-reveal>
        {d.style}
      </p>
      <div className="ed-chips" data-reveal>
        {d.palette.map((s, i) => (
          <div key={s.hex} className="ed-chip" style={{ ['--i' as string]: i }}>
            <span style={{ background: s.hex }} />
            <p className="ed-mono">
              {s.name}
              <br />
              {s.hex.toUpperCase()}
            </p>
          </div>
        ))}
      </div>
      <p className="ed-mono ed-hint" data-reveal>
        The lookbook — swipe →
      </p>
      <div className="ed-looks" data-reveal>
        {looks.map((l, i) => (
          <article key={l.label} className="ed-look" style={{ background: l.bg, color: inkOn(l.bg) }}>
            <p className="ed-mono">Look {two(i + 1)}</p>
            <h3>{l.label}</h3>
            <p>{l.text}</p>
            <span className="ed-look-num">{two(i + 1)}</span>
          </article>
        ))}
      </div>
      <div className="ed-avoid" data-reveal>
        <p className="ed-mono">{d.avoidLabel}</p>
        <div>
          {d.avoid.map((s) => (
            <span key={s.hex}>
              <i style={{ background: s.hex }} />
              {s.name}
            </span>
          ))}
        </div>
        <p className="ed-body">{d.note}</p>
      </div>
    </Section>
  );
}

function Credits() {
  const e = inv.entourage;
  const row = (title: string, real: string, names: string[]) => (
    <div className="ed-credit" data-reveal key={title + real}>
      <p className="ed-credit-role">
        {title}
        {real && <span> · {real}</span>}
      </p>
      {names.map((n) => (
        <p key={n} className="ed-credit-name">
          {n}
        </p>
      ))}
    </div>
  );
  return (
    <Section id="credits" n="30" kicker="Masthead" title={e.heading}>
      <div className="ed-credits">
        {row('Editors-in-chief', 'The couple', [inv.couple.one.full, inv.couple.two.full])}
        {row('Publishers', e.parents.oneLabel, e.parents.one)}
        {row('Publishers', e.parents.twoLabel, e.parents.two)}
        {row('Managing editor', e.honor.oneLabel, [e.honor.one])}
        {row('Features editor', e.honor.twoLabel, [e.honor.two])}
        {row('Contributing editors', e.attendants.oneLabel, e.attendants.one)}
        {row('Contributing editors', e.attendants.twoLabel, e.attendants.two)}
        {row('Patrons', e.principalSponsorsLabel, e.principalSponsors.flat())}
        {e.secondarySponsors.map((s) => row(s.role, e.secondarySponsorsLabel, s.names))}
      </div>
    </Section>
  );
}

function ReplyCard() {
  const r = inv.rsvp;
  const f = useRsvp();
  // the filled card tears off and flies away before the stamp lands
  const [flying, setFlying] = useState(false);
  useEffect(() => {
    if (!(f.reply && f.fresh)) return;
    setFlying(true);
    const t = window.setTimeout(() => setFlying(false), 1300);
    return () => window.clearTimeout(t);
  }, [f.reply, f.fresh]);
  return (
    <section id="ed-reply" className="ed-section ed-reply-wrap">
      <p className="ed-cut" aria-hidden="true">
        <Scissors size={16} /> <span>cut along the line and return to the couple</span>
      </p>
      <div className="ed-reply" data-reveal>
        <header>
          <p className="ed-mono">34 · Please respond by {r.deadline}</p>
          <h2>{r.heading}</h2>
        </header>
        {flying && (
          <div className="ed-ghost" aria-hidden="true">
            <p className="ed-mono">{r.heading}</p>
            <span />
            <span />
            <span />
          </div>
        )}
        {f.reply ? (
          <div className="ed-received">
            <span className={`ed-stamp${f.fresh ? ' is-late' : ''}`}>Received</span>
            <p className="ed-vname">{f.reply.attending ? r.thankYouAccept : r.thankYouDecline}</p>
            {!f.fresh && <p className="ed-body">{r.alreadyReplied}</p>}
            <p className="ed-mono">— {f.reply.name}</p>
          </div>
        ) : (
          <form
            className="ed-form"
            onSubmit={(e) => {
              e.preventDefault();
              f.submit();
            }}
            noValidate
          >
            <label>
              <span className="ed-mono">Name</span>
              <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" />
              {f.errors.name && <em>{f.errors.name}</em>}
            </label>
            <div className="ed-boxes" role="radiogroup">
              <button type="button" role="radio" aria-checked={f.attending === true} onClick={() => f.setAttending(true)}>
                <i>{f.attending === true ? '✕' : ''}</i> {r.acceptLabel}
              </button>
              <button type="button" role="radio" aria-checked={f.attending === false} onClick={() => f.setAttending(false)}>
                <i>{f.attending === false ? '✕' : ''}</i> {r.declineLabel}
              </button>
            </div>
            {f.errors.attending && <em>{f.errors.attending}</em>}
            {f.attending && f.maxGuests > 1 && (
              <div className="ed-guests">
                <span className="ed-mono">No. of guests</span>
                {Array.from({ length: f.maxGuests }, (_, i) => (
                  <button key={i} type="button" aria-pressed={f.guests === i + 1} onClick={() => f.setGuests(i + 1)}>
                    {i + 1}
                  </button>
                ))}
                {f.errors.guests && <em>{f.errors.guests}</em>}
              </div>
            )}
            <label>
              <span className="ed-mono">Note to the couple (optional)</span>
              <textarea rows={2} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
            </label>
            {f.errors.form && <em>{f.errors.form}</em>}
            <button type="submit" className="ed-btn" disabled={f.status === 'sending'}>
              {f.status === 'sending' ? 'Sending…' : r.submitLabel}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function Letters() {
  const g = inv.guestbook;
  const f = useGuestbook();
  return (
    <Section id="letters" n="36" kicker="Correspondence" title={g.heading}>
      <p className="ed-standfirst" data-reveal>
        {g.sub}
      </p>
      {f.sent || f.full ? (
        <div className="ed-received" data-reveal>
          <span className="ed-stamp">Published</span>
          <p className="ed-vname">{g.thanks}</p>
          {!f.full && (
            <button type="button" className="ed-link" onClick={() => f.setSent(false)}>
              Write another
            </button>
          )}
        </div>
      ) : (
        <form
          className="ed-form ed-letterform"
          data-reveal
          onSubmit={(e) => {
            e.preventDefault();
            f.submit();
          }}
          noValidate
        >
          <textarea rows={5} placeholder={g.placeholder} value={f.message} onChange={(e) => f.setMessage(e.target.value)} aria-label="Your letter" />
          {f.errors.message && <em>{f.errors.message}</em>}
          <label>
            <span className="ed-mono">Signed</span>
            <input value={f.name} onChange={(e) => f.setName(e.target.value)} autoComplete="name" />
            {f.errors.name && <em>{f.errors.name}</em>}
          </label>
          <label className="ed-check">
            <input type="checkbox" checked={f.shareable} onChange={(e) => f.setShareable(e.target.checked)} />
            <span className="ed-body">{g.shareLabel}</span>
          </label>
          {f.errors.form && <em>{f.errors.form}</em>}
          <button type="submit" className="ed-btn" disabled={f.status === 'sending'}>
            {f.status === 'sending' ? 'Sending…' : g.submitLabel}
          </button>
          <p className="ed-mono">{g.privacyNote}</p>
        </form>
      )}
    </Section>
  );
}

function BackCover() {
  return (
    <section className="ed-back">
      <p className="ed-mono">Back page</p>
      <p className="ed-back-big" data-reveal>
        See you
        <br />
        there.
      </p>
      <p className="ed-body" data-reveal>
        {inv.wording.closingSignoff} {inv.couple.one.first} &amp; {inv.couple.two.first}
      </p>
      <div className="ed-back-foot">
        <Barcode label={inv.wedding.short} />
        <p className="ed-mono">Fin.</p>
      </div>
    </section>
  );
}

// ── App ─────────────────────────────────────────────────────────────────────

export default function EditApp() {
  useFonts('family=DM+Mono&family=DM+Sans:wght@400;500&family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700');
  const [stage, setStage] = useState<'closed' | 'opening' | 'open'>('closed');
  const [dateActive, setDateActive] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const music = useAmbientMusic();
  useReveal(scroller, [stage]);

  const entries = useMemo<Entry[]>(() => {
    const list: Entry[] = [
      { id: 'letter', label: 'A letter from the couple', page: '04' },
      { id: 'date', label: phase === 'day' ? 'It’s today' : 'Save the date', page: '08' },
      { id: 'interview', label: inv.story.heading, page: '12' },
      { id: 'shoot', label: 'The shoot', page: '18' },
      ...(gallery().photos.length || gallery().film ? [{ id: 'film', label: 'Behind the scenes', page: '20' }] : []),
      { id: 'where', label: inv.details.heading, page: '22' },
      { id: 'wear', label: inv.dressCode.heading, page: '26' },
      { id: 'forecast', label: 'The Forecast', page: '28' },
      { id: 'credits', label: inv.entourage.heading, page: '30' },
    ];
    if (phase !== 'after') list.push({ id: 'reply', label: inv.rsvp.heading, page: '34' });
    list.push({ id: 'letters', label: inv.guestbook.heading, page: '36' });
    return list;
  }, []);

  // reading progress (transform only) and the countdown only while visible
  useEffect(() => {
    const el = scroller.current;
    if (!el || stage === 'closed') return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const p = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
        if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const io = new IntersectionObserver(([e]) => setDateActive(e.isIntersecting), { root: el });
    const date = el.querySelector('#ed-date');
    if (date) io.observe(date);
    return () => {
      el.removeEventListener('scroll', onScroll);
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [stage]);

  const open = () => {
    if (stage !== 'closed') return;
    setStage('opening');
    if (inv.music.startOnOpen) music.play();
    window.setTimeout(() => setStage('open'), 1500);
  };

  return (
    <div className={`ed-root is-${stage}`}>
      {stage !== 'closed' && (
        <div className="ed-scroll" ref={scroller} data-track>
          <div className="ed-topbar">
            <span>
              {inv.couple.initials[0]}&amp;{inv.couple.initials[1]}
            </span>
            <span className="ed-mono">{issueTitle()}</span>
            <span className="ed-progress" ref={bar} />
          </div>
          <Ticker />
          <Contents entries={entries} />
          <Letter />
          <TheDate active={dateActive} />
          <Interview />
          <Shoot />
          <Film />
          <WhereWhen />
          <WhatToWear />
          <Forecast />
          <Credits />
          {phase !== 'after' && <ReplyCard />}
          <Letters />
          <Ticker tone="ink" />
          <BackCover />
        </div>
      )}
      {stage === 'open' && phase !== 'after' && (
        <button
          type="button"
          className="ed-dogear"
          onClick={(e) => {
            e.currentTarget.classList.remove('is-flipped');
            void e.currentTarget.offsetWidth;
            e.currentTarget.classList.add('is-flipped');
            document.getElementById('ed-reply')?.scrollIntoView({ behavior: 'smooth' });
          }}
          aria-label="Dog-eared page: go to the reply card"
        >
          <span>p.34 Reply</span>
        </button>
      )}
      {stage !== 'open' && <Cover stage={stage} onOpen={open} />}
      <button
        type="button"
        className="ed-music"
        onClick={music.toggle}
        aria-pressed={music.playing}
        aria-label={`${music.playing ? 'Pause' : 'Play'} ${inv.music.title}`}
      >
        {music.playing ? <Pause size={15} /> : <Music2 size={15} />}
      </button>
    </div>
  );
}
