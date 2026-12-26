/** The sections below the hero, each one a place in the forest. Empty ones simply don't render. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react';
import { asset } from '../../invitation/config/types';
import { downloadIcs, gallery, googleCalendarUrl, mapsLink, two, useCountdown, useGuestbook } from '../../invitation/kit';
import { A, dayPhase, fmt, inv, petalTint, useStore, foundCreatures, isDemo } from './config';
import { Flower, Creature, Dialog, moonLit } from './ui';
import { OrchidStandIn, Pic } from './art';

const css = (o: Record<string, string | number>) => o as CSSProperties;
const T = A.words;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Adds `is-lit` once an element crosses the middle of the screen, where the guide would be. */
export function useLit<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) return el.classList.add('is-lit');
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (el.classList.add('is-lit'), io.disconnect()), { rootMargin: '-30% 0px -30% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

function Sec({ id, cls, title, sub, children }: { id?: string; cls: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section className={`al-sec ${cls}`} id={id} aria-label={title}>
      <header className="al-sec-head" data-reveal>
        <h2 className="al-h2">{title}</h2>
        {sub && <p className="al-sub">{sub}</p>}
      </header>
      {children}
    </section>
  );
}

/** A hidden creature. Only exists when the host left a note to unlock. */
export function Hidden({ kind, className = '' }: { kind: number; className?: string }) {
  const found = useStore(foundCreatures);
  if (!A.hostMessage) return null;
  const done = found.includes(kind);
  return (
    <button
      type="button"
      className={`al-hid k${kind} ${className} ${done ? 'is-found' : ''}`}
      aria-label={`${T.creatureNames[kind]}${done ? ' ✓' : ''}`}
      onClick={() => {
        if (done) return;
        const next = [...found, kind];
        foundCreatures.set(next);
        window.dispatchEvent(new CustomEvent('al-creature', { detail: { kind, count: next.length } }));
      }}
    >
      <Creature kind={kind} />
    </button>
  );
}

// ── the moon ──────────────────────────────────────────────────────────────
export function Moon() {
  const c = useCountdown(inv.wedding.iso);
  const lit = c.done ? 1 : moonLit(c.days + c.hours / 24);
  const vals = [c.days, c.hours, c.minutes, c.seconds];
  const extra =
    A.occasion === 'debut' ? (
      <div className="al-orchids" role="img" aria-label={T.orchidsTitle}>
        <p className="al-orchids-t">{T.orchidsTitle}</p>
        <div className="al-orchid-row">
          {Array.from({ length: 18 }, (_, i) => (
            <Flower key={i} size={34} color={i % 3 === 0 ? '#f0a3c8' : '#d977a8'} className="al-bloom" style={css({ '--i': i })} />
          ))}
        </div>
      </div>
    ) : A.occasion === 'birthday' && A.milestones.filter((m) => m.text).length ? (
      <div className="al-orchids">
        <p className="al-orchids-t">{T.milestonesTitle}</p>
        <ul className="al-miles">
          {A.milestones.filter((m) => m.text).map((m, i) => (
            <li key={i}>
              <Flower size={30} className="al-bloom" style={css({ '--i': i })} />
              <span>{m.text}</span>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  return (
    <Sec id="al-moon" cls="al-moonsec" title={T.moonTitle} sub={c.done ? (dayPhase === 'after' ? T.moonAfter : T.moonFull) : T.moonSub}>
      <div className="al-bigmoon" data-reveal data-guide role="img" aria-label={`${Math.round(lit * 100)}%`}>
        <Pic name="moon" className="al-img" fallback={<span className="al-moonfb" />} />
        <i className="al-shade" style={css({ '--sh': `${lit * 104}%` })} />
      </div>
      <div className="al-count" data-reveal role="timer" aria-label={vals.map((v, i) => `${v} ${T.units[i]}`).join(', ')}>
        {vals.map((v, i) => (
          <div key={i} className="al-cell">
            <b aria-hidden="true">{i === 0 ? v : two(v)}</b>
            <span aria-hidden="true">{T.units[i]}</span>
          </div>
        ))}
      </div>
      <div className="al-actions" data-reveal>
        <a className="al-btn" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          <CalendarPlus size={18} aria-hidden="true" /> {T.google}
        </a>
        <button type="button" className="al-btn is-soft" onClick={downloadIcs}>
          {T.apple}
        </button>
      </div>
      {extra}
    </Sec>
  );
}

// ── the trail: the story on river stones ──────────────────────────────────
function Stone({ i, m }: { i: number; m: { title: string; when: string; text: string } }) {
  const ref = useLit<HTMLLIElement>();
  return (
    <li ref={ref} className={`al-stone-card ${i % 2 ? 'is-r' : 'is-l'}`} data-guide data-reveal>
      <span className="al-when">{m.when}</span>
      <h3>{m.title}</h3>
      <p>{m.text}</p>
    </li>
  );
}
export function Trail() {
  const ms = inv.story.moments;
  if (!ms.length) return null;
  return (
    <Sec cls="al-trail" title={T.trailTitle} sub={T.trailSub}>
      <ol className="al-stones">
        {ms.map((m, i) => (
          <Stone key={i} i={i} m={m} />
        ))}
      </ol>
    </Sec>
  );
}

// ── the hollow: memories in water drops ───────────────────────────────────
export function Hollow() {
  const { photos } = useMemo(gallery, []);
  const [open, setOpen] = useState<number | null>(null);
  const n = photos.length;
  const go = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + n) % n)), [n]);
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => (e.key === 'ArrowRight' ? go(1) : e.key === 'ArrowLeft' ? go(-1) : null);
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, go]);
  if (!n) return null;
  return (
    <Sec cls="al-hollow" title={T.hollowTitle} sub={T.hollowSub}>
      <ul className="al-drops">
        {photos.map((p, i) => (
          <li key={p.src + i} className={`al-dropwrap d${i % 5}`} data-reveal style={css({ '--i': i % 7 })}>
            <button type="button" className="al-drop" onClick={() => setOpen(i)} aria-label={fmt(T.photoOf, { n: i + 1, total: n }) + (p.title ? `: ${p.title}` : '')}>
              <img src={asset(p.src)} alt="" loading="lazy" decoding="async" draggable={false} />
            </button>
          </li>
        ))}
      </ul>
      <Hidden kind={1} className="in-hollow" />
      {open !== null && (
        <Dialog label={T.hollowTitle} onClose={() => setOpen(null)} closeLabel={T.close} className="is-photo">
          <figure className="al-light">
            <img src={asset(photos[open].src)} alt={photos[open].title || fmt(T.photoOf, { n: open + 1, total: n })} />
            {(photos[open].title || photos[open].caption) && <figcaption>{photos[open].caption || photos[open].title}</figcaption>}
          </figure>
          {n > 1 && (
            <div className="al-lb-nav">
              <button type="button" onClick={() => go(-1)} aria-label={T.prev}>
                <ChevronLeft size={24} aria-hidden="true" />
              </button>
              <span aria-live="polite">{fmt(T.photoOf, { n: open + 1, total: n })}</span>
              <button type="button" onClick={() => go(1)} aria-label={T.next}>
                <ChevronRight size={24} aria-hidden="true" />
              </button>
            </div>
          )}
        </Dialog>
      )}
    </Sec>
  );
}

