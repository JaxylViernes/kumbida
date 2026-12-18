/**
 * The seven debut traditions. One participant data system (Tradition /
 * Participant in sample.ts) feeds seven different compositions:
 *   Roses — editorial portrait carousel      White roses — arched pearl portraits
 *   Candles — a constellation you light       Balloons — a sky of dreams to release
 *   Blue bills — sapphire envelopes to open   Bills — golden keepsakes to untie
 *   Toasts — crystal glasses that catch the light
 * Every composition also has a plain list view and an accessible dialog.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { List, X } from 'lucide-react';
import { guest, invitation } from '../../invitation/kit';
import { Balloon, Butterfly, Candle, Emph, Envelope, Flourish, GiftCard, Glass, Petal, Rose, RoseLine, Sky } from './art';
import { chime } from './sound';
import { nameKey, useAttendance } from './board';
import type { Participant, Tradition } from './sample';

// ── shared helpers ──────────────────────────────────────────────────────────

/** A small mark beside a name once that person has replied (live guest board only). */
function Att({ p }: { p: Participant }) {
  const a = useAttendance();
  if (!a || p.pending) return null;
  const v = a.get(nameKey(p.name));
  if (v === undefined) return null;
  return (
    <>
      <i className={`ee-att ${v ? 'is-yes' : 'is-no'}`} title={v ? 'Confirmed' : 'Can’t make it'} aria-hidden="true" />
      <span className="sr-only">{v ? ' (confirmed)' : ' (can’t make it)'}</span>
    </>
  );
}

