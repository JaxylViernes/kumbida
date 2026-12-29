/** The sections of the gown, top to bottom. Each is a different fabric. A section with nothing to show does not render. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react';
import { asset } from '../../invitation/config/types';
import { downloadIcs, googleCalendarUrl, mapsLink, two, useCountdown, useGuestbook } from '../../invitation/kit';
import { D, S, celebrant, dayPhase, fmt, guest, inv, isDemo } from './config';
import { Dialog } from './ui';
import { testFlags } from './testHook';

const css = (o: Record<string, string | number>) => o as CSSProperties;
const T = S.words;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Sec({ id, cls, title, sub, children, tone }: { id?: string; cls: string; title: string; sub?: string; children: ReactNode; tone?: 'eve' }) {
  return (
    <section className={`sy-sec ${cls}`} id={id} aria-label={title} data-tone={tone}>
      <header className="sy-sec-head" data-reveal>
        <h2 className="sy-h2">{title}</h2>
        {sub && <p className="sy-sub">{sub}</p>}
      </header>
      {children}
    </section>
  );
}

/** Adds `is-lit` once an element crosses the middle of the screen. */
export function useLit<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced()) return el.classList.add('is-lit');
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (el.classList.add('is-lit'), io.disconnect()), { rootMargin: '-25% 0px -25% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

// ── 1. eighteen buttons ───────────────────────────────────────────────────
export function Buttons() {
  const c = useCountdown(inv.wedding.iso);
  const daysLeft = c.days + c.hours / 24;
  const fastened = c.done ? 18 : Math.max(0, Math.min(18, 18 - Math.ceil(daysLeft / 10)));
  const vals = [c.days, c.hours, c.minutes, c.seconds];
  return (
    <Sec id="sy-first" cls="sy-buttons" title={T.buttonsTitle} sub={c.done ? T.buttonsDone : T.buttonsSub}>
      <div className="sy-placket" role="img" aria-label={`${fastened} / 18`} data-reveal>
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} className={`sy-btnn ${i < fastened ? 'is-on' : ''}`} style={css({ '--i': i })} />
        ))}
      </div>
      <p className="sy-left">{c.done ? T.buttonsDone : fmt(T.buttonsLeft, { n: 18 - fastened })}</p>
      <div className="sy-count" role="timer" aria-label={vals.map((v, i) => `${v} ${T.units[i]}`).join(', ')} data-reveal>
        {vals.map((v, i) => (
          <div key={i}>
            <b aria-hidden="true">{i === 0 ? v : two(v)}</b>
            <span aria-hidden="true">{T.units[i]}</span>
          </div>
        ))}
      </div>
      <div className="sy-actions" data-reveal>
        <a className="sy-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          <CalendarPlus size={18} aria-hidden="true" /> {T.google}
        </a>
        <button type="button" className="sy-btn is-ghost" onClick={downloadIcs}>
          {T.apple}
        </button>
      </div>
    </Sec>
  );
}

// ── 3. the lining: lift a petal layer ─────────────────────────────────────
function Flap({ m, i }: { m: { age: string; title: string; text: string; photo?: string }; i: number }) {
  const [lift, setLift] = useState(0);
  const id = `sy-lift-${i}`;
  return (
    <article className="sy-flapwrap" data-reveal style={css({ '--lift': lift })}>
      <div className="sy-fabric">
      <div className="sy-under">
        {m.photo ? <img src={asset(m.photo)} alt={m.title} loading="lazy" decoding="async" /> : <span className="sy-initial" aria-hidden="true">{m.age}</span>}
        <p className="sy-stitch">{m.title}</p>
      </div>
      <div className="sy-flap" aria-hidden="true">
        <span className="sy-flap-age">{m.age}</span>
      </div>
      </div>
      <div className="sy-lifter">
        <label htmlFor={id} className="sy-sr">
          {T.lift}: {m.title}
        </label>
        <input id={id} type="range" min={0} max={100} value={Math.round(lift * 100)} onChange={(e) => setLift(+e.target.value / 100)} />
      </div>
      <p className="sy-flaptext">{m.text}</p>
    </article>
  );
}
export function Lining() {
  const ms = (D.timeline.milestones || []).filter((m) => m.title);
  if (!ms.length) return null;
  return (
    <Sec cls="sy-lining" title={T.liningTitle} sub={T.liningSub}>
      <div className="sy-flaps">
        {ms.map((m, i) => (
          <Flap key={i} m={m} i={i} />
        ))}
      </div>
      {guest.name && <p className="sy-label" data-reveal>{fmt(S.words.madeFor, { name: guest.name })}</p>}
    </Sec>
  );
}

