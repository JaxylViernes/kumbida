/**
 * Kislap — the rest of the page (Step D). Each section is a different object from the photobooth
 * world. A section with nothing to show returns null, so it leaves no gap.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as RPointerEvent, ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { asset } from '../../invitation/config/types';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { gallery, invitation as inv, phase, useGuestbook } from '../../invitation/kit';
import { isLive, rpc } from '../../invitation/lib/backend';
import type { KislapConfig, KislapPerson } from './sample';

const css = (o: Record<string, string | number>) => o as CSSProperties;
/** a steady "random" number from a seed, so layouts don't jump between renders */
const rnd = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

// ── A dialog for the loupe and the big photo ────────────────────────────────

function Dialog({ label, onClose, children, closeLabel }: { label: string; onClose: () => void; children: ReactNode; closeLabel: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const btn = box.current?.querySelector<HTMLElement>('[data-close]');
    btn?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      if (e.key !== 'Tab' || !box.current) return;
      const f = Array.from(box.current.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])')).filter((n) => !n.hasAttribute('disabled'));
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', key);
    const prev = document.body.style.overflow;
    document.querySelector<HTMLElement>('.kl-root')?.style.setProperty('overflow', 'hidden');
    return () => {
      document.removeEventListener('keydown', key);
      document.querySelector<HTMLElement>('.kl-root')?.style.removeProperty('overflow');
      document.body.style.overflow = prev;
      opener?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="kl-dialog" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="kl-dialog-box" ref={box}>
        <button type="button" className="kl-dialog-x" data-close onClick={onClose} aria-label={closeLabel}>
          <X size={22} />
        </button>
        {children}
      </div>
    </div>
  );
}

// ── 3. Our story: a contact sheet ───────────────────────────────────────────

