/**
 * The seven debut traditions. One participant data system (Tradition /
 * Participant in sample.ts) feeds seven storybook compositions:
 *   Roses — her dance card                    White roses — a page of promises
 *   Candles — a constellation you light       Balloons — a dusk sky of dreams
 *   Blue bills — sapphire envelopes to open   Bills — golden keepsakes to untie
 *   Toasts — crystal coupes that catch the light
 * No portraits or photographs: names are set in type, marked with ornament.
 * Every composition also has a plain list view and an accessible dialog.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { List, X } from 'lucide-react';
import { guest } from '../../invitation/kit';
import { Balloon, Butterfly, ButterflyOutline, Candle, Envelope, GiftCard, Glass, Rose, RoseLine, Rule } from './art';
import { chime } from './sound';
import { Sec, Words } from './story';
import type { Participant, Tradition } from './sample';

// ── shared helpers ──────────────────────────────────────────────────────────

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
  return visiblePeople(t).findIndex((p) => normName(p.name) === me);
}

/** What she would call them: "Tita Mylene", "Sofia". */
const HON = /^(mr|mrs|ms|miss|dr|dra|engr|atty|hon|tito|tita|ninong|ninang|lolo|lola|kuya|ate)\.?$/i;
export const callName = (n: string) => {
  const w = n.trim().split(/\s+/);
  return HON.test(w[0]) && w[1] ? `${w[0]} ${w[1]}` : w[0];
};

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

/** The painted treasure that stands for each tradition. */
export const TREASURE_ART: Record<Tradition['id'], () => ReactNode> = {
  roses: () => <Rose />,
  whiteRoses: () => <Rose white />,
  candles: () => <Candle lit />,
  balloons: () => <Balloon hue={0} />,
  blueBills: () => <Envelope />,
  bills: () => <GiftCard />,
  toasts: () => <Glass />,
};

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
      <div ref={box} className="ee-dialog" role="dialog" aria-modal="true" aria-labelledby="ee-dialog-name" onClick={(e) => e.stopPropagation()} style={{ ['--acc' as string]: t.accent } as CSSProperties}>
        <button className="ee-dialog-x" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        {p.video ? (
          <div className="ee-dialog-media">
            <video src={p.video} controls playsInline preload="none" />
          </div>
        ) : (
          <div className="ee-dialog-art">{TREASURE_ART[t.id]()}</div>
        )}
        <p className="ee-dialog-no">
          {SINGULAR[t.id]} No. {no(i)}
        </p>
        <h3 id="ee-dialog-name" className="ee-dialog-name">
          {p.name}
        </h3>
        {p.nickname && <p className="ee-dialog-nick">“{p.nickname}”</p>}
        {p.relation && <p className="ee-dialog-rel">{p.relation}</p>}
        {p.message && <blockquote className="ee-dialog-msg">{p.message}</blockquote>}
        {p.song && (
          <p className="ee-dialog-meta">
            Their dance: <i>{p.song}</i>
          </p>
        )}
        {t.showAmounts && p.amount && <p className="ee-dialog-meta">Blessing: {p.amount}</p>}
      </div>
    </div>
  );
}

/** Plain, screen-reader-friendly list of a tradition's participants. */
function ListView({ t, people, onPick }: { t: Tradition; people: Participant[]; onPick: (i: number) => void }) {
  return (
    <details className="ee-listview">
      <summary>
        <List size={15} /> See all {people.length} names as a list
      </summary>
      <ol>
        {people.map((p, i) => (
          <li key={p.id}>
            <button onClick={() => onPick(i)}>
              <span className="ee-lv-no">{no(i)}</span>
              <span className="ee-lv-name">{p.name}</span>
              {p.relation && <span className="ee-lv-rel">{p.relation}</span>}
            </button>
          </li>
        ))}
      </ol>
      <p className="ee-sr">
        {t.title}: {people.length} participants.
      </p>
    </details>
  );
}

/** Keeps a freshly revealed card on screen without jumping the page. */
function useShowOnChange(key: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (key === null || key === undefined) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top >= 70 && r.bottom <= window.innerHeight - 90) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }, [key]);
  return ref;
}