const HONORIFICS = /\b(mr|mrs|ms|miss|dr|dra|engr|atty|hon|tito|tita|ninong|ninang|lolo|lola|kuya|ate)\.?\s+/g;
export const normName = (n: string) =>
  n
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(HONORIFICS, '')
    .replace(/[^a-z ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const visiblePeople = (t: Tradition) => t.participants.filter((p) => !p.hidden && p.name.trim());

/** Where the guest on a personal link appears among this tradition's participants. */
export function guestSlot(t: Tradition): number {
  if (!guest.name) return -1;
  const me = normName(guest.name);
  if (!me) return -1;
  return visiblePeople(t).findIndex((p) => !p.pending && normName(p.name) === me);
}

export const initials = (name: string) =>
  normName(name)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export const no = (i: number) => String(i + 1).padStart(2, '0');

/** "Rose", "Candle", "Blue Bill"… for "Rose No. 08". */
export const SINGULAR: Record<Tradition['id'], string> = {
  roses: 'Rose',
  whiteRoses: 'White Rose',
  candles: 'Candle',
  balloons: 'Balloon',
  blueBills: 'Blue Bill',
  bills: 'Bill',
  toasts: 'Toast',
};

function Portrait({ p, i, className = '', motif }: { p: Participant; i: number; className?: string; motif?: ReactNode }) {
  return (
    <div className={`ee-pp ${className}`} aria-hidden="true">
      {motif ?? (p.pending ? <RoseLine className="ee-pp-rose is-reserved" /> : null)}
      <span className="ee-pp-no">{no(i)}</span>
      <span className="ee-pp-in">{p.pending ? '' : initials(p.name)}</span>
    </div>
  );
}

/** Accessible dialog for one participant. */
export function PersonDialog({ t, p, i, onClose }: { t: Tradition; p: Participant; i: number; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && box.current) {
        const f = box.current.querySelectorAll<HTMLElement>('button, a, video');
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
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className={`ee-dialog-wrap is-${t.id}`} onClick={onClose}>
      <div
        ref={box}
        className="ee-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ee-dialog-name"
        onClick={(e) => e.stopPropagation()}
        style={{ ['--acc' as string]: t.accent } as CSSProperties}
      >
        <button className="ee-dialog-x" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        {t.id === 'whiteRoses' && (
          <div className="ee-petals" aria-hidden="true">
            {Array.from({ length: 7 }, (_, k) => (
              <Petal key={k} className={`k${k}`} />
            ))}
          </div>
        )}
        <div className="ee-dialog-media">
          {p.video ? (
            <video src={p.video} controls playsInline preload="none" />
          ) : (
            <Portrait p={p} i={i} motif={<Butterfly tone="pearl" className="ee-pp-bf" />} />
          )}
        </div>
        <p className="ee-caps">
          {SINGULAR[t.id]} No. {no(i)}
          {p.featured && ' · Featured'}
        </p>
        <h3 id="ee-dialog-name" className="ee-dialog-name">
          {p.name}
        </h3>
        {p.pending && <p className="ee-dialog-msg">This place in her fairytale is reserved — the name will be announced soon.</p>}
        {p.nickname && <p className="ee-dialog-nick">“{p.nickname}”</p>}
        {p.relation && <p className="ee-dialog-rel">{p.relation}</p>}
        {p.message && <blockquote className="ee-dialog-msg">{p.message}</blockquote>}
        {p.song && <p className="ee-dialog-song">♪ Dance song · {p.song}</p>}
        {t.showAmounts && p.amount && <p className="ee-dialog-song">Blessing · {p.amount}</p>}
      </div>
    </div>
  );
}

/** Header shared by every tradition (styled per chapter). */
function Head({ t, art, count }: { t: Tradition; art?: ReactNode; count: number }) {
  return (
    <header className="ee-tr-head" data-reveal>
      {art && <div className="ee-tr-art">{art}</div>}
      <p className="ee-kicker ee-tr-chapter">
        {t.chapter} · {t.name}
      </p>
      <h2 className="ee-tr-title" data-perch>
        <Emph>{t.title}</Emph>
      </h2>
      <Flourish className="ee-chap-fl" />
      <p className="ee-tr-sub">{t.subtitle}</p>
      {t.description && <p className="ee-tr-desc">{t.description}</p>}
      <p className="ee-tr-count">
        {count} {count === 1 ? 'participant' : 'participants'}
      </p>
    </header>
  );
}

/** Plain, screen-reader-friendly list of a tradition's participants. */
function ListView({ t, people, onPick }: { t: Tradition; people: Participant[]; onPick: (i: number) => void }) {
  return (
    <details className="ee-listview">
      <summary>
        <List size={14} /> View as a list
      </summary>
      <ol>
        {people.map((p, i) => (
          <li key={p.id}>
            <button onClick={() => onPick(i)}>
              <span className="ee-lv-no">{no(i)}</span>
              <span className="ee-lv-name">{p.name}<Att p={p} /></span>
              {p.relation && <span className="ee-lv-rel">{p.relation}</span>}
            </button>
          </li>
        ))}
      </ol>
      <p className="sr-only">{t.title}: {people.length} participants.</p>
    </details>
  );
}

/** The selected participant, shown inline under an interactive composition. */
/** Keeps a freshly revealed card on screen without jumping the page. */
function useShowOnChange(key: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (key === null || key === undefined) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top >= 60 && r.bottom <= window.innerHeight - 70) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }, [key]);
  return ref;
}

function Spotlight({ t, p, i, onMore, children }: { t: Tradition; p: Participant | null; i: number; onMore: () => void; children?: ReactNode }) {
  const ref = useShowOnChange(p?.id ?? null);
  return (
    <div className="ee-spot" aria-live="polite" ref={ref}>
      {p ? (
        <div className="ee-spot-card" key={p.id}>
          {children}
          <p className="ee-caps">
            {SINGULAR[t.id]} No. {no(i)}
          </p>
          <p className="ee-spot-name">{p.name}<Att p={p} /></p>
          {p.relation && <p className="ee-spot-rel">{p.relation}</p>}
          {p.message && <p className="ee-spot-msg">“{p.message}”</p>}
          <button className="ee-link" onClick={onMore}>
            View details
          </button>
        </div>
      ) : (
        <p className="ee-spot-hint">Tap any name to read their message.</p>
      )}
    </div>
  );
}

function useDialog() {
  const [open, setOpen] = useState<number | null>(null);
  return { open, show: setOpen, close: () => setOpen(null) };
}

