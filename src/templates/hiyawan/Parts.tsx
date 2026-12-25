/** Step B and D sections, in the order a guest meets them. Each one is a different object, at a different scale. */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as RPointerEvent } from 'react';
import { MapPin, Pause, Play } from 'lucide-react';
import { downloadIcs, gallery, googleCalendarUrl, mapsLink, two, useCountdown } from '../../invitation/kit';
import { asset } from '../../invitation/config/types';
import { artSet, artUrl } from './assets';
import { H, fmt, inv, stickColor, up } from './config';
import { TintedStick } from './ui';

const css = (o: Record<string, string | number>) => o as CSSProperties;
const still = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── 2. The tour poster: the story as past tour dates, on a wheat-pasted wall ──

export function Poster() {
  const moments = inv.story.moments.filter((m) => m.title);
  if (!moments.length) return null;
  return (
    <section className="hy-sec hy-poster" aria-labelledby="hy-poster-h">
      <div className="hy-wall-tex" aria-hidden="true" />
      <div className="hy-sheet" data-reveal>
        <p className="hy-sheet-kicker">{H.tourName}</p>
        <h2 id="hy-poster-h" className="hy-sheet-title">
          {H.words.posterTitle}
        </h2>
        <p className="hy-sheet-sub">{H.words.posterSub}</p>
        <ol className="hy-dates">
          {moments.map((m, i) => (
            <li key={i} style={css({ '--i': i, '--rot': `${((i * 7) % 5) - 2}deg` })}>
              <span className="hy-d-year">{m.when}</span>
              <span className="hy-d-body">
                <b>{m.title}</b>
                {m.text && <span>{m.text}</span>}
              </span>
              <span className="hy-d-stamp" aria-hidden="true">
                {H.words.soldOut}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ── 3. The stage monitor: "Doors open in" ────────────────────────────────────

export function Monitor() {
  const cd = useCountdown(inv.wedding.iso, true);
  const units = [cd.days, cd.hours, cd.minutes, cd.seconds];
  return (
    <section className="hy-sec hy-monitor" aria-labelledby="hy-mon-h">
      <div className="hy-mon-wedge" data-reveal>
        <div className="hy-mon-bezel">
          <div className="hy-mon-screen">
            <h2 id="hy-mon-h" className="hy-mon-label">
              {cd.done ? H.words.showtime : H.words.doors}
            </h2>
            {!cd.done && (
              <ol className="hy-mon-n" aria-label={`${cd.days} ${H.words.units[0]}`}>
                {units.map((n, i) => (
                  <li key={i}>
                    <b>{two(n)}</b>
                    <small>{H.words.units[i]}</small>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
        <i className="hy-tape hy-tape-a" aria-hidden="true">
          FOH · DO NOT MOVE
        </i>
      </div>
      <div className="hy-mon-btns">
        <a className="hy-btn-big" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
          {H.words.google}
        </a>
        <button type="button" className="hy-btn-big is-ghost" onClick={downloadIcs}>
          {H.words.apple}
        </button>
      </div>
    </section>
  );
}

// ── 4. Backstage: all-access passes on lanyards that swing ───────────────────

interface PassData {
  title: string;
  sub?: string;
  photo?: string;
}

function Pass({ p, i }: { p: PassData; i: number }) {
  const el = useRef<HTMLDivElement>(null);
  const st = useRef({ a: 0, v: 0, drag: false, x0: 0, a0: 0, raf: 0 });
  const tick = () => {
    const s = st.current;
    const node = el.current;
    if (!node) return;
    if (!s.drag) {
      // a pendulum with a little friction
      s.v += -s.a * 0.045;
      s.v *= 0.965;
      s.a += s.v;
    }
    node.style.setProperty('--a', `${s.a.toFixed(2)}deg`);
    if (s.drag || Math.abs(s.a) > 0.05 || Math.abs(s.v) > 0.05) s.raf = requestAnimationFrame(tick);
    else {
      s.a = s.v = 0;
      node.style.setProperty('--a', '0deg');
      s.raf = 0;
    }
  };
  const go = () => {
    if (!st.current.raf) st.current.raf = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    const s = st.current;
    s.drag = true;
    s.x0 = e.clientX;
    s.a0 = s.a;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    go();
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const s = st.current;
    if (!s.drag) return;
    s.a = Math.max(-38, Math.min(38, s.a0 + (e.clientX - s.x0) * 0.35));
    s.v = 0;
  };
  const up2 = () => {
    st.current.drag = false;
    go();
  };
  const poke = () => {
    // a keyboard or tap gives it a push too
    st.current.v += 3.2;
    go();
  };
  return (
    <div ref={el} className="hy-lan" style={css({ '--i': i, '--a': '0deg' })}>
      <i className="hy-strap" aria-hidden="true" />
      <i className="hy-clip" aria-hidden="true" />
      <div className="hy-pass" role="group" aria-label={`${p.title}${p.sub ? ', ' + p.sub : ''}`} tabIndex={0} onPointerDown={down} onPointerMove={move} onPointerUp={up2} onPointerCancel={up2} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), poke())}>
        <span className="hy-pass-role">{H.words.passRole}</span>
        {p.photo ? <img className="hy-pass-img" src={asset(p.photo)} alt="" loading="lazy" decoding="async" draggable={false} /> : <span className="hy-pass-img is-initial">{up(p.title.slice(0, 1))}</span>}
        <b className="hy-pass-name">{p.title}</b>
        {p.sub && <span className="hy-pass-sub">{p.sub}</span>}
        <i className="hy-pass-bar" aria-hidden="true" />
      </div>
    </div>
  );
}

export function Passes() {
  const passes = useMemo<PassData[]>(() => {
    const { photos } = gallery();
    if (photos.length) return photos.map((s) => ({ title: s.title, sub: s.caption, photo: s.src }));
    const top = (H.people.length ? H.people : []).filter((p) => (p.tier ?? 2) === 1).slice(0, 6);
    return [{ title: inv.couple.one.first, sub: H.tourName }, ...top.map((p) => ({ title: p.name, sub: p.role }))];
  }, []);
  return (
    <section className="hy-sec hy-passes" aria-labelledby="hy-pass-h">
      <h2 id="hy-pass-h" className="hy-h2">
        {H.words.passesTitle}
      </h2>
      <p className="hy-hint2">{H.words.passesHint}</p>
      <div className="hy-rail" tabIndex={-1}>
        <div className="hy-rail-bar" aria-hidden="true" />
        <div className="hy-rail-row">
          {passes.map((p, i) => (
            <Pass key={i} p={p} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ── 5. The short film, playing on the LED wall with the crowd in silhouette ──

export function Film() {
  const { film } = useMemo(() => gallery(), []);
  const v = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  if (!film?.video) return null;
  const toggle = () => {
    const el = v.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  };
  return (
    <section className="hy-sec hy-film" aria-labelledby="hy-film-h">
      <h2 id="hy-film-h" className="hy-h2">
        {H.words.filmTitle}
      </h2>
      <div className="hy-film-wall" data-reveal>
        <img className="hy-film-frame" src={artUrl('led-wall', true)} srcSet={artSet('led-wall')} alt="" draggable={false} loading="lazy" />
        <video ref={v} className="hy-film-vid" src={asset(film.video)} poster={asset(film.src)} playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} aria-label={film.title} />
        <button type="button" className={`hy-film-btn ${playing ? 'is-playing' : ''}`} onClick={toggle} aria-label={playing ? H.words.filmPause : H.words.filmPlay}>
          {playing ? <Pause size={30} /> : <Play size={30} />}
        </button>
      </div>
      <p className="hy-film-cap">{film.caption || film.title}</p>
      <img className="hy-film-crowd" src={artUrl('crowd-front', true)} srcSet={artSet('crowd-front')} alt="" draggable={false} loading="lazy" />
    </section>
  );
}

// ── 6. The venue: an arena map with a glowing route ─────────────────────────

export function Venue() {
  const d = inv.details;
  const venues = [d.ceremony, d.reception].filter((v, i, a) => v && v.name && a.findIndex((x) => x.name === v.name) === i);
  if (!venues.length) return null;
  return (
    <section className="hy-sec hy-venue" aria-labelledby="hy-venue-h">
      <h2 id="hy-venue-h" className="hy-h2">
        {H.words.venueTitle}
      </h2>
      <div className="hy-venue-grid">
        <figure className="hy-map" data-reveal>
          <svg viewBox="0 0 360 330" role="img" aria-label={H.words.routeNote}>
            <defs>
              <filter id="hy-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.2" />
              </filter>
            </defs>
            <g fill="none" stroke="#0b0c10" strokeWidth="2">
              <ellipse cx="180" cy="160" rx="160" ry="132" />
              <ellipse cx="180" cy="160" rx="126" ry="102" strokeDasharray="10 6" />
              <ellipse cx="180" cy="160" rx="92" ry="74" />
            </g>
            <g stroke="#0b0c10" strokeWidth="1.5" opacity="0.5">
              {Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2;
                return <line key={i} x1={180 + Math.cos(a) * 92} y1={160 + Math.sin(a) * 74} x2={180 + Math.cos(a) * 160} y2={160 + Math.sin(a) * 132} />;
              })}
            </g>
            <rect x="130" y="108" width="100" height="46" rx="4" fill="#0b0c10" />
            <text x="180" y="136" textAnchor="middle" fontFamily="Martian Mono, monospace" fontSize="14" fontWeight="700" fill="#d6ff3d" letterSpacing="3">
              STAGE
            </text>
            <path className="hy-route-glow" d="M180 322 L180 276 Q180 246 214 236 Q252 226 244 196 Q236 176 206 178" fill="none" stroke="#ff4f3a" strokeWidth="9" strokeLinecap="round" filter="url(#hy-glow)" opacity="0.7" />
            <path className="hy-route" d="M180 322 L180 276 Q180 246 214 236 Q252 226 244 196 Q236 176 206 178" fill="none" stroke="#ff4f3a" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 9" />
            <g fontFamily="Martian Mono, monospace" fontWeight="700" fontSize="13">
              <rect x="146" y="306" width="68" height="22" rx="11" fill="#0b0c10" />
              <text x="180" y="321" textAnchor="middle" fill="#f4efe3" letterSpacing="2">
                {H.words.gate}
              </text>
              <circle cx="206" cy="178" r="9" fill="#d6ff3d" stroke="#0b0c10" strokeWidth="2.5" />
              <circle className="hy-you" cx="206" cy="178" r="9" fill="none" stroke="#0b0c10" strokeWidth="2" />
              <text x="222" y="172" fill="#0b0c10" letterSpacing="1">
                {H.words.seat}
              </text>
            </g>
          </svg>
          <figcaption>{H.words.routeNote}</figcaption>
        </figure>
        <div className="hy-venue-cards">
          {venues.map((v, i) => (
            <article className="hy-vcard" key={i} data-reveal>
              <p className="hy-vcard-k">{v.label}</p>
              <h3>{v.name}</h3>
              <p className="hy-vcard-t">
                {v.date} · {v.time}
              </p>
              <p className="hy-vcard-a">{v.address.join(', ')}</p>
              <a className="hy-btn-big" href={mapsLink(v)} target="_blank" rel="noreferrer">
                <MapPin size={18} aria-hidden="true" /> {H.words.directions}
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── 7. The setlist: the programme, in marker, taped to the stage floor ──────

/** The minutes after midnight for "6:45 PM" (or "18:45"), or null. */
function minutes(t: string): number | null {
  const m = /(\d{1,2})[:.](\d{2})\s*(am|pm)?/i.exec(t);
  if (!m) return null;
  let h = +m[1];
  if (m[3]) h = (h % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0);
  return h * 60 + +m[2];
}

export function Setlist() {
  const items = H.setlist.length ? H.setlist : inv.weddingDay.schedule;
  const nowIdx = useCurrent(items.map((i) => i.time));
  if (!items.length) return null;
  return (
    <section className="hy-sec hy-setlist" aria-labelledby="hy-set-h">
      <div className="hy-floor" aria-hidden="true" />
      <div className="hy-set-sheet" data-reveal>
        <i className="hy-gaff is-a" aria-hidden="true" />
        <i className="hy-gaff is-b" aria-hidden="true" />
        <h2 id="hy-set-h" className="hy-set-h">
          {H.words.setlistTitle}
        </h2>
        <p className="hy-set-sub">
          {H.tourName} · {H.words.setlistSub}
        </p>
        <ol>
          {items.map((it, i) => (
            <li key={i} className={nowIdx === i ? 'is-now' : nowIdx > i ? 'is-past' : ''} aria-current={nowIdx === i ? 'step' : undefined}>
              <span className="hy-set-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="hy-set-t">
                <b>{it.title}</b>
                {it.note && <small>{it.note}</small>}
              </span>
              <time>{it.time}</time>
              {nowIdx === i && <em>{H.words.now}</em>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Which item is on right now (index), or -1. On the event day only; a demo can try ?preview=day&at=7:30pm. */
function useCurrent(times: string[]): number {
  const [idx, setIdx] = useState(-1);
  useEffect(() => {
    const compute = () => {
      const q = new URLSearchParams(location.search);
      const forced = !inv.wedding.iso ? null : q.get('preview') === 'day';
      const at = q.get('at');
      let nowMin: number | null = null;
      const iso = inv.wedding.iso;
      const offset = iso.match(/([+-]\d{2}:\d{2}|Z)$/)?.[1] ?? 'Z';
      const day = iso.slice(0, 10);
      const start = new Date(`${day}T00:00:00${offset}`).getTime();
      const t = Date.now();
      if (at && forced) nowMin = minutes(at);
      else if (forced) nowMin = minutes(times[1] ?? times[0] ?? '') ?? null;
      else if (t >= start && t < start + 28 * 3600e3) nowMin = Math.floor((t - start) / 60000) % 1440;
      if (nowMin == null) return setIdx(-1);
      let cur = -1;
      times.forEach((s, i) => {
        const m = minutes(s);
        if (m != null && m <= nowMin!) cur = i;
      });
      setIdx(cur);
    };
    compute();
    const id = window.setInterval(compute, 30_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [times.join('|')]);
  return idx;
}

// ── 8. The lineup: the entourage as a festival poster ───────────────────────

export interface LineupPerson {
  name: string;
  role?: string;
  tier: 1 | 2 | 3;
}

/** The host's lineup, or a wedding's entourage turned into one. */
export function lineup(): LineupPerson[] {
  if (H.people.length) {
    const auto = H.people.every((p) => !Number(p.tier));
    return H.people.filter((p) => p.name).map((p, i) => ({ name: p.name, role: p.role, tier: (Number(p.tier) || (auto ? (i < 4 ? 1 : i < 16 ? 2 : 3) : 2)) as 1 | 2 | 3 }));
  }
  const e = inv.entourage;
  if (!e) return [];
  const out: LineupPerson[] = [];
  const add = (names: string[] | string, role: string, tier: 1 | 2 | 3) => (Array.isArray(names) ? names : [names]).filter(Boolean).forEach((n) => out.push({ name: n, role, tier }));
  add(e.parents.one, e.parents.oneLabel, 1);
  add(e.parents.two, e.parents.twoLabel, 1);
  add(e.honor.one, e.honor.oneLabel, 1);
  add(e.honor.two, e.honor.twoLabel, 1);
  add(e.attendants.one, e.attendants.oneLabel, 2);
  add(e.attendants.two, e.attendants.twoLabel, 2);
  e.principalSponsors.forEach((pair) => add(pair, e.principalSponsorsLabel, 3));
  return out;
}

export function Lineup() {
  const people = useMemo(lineup, []);
  if (!people.length) return null;
  const tier = (t: number) => people.filter((p) => p.tier === t);
  return (
    <section className="hy-sec hy-lineup" aria-labelledby="hy-line-h">
      <h2 id="hy-line-h" className="hy-line-h">
        <span>{H.words.lineupTitle}</span>
      </h2>
      <p className="hy-line-sub">{H.words.lineupSub}</p>
      <ul className="hy-t1">
        {tier(1).map((p, i) => (
          <li key={i} data-reveal style={css({ '--i': i })}>
            {p.role && <small>{p.role}</small>}
            <b>{p.name}</b>
          </li>
        ))}
      </ul>
      <ul className="hy-t2">
        {tier(2).map((p, i) => (
          <li key={i}>
            <b>{p.name}</b>
            {p.role && <small>{p.role}</small>}
          </li>
        ))}
      </ul>
      <ul className="hy-t3">
        {tier(3).map((p, i) => (
          <li key={i}>{p.name}</li>
        ))}
      </ul>
    </section>
  );
}

// ── 9. The merch booth: the dress code, on a rack of folded shirts ─────────

export function Merch() {
  const dc = inv.dressCode;
  const [picked, setPicked] = useState<string | null>(() => stickColor.get());
  useEffect(() => stickColor.subscribe(setPicked), []);
  const pick = (hex: string) => stickColor.set(picked === hex ? null : hex);
  const sel = dc.palette.find((s) => s.hex.toLowerCase() === (picked ?? '').toLowerCase());
  return (
    <section className="hy-sec hy-merch" aria-labelledby="hy-merch-h">
      <h2 id="hy-merch-h" className="hy-h2">
        {H.words.merchTitle}
      </h2>
      <p className="hy-hint2">{H.words.merchHint}</p>
      <p className="hy-merch-style">
        <b>{dc.style}</b>
        <span>
          {dc.ladies.label}: {dc.ladies.text}
        </span>
        <span>
          {dc.gentlemen.label}: {dc.gentlemen.text}
        </span>
      </p>
      <div className="hy-rack" role="group" aria-label={H.words.merchTitle}>
        <div className="hy-rack-bar" aria-hidden="true" />
        <ul>
          {dc.palette.map((s, i) => {
            const on = picked?.toLowerCase() === s.hex.toLowerCase();
            return (
              <li key={s.hex} style={css({ '--i': i, '--c': s.hex })}>
                <button type="button" className={`hy-shirt ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => pick(s.hex)}>
                  <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                    <path d="M30 8 L8 24 L19 44 L28 39 L28 90 L72 90 L72 39 L81 44 L92 24 L70 8 Q50 26 30 8Z" fill="var(--c)" stroke="#0b0c10" strokeWidth="2.5" strokeLinejoin="round" />
                    <path d="M40 8 Q50 20 60 8" fill="none" stroke="#0b0c10" strokeWidth="2.5" opacity="0.55" />
                  </svg>
                  <span className="hy-shirt-n">{s.name}</span>
                  {on && <span className="hy-shirt-ok">✓</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="hy-sticks" aria-live="polite">
        {[0, 1, 2, 3, 4].map((i) => (
          <TintedStick key={i} color={picked ?? ['#d6ff3d', '#ff4f3a', '#6fe3ff', '#d6ff3d', '#ff4f3a'][i]} height={i === 2 ? 168 : 138} className={`hy-st hy-st-${i}`} />
        ))}
      </div>
      {sel && <p className="hy-picked">{fmt(H.words.merchPicked, { name: sel.name })}</p>}
      {dc.avoid.length > 0 && (
        <p className="hy-avoid">
          <b>{H.words.merchAvoid}:</b>
          {dc.avoid.map((a) => (
            <span key={a.hex}>
              <i style={{ background: a.hex }} aria-hidden="true" />
              {a.name}
            </span>
          ))}
        </p>
      )}
      {dc.note && <p className="hy-avoid-n">{dc.note}</p>}
    </section>
  );
}