/** The chosen participant, shown under an interactive composition. */
function Spotlight({ t, p, i, hint, onMore }: { t: Tradition; p: Participant | null; i: number; hint: string; onMore: () => void }) {
  const ref = useShowOnChange(p?.id ?? null);
  return (
    <div className="ee-spot" aria-live="polite" ref={ref}>
      {p ? (
        <div className="ee-spot-card" key={p.id}>
          <p className="ee-spot-no">
            {SINGULAR[t.id]} No. {no(i)}
          </p>
          <p className="ee-spot-name">{p.name}</p>
          {p.relation && <p className="ee-spot-rel">{p.relation}</p>}
          {p.message && <p className="ee-spot-msg">“{p.message}”</p>}
          {t.showAmounts && p.amount && <p className="ee-spot-rel">{p.amount}</p>}
          <button className="ee-link" onClick={onMore}>
            Read their card
          </button>
        </div>
      ) : (
        <p className="ee-spot-hint">{hint}</p>
      )}
    </div>
  );
}

function useDialog() {
  const [open, setOpen] = useState<number | null>(null);
  return { open, show: setOpen, close: () => setOpen(null) };
}

const PLAY_HINT: Record<Tradition['id'], string> = {
  roses: 'Tap a name to read their message.',
  whiteRoses: 'Tap a name to meet them.',
  candles: 'Tap a candle to light it.',
  balloons: 'Tap a balloon to see whose dream it holds.',
  blueBills: 'Open an envelope to read its blessing.',
  bills: 'Untie a keepsake to reveal its blessing.',
  toasts: 'Choose a glass to hear their toast.',
};

function YouBadge({ t }: { t: Tradition }) {
  const i = guestSlot(t);
  if (i < 0) return null;
  return (
    <p className="ee-you" data-reveal>
      <Butterfly tone="gold" flap className="ee-you-bf" />
      <span>
        You are {SINGULAR[t.id]} No. {no(i)}. You have a special place in her story.
      </span>
    </p>
  );
}

/** One tradition: its painted treasure, title and meaning, then the guests take part. */
function Shell({ t, count, children, wide = false }: { t: Tradition; count: number; children: ReactNode; wide?: boolean }) {
  return (
    <Sec id={t.id} label={t.title} className={`ee-tr is-${t.id} ${wide ? 'is-wide' : ''}`} style={{ ['--acc' as string]: t.accent } as CSSProperties}>
      <div className="ee-tr-grid">
        <header className="ee-tr-head" data-reveal="head">
          <div className="ee-tr-art" data-reveal="bloom">
            {TREASURE_ART[t.id]()}
          </div>
          <p className="ee-head-kicker">{t.chapter}</p>
          <h2 className="ee-head-title ee-tr-title">
            <Words text={t.title} />
          </h2>
          <p className="ee-tr-name">{t.name}</p>
          <Rule className="ee-head-rule" perch />
          <p className="ee-tr-sub">{t.subtitle}</p>
          {t.description && <p className="ee-tr-desc">{t.description}</p>}
          <span className="ee-sr">{count} participants.</span>
        </header>
        <div className="ee-tr-body">
          <YouBadge t={t} />
          <p className="ee-play-hint">{PLAY_HINT[t.id]}</p>
          {children}
        </div>
      </div>
    </Sec>
  );
}

/** The first few names, then the rest unfold on request. */
function Unfold<T>({ items, limit = 8, label, className, render }: { items: T[]; limit?: number; label: string; className: string; render: (x: T, i: number) => ReactNode }) {
  const [all, setAll] = useState(false);
  const box = useRef<HTMLUListElement>(null);
  const shown = all ? items : items.slice(0, limit);
  const toggle = () => {
    if (all) box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setAll((v) => !v);
  };
  return (
    <>
      <ul ref={box} className={className} aria-label={label} data-reveal="ink">
        {shown.map((x, i) => (
          <li key={i} style={{ ['--k' as string]: i % limit } as CSSProperties}>
            {render(x, i)}
          </li>
        ))}
      </ul>
      {items.length > limit && (
        <div className="ee-unfold">
          <button className="ee-btn is-quiet" onClick={toggle} aria-expanded={all}>
            {all ? 'Show fewer' : `Show all ${items.length}`}
          </button>
        </div>
      )}
    </>
  );
}

// ── I. Roses: her dance card ────────────────────────────────────────────────