/**
 * Every tradition is two pages: a title page (art, poem, meaning) and the
 * page where guests take part — each fits one screen.
 */
function Shell({ t, art, count, children }: { t: Tradition; art: ReactNode; count: number; children: ReactNode }) {
  return (
    <section id={`ee-${t.id}`} className={`ee-sec ee-tr is-${t.id} is-multi`} data-chapter={t.title} data-tone={TONE[t.id]} style={{ ['--acc' as string]: t.accent } as CSSProperties}>
      <Sky />
      <span className="ee-tr-glow" aria-hidden="true" />
      {t.id === 'balloons' && (
        <div className="ee-clouds" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      )}
      <div className="ee-screen is-title">
        <Head t={t} count={count} art={art} />
        <YouBadge t={t} />
      </div>
      <div className="ee-screen is-play">
        <header className="ee-play-head" data-reveal>
          <p className="ee-kicker">{t.title}</p>
          <p className="ee-play-hint">{PLAY_HINT[t.id]}</p>
        </header>
        <div className="ee-tr-inner">{children}</div>
      </div>
    </section>
  );
}

const PLAY_HINT: Record<Tradition['id'], string> = {
  roses: 'Tap a rose to read their message.',
  whiteRoses: 'Tap a white rose to meet them.',
  candles: 'Tap a candle to light a wish.',
  balloons: 'Tap a balloon to see whose dream it holds.',
  blueBills: 'Open an envelope to read its blessing.',
  bills: 'Open a golden envelope to reveal a blessing.',
  toasts: 'Choose a glass to hear their toast.',
};

const TONE: Record<Tradition['id'], string> = { roses: 'blush', whiteRoses: 'pearl', candles: 'ember', balloons: 'blue', blueBills: 'blue', bills: 'gold', toasts: 'gold' };

function YouBadge({ t }: { t: Tradition }) {
  const i = guestSlot(t);
  if (i < 0) return null;
  return (
    <p className="ee-you" data-reveal>
      <Butterfly tone="gold" flap className="ee-you-bf" /> You are {SINGULAR[t.id]} No. {no(i)} — you have a special place in her fairytale.
    </p>
  );
}

// ── I. Roses — her dance card ───────────────────────────────────────────────

/** Columns that fit the screen: phones get three across, wider screens six. */
function useCols(narrow: number, wide: number) {
  const q = '(min-width: 720px)';
  const [c, setC] = useState(() => (typeof window !== 'undefined' && window.matchMedia(q).matches ? wide : narrow));
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setC(m.matches ? wide : narrow);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [narrow, wide]);
  return c;
}

