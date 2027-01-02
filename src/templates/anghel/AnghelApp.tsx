/**
 * MUNTING ANGHEL: a christening invitation that feels like a nursery.
 *
 * A sleeping baby under a blanket, a mobile of stars turning above the crib. The guest taps the blanket, the baby
 * wakes up, the clouds part and the baby's name tumbles in on alphabet blocks. Below: the baby's portrait, a
 * month-by-month photo album, little moments on a clothesline, a count of sleeps, the church and the party,
 * parents and godparents, the day, what to wear, an RSVP that sends a balloon up, and wishes hung as stars.
 *
 * Everything is drawn in code (see art.tsx), so it is charming before any photo is added; photos replace the drawings.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Download, MapPin, Music, VolumeX, X } from 'lucide-react';
import {
  downloadIcs,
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
import type { Venue } from '../../invitation/config/types';
import { Balloon, BabyFace, Cloud, Dove, Lamb, Moon, Rainbow, Star, Teddy } from './art';
import { resolveAnghel, type AnghelConfig } from './sample';
import './anghel.css';

const A: AnghelConfig = resolveAnghel((inv as unknown as { anghel?: unknown }).anghel);
const W = A.words;
const css = (o: Record<string, string | number>) => o as CSSProperties;
const baby = inv.couple.one.first || 'Baby';
const fmt = (s: string, extra: Record<string, string> = {}) =>
  s.replace(/\{(\w+)\}/g, (_, k) => (k === 'name' ? baby : extra[k] ?? ''));

const BLOCKS = ['#FFB199', '#FFD98A', '#BFE3CC', '#BFE0F5', '#FFC9D0', '#D9C8F0'];
const HUES = ['#FFD98A', '#BFE0F5', '#FFC9D0', '#BFE3CC', '#FFB99A', '#D9C8F0'];
const BALLOONS = ['#FF8F6B', '#FFD04A', '#7CC4F0', '#9AD6A8', '#F39AB8'];
const vibrate = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* not supported */
  }
};

/** A drawn baby by default; the real photo when there is one. */
function Pic({ src, i = 0, className = '' }: { src?: string; i?: number; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`an-pic ${className}`} style={css({ '--h': HUES[i % HUES.length] })}>
      {src && !bad ? (
        <img src={src} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setBad(true)} />
      ) : (
        <BabyFace mood={i} tone={A.tone} hue={HUES[(i + 2) % HUES.length]} />
      )}
    </div>
  );
}