export function Story({ K }: { K: KislapConfig }) {
  const W = K.words;
  const { photos } = gallery();
  const frames = inv.story.moments.map((m, i) => ({ ...m, photo: m.photo || photos[i % Math.max(1, photos.length)]?.src }));
  const [open, setOpen] = useState<number | null>(null);
  if (!frames.length) return null;
  const f = open !== null ? frames[open] : null;
  return (
    <section className="kl-sec" aria-labelledby="kl-story">
      <h2 className="kl-h2" id="kl-story">
        {W.storyTitle}
      </h2>
      <div className="kl-sheet" data-reveal>
        <p className="kl-sheet-hint">{W.storyHint}</p>
        <ol>
          {frames.map((m, i) => (
            <li key={i}>
              <button type="button" onClick={() => setOpen(i)} aria-label={`${i + 1}. ${m.title}`}>
                <span className="kl-sheet-ph" style={m.photo ? css({ backgroundImage: `url("${asset(m.photo)}")` }) : undefined}>
                  {!m.photo && <b>{m.title.slice(0, 1)}</b>}
                </span>
                <small>{String(i + 1).padStart(2, '0')}</small>
                {i < 4 && (
                  <svg className="kl-grease" viewBox="0 0 100 80" aria-hidden="true">
                    <path d="M12 46 C6 20 40 4 70 10 C98 16 98 56 70 68 C44 78 10 72 14 40" fill="none" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ol>
      </div>
      {f && (
        <Dialog label={f.title} onClose={() => setOpen(null)} closeLabel={W.close}>
          <div className="kl-loupe">
            <span className="kl-loupe-lens" style={f.photo ? css({ backgroundImage: `url("${asset(f.photo)}")` }) : undefined}>
              {!f.photo && <b>{f.title.slice(0, 1)}</b>}
            </span>
          </div>
          <p className="kl-cap-when">{f.when}</p>
          <h3 className="kl-cap-title">{f.title}</h3>
          <p className="kl-cap-text">{f.text}</p>
          {f.note && <p className="kl-cap-note">{f.note}</p>}
        </Dialog>
      )}
    </section>
  );
}

// ── 4. Gallery: a messy pile of prints ──────────────────────────────────────

export function Pile({ K }: { K: KislapConfig }) {
  const W = K.words;
  const photos = useMemo(() => gallery().photos, []);
  const [pos, setPos] = useState<Record<number, { x: number; y: number; r: number }>>({});
  const [top, setTop] = useState<Record<number, number>>({});
  const [dev, setDev] = useState<Set<number>>(new Set());
  const [big, setBig] = useState<number | null>(null);
  const z = useRef(1);
  const drag = useRef<{ i: number; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const lastTap = useRef<{ i: number; t: number } | null>(null);

  // shaking the phone develops everything (only where the browser allows motion without asking)
  useEffect(() => {
    const dm = (window as unknown as { DeviceMotionEvent?: { requestPermission?: unknown } }).DeviceMotionEvent;
    if (!dm || typeof dm.requestPermission === 'function' || !photos.length) return;
    let last = 0;
    const on = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const m = Math.abs(a.x ?? 0) + Math.abs(a.y ?? 0) + Math.abs(a.z ?? 0);
      const now = Date.now();
      if (m > 38 && now - last > 800) {
        last = now;
        setDev(new Set(photos.map((_, i) => i)));
      }
    };
    window.addEventListener('devicemotion', on);
    return () => window.removeEventListener('devicemotion', on);
  }, [photos]);

  const down = (e: RPointerEvent, i: number) => {
    const p = pos[i] ?? { x: 0, y: 0, r: 0 };
    drag.current = { i, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setTop((t) => ({ ...t, [i]: ++z.current }));
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.abs(dx) + Math.abs(dy) > 7) d.moved = true;
    if (d.moved) setPos((p) => ({ ...p, [d.i]: { x: d.ox + dx, y: d.oy + dy, r: p[d.i]?.r ?? 0 } }));
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) {
      // a little toss: it lands slightly turned
      setPos((p) => ({ ...p, [d.i]: { ...(p[d.i] ?? { x: 0, y: 0 }), r: (rnd(d.i + Date.now() / 1000) - 0.5) * 10 } }));
      return;
    }
    const now = Date.now();
    if (lastTap.current && lastTap.current.i === d.i && now - lastTap.current.t < 320) {
      setDev((s) => new Set(s).add(d.i));
      lastTap.current = null;
    } else {
      lastTap.current = { i: d.i, t: now };
      window.setTimeout(() => {
        if (lastTap.current && lastTap.current.i === d.i && Date.now() - lastTap.current.t >= 300) {
          lastTap.current = null;
          setBig(d.i);
        }
      }, 330);
    }
  };

  const go = useCallback((n: number) => setBig((b) => (b === null ? b : (b + n + photos.length) % photos.length)), [photos.length]);
  useEffect(() => {
    if (big === null) return;
    const key = (e: KeyboardEvent) => (e.key === 'ArrowRight' ? go(1) : e.key === 'ArrowLeft' ? go(-1) : undefined);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [big, go]);

  if (!photos.length) return null;
  const cur = big !== null ? photos[big] : null;
  return (
    <section className="kl-sec" aria-labelledby="kl-gal">
      <h2 className="kl-h2" id="kl-gal">
        {W.galleryTitle}
      </h2>
      <p className="kl-hint">{W.galleryHint}</p>
      <div className="kl-table" data-reveal>
        {photos.map((p, i) => {
          const o = pos[i];
          return (
            <button
              key={p.src}
              type="button"
              className="kl-print"
              style={css({ '--r': `${((rnd(i + 3) - 0.5) * 14).toFixed(1)}deg`, '--x': `${((rnd(i + 11) - 0.5) * 16).toFixed(0)}px`, zIndex: top[i] ?? 1, translate: `${o?.x ?? 0}px ${o?.y ?? 0}px`, ...(o ? { rotate: `${o.r}deg` } : {}) })}
              onPointerDown={(e) => down(e, i)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setBig(i))}
              aria-label={p.title}
            >
              <img src={asset(p.src)} alt="" loading="lazy" decoding="async" draggable={false} />
              <i className={`kl-dev${dev.has(i) ? ' is-done' : ''}`} aria-hidden="true" />
              <span>{p.title}</span>
            </button>
          );
        })}
      </div>
      {cur && big !== null && (
        <Dialog label={cur.title} onClose={() => setBig(null)} closeLabel={W.close}>
          <div className="kl-big">
            <img src={asset(cur.src)} alt={cur.title} />
            <i className={`kl-dev${dev.has(big) ? ' is-done' : ''}`} aria-hidden="true" />
          </div>
          <p className="kl-cap-title">{cur.title}</p>
          {cur.caption && <p className="kl-cap-text">{cur.caption}</p>}
          <div className="kl-dialog-nav">
            <button type="button" onClick={() => go(-1)} aria-label={W.prev}>
              <ChevronLeft size={22} />
            </button>
            <button type="button" className="kl-dev-btn" disabled={dev.has(big)} onClick={() => setDev((s) => new Set(s).add(big))}>
              {W.develop}
            </button>
            <button type="button" onClick={() => go(1)} aria-label={W.next}>
              <ChevronRight size={22} />
            </button>
          </div>
          <p className="kl-count-no">
            {big + 1} / {photos.length}
          </p>
        </Dialog>
      )}
    </section>
  );
}

// ── 5. The short film: inside a viewfinder ──────────────────────────────────

export function Viewfinder({ K }: { K: KislapConfig }) {
  const film = useMemo(() => gallery().film, []);
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  if (!film || !film.video) return null;
  const tc = (s: number) => {
    const f = Math.floor((s % 1) * 24);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(Math.floor(s / 3600))}:${p(Math.floor((s / 60) % 60))}:${p(Math.floor(s % 60))}:${p(f)}`;
  };
  return (
    <section className="kl-sec" aria-labelledby="kl-film">
      <h2 className="kl-h2" id="kl-film">
        {K.words.filmTitle}
      </h2>
      <div className="kl-vf" data-reveal>
        <div className="kl-vf-screen">
          {on ? (
            <video src={asset(film.video)} poster={asset(film.src)} controls playsInline autoPlay preload="metadata" onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} aria-label={film.title} />
          ) : (
            <>
              <img src={asset(film.src)} alt="" loading="lazy" decoding="async" />
              <button type="button" className="kl-vf-play" onClick={() => setOn(true)}>
                <Play size={26} fill="currentColor" /> <span>{K.words.filmPlay}</span>
              </button>
            </>
          )}
          <i className="kl-vf-c is-tl" aria-hidden="true" />
          <i className="kl-vf-c is-tr" aria-hidden="true" />
          <i className="kl-vf-c is-bl" aria-hidden="true" />
          <i className="kl-vf-c is-br" aria-hidden="true" />
          <span className="kl-vf-rec" aria-hidden="true">
            <i /> {K.words.rec}
          </span>
          <span className="kl-vf-tc" aria-hidden="true">
            {tc(t)}
          </span>
        </div>
        <p className="kl-vf-cap">{film.title}</p>
      </div>
    </section>
  );
}

// ── 7. The programme: a film negative ───────────────────────────────────────

const minutes = (t: string) => {
  const m = t.match(/(\d{1,2}):?(\d{2})?\s*(AM|PM)?/i);
  if (!m) return null;
  let h = Number(m[1]);
  const mm = Number(m[2] ?? 0);
  if (m[3]) h = (h % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return h * 60 + mm;
};

export function Negative({ K }: { K: KislapConfig }) {
  const items = inv.weddingDay.schedule;
  const current = useMemo(() => {
    if (phase !== 'day' || !items.length) return -1;
    if (new URLSearchParams(location.search).get('preview') === 'day') return Math.min(1, items.length - 1);
    // "now" in the event's own time zone (the offset is in wedding.iso)
    const off = inv.wedding.iso.match(/([+-])(\d{2}):(\d{2})$/);
    const offMin = off ? (off[1] === '-' ? -1 : 1) * (Number(off[2]) * 60 + Number(off[3])) : 0;
    const d = new Date(Date.now() + offMin * 60000);
    const nowMin = d.getUTCHours() * 60 + d.getUTCMinutes();
    let cur = -1;
    items.forEach((it, i) => {
      const m = minutes(it.time);
      if (m !== null && m <= nowMin) cur = i;
    });
    return cur;
  }, [items]);
  if (!items.length) return null;
  return (
    <section className="kl-sec" aria-labelledby="kl-prog">
      <h2 className="kl-h2" id="kl-prog">
        {K.words.programTitle}
      </h2>
      <ol className="kl-neg" data-reveal tabIndex={0} aria-label={K.words.programTitle}>
        {items.map((it, i) => (
          <li key={i} className={i === current ? 'is-now' : ''} aria-current={i === current ? 'step' : undefined}>
            <small>{String(i + 1).padStart(2, '0')}</small>
            <b>{it.time}</b>
            <span>{it.title}</span>
            {it.note && <em>{it.note}</em>}
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── 8. The entourage: a yearbook page ───────────────────────────────────────

function fromEntourage(): KislapPerson[] {
  const e = inv.entourage;
  const out: KislapPerson[] = [];
  e.parents.one.forEach((n) => out.push({ name: n, role: e.parents.oneLabel }));
  e.parents.two.forEach((n) => out.push({ name: n, role: e.parents.twoLabel }));
  out.push({ name: e.honor.one, role: e.honor.oneLabel }, { name: e.honor.two, role: e.honor.twoLabel });
  e.attendants.one.forEach((n) => out.push({ name: n, role: e.attendants.oneLabel }));
  e.attendants.two.forEach((n) => out.push({ name: n, role: e.attendants.twoLabel }));
  e.principalSponsors.forEach((pair) => pair.forEach((n) => out.push({ name: n, role: e.principalSponsorsLabel })));
  e.secondarySponsors.forEach((s) => s.names.forEach((n) => out.push({ name: n, role: s.role })));
  return out.filter((p) => p.name && p.name.trim());
}

const TONES = ['#ffb3c1', '#a9d3f5', '#ffe9a3', '#b9e2b0', '#d9c2f0'];
const initials = (n: string) =>
  n
    .replace(/^(mr|mrs|ms|dr|dra|hon|engr|atty)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

export function Yearbook({ K }: { K: KislapConfig }) {
  const list = useMemo(() => (K.people.length ? K.people.filter((p) => p.name?.trim()) : K.occasion === 'wedding' ? fromEntourage() : []), [K.people, K.occasion]);
  const [all, setAll] = useState(false);
  if (!list.length) return null;
  const shown = all ? list : list.slice(0, 24);
  return (
    <section className="kl-sec" aria-labelledby="kl-people">
      <h2 className="kl-h2" id="kl-people">
        {K.words.peopleTitle}
      </h2>
      <p className="kl-hint">{K.words.peopleSub}</p>
      <ul className="kl-yb" data-reveal>
        {shown.map((p, i) => (
          <li key={i} style={css({ '--r': `${((rnd(i + 5) - 0.5) * 5).toFixed(1)}deg` })}>
            <span className="kl-id" style={css({ background: TONES[i % TONES.length], ...(p.photo ? { backgroundImage: `url("${asset(p.photo)}")` } : {}) })}>
              {!p.photo && <b>{initials(p.name)}</b>}
            </span>
            <strong>{p.name}</strong>
            {p.role && <small>{p.role}</small>}
          </li>
        ))}
      </ul>
      {list.length > shown.length && (
        <button type="button" className="kl-more" onClick={() => setAll(true)}>
          +{list.length - shown.length}
        </button>
      )}
    </section>
  );
}

// ── 9. Dress code: backdrops on a rail ──────────────────────────────────────

export function Rail({ K }: { K: KislapConfig }) {
  const d = inv.dressCode;
  const palette = d.palette.filter((s) => s.hex);
  const [pick, setPick] = useState(0);
  const [prev, setPrev] = useState(-1);
  if (!palette.length) return null;
  const choose = (i: number) => {
    if (i === pick) return;
    setPrev(pick);
    setPick(i);
  };
  const cur = palette[Math.min(pick, palette.length - 1)];
  return (
    <section className="kl-sec" aria-labelledby="kl-dress">
      <h2 className="kl-h2" id="kl-dress">
        {K.words.dressTitle}
      </h2>
      <div className="kl-rail" data-reveal>
        <div className="kl-set" role="img" aria-label={`${cur.name}`}>
          {prev >= 0 && <i key={`p${prev}-${pick}`} className="kl-bd is-old" style={{ background: palette[prev]?.hex }} />}
          <i key={`c${pick}`} className="kl-bd is-new" style={{ background: cur.hex }} />
          <span className="kl-set-ring" aria-hidden="true" />
          <span className="kl-set-stool" aria-hidden="true" />
          <b className="kl-set-name">{cur.name}</b>
        </div>
        <p className="kl-label-dark">{K.words.dressPick}</p>
        <div className="kl-hangers" role="radiogroup" aria-label={K.words.dressPick}>
          {palette.map((s, i) => (
            <button key={s.name + i} type="button" role="radio" aria-checked={pick === i} aria-label={s.name} onClick={() => choose(i)} style={css({ '--c': s.hex })}>
              <i aria-hidden="true" />
              <span>{s.name}</span>
            </button>
          ))}
        </div>
        <div className="kl-dress-notes">
          {d.style && <p className="kl-dress-style">{d.style}</p>}
          {[d.ladies, d.gentlemen].filter((x) => x?.text).map((x) => (
            <p key={x.label}>
              <b>{x.label}</b> {x.text}
            </p>
          ))}
          {d.avoid.length > 0 && (
            <div className="kl-avoid">
              <span>{K.words.dressAvoid}</span>
              {d.avoid.map((s) => (
                <i key={s.name} style={{ background: s.hex }} title={s.name}>
                  <em className="sr-only">{s.name}</em>
                </i>
              ))}
            </div>
          )}
          {d.note && <p className="kl-dress-note">{d.note}</p>}
        </div>
      </div>
    </section>
  );
}

// ── 11. Guestbook: a corkboard ──────────────────────────────────────────────

export function Corkboard({ K }: { K: KislapConfig }) {
  const W = K.words;
  const f = useGuestbook();
  const [strips, setStrips] = useState<{ name: string; image: string }[]>([]);
  useEffect(() => {
    if (!isLive()) return;
    rpc<{ name: string; image: string }[]>('approved_strips', { p_slug: getInvitationMeta()!.slug })
      .then((r) => setStrips(Array.isArray(r) ? r : []))
      .catch(() => undefined);
  }, []);
  return (
    <section className="kl-sec" aria-labelledby="kl-gb">
      <h2 className="kl-h2" id="kl-gb">
        {W.gbTitle}
      </h2>
      <div className="kl-cork" data-reveal>
        <div className="kl-note is-form">
          <i className="kl-pin" aria-hidden="true" />
          <p className="kl-note-intro">{W.gbIntro}</p>
          {f.sent && f.full ? (
            <p className="kl-note-ok" role="status">
              {W.gbThanks}
            </p>
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                f.submit();
              }}
            >
              <label>
                <span className="sr-only">{W.gbName}</span>
                <input value={f.name} onChange={(e) => f.setName(e.target.value)} placeholder={W.gbName} autoComplete="name" aria-invalid={!!f.errors.name} />
              </label>
              {f.errors.name && <em role="alert">{f.errors.name}</em>}
              <label>
                <span className="sr-only">{W.gbMsg}</span>
                <textarea rows={3} value={f.message} onChange={(e) => f.setMessage(e.target.value)} placeholder={W.gbMsg} maxLength={600} aria-invalid={!!f.errors.message} />
              </label>
              {f.errors.message && <em role="alert">{f.errors.message}</em>}
              <label className="kl-check">
                <input type="checkbox" checked={f.shareable} onChange={(e) => f.setShareable(e.target.checked)} />
                <span>{W.gbShare}</span>
              </label>
              {f.errors.form && <em role="alert">{f.errors.form}</em>}
              <button type="submit" disabled={f.status === 'sending' || f.full}>
                {W.gbSign}
              </button>
              {f.sent && (
                <p className="kl-note-ok" role="status">
                  {W.gbThanks}
                </p>
              )}
            </form>
          )}
        </div>
        {f.mine.map((n, i) => (
          <div key={n.at + i} className="kl-note" style={css({ '--r': `${(i % 2 ? 1 : -1) * (1.5 + rnd(i + 2) * 2)}deg`, '--bg': ['#fff2a8', '#ffd3dc', '#cfe8ff'][i % 3] })}>
            <i className="kl-pin" aria-hidden="true" />
            <p>{n.message}</p>
            <small>{n.name}</small>
          </div>
        ))}
        {strips.map((s, i) => (
          <figure key={i} className="kl-corkstrip" style={css({ '--r': `${(i % 2 ? 1 : -1) * (2 + rnd(i + 9) * 3)}deg` })}>
            <i className="kl-pin" aria-hidden="true" />
            <img src={s.image} alt={`${W.gbStrips}: ${s.name}`} loading="lazy" decoding="async" />
          </figure>
        ))}
      </div>
    </section>
  );
}

// ── 12. Closing: the curtain closes ─────────────────────────────────────────

export function Closing({ K }: { K: KislapConfig }) {
  const w = inv.wedding;
  const date = `${w.weekday}, ${w.month} ${w.day}, ${w.year}`;
  const after = phase === 'after';
  const [bad, setBad] = useState(false);
  const src = (x2 = false) => asset(`/templates/kislap/curtain-closed-left${x2 ? '@2x' : ''}.webp`);
  return (
    <section className="kl-sec" aria-labelledby="kl-bye">
      <div className="kl-bye" data-reveal>
        {!bad &&
          (['l', 'r'] as const).map((s) => (
            <img key={s} className={`kl-bye-c is-${s}`} src={src()} srcSet={`${src()} 1x, ${src(true)} 2x`} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setBad(true)} />
          ))}
        <div className="kl-sign">
          <h2 id="kl-bye">{K.words.byeTitle}</h2>
          <p className="kl-sign-date">{date}</p>
          <p className="kl-sign-line">{after ? inv.thankYou.message : K.words.byeLine}</p>
        </div>
      </div>
    </section>
  );
}