export function Roses({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const d = useDialog();
  const me = guestSlot(t);
  const her = invitation.couple.one.first || 'the debutante';
  return (
    <Shell t={t} count={people.length} art={<Rose />}>
      <div className="ee-dance" data-reveal>
        <span className="ee-dance-rule" aria-hidden="true" />
        <header className="ee-dance-head">
          <RoseLine className="ee-dance-rose" />
          <p className="ee-dance-kicker">The dance card of</p>
          <p className="ee-dance-her">{her}</p>
          <p className="ee-dance-sub">
            {people.length} {people.length === 1 ? 'dance' : 'dances'} · {people.length} {people.length === 1 ? 'rose' : 'roses'}
          </p>
        </header>
        <ol className="ee-dance-list" aria-label={t.title}>
          {people.map((p, i) => (
            <li key={p.id} style={{ ['--k' as string]: i } as CSSProperties}>
              <button className={`ee-dance-row ${p.featured ? 'is-featured' : ''} ${p.pending ? 'is-pending' : ''} ${i === me ? 'is-you' : ''}`} onClick={() => d.show(i)}>
                <span className="ee-dance-no">{no(i)}</span>
                <span className="ee-dance-who">
                  <span className="ee-dance-name">{p.name}<Att p={p} /></span>
                  {(p.relation || p.song) && (
                    <span className="ee-dance-rel">
                      {p.relation}
                      {p.relation && p.song && ' · '}
                      {p.song && <>♪ {p.song}</>}
                    </span>
                  )}
                </span>
                {i === me ? <span className="ee-dance-you">You</span> : <Petal />}
              </button>
            </li>
          ))}
        </ol>
      </div>
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── II. White roses — arched pearl portraits ────────────────────────────────

export function WhiteRoses({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const d = useDialog();
  const me = guestSlot(t);
  return (
    <Shell t={t} count={people.length} art={<Rose white />}>
      <div className="ee-arches" role="list" aria-label={t.title}>
        {people.map((p, i) => (
          <button key={p.id} role="listitem" className={`ee-arch ${i === me ? 'is-you' : ''} ${p.pending ? 'is-pending' : ''}`} onClick={() => d.show(i)} style={{ ['--k' as string]: i % 6 } as CSSProperties} data-reveal>
            <Portrait p={p} i={i} />
            <span className="ee-arch-name">{p.name}<Att p={p} /></span>
            {p.relation && <span className="ee-arch-rel">{p.relation}</span>}
          </button>
        ))}
      </div>
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── III. Candles — a constellation of wishes ────────────────────────────────

/** Constellation positions (percent of the sky) for n candles in rows of `cols`. */
function constellation(n: number, cols: number): [number, number][] {
  const rows = Math.max(1, Math.ceil(n / cols));
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const inRow = Math.min(cols, n - r * cols);
    const x = ((c + 0.5) / inRow) * 100;
    const y = (r / rows) * 100 + Math.sin(c * 1.7 + r) * (12 / rows);
    return [x, Math.max(0, y)];
  });
}

const LIT_KEY = 'ee-candles-lit';

export function Candles({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const cols = useCols(3, 6);
  const pos = useMemo(() => constellation(people.length, cols), [people.length, cols]);
  const rows = Math.ceil(people.length / cols);
  const [lit, setLit] = useState<Set<number>>(() => {
    try {
      return new Set(JSON.parse(sessionStorage.getItem(LIT_KEY) || '[]') as number[]);
    } catch {
      return new Set();
    }
  });
  const [sel, setSel] = useState<number | null>(null);
  const [stars, setStars] = useState<{ id: number; x: number }[]>([]);
  const d = useDialog();
  const me = guestSlot(t);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    try {
      sessionStorage.setItem(LIT_KEY, JSON.stringify([...lit]));
    } catch {
      /* private mode */
    }
  }, [lit]);

  const light = (i: number, quiet = false) => {
    setLit((s) => new Set(s).add(i));
    setStars((s) => [...s.slice(-24), { id: Date.now() + i, x: pos[i][0] }]);
    if (!quiet) {
      setSel(i);
      chime('light');
    }
  };
  const all = () => {
    people.forEach((_, i) => timers.current.push(window.setTimeout(() => light(i, true), i * 180)));
    timers.current.push(window.setTimeout(() => chime('done'), people.length * 180));
  };
  const litList = [...lit].filter((i) => i < people.length).sort((a, b) => a - b);

  return (
    <Shell t={t} count={people.length} art={<Candle lit height={0.9} />}>
      <div className="ee-csky" role="group" aria-label={`${t.title} — tap a candle to light it`} style={{ ['--rows' as string]: rows, ['--cols' as string]: cols } as CSSProperties}>
        {stars.map((s) => (
          <span key={s.id} className="ee-rising-star" style={{ left: `${s.x}%` }} aria-hidden="true" />
        ))}
        <svg className="ee-const-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {litList.slice(1).map((i, k) => {
            const a = pos[litList[k]];
            const b = pos[i];
            const dy = 40 / rows;
            return <line key={i} x1={a[0]} y1={a[1] + dy} x2={b[0]} y2={b[1] + dy} />;
          })}
        </svg>
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-cand ${lit.has(i) ? 'is-lit' : ''} ${p.pending ? 'is-pending' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            style={{ left: `${pos[i][0]}%`, top: `${pos[i][1]}%` }}
            onClick={() => light(i)}
            aria-pressed={lit.has(i)}
            aria-label={`Candle ${i + 1}: ${p.name}`}
          >
            <Candle lit={lit.has(i)} height={0.7 + ((i * 7) % 4) * 0.1} />
            <span className="ee-cand-name">{p.name}<Att p={p} /></span>
          </button>
        ))}
      </div>
      <div className="ee-tr-actions">
        <button className="ee-btn is-glow" onClick={all} disabled={lit.size >= people.length}>
          Illuminate all wishes
        </button>
      </div>
      <Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} onMore={() => sel !== null && d.show(sel)} />
      <ListView t={t} people={people} onPick={(i) => d.show(i)} />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── IV. Balloons — the sky of dreams ────────────────────────────────────────