// ── the pool: the short film, as a reflection ─────────────────────────────
export function Pool() {
  const { film } = useMemo(gallery, []);
  const v = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  if (!film || !film.video) return null;
  const toggle = () => {
    const el = v.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  };
  return (
    <Sec cls="al-pool" title={T.poolTitle}>
      <div className="al-water" data-reveal>
        <video ref={v} src={asset(film.video)} poster={asset(film.src)} playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} aria-label={film.title} />
        <div className="al-reflect" aria-hidden="true" style={{ backgroundImage: `url(${asset(film.src)})` }} />
        <button type="button" className="al-playbtn" onClick={toggle} aria-label={playing ? T.poolPause : T.poolPlay}>
          {playing ? <Pause size={26} aria-hidden="true" /> : <Play size={26} aria-hidden="true" />}
        </button>
      </div>
      {film.caption && <p className="al-cap">{film.caption}</p>}
    </Sec>
  );
}

// ── the two houses ────────────────────────────────────────────────────────
function Kubo({ lit }: { lit: boolean }) {
  return (
    <svg className={`al-kubo ${lit ? 'is-lit' : ''}`} viewBox="0 0 120 110" aria-hidden="true" focusable="false">
      <g fill="#04100e">
        <path d="M6 54 L60 12 L114 54 Z" />
        <rect x="18" y="54" width="84" height="8" />
        <rect x="26" y="62" width="5" height="40" />
        <rect x="89" y="62" width="5" height="40" />
        <path d="M44 102 L44 78 M76 102 L76 78" stroke="#04100e" strokeWidth="4" />
      </g>
      <path d="M36 62 H84 V86 H36 Z" className="al-win" />
      <path d="M12 54 L60 17 L108 54" fill="none" stroke="#1f5a4a" strokeWidth="2" />
    </svg>
  );
}
export function Houses() {
  const d = inv.details;
  const list = [d.ceremony, d.reception].filter((v) => v && v.name);
  const ref = useLit<HTMLDivElement>();
  if (!list.length) return null;
  return (
    <Sec cls="al-houses" title={T.housesTitle} sub={list.length > 1 ? T.pathNote : undefined}>
      <div ref={ref} className="al-two">
        {list.length > 1 && <i className="al-path" aria-hidden="true" />}
        {list.map((v, i) => (
          <article key={i} className="al-house" data-reveal data-guide>
            <Kubo lit={true} />
            <h3>{v.label}</h3>
            <p className="al-vname">{v.name}</p>
            <p className="al-vwhen">{[v.date, v.time].filter(Boolean).join(' · ')}</p>
            <p className="al-vaddr">{(v.address || []).join(', ')}</p>
            <a className="al-btn is-soft" href={mapsLink(v)} target="_blank" rel="noreferrer">
              <MapPin size={18} aria-hidden="true" /> {T.directions}
            </a>
          </article>
        ))}
        
      </div>
      <Hidden kind={3} className="in-houses" />
    </Sec>
  );
}