/** Alphabet blocks that spell the name. */
function Blocks({ text }: { text: string }) {
  let n = 0;
  const longest = Math.max(...text.split(/\s+/).map((w) => w.length), 4);
  return (
    <h1 className="an-blocks" aria-label={text} style={css({ '--sz': `min(21cqw, ${(88 / (longest * 1.12)).toFixed(2)}cqw)` })}>
      {text.split(/\s+/).map((w, wi) => (
        <span className="an-word" key={wi} aria-hidden="true">
          {[...w].map((ch, i) => {
            const k = n++;
            return (
              <i key={i} className="an-blk" style={css({ '--i': k, '--c': BLOCKS[k % BLOCKS.length], '--r': `${[-5, 4, -3, 6, -4, 3][k % 6]}deg` })}>
                {ch}
              </i>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

function Wave({ flip = false }: { flip?: boolean }) {
  return (
    <svg className={`an-wave ${flip ? 'is-flip' : ''}`} viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 40 V22 q16 -22 33 0 t33 0 t33 0 t33 0 t33 0 t33 0 t33 0 t33 0 t33 0 t33 0 t33 0 t33 0 V40Z" fill="currentColor" />
    </svg>
  );
}

// ── the opening ────────────────────────────────────────────────────────────

function Opening({ stage, wake, skip }: { stage: string; wake: () => void; skip: () => void }) {
  const awake = stage !== 'closed';
  return (
    <div className={`an-open ${awake ? 'is-awake' : ''}`} role="dialog" aria-label={fmt(W.hush)}>
      <div className="an-bank is-l" aria-hidden="true">
        <Cloud className="c1" />
        <Cloud className="c2" />
        <Cloud className="c3" />
      </div>
      <div className="an-bank is-r" aria-hidden="true">
        <Cloud className="c1" />
        <Cloud className="c2" />
        <Cloud className="c3" />
      </div>
      <div className="an-mobile" aria-hidden="true">
        <i className="an-bar" />
        {[
          { x: 12, h: 64, el: <Star className="an-toy t-star" /> },
          { x: 32, h: 104, el: <Moon className="an-toy t-moon" /> },
          { x: 52, h: 78, el: <Cloud className="an-toy t-cloud" /> },
          { x: 72, h: 118, el: <Star className="an-toy t-star2" /> },
          { x: 90, h: 70, el: <Dove className="an-toy t-dove" /> },
        ].map((t, i) => (
          <span key={i} className="an-string" style={css({ left: `${t.x}%`, '--h': `${t.h}px`, '--d': `${i * 0.4}s` })}>
            {t.el}
          </span>
        ))}
      </div>
      <div className="an-crib">
        <span className="an-zz" aria-hidden="true">
          <b>z</b>
          <b>z</b>
          <b>Z</b>
        </span>
        <BabyFace className="an-sleeper" awake={awake} mood={0} tone={A.tone} hue="#FFD98A" />
        <button type="button" className="an-blanket" onClick={wake} aria-label={fmt(W.wake)}>
          <span className="an-blanket-dots" aria-hidden="true" />
        </button>
      </div>
      <div className="an-open-copy">
        <p className="an-hush">{awake ? `${baby}!` : fmt(W.hush)}</p>
        <button type="button" className="an-btn" onClick={wake} disabled={awake}>
          {fmt(W.wake)}
        </button>
        <p className="an-note">{W.wakeHint}</p>
      </div>
      {!awake && (
        <button type="button" className="an-skip" onClick={skip}>
          {W.skip}
        </button>
      )}
      <div className="an-twinkles" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <Star key={i} className="tw" style={css({ left: `${(i * 37 + 8) % 96}%`, top: `${(i * 23 + 6) % 60}%`, '--d': `${(i % 5) * 0.5}s`, '--s': `${10 + (i % 4) * 5}px` })} />
        ))}
      </div>
    </div>
  );
}

// ── hero ───────────────────────────────────────────────────────────────────

function Hero() {
  const w = inv.wedding;
  const hello = phase === 'day' ? W.today : phase === 'after' ? W.after : greeting();
  return (
    <header className="an-hero" id="top">
      <Rainbow className="an-rainbow" />
      <Cloud className="an-hc h1" />
      <Cloud className="an-hc h2" />
      <Star className="an-hs s1" />
      <Star className="an-hs s2" />
      <Star className="an-hs s3" />
      <p className="an-kicker">{W.kicker}</p>
      <Blocks text={inv.couple.one.full ? inv.couple.one.first : baby} />
      <figure className="an-portrait">
        <span className="an-ring" aria-hidden="true" />
        <Pic src={A.hero} i={1} className="is-hero" />
        <Balloon color={BALLOONS[0]} className="an-pb b1" />
        <Balloon color={BALLOONS[2]} className="an-pb b2" />
        <Star className="an-ps p1" />
        <Star className="an-ps p2" />
      </figure>
      <p className="an-date">
        {w.weekday}, {w.month} {w.day}, {w.year}
      </p>
      <p className="an-time">
        {inv.details.ceremony.time} · {w.venueShort}
      </p>
      <p className="an-invite">{W.invite}</p>
      {hello && <p className="an-hello">{hello}</p>}
      <span className="an-cue">{W.cue}</span>
    </header>
  );
}

// ── meet ───────────────────────────────────────────────────────────────────

function Meet() {
  const tags = [
    [W.nicknameLabel, A.nickname],
    [W.bornLabel, A.born],
    [W.weightLabel, A.weight],
    [W.lengthLabel, A.length],
  ].filter(([, v]) => v);
  return (
    <section className="an-sec an-meet" aria-label={fmt(W.meetTitle)}>
      <Wave />
      <div className="an-sheet">
        <Lamb className="an-deco lamb" />
        <h2 className="an-h" data-reveal>
          {fmt(W.meetTitle)}
        </h2>
        <p className="an-p" data-reveal>
          {A.about || fmt(W.meetText)}
        </p>
        {tags.length > 0 && (
          <ul className="an-tags" data-reveal>
            {tags.map(([k, v], i) => (
              <li key={k} style={css({ '--t': `${[-3, 2, -2, 3][i % 4]}deg`, '--c': BLOCKS[(i + 1) % BLOCKS.length] })}>
                <small>{k}</small>
                <b>{v}</b>
              </li>
            ))}
          </ul>
        )}
        <Teddy className="an-deco teddy" />
      </div>
    </section>
  );
}

// ── album ──────────────────────────────────────────────────────────────────

function Album() {
  const items = A.album;
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const sx = useRef(0);
  if (!items.length) return null;
  const go = (d: number) => setOpen((o) => (o === null ? o : (o + d + items.length) % items.length));
  const scroll = (d: number) => track.current?.scrollBy({ left: d * 260, behavior: 'smooth' });
  return (
    <section className="an-sec an-album" aria-label={W.albumTitle}>
      <h2 className="an-h" data-reveal>
        {W.albumTitle}
      </h2>
      <p className="an-p" data-reveal>
        {W.albumSub}
      </p>
      <div className="an-trackwrap" data-reveal>
        <button type="button" className="an-arrow is-l" onClick={() => scroll(-1)} aria-label={W.prev}>
          <ChevronLeft size={22} />
        </button>
        <div className="an-track" ref={track}>
          {items.map((it, i) => (
            <button type="button" key={i} className="an-card" style={css({ '--t': `${[-2.5, 2, -1.5, 3, -2, 1.5][i % 6]}deg`, '--c': BLOCKS[i % BLOCKS.length] })} onClick={() => setOpen(i)}>
              <span className="an-badge">{it.label}</span>
              <Pic src={it.photo} i={i} />
              {it.caption && <span className="an-cap">{it.caption}</span>}
            </button>
          ))}
          <span className="an-track-end" aria-hidden="true" />
        </div>
        <button type="button" className="an-arrow is-r" onClick={() => scroll(1)} aria-label={W.next}>
          <ChevronRight size={22} />
        </button>
      </div>
      {open !== null && (
        <Lightbox
          item={items[open]}
          i={open}
          total={items.length}
          onClose={() => setOpen(null)}
          go={go}
          down={(x) => (sx.current = x)}
          up={(x) => Math.abs(x - sx.current) > 50 && go(x < sx.current ? 1 : -1)}
        />
      )}
    </section>
  );
}

function Lightbox({ item, i, total, onClose, go, down, up }: { item: { label: string; photo?: string; caption?: string }; i: number; total: number; onClose: () => void; go: (d: number) => void; down: (x: number) => void; up: (x: number) => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [go, onClose]);
  return (
    <div className="an-lb" role="dialog" aria-modal="true" aria-label={item.label} onPointerDown={(e) => down(e.clientX)} onPointerUp={(e) => up(e.clientX)}>
      <button type="button" className="an-lb-x" onClick={onClose} aria-label={W.close}>
        <X size={22} />
      </button>
      <button type="button" className="an-arrow is-l" onClick={() => go(-1)} aria-label={W.prev}>
        <ChevronLeft size={24} />
      </button>
      <figure key={i} className="an-lb-fig">
        <span className="an-badge">{item.label}</span>
        <Pic src={item.photo} i={i} className="is-big" />
        {item.caption && <figcaption>{item.caption}</figcaption>}
        <small>
          {i + 1} / {total}
        </small>
      </figure>
      <button type="button" className="an-arrow is-r" onClick={() => go(1)} aria-label={W.next}>
        <ChevronRight size={24} />
      </button>
    </div>
  );
}

// ── the clothesline of little moments ──────────────────────────────────────

function Moments() {
  const ms = inv.story.moments;
  if (!ms.length) return null;
  return (
    <section className="an-sec an-line" aria-label={W.momentsTitle}>
      <h2 className="an-h" data-reveal>
        {W.momentsTitle}
      </h2>
      <div className="an-rope" data-reveal>
        {ms.map((m, i) => (
          <article key={i} className="an-peg" style={css({ '--t': `${[-4, 3, -2, 4][i % 4]}deg`, '--d': `${i * 0.35}s` })}>
            <i className="an-pin" aria-hidden="true" />
            <Pic src={m.photo} i={i + 1} className="is-sq" />
            <b>{m.title}</b>
            <small>{m.when}</small>
            <p>{m.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

// ── sleeps ─────────────────────────────────────────────────────────────────

function Sleeps() {
  const c = useCountdown(inv.wedding.iso, true);
  const nums = [c.days, c.hours, c.minutes, c.seconds];
  const day = phase === 'day';
  return (
    <section className="an-sec an-sleeps" aria-label={W.sleepsTitle}>
      <Moon className="an-deco moon" />
      <h2 className="an-h" data-reveal>
        {W.sleepsTitle}
      </h2>
      {day ? (
        <p className="an-big" data-reveal>
          {W.today}
        </p>
      ) : phase === 'after' || c.done ? (
        <p className="an-big" data-reveal>
          {W.after}
        </p>
      ) : (
        <>
          <p className="an-p" data-reveal>
            {W.sleepsSub}
          </p>
          <div className="an-clouds" role="timer" aria-live="off" data-reveal>
            {nums.map((n, i) => (
              <div key={i} className="an-ctile" style={css({ '--i': i })}>
                <Cloud className="bg" />
                <b aria-label={`${n} ${W.units[i]}`}>{two(n)}</b>
                <small>{W.units[i]}</small>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="an-row" data-reveal>
        <a className="an-btn is-soft" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          <CalendarPlus size={18} aria-hidden="true" /> {W.google}
        </a>
        <button type="button" className="an-btn is-soft" onClick={downloadIcs}>
          <Download size={18} aria-hidden="true" /> {W.apple}
        </button>
      </div>
    </section>
  );
}

// ── where ──────────────────────────────────────────────────────────────────

function Place({ v, i }: { v: Venue; i: number }) {
  return (
    <article className="an-place" data-reveal style={css({ '--c': BLOCKS[i === 0 ? 0 : 3] })}>
      <header>
        <span>{v.label}</span>
      </header>
      <h3>{v.name}</h3>
      <p>
        {v.date}
        <br />
        {v.time}
      </p>
      <p className="addr">{v.address.join(', ')}</p>
      <a className="an-btn is-soft" href={mapsLink(v)} target="_blank" rel="noreferrer">
        <MapPin size={18} aria-hidden="true" /> {W.directions}
      </a>
    </article>
  );
}

function Where() {
  return (
    <section className="an-sec an-where" aria-label={W.whereTitle}>
      <Wave />
      <div className="an-sheet">
        <h2 className="an-h" data-reveal>
          {W.whereTitle}
        </h2>
        <div className="an-places">
          <Place v={inv.details.ceremony} i={0} />
          <Place v={inv.details.reception} i={1} />
        </div>
      </div>
    </section>
  );
}

// ── family and godparents ──────────────────────────────────────────────────

function Family() {
  const e = inv.entourage;
  const parents = [
    [e.parents.oneLabel, e.parents.one],
    [e.parents.twoLabel, e.parents.two],
  ].filter(([, n]) => (n as string[]).length) as [string, string[]][];
  return (
    <section className="an-sec an-family" aria-label={W.familyTitle}>
      <Dove className="an-deco dove" />
      <h2 className="an-h" data-reveal>
        {W.familyTitle}
      </h2>
      {parents.length > 0 && (
        <div className="an-parents" data-reveal>
          {parents.map(([label, names], i) => (
            <div key={i} className="an-pcard" style={css({ '--c': BLOCKS[i * 2 + 1] })}>
              <small>{label}</small>
              {names.map((n) => (
                <b key={n}>{n}</b>
              ))}
            </div>
          ))}
        </div>
      )}
      {e.principalSponsors.length > 0 && (
        <>
          <h3 className="an-h2" data-reveal>
            {W.godparentsTitle}
          </h3>
          <p className="an-p" data-reveal>
            {W.godparentsSub}
          </p>
          <ul className="an-gods">
            {e.principalSponsors.map((pair, i) => (
              <li key={i} data-reveal style={css({ '--c': BLOCKS[i % BLOCKS.length], '--t': `${[-1.5, 1.2, -1][i % 3]}deg` })}>
                <Star className="st" />
                {pair.map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </li>
            ))}
          </ul>
        </>
      )}
      {e.secondarySponsors.length > 0 && (
        <ul className="an-chips" data-reveal>
          {e.secondarySponsors.map((s) => (
            <li key={s.role}>
              <small>{s.role}</small>
              <b>{s.names.join(' · ')}</b>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ── the day ────────────────────────────────────────────────────────────────

function Program() {
  const items = inv.weddingDay.schedule;
  if (!items.length) return null;
  return (
    <section className="an-sec an-prog" aria-label={W.programTitle}>
      <Wave />
      <div className="an-sheet">
        <h2 className="an-h" data-reveal>
          {W.programTitle}
        </h2>
        <ol className="an-path">
          {items.map((s, i) => (
            <li key={i} data-reveal style={css({ '--c': BLOCKS[i % BLOCKS.length] })}>
              <i aria-hidden="true" />
              <b>{s.time}</b>
              <span>{s.title}</span>
              {s.note && <small>{s.note}</small>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Dress() {
  const d = inv.dressCode;
  return (
    <section className="an-sec an-dress" aria-label={W.dressTitle}>
      <h2 className="an-h" data-reveal>
        {W.dressTitle}
      </h2>
      <p className="an-p" data-reveal>
        {d.style}
      </p>
      <div className="an-crayons" data-reveal>
        {d.palette.map((c) => (
          <figure key={c.name}>
            <i style={{ background: c.hex }} />
            <figcaption>{c.name}</figcaption>
          </figure>
        ))}
      </div>
      <div className="an-dr2" data-reveal>
        <p>
          <b>{d.ladies.label}</b> {d.ladies.text}
        </p>
        <p>
          <b>{d.gentlemen.label}</b> {d.gentlemen.text}
        </p>
      </div>
      {d.avoid.length > 0 && (
        <p className="an-avoid" data-reveal>
          <small>{W.dressAvoid}:</small> {d.avoid.map((a) => a.name).join(', ')}
        </p>
      )}
      {d.note && (
        <p className="an-note is-big" data-reveal>
          {d.note}
        </p>
      )}
    </section>
  );
}

// ── rsvp ───────────────────────────────────────────────────────────────────

function Rsvp() {
  const f = useRsvp();
  const [balloon, setBalloon] = useState(0);
  const r = f.reply;
  const closed = A.rsvpClosed && !r;
  return (
    <section className="an-sec an-rsvp" id="rsvp" aria-label={W.rsvpTitle}>
      <Wave />
      <div className="an-sheet">
        <h2 className="an-h" data-reveal>
          {W.rsvpTitle}
        </h2>
        <p className="an-p" data-reveal>
          {fmt(W.rsvpSub, { deadline: inv.rsvp.deadline })}
        </p>
        {r ? (
          <div className="an-done" data-reveal role="status">
            {r.attending ? (
              <>
                <div className="an-fly" aria-hidden="true" key={f.fresh ? 'fresh' : 'old'}>
                  <Balloon color={BALLOONS[balloon]} className={f.fresh ? 'b is-fresh' : 'b'} />
                </div>
                <h3>{W.reservedTitle}</h3>
                <p>{f.fresh ? W.reservedText : W.again}</p>
                <p className="an-ticket">
                  <b>{r.name}</b>
                  <small>
                    {Math.max(1, r.guests)} · {inv.wedding.month} {inv.wedding.day}, {inv.wedding.year}
                  </small>
                </p>
              </>
            ) : (
              <>
                <BabyFace className="an-sadbaby" mood={1} tone={A.tone} hue="#BFE0F5" />
                <p>{W.declined}</p>
              </>
            )}
          </div>
        ) : closed ? (
          <p className="an-done" role="status">
            {W.closed}
          </p>
        ) : (
          <form
            className="an-form"
            noValidate
            data-reveal
            onSubmit={(e) => {
              e.preventDefault();
              vibrate(15);
              f.submit();
            }}
          >
            <label>
              <span>{W.fName}</span>
              <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" maxLength={80} />
              {f.errors.name && <em role="alert">{f.errors.name}</em>}
            </label>
            <div className="an-yn" role="radiogroup" aria-label={W.rsvpTitle}>
              <button type="button" role="radio" aria-checked={f.attending === true} className={f.attending === true ? 'on' : ''} onClick={() => f.setAttending(true)}>
                {W.fYes}
              </button>
              <button type="button" role="radio" aria-checked={f.attending === false} className={f.attending === false ? 'on' : ''} onClick={() => f.setAttending(false)}>
                {W.fNo}
              </button>
            </div>
            {f.errors.attending && <em role="alert">{f.errors.attending}</em>}
            {f.attending && (
              <>
                {f.maxGuests > 1 && (
                  <label>
                    <span>{W.fSeats}</span>
                    <select value={f.guests} onChange={(e) => f.setGuests(+e.target.value)}>
                      {Array.from({ length: f.maxGuests }, (_, i) => (
                        <option key={i} value={i + 1}>
                          {i + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="an-balloons" role="radiogroup" aria-label="Balloon">
                  {BALLOONS.map((c, i) => (
                    <button key={c} type="button" role="radio" aria-checked={balloon === i} className={balloon === i ? 'on' : ''} onClick={() => setBalloon(i)} aria-label={`Balloon ${i + 1}`}>
                      <Balloon color={c} />
                    </button>
                  ))}
                </div>
              </>
            )}
            <label>
              <span>{W.fNote}</span>
              <textarea rows={3} value={f.message} onChange={(e) => f.setMessage(e.target.value)} maxLength={400} />
            </label>
            {f.errors.form && <em role="alert">{f.errors.form}</em>}
            <button type="submit" className="an-btn" disabled={f.status === 'sending'}>
              {f.status === 'sending' ? W.fSending : W.fSend}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

// ── wishes ─────────────────────────────────────────────────────────────────

function Wishes() {
  const g = useGuestbook();
  return (
    <section className="an-sec an-wishes" aria-label={W.wishesTitle}>
      <h2 className="an-h" data-reveal>
        {W.wishesTitle}
      </h2>
      <p className="an-p" data-reveal>
        {fmt(W.wishesSub)}
      </p>
      <div className="an-hang" aria-hidden="true">
        {Array.from({ length: Math.max(3, Math.min(8, g.mine.length + 3)) }, (_, i) => (
          <span key={i} className="an-string" style={css({ left: `${8 + i * 12}%`, '--h': `${40 + ((i * 37) % 60)}px`, '--d': `${i * 0.3}s` })}>
            <Star className={`an-toy ${i < g.mine.length ? 'is-lit' : ''}`} />
          </span>
        ))}
      </div>
      {g.sent && g.mine.length > 0 ? (
        <p className="an-done" role="status">
          {W.wThanks}
        </p>
      ) : null}
      {g.full ? (
        <p className="an-done" role="status">
          {W.wFull}
        </p>
      ) : (
        <form
          className="an-form"
          noValidate
          data-reveal
          onSubmit={(e) => {
            e.preventDefault();
            g.submit();
          }}
        >
          <label>
            <span>{W.wName}</span>
            <input value={g.name} onChange={(e) => g.setName(e.target.value)} maxLength={80} autoComplete="name" />
            {g.errors.name && <em role="alert">{g.errors.name}</em>}
          </label>
          <label>
            <span>{W.wMsg}</span>
            <textarea rows={4} value={g.message} onChange={(e) => g.setMessage(e.target.value)} maxLength={600} placeholder={inv.guestbook.placeholder} />
            {g.errors.message && <em role="alert">{g.errors.message}</em>}
          </label>
          <label className="an-check">
            <input type="checkbox" checked={g.shareable} onChange={(e) => g.setShareable(e.target.checked)} />
            <span>{W.wShare}</span>
          </label>
          {g.errors.form && <em role="alert">{g.errors.form}</em>}
          <button type="submit" className="an-btn" disabled={g.status === 'sending'}>
            {g.status === 'sending' ? W.fSending : W.wSend}
          </button>
        </form>
      )}
    </section>
  );
}

function Bye() {
  return (
    <footer className="an-sec an-bye">
      <Wave />
      <div className="an-sheet">
        <Dove className="an-deco fly" />
        <BabyFace className="an-bye-baby" mood={3} tone={A.tone} hue="#FFC9D0" />
        <h2 className="an-h">{W.byeTitle}</h2>
        <p className="an-p">{fmt(W.byeLine)}</p>
        <p className="an-note is-big">{inv.wording.closingSignoff}</p>
        <a className="an-link" href="#top">
          {baby}
        </a>
      </div>
    </footer>
  );
}

// ── the page ───────────────────────────────────────────────────────────────

export default function AnghelApp() {
  useFonts('family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700&family=Caveat:wght@600');
  const root = useRef<HTMLDivElement>(null);
  const music = useAmbientMusic();
  const skipAtStart = typeof window !== 'undefined' && /[?&](skip|preview)\b/.test(window.location.search);
  const [stage, setStage] = useState<'closed' | 'waking' | 'gone'>(skipAtStart ? 'gone' : 'closed');
  useReveal(root, [stage]);

  useEffect(() => {
    document.title = `${inv.couple.one.full || baby} · ${W.kicker}`;
  }, []);

  // no scrolling behind the opening
  useEffect(() => {
    document.documentElement.classList.toggle('an-lock', stage !== 'gone');
    return () => document.documentElement.classList.remove('an-lock');
  }, [stage]);

  const wake = useCallback(() => {
    if (stage !== 'closed') return;
    setStage('waking');
    vibrate([30, 50, 30]);
    void music.play();
    window.setTimeout(() => setStage('gone'), 2100);
  }, [stage, music]);

  const skip = useCallback(() => setStage('gone'), []);

  return (
    <div ref={root} className={`an an-${A.colorway} ${stage !== 'closed' ? 'is-ready' : ''}`} data-cw={A.colorway} lang={A.lang === 'en' ? 'en' : 'fil'}>
      <div className="an-floats" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <Balloon key={i} color={BALLOONS[i % BALLOONS.length]} className="fl" style={css({ left: `${(i * 15 + 6) % 94}%`, '--d': `${22 + (i % 4) * 5}s`, '--dl': `-${i * 4}s`, '--s': `${0.6 + (i % 3) * 0.2}` })} />
        ))}
      </div>
      {stage !== 'gone' && <Opening stage={stage} wake={wake} skip={skip} />}
      <button type="button" className="an-music" onClick={() => music.toggle()} aria-label={music.playing ? W.musicOff : W.musicOn} aria-pressed={music.playing}>
        {music.playing ? <Music size={20} /> : <VolumeX size={20} />}
      </button>
      <main>
        <Hero />
        <Meet />
        <Album />
        <Moments />
        <Sleeps />
        <Where />
        <Family />
        <Program />
        <Dress />
        <Rsvp />
        <Wishes />
        <Bye />
      </main>
      <p className="sr-only" aria-live="polite">
        {guest.name}
      </p>
    </div>
  );
}