export function Balloons({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const [up, setUp] = useState<Set<number>>(new Set());
  const [sel, setSel] = useState<number | null>(null);
  const [released, setReleased] = useState(false);
  const d = useDialog();
  const me = guestSlot(t);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const pick = (i: number) => {
    setUp((s) => new Set(s).add(i));
    setSel(i);
    chime('rise');
  };
  const release = () => {
    setReleased(true);
    chime('done');
    timers.current.push(window.setTimeout(() => setReleased(false), 5200));
  };
  return (
    <Shell t={t} count={people.length} art={<Balloon hue={2} />}>
      <div className={`ee-bal-field ${released ? 'is-released' : ''}`} role="group" aria-label={`${t.title} — tap a balloon`}>
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-bal ${up.has(i) ? 'is-up' : ''} ${p.pending ? 'is-pending' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            style={{ ['--k' as string]: i, ['--sway' as string]: `${(i % 5) * 0.6}s` } as CSSProperties}
            onClick={() => pick(i)}
            aria-label={`Balloon ${i + 1}: ${p.name}`}
          >
            <Balloon hue={i} />
            {sel === i && <Butterfly tone="blush" flap className="ee-bal-bf" />}
            <span className="ee-bal-tag">{p.name}<Att p={p} /></span>
          </button>
        ))}
      </div>
      <div className="ee-tr-actions">
        <button className="ee-btn" onClick={release} disabled={released}>
          Release the dreams
        </button>
      </div>
      <Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} onMore={() => sel !== null && d.show(sel)} />
      <ListView t={t} people={people} onPick={(i) => d.show(i)} />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── V. Blue bills — sapphire envelopes ──────────────────────────────────────

function BlessingCard({ t, p, i, gold, onMore }: { t: Tradition; p: Participant; i: number; gold?: boolean; onMore: () => void }) {
  return (
    <div className={`ee-blessing ${gold ? 'is-gold' : ''}`} key={p.id}>
      {gold && <Butterfly tone="gold" className="ee-blessing-bf" />}
      <div className="ee-blessing-card">
        <p className="ee-caps">
          {SINGULAR[t.id]} No. {no(i)}
        </p>
        <p className="ee-blessing-name">{p.name}<Att p={p} /></p>
        {p.relation && <p className="ee-spot-rel">{p.relation}</p>}
        {p.message && <p className="ee-spot-msg">“{p.message}”</p>}
        {t.showAmounts && p.amount && <p className="ee-dialog-song">{p.amount}</p>}
        <button className="ee-link" onClick={onMore}>
          View details
        </button>
      </div>
    </div>
  );
}