// ── 4. the lookbook ───────────────────────────────────────────────────────
function photos(): { src: string; title: string }[] {
  const tf = testFlags().photos;
  if (tf) return Array.from({ length: tf }, (_, i) => ({ src: `/photos/${['together', 'smile', 'gaze', 'walk', 'sunset', 'field'][i % 6]}.jpg?n=${i}`, title: `Kuha ${i + 1}` }));
  const c = D.celebrant;
  const list: { src: string; title: string }[] = [];
  [c.heroPhoto, c.portrait, c.candid].forEach((p, i) => p && list.push({ src: p, title: celebrant() + ' ' + (i + 1) }));
  (D.timeline.milestones || []).forEach((m) => m.photo && list.push({ src: m.photo, title: m.title }));
  if (D.timeline.finalePhoto) list.push({ src: D.timeline.finalePhoto, title: D.timeline.finale });
  const seen = new Set<string>();
  return list.filter((p) => !seen.has(p.src) && seen.add(p.src));
}
export function Lookbook() {
  const list = useMemo(photos, []);
  const [open, setOpen] = useState<number | null>(null);
  const n = list.length;
  const go = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + n) % n)), [n]);
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => (e.key === 'ArrowRight' ? go(1) : e.key === 'ArrowLeft' ? go(-1) : null);
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, go]);
  if (!n) return null;
  const shape = ['tall', 'wide', 'sq', 'tall', 'sq', 'wide'];
  return (
    <Sec cls="sy-look" title={T.lookTitle} sub={T.lookSub}>
      <ul className="sy-spreads">
        {list.map((p, i) => (
          <li key={p.src + i} className={`sy-spread is-${shape[i % shape.length]} o${i % 3}`} data-reveal>
            <button type="button" onClick={() => setOpen(i)} aria-label={fmt(T.photoOf, { n: i + 1, total: n }) + `: ${p.title}`}>
              <img src={asset(p.src)} alt="" loading="lazy" decoding="async" draggable={false} />
              <span className="sy-folio" aria-hidden="true">{two(i + 1)}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <Dialog label={T.lookTitle} closeLabel={T.closeLbl} onClose={() => setOpen(null)} className="is-photo">
          <figure className="sy-light">
            <img src={asset(list[open].src)} alt={list[open].title} />
            <figcaption>{list[open].title}</figcaption>
          </figure>
          {n > 1 && (
            <div className="sy-lb-nav">
              <button type="button" onClick={() => go(-1)} aria-label={T.prev}><ChevronLeft size={24} aria-hidden="true" /></button>
              <span aria-live="polite">{fmt(T.photoOf, { n: open + 1, total: n })}</span>
              <button type="button" onClick={() => go(1)} aria-label={T.next}><ChevronRight size={24} aria-hidden="true" /></button>
            </div>
          )}
        </Dialog>
      )}
    </Sec>
  );
}

// ── 5. the mirror ─────────────────────────────────────────────────────────
export function Mirror() {
  const f = D.film;
  const v = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  if (!f.video) return null;
  const toggle = () => (v.current?.paused ? void v.current.play() : v.current?.pause());
  return (
    <Sec cls="sy-mirror" title={T.mirrorTitle}>
      <div className="sy-glass" data-reveal>
        <video ref={v} src={asset(f.video)} poster={f.poster ? asset(f.poster) : undefined} playsInline preload="none" aria-label={f.title} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
        <button type="button" className="sy-play" onClick={toggle} aria-label={playing ? T.mirrorPause : T.mirrorPlay}>
          {playing ? <Pause size={26} aria-hidden="true" /> : <Play size={26} aria-hidden="true" />}
        </button>
        <i className="sy-stem is-l" aria-hidden="true" /><i className="sy-stem is-r" aria-hidden="true" />
      </div>
      {f.description && <p className="sy-cap">{f.description}</p>}
    </Sec>
  );
}