// ── the night's order: orchids that bloom in sequence ─────────────────────
function minutes(t: string): number | null {
  const m = /(\d{1,2}):?(\d{2})?\s*(am|pm)/i.exec(t);
  if (!m) return null;
  return (((+m[1] % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)) * 60) + (+(m[2] || 0));
}
function nowMinutes(): number {
  const at = !isDemo() ? null : new URLSearchParams(location.search).get('at');
  if (at) return minutes(at) ?? 0;
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}
function Orchid({ it, i, now }: { it: { time: string; title: string; note?: string }; i: number; now: boolean }) {
  const ref = useLit<HTMLLIElement>();
  return (
    <li ref={ref} className={`al-ord ${now ? 'is-now' : ''}`} style={css({ '--i': i })} data-guide={now ? '' : undefined} aria-current={now ? 'step' : undefined}>
      <Flower size={46} className="al-bloom" color={now ? '#f6a8cc' : '#d977a8'} />
      <div>
        <time>{it.time}</time>
        <h3>{it.title}</h3>
        {it.note && <p>{it.note}</p>}
        {now && <span className="al-nowtag">{T.now}</span>}
      </div>
    </li>
  );
}
export function Order() {
  const items = ((inv.weddingDay as unknown as { schedule?: { time: string; title: string; note?: string }[] }).schedule ?? []).filter((x) => x.title);
  const cur = useMemo(() => {
    if (dayPhase !== 'day') return -1;
    const n = nowMinutes();
    let idx = -1;
    items.forEach((it, i) => {
      const m = minutes(it.time);
      if (m !== null && m <= n) idx = i;
    });
    return idx;
  }, [items]);
  if (!items.length) return null;
  return (
    <Sec cls="al-order" title={T.orderTitle} sub={T.orderSub}>
      <ol className="al-ords">
        {items.map((it, i) => (
          <Orchid key={i} it={it} i={i} now={i === cur} />
        ))}
      </ol>
      <Hidden kind={0} className="in-order" />
    </Sec>
  );
}