export function BlueBills({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const [opened, setOpened] = useState<Set<number>>(new Set());
  const [sel, setSel] = useState<number | null>(null);
  const d = useDialog();
  const me = guestSlot(t);
  const stage = useShowOnChange(sel);
  const pick = (i: number) => {
    setOpened((s) => new Set(s).add(i));
    setSel(i);
    chime('open');
  };
  return (
    <Shell t={t} count={people.length} art={<Envelope no={18} />}>
      <div className="ee-stage" aria-live="polite" ref={stage}>
        {sel !== null ? (
          <BlessingCard t={t} p={people[sel]} i={sel} onMore={() => d.show(sel)} />
        ) : (
          <p className="ee-spot-hint">Open an envelope to read its blessing.</p>
        )}
      </div>
      <div className="ee-envs" role="group" aria-label={`${t.title} — open an envelope`}>
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-envbtn ${opened.has(i) ? 'is-open' : ''} ${p.pending ? 'is-pending' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            onClick={() => pick(i)}
            aria-label={`Envelope ${i + 1}: ${p.name}`}
          >
            <Envelope no={i + 1} />
            <span className="ee-envbtn-name">{p.name}<Att p={p} /></span>
          </button>
        ))}
      </div>
      <ListView t={t} people={people} onPick={(i) => d.show(i)} />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── VI. Bills — golden keepsakes ────────────────────────────────────────────

export function Bills({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const [opened, setOpened] = useState<Set<number>>(new Set());
  const [sel, setSel] = useState<number | null>(null);
  const d = useDialog();
  const me = guestSlot(t);
  const stage = useShowOnChange(sel);
  const pick = (i: number) => {
    setOpened((s) => new Set(s).add(i));
    setSel(i);
    chime('open');
  };
  return (
    <Shell t={t} count={people.length} art={<GiftCard no={18} />}>
      <div className="ee-gifts" role="group" aria-label={`${t.title} — untie a keepsake`}>
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-giftbtn ${opened.has(i) ? 'is-open' : ''} ${p.pending ? 'is-pending' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            onClick={() => pick(i)}
            aria-label={`Keepsake ${i + 1}: ${p.name}`}
          >
            <GiftCard no={i + 1} />
            <span className="ee-envbtn-name">{p.name}<Att p={p} /></span>
          </button>
        ))}
      </div>
      <div className="ee-stage" aria-live="polite" ref={stage}>
        {sel !== null ? (
          <BlessingCard t={t} p={people[sel]} i={sel} gold onMore={() => d.show(sel)} />
        ) : (
          <p className="ee-spot-hint">Open a golden envelope to reveal a blessing.</p>
        )}
      </div>
      <ListView t={t} people={people} onPick={(i) => d.show(i)} />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── VII. Toasts — crystal glasses ───────────────────────────────────────────

export function Toasts({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const [lit, setLit] = useState<Set<number>>(new Set());
  const [sel, setSel] = useState<number | null>(null);
  const d = useDialog();
  const me = guestSlot(t);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const pick = (i: number) => {
    setLit((s) => new Set(s).add(i));
    setSel(i);
    chime('toast');
  };
  const raise = () => {
    chime('toast');
    const keep = sel;
    people.forEach((_, i) => timers.current.push(window.setTimeout(() => setLit((s) => new Set(s).add(i)), i * 90)));
    // the glasses dim again after the toast, except the one the guest chose
    timers.current.push(window.setTimeout(() => setLit(new Set(keep !== null ? [keep] : [])), 2600 + people.length * 90));
  };
  return (
    <Shell t={t} count={people.length} art={<Glass />}>
      <div className="ee-glasses" role="group" aria-label={`${t.title} — choose a glass`}>
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-glassbtn ${lit.has(i) ? 'is-lit' : ''} ${p.pending ? 'is-pending' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            onClick={() => pick(i)}
            aria-label={`Glass ${i + 1}: ${p.name}`}
            style={{ ['--k' as string]: i } as CSSProperties}
          >
            <Glass />
            <span className="ee-glass-no">{no(i)}</span>
            <span className="ee-glass-name">{p.name}<Att p={p} /></span>
          </button>
        ))}
      </div>
      <div className="ee-tr-actions">
        <button className="ee-btn is-glow" onClick={raise}>
          Raise a toast
        </button>
      </div>
      <Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} onMore={() => sel !== null && d.show(sel)} />
      <ListView t={t} people={people} onPick={(i) => d.show(i)} />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

export const TRADITION_VIEWS: Record<Tradition['id'], (p: { t: Tradition }) => JSX.Element> = {
  roses: Roses,
  whiteRoses: WhiteRoses,
  candles: Candles,
  balloons: Balloons,
  blueBills: BlueBills,
  bills: Bills,
  toasts: Toasts,
};