// ── 6. the hem map: a running stitch sewn as you scroll ───────────────────
export function HemMap() {
  const v = inv.details.ceremony;
  const box = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(reduced() ? 1 : 0);
  useEffect(() => {
    const el = box.current;
    const root = document.querySelector('.sy-root');
    if (!el || !root || reduced()) return;
    const on = () => {
      const r = el.getBoundingClientRect();
      setP(Math.max(0, Math.min(1, (window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.3))));
    };
    on();
    root.addEventListener('scroll', on, { passive: true });
    return () => root.removeEventListener('scroll', on);
  }, []);
  if (!v || !v.name) return null;
  return (
    <Sec cls="sy-hem" title={T.hemTitle} sub={T.hemSub}>
      <div className="sy-route" ref={box} data-reveal>
        <svg viewBox="0 0 300 220" aria-hidden="true" focusable="false">
          <path pathLength={100} d="M18 190 C70 190 60 120 120 124 C190 130 150 40 210 52 C250 60 240 110 282 40" className="sy-ghost" />
          <path pathLength={100} d="M18 190 C70 190 60 120 120 124 C190 130 150 40 210 52 C250 60 240 110 282 40" className="sy-run" style={{ strokeDashoffset: 100 - p * 100 }} />
          <circle cx="18" cy="190" r="5" fill="#B9152F" /><circle cx="282" cy="40" r="7" fill="#B9152F" />
        </svg>
      </div>
      <p className="sy-vname" data-reveal>{v.name}</p>
      <p className="sy-vaddr">{[v.date, v.time].filter(Boolean).join(' · ')}</p>
      <p className="sy-vaddr">{(v.address || []).join(', ')}</p>
      <a className="sy-btn" href={mapsLink(v)} target="_blank" rel="noreferrer">
        <MapPin size={18} aria-hidden="true" /> {T.directions}
      </a>
    </Sec>
  );
}

// ── 7. the fitting schedule: a measuring tape ─────────────────────────────
function minutes(t: string): number | null {
  const m = /(\d{1,2}):?(\d{2})?\s*(am|pm)/i.exec(t);
  return m ? ((+m[1] % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)) * 60 + +(m[2] || 0) : null;
}
export function Tape() {
  const items = (D.program.items || []).filter((x) => x.title && !x.hidden);
  const cur = useMemo(() => {
    if (dayPhase !== 'day') return -1;
    const at = !isDemo() ? null : new URLSearchParams(location.search).get('at');
    const d = new Date();
    const now = at ? minutes(at) ?? 0 : d.getHours() * 60 + d.getMinutes();
    let idx = -1;
    items.forEach((it, i) => {
      const m = minutes(it.time);
      if (m !== null && m <= now) idx = i;
    });
    return idx;
  }, [items]);
  if (!items.length) return null;
  return (
    <Sec cls="sy-tape" title={T.tapeTitle} sub={T.tapeSub}>
      <ol className="sy-ruler">
        {items.map((it, i) => (
          <li key={i} className={i === cur ? 'is-now' : ''} aria-current={i === cur ? 'step' : undefined} data-reveal>
            <span className="sy-cm" aria-hidden="true">{(i + 1) * 5}</span>
            <time>{it.time}</time>
            <h3>{it.title}</h3>
            {it.note && <p>{it.note}</p>}
            {i === cur && <em className="sy-nowtag">{T.now}</em>}
          </li>
        ))}
      </ol>
    </Sec>
  );
}