// ── the keepers: names on hanging anahaw leaves ───────────────────────────
interface Group {
  title: string;
  names: string[];
}
function keeperGroups(): Group[] {
  if (A.people.length) {
    const by = new Map<string, string[]>();
    A.people.forEach((p) => {
      const g = p.group || p.role || '';
      const label = p.role && p.group ? `${p.name} · ${p.role}` : p.role && !p.group ? p.name : p.name;
      by.set(g, [...(by.get(g) ?? []), label]);
    });
    return [...by.entries()].map(([title, names]) => ({ title, names }));
  }
  if (A.occasion !== 'wedding') return [];
  const e = inv.entourage;
  const g: Group[] = [];
  const add = (title: string, names: (string | undefined)[]) => {
    const n = names.filter(Boolean) as string[];
    if (n.length) g.push({ title, names: n });
  };
  add(e.parents.oneLabel, e.parents.one);
  add(e.parents.twoLabel, e.parents.two);
  add(`${e.honor.oneLabel} · ${e.honor.twoLabel}`, [e.honor.one, e.honor.two]);
  add(e.attendants.oneLabel, e.attendants.one);
  add(e.attendants.twoLabel, e.attendants.two);
  add(e.principalSponsorsLabel, (e.principalSponsors || []).flat());
  (e.secondarySponsors || []).forEach((s) => add(s.role, s.names));
  return g;
}
export function Keepers() {
  const groups = useMemo(keeperGroups, []);
  if (!groups.length) return null;
  return (
    <Sec cls="al-keepers" title={T.keepersTitle} sub={T.keepersSub}>
      <div className="al-branches">
        {groups.map((g, gi) => (
          <div key={gi} className="al-branch" data-reveal>
            <h3>{g.title}</h3>
            <ul>
              {g.names.map((n, i) => (
                <li key={i} className="al-leaf" style={css({ '--r': `${((gi * 7 + i * 5) % 9) - 4}deg`, '--d': `${(i % 6) * 0.07}s` })}>
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Hidden kind={2} className="in-keepers" />
    </Sec>
  );
}

// ── what the forest wears ─────────────────────────────────────────────────
export function Wears() {
  const d = inv.dressCode;
  const tint = useStore(petalTint);
  const pal = d.palette || [];
  const avoid = d.avoid || [];
  if (!pal.length && !d.style) return null;
  const picked = pal.find((p) => p.hex === tint);
  return (
    <Sec cls="al-wears" title={T.wearsTitle} sub={pal.length ? T.wearsHint : undefined}>
      {d.style && <p className="al-style" data-reveal>{d.style}</p>}
      <div className="al-garden" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <Flower key={i} size={48 + (i % 3) * 10} color={tint ?? '#d977a8'} className="al-wflower" style={css({ '--i': i, '--rot': `${i * 40}deg` })} />
        ))}
      </div>
      <ul className="al-petals-pick" data-reveal>
        {pal.map((p) => (
          <li key={p.hex}>
            <button type="button" className={`al-petal ${tint === p.hex ? 'is-on' : ''}`} onClick={() => petalTint.set(tint === p.hex ? null : p.hex)} aria-pressed={tint === p.hex}>
              <Flower size={54} color={p.hex} />
              <span>{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="al-sr" role="status">
        {picked ? fmt(T.wearsPicked, { name: picked.name }) : ''}
      </p>
      <div className="al-attire" data-reveal>
        {[d.ladies, d.gentlemen].filter((x) => x && x.text).map((x, i) => (
          <p key={i}>
            <b>{x.label}</b> {x.text}
          </p>
        ))}
      </div>
      {avoid.length > 0 && (
        <p className="al-avoid" data-reveal>
          <b>{T.wearsAvoid}:</b>{' '}
          {avoid.map((a) => (
            <span key={a.hex} className="al-chip">
              <i style={{ background: a.hex }} /> {a.name}
            </span>
          ))}
          {d.note && <em> {d.note}</em>}
        </p>
      )}
      <Hidden kind={4} className="in-wears" />
    </Sec>
  );
}

// ── the whispers: wishes as drifting lanterns, and the Bulong ─────────────
const HOLD_MS = 2000;
export function Whispers() {
  const gb = useGuestbook();
  const lanterns = [...A.lanterns, ...gb.mine.map((m) => ({ name: m.name, text: m.message }))];
  const [hold, setHold] = useState(false);
  const timer = useRef(0);
  const sent = useRef(false);
  const cancel = () => {
    window.clearTimeout(timer.current);
    setHold(false);
  };
  const start = () => {
    if (gb.full || gb.status === 'sending') return;
    sent.current = false;
    setHold(true);
    timer.current = window.setTimeout(() => {
      sent.current = true;
      setHold(false);
      void gb.submit();
    }, HOLD_MS);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <Sec cls="al-whispers" title={T.whisperTitle} sub={T.whisperSub}>
      {lanterns.length > 0 && (
        <ul className="al-lanterns">
          {lanterns.map((l, i) => (
            <li key={i} className="al-lantern" style={css({ '--i': i % 6, '--s': `${6 + (i % 4)}s` })} data-reveal>
              <p>{l.text}</p>
              <span>{l.name}</span>
            </li>
          ))}
        </ul>
      )}
      {!gb.full && (
        <form
          className="al-form al-bulong"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void gb.submit();
          }}
          data-reveal
        >
          <label>
            <span>{T.whisperName}</span>
            <input value={gb.name} onChange={(e) => gb.setName(e.target.value)} autoComplete="name" maxLength={80} aria-invalid={!!gb.errors.name} />
            {gb.errors.name && <small className="al-err" role="alert">{gb.errors.name}</small>}
          </label>
          <label>
            <span>{T.whisperMessage}</span>
            <textarea value={gb.message} onChange={(e) => gb.setMessage(e.target.value)} rows={3} maxLength={600} aria-invalid={!!gb.errors.message} />
            {gb.errors.message && <small className="al-err" role="alert">{gb.errors.message}</small>}
          </label>
          {gb.errors.form && <p className="al-err" role="alert">{gb.errors.form}</p>}
          <div className="al-bulong-row">
            <button
              type="button"
              className={`al-holdbtn ${hold ? 'is-holding' : ''}`}
              onPointerDown={start}
              onPointerUp={cancel}
              onPointerLeave={cancel}
              onPointerCancel={cancel}
              onContextMenu={(e) => e.preventDefault()}
              style={css({ '--hold': `${HOLD_MS}ms` })}
              aria-label={T.whisperHold}
            >
              <span className="al-cup" aria-hidden="true" />
              <span>{hold ? T.whisperHolding : T.whisperHold}</span>
            </button>
            <button type="submit" className="al-btn is-soft" disabled={gb.status === 'sending'}>
              {gb.status === 'sending' ? T.fSending : T.whisperSend}
            </button>
          </div>
          <small className="al-note">{T.whisperOr}</small>
        </form>
      )}
      <p className="al-thanks" role="status">{gb.sent ? T.whisperThanks : ''}</p>
    </Sec>
  );
}

// ── the clearing: dawn arrives ────────────────────────────────────────────
export function Closing() {
  const found = useStore(foundCreatures);
  const all = found.length >= 5 && !!A.hostMessage;
  return (
    <section className="al-sec al-closing" aria-label={T.closingTitle}>
      <div className="al-dawnjar" data-guide aria-hidden="true">
        <Pic name="jar" className="al-img" fallback={<OrchidStandIn />} />
      </div>
      <h2 className="al-bye" data-reveal>
        {T.closingLine}
      </h2>
      <p className="al-sub" data-reveal>
        {inv.couple.one.first}
        {inv.couple.two.first ? ` & ${inv.couple.two.first}` : ''}
      </p>
      {all && (
        <button type="button" className="al-btn is-soft" onClick={() => window.dispatchEvent(new CustomEvent('al-open-note'))}>
          {T.secretTitle}
        </button>
      )}
      <p className="al-made">Made with Kumbida</p>
    </section>
  );
}