export function Roses({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const d = useDialog();
  const me = guestSlot(t);
  return (
    <Shell t={t} count={people.length}>
      <div className="ee-dancecard" data-reveal="window">
        <span className="ee-tassel" aria-hidden="true" />
        <div className="ee-dancecard-in">
        <span className="ee-rule-bf ee-dancecard-perch" data-perch aria-hidden="true">
          <ButterflyOutline />
        </span>
        <p className="ee-dancecard-title">Her dance card</p>
        <Unfold
          items={people}
          label={`${t.title}: her dance card`}
          className="ee-dances"
          render={(p, i) => (
            <button className={`ee-dance ${p.featured ? 'is-featured' : ''} ${i === me ? 'is-you' : ''}`} onClick={() => d.show(i)}>
              <span className="ee-dance-no">{i + 1}</span>
              <span className="ee-dance-who">
                <span className="ee-dance-name">{p.name}</span>
                {p.relation && <span className="ee-dance-rel">{p.relation}</span>}
              </span>
              {p.song && <span className="ee-dance-song">{p.song}</span>}
              {i === me ? <Butterfly tone="gold" className="ee-mark" /> : p.featured ? <RoseLine className="ee-mark" /> : null}
            </button>
          )}
        />
        </div>
      </div>
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── II. White roses: a page of promises ─────────────────────────────────────

export function WhiteRoses({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const d = useDialog();
  const me = guestSlot(t);
  return (
    <Shell t={t} count={people.length}>
      <Unfold
        items={people}
        limit={12}
        label={`${t.title}: the names`}
        className="ee-promises"
        render={(p, i) => (
          <button className={`ee-promise ${i === me ? 'is-you' : ''}`} onClick={() => d.show(i)}>
            {i === me ? <Butterfly tone="pearl" flap className="ee-promise-mark" /> : <RoseLine className="ee-promise-mark" />}
            <span className="ee-promise-name">{p.name}</span>
            {p.relation && <span className="ee-promise-rel">{p.relation}</span>}
          </button>
        )}
      />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── III. Candles: a constellation of wishes ─────────────────────────────────

/** Gentle constellation positions (percent) for n candles. */
function constellation(n: number, cols: number): [number, number][] {
  const rows = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const inRow = Math.min(cols, n - r * cols);
    const x = 6 + ((c + 0.5) / inRow) * 88 + (r % 2 ? 2.5 : -2.5);
    const y = rows === 1 ? 30 : 4 + (r / Math.max(1, rows - 1)) * 70 + Math.sin(c * 1.7 + r) * 3;
    return [x, y];
  });
}

const LIT_KEY = 'ee-candles-lit';

function useCols(narrow: number, wide: number) {
  const q = '(min-width: 760px)';
  const [cols, setCols] = useState(() => (typeof window !== 'undefined' && window.matchMedia(q).matches ? wide : narrow));
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setCols(m.matches ? wide : narrow);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [narrow, wide]);
  return cols;
}

export function Candles({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const cols = useCols(4, 6);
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
    if (!quiet) {
      setSel(i);
      chime('light');
    }
  };
  const all = () => {
    people.forEach((_, i) => timers.current.push(window.setTimeout(() => light(i, true), i * 140)));
    timers.current.push(window.setTimeout(() => chime('done'), people.length * 140));
  };
  const litList = [...lit].filter((i) => i < people.length).sort((a, b) => a - b);

  return (
    <Shell t={t} count={people.length} wide>
      <div className="ee-csky" role="group" aria-label={`${t.title}: tap a candle to light it`} style={{ ['--rows' as string]: rows } as CSSProperties}>
        <svg className="ee-const" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {litList.slice(1).map((i, k) => {
            const a = pos[litList[k]];
            const b = pos[i];
            return <line key={i} x1={a[0]} y1={a[1] + 4} x2={b[0]} y2={b[1] + 4} pathLength={1} />;
          })}
        </svg>
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-cand ${lit.has(i) ? 'is-lit' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            style={{ left: `${pos[i][0]}%`, top: `${pos[i][1]}%`, ['--h' as string]: 0.72 + ((i * 7) % 4) * 0.09 } as CSSProperties}
            onClick={() => light(i)}
            aria-pressed={lit.has(i)}
            aria-label={`Candle ${i + 1}: ${p.name}`}
          >
            <Candle lit={lit.has(i)} />
            <span className="ee-cand-name">{callName(p.name)}</span>
          </button>
        ))}
      </div>
      <div className="ee-tr-actions">
        <button className="ee-btn" onClick={all} disabled={lit.size >= people.length}>
          {lit.size >= people.length ? 'Every candle is lit' : 'Light every candle'}
        </button>
      </div>
      <Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} hint="Each flame carries a wish. Light one to read it." onMore={() => sel !== null && d.show(sel)} />
      <ListView t={t} people={people} onPick={(i) => d.show(i)} />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── IV. Balloons: a dusk sky of dreams ──────────────────────────────────────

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
    <Shell t={t} count={people.length} wide>
      <div className={`ee-bal-field ${released ? 'is-released' : ''}`} role="group" aria-label={`${t.title}: tap a balloon`}>
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-bal ${up.has(i) ? 'is-up' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            style={{ ['--k' as string]: i, ['--sway' as string]: `${(i % 5) * -0.7}s` } as CSSProperties}
            onClick={() => pick(i)}
            aria-label={`Balloon ${i + 1}: ${p.name}`}
          >
            <span className="ee-bal-float">
              <Balloon hue={i} />
            </span>
            {(sel === i || i === me) && <Butterfly tone="blush" flap className="ee-bal-bf" />}
          </button>
        ))}
      </div>
      <div className="ee-tr-actions">
        <button className="ee-btn" onClick={release} disabled={released}>
          Release the dreams
        </button>
      </div>
      <Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} hint="Every balloon holds someone’s dream for her." onMore={() => sel !== null && d.show(sel)} />
      <ListView t={t} people={people} onPick={(i) => d.show(i)} />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