// ── 9. the swatch book: tapping a fabric tints the loose petals ───────────
export function Swatches({ onTint, tint }: { onTint: (hex: string | null) => void; tint: string | null }) {
  const d = inv.dressCode;
  const pal = d.palette || [];
  const avoid = d.avoid || [];
  if (!pal.length && !d.style) return null;
  const picked = pal.find((p) => p.hex === tint);
  return (
    <Sec cls="sy-swatches" title={T.swatchTitle} sub={pal.length ? T.swatchSub : undefined}>
      {d.style && <p className="sy-style" data-reveal>{d.style}</p>}
      <ul className="sy-ring" data-reveal>
        {pal.map((p, i) => (
          <li key={p.hex} style={css({ '--i': i })}>
            <button type="button" className={`sy-swatch ${tint === p.hex ? 'is-on' : ''}`} style={{ background: p.hex }} onClick={() => onTint(tint === p.hex ? null : p.hex)} aria-pressed={tint === p.hex} aria-label={p.name}>
              <span className="sy-swatch-name">{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="sy-sr" role="status">{picked ? fmt(T.picked, { name: picked.name }) : ''}</p>
      <div className="sy-attire" data-reveal>
        {[d.ladies, d.gentlemen].filter((x) => x && x.text).map((x, i) => (
          <p key={i}><b>{x.label}</b> {x.text}</p>
        ))}
        {avoid.length > 0 && (
          <p>
            <b>{T.avoid}:</b>{' '}
            {avoid.map((a) => (
              <span key={a.hex} className="sy-chip"><i style={{ background: a.hex }} /> {a.name}</span>
            ))}
            {d.note ? <em> {d.note}</em> : null}
          </p>
        )}
      </div>
    </Sec>
  );
}

// ── 11. letters in the pockets ────────────────────────────────────────────
export function Pockets() {
  const gb = useGuestbook();
  const notes = [...S.pockets, ...gb.mine.map((m) => ({ name: m.name, text: m.message }))];
  const [out, setOut] = useState<Set<number>>(new Set());
  const [hold, setHold] = useState(false);
  const timer = useRef(0);
  const cancel = () => (window.clearTimeout(timer.current), setHold(false));
  const start = () => {
    if (gb.full || gb.status === 'sending') return;
    setHold(true);
    timer.current = window.setTimeout(() => (setHold(false), void gb.submit()), 1200);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <Sec cls="sy-pockets" title={T.pocketsTitle} sub={T.pocketsSub}>
      {notes.length > 0 && (
        <ul className="sy-pocketrow">
          {notes.map((n, i) => (
            <li key={i} className={out.has(i) ? 'is-out' : ''} data-reveal>
              <div className="sy-note" aria-hidden={!out.has(i)}>
                <p>{n.text}</p>
                <span>{n.name}</span>
              </div>
              <button type="button" className="sy-pocket" onClick={() => setOut((s) => new Set(s).add(i))} aria-expanded={out.has(i)} aria-label={out.has(i) ? `${n.name}` : `${T.pull}: ${n.name}`}>
                <span>{out.has(i) ? '' : T.pull}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!gb.full && (
        <form className="sy-form" noValidate data-reveal onSubmit={(e) => { e.preventDefault(); void gb.submit(); }}>
          <label><span>{T.pocketName}</span>
            <input value={gb.name} onChange={(e) => gb.setName(e.target.value)} autoComplete="name" maxLength={80} aria-invalid={!!gb.errors.name} />
            {gb.errors.name && <small className="sy-err" role="alert">{gb.errors.name}</small>}
          </label>
          <label><span>{T.pocketMessage}</span>
            <textarea value={gb.message} onChange={(e) => gb.setMessage(e.target.value)} rows={3} maxLength={600} aria-invalid={!!gb.errors.message} />
            {gb.errors.message && <small className="sy-err" role="alert">{gb.errors.message}</small>}
          </label>
          {gb.errors.form && <p className="sy-err" role="alert">{gb.errors.form}</p>}
          <button type="submit" className={`sy-btn ${hold ? 'is-holding' : ''}`} onPointerDown={start} onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel} disabled={gb.status === 'sending'}>
            {gb.status === 'sending' ? T.fSending : T.pocketSend}
          </button>
        </form>
      )}
      <p className="sy-thanks" role="status">{gb.sent ? T.pocketThanks : ''}</p>
    </Sec>
  );
}