// ── V & VI. Blessings: sapphire envelopes and golden keepsakes ──────────────

function BlessingCard({ t, p, i, gold, onMore }: { t: Tradition; p: Participant; i: number; gold?: boolean; onMore: () => void }) {
  return (
    <div className={`ee-blessing ${gold ? 'is-gold' : ''}`} key={p.id}>
      <p className="ee-spot-no">
        {SINGULAR[t.id]} No. {no(i)}
      </p>
      <p className="ee-spot-name">{p.name}</p>
      {p.relation && <p className="ee-spot-rel">{p.relation}</p>}
      {p.message && <p className="ee-spot-msg">“{p.message}”</p>}
      {t.showAmounts && p.amount && <p className="ee-spot-rel">{p.amount}</p>}
      <button className="ee-link" onClick={onMore}>
        Read their card
      </button>
    </div>
  );
}

function Blessings({ t, gold }: { t: Tradition; gold: boolean }) {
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
    <Shell t={t} count={people.length}>
      <div className={gold ? 'ee-keepsakes' : 'ee-envs'} role="group" aria-label={`${t.title}: ${gold ? 'untie a keepsake' : 'open an envelope'}`} data-reveal="ink">
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-gift ${opened.has(i) ? 'is-open' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            onClick={() => pick(i)}
            aria-label={`${gold ? 'Keepsake' : 'Envelope'} ${i + 1}: ${p.name}`}
            style={{ ['--k' as string]: i % 9 } as CSSProperties}
          >
            {gold ? <GiftCard no={i + 1} /> : <Envelope no={i + 1} />}
            <span className="ee-gift-name">{callName(p.name)}</span>
          </button>
        ))}
      </div>
      <div className="ee-stage" aria-live="polite" ref={stage}>
        {sel !== null ? <BlessingCard t={t} p={people[sel]} i={sel} gold={gold} onMore={() => d.show(sel)} /> : <p className="ee-spot-hint">{PLAY_HINT[t.id]}</p>}
      </div>
      <ListView t={t} people={people} onPick={(i) => d.show(i)} />
      {d.open !== null && <PersonDialog t={t} p={people[d.open]} i={d.open} onClose={d.close} />}
    </Shell>
  );
}

export const BlueBills = ({ t }: { t: Tradition }) => <Blessings t={t} gold={false} />;
export const Bills = ({ t }: { t: Tradition }) => <Blessings t={t} gold />;

// ── VII. Toasts: crystal coupes ─────────────────────────────────────────────

export function Toasts({ t }: { t: Tradition }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const [lit, setLit] = useState<Set<number>>(new Set());
  const [sel, setSel] = useState<number | null>(null);
  const [raised, setRaised] = useState(false);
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
    setRaised(true);
    const keep = sel;
    people.forEach((_, i) => timers.current.push(window.setTimeout(() => setLit((s) => new Set(s).add(i)), i * 70)));
    // the glasses settle again after the toast, except the one the guest chose
    timers.current.push(
      window.setTimeout(() => {
        setRaised(false);
        setLit(new Set(keep !== null ? [keep] : []));
      }, 2200 + people.length * 70),
    );
  };
  return (
    <Shell t={t} count={people.length} wide>
      <div className={`ee-glasses ${raised ? 'is-raised' : ''}`} role="group" aria-label={`${t.title}: choose a glass`}>
        {people.map((p, i) => (
          <button
            key={p.id}
            className={`ee-glassbtn ${lit.has(i) ? 'is-lit' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
            onClick={() => pick(i)}
            aria-label={`Glass ${i + 1}: ${p.name}`}
            style={{ ['--k' as string]: i } as CSSProperties}
          >
            <Glass />
            <span className="ee-glass-name">{callName(p.name)}</span>
          </button>
        ))}
      </div>
      <div className="ee-tr-actions">
        <button className="ee-btn" onClick={raise} disabled={raised}>
          Raise a toast
        </button>
      </div>
      <Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} hint="Each glass holds a toast to her." onMore={() => sel !== null && d.show(sel)} />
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
