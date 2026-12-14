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
import { Balloon, Butterfly, Candle, Envelope, GiftCard, Glass, Rose, Rule } from './art';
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

/**
 * One tradition, as a scene: a giant gilded "18" over its name, what it
 * means, then its stage (the guests take part) beside the card of whoever
 * was chosen.
 */
function Shell({ t, count, stage, side, after }: { t: Tradition; count: number; stage: ReactNode; side: ReactNode; after?: ReactNode }) {
  const m = t.title.trim().match(/^(\d+)\s+(.+)$/);
  return (
    <Sec id={t.id} label={t.title} className={`ee-tr is-${t.id}`} style={{ ['--acc' as string]: t.accent } as CSSProperties}>
      <div className="ee-tr-wrap">
        <header className="ee-tr-head" data-reveal="head">
          <p className="ee-head-kicker">{t.chapter}</p>
          <h2 className="ee-tr-title" aria-label={t.title}>
            {m ? (
              <>
                <span className="ee-tr-num" aria-hidden="true">
                  {m[1]}
                </span>
                <span className="ee-tr-word" aria-hidden="true">
                  <Words text={m[2]} />
                </span>
              </>
            ) : (
              <span aria-hidden="true">
                <Words text={t.title} />
              </span>
            )}
          </h2>
          <p className="ee-tr-name">{t.name}</p>
          <Rule className="ee-head-rule" perch />
          <p className="ee-tr-sub">{t.subtitle}</p>
          {t.description && <p className="ee-tr-desc">{t.description}</p>}
          <span className="ee-sr">{count} participants.</span>
        </header>
        <YouBadge t={t} />
        <p className="ee-play-hint">{PLAY_HINT[t.id]}</p>
        <div className="ee-tr-scene">
          <div className="ee-tr-stage" data-reveal="bloom">
            {stage}
          </div>
          <aside className="ee-tr-side">{side}</aside>
        </div>
        {after}
      </div>
    </Sec>
  );
}

/** The chosen one, with the dialog and the plain list every scene shares. */
function useChoice(t: Tradition) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const me = guestSlot(t);
  const [sel, setSel] = useState<number | null>(me >= 0 ? me : null);
  const d = useDialog();
  return { people, me, sel, setSel, d, n: people.length };
}

const Extras = ({ t, c }: { t: Tradition; c: ReturnType<typeof useChoice> }) => (
  <>
    <ListView t={t} people={c.people} onPick={(i) => c.d.show(i)} />
    {c.d.open !== null && <PersonDialog t={t} p={c.people[c.d.open]} i={c.d.open} onClose={c.d.close} />}
  </>
);

/** A satin bow, where stems and strings are gathered. */
const Bow = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 120 80" className={`ee-bow ${className}`} aria-hidden="true">
    <path d="M60 34 C44 10 14 8 10 26 C7 40 30 46 60 38 Z" />
    <path d="M60 34 C76 10 106 8 110 26 C113 40 90 46 60 38 Z" />
    <path d="M56 38 C50 52 40 66 30 76 L42 78 C50 66 56 54 60 42 Z M64 38 C70 52 80 66 90 76 L78 78 C70 66 64 54 60 42 Z" className="is-tail" />
    <ellipse cx="60" cy="36" rx="8" ry="7" className="is-knot" />
  </svg>
);

// ── I. Roses: the ballroom waltz ────────────────────────────────────────────

export function Roses({ t }: { t: Tradition }) {
  const c = useChoice(t);
  const { people, me, sel, n } = c;
  // the wheel turns so the chosen dancer waltzes to the top
  const spin = sel === null ? 0 : -(sel / n) * 360;
  const pick = (i: number) => {
    c.setSel(i);
    chime('rise');
  };
  const p = sel !== null ? people[sel] : null;
  return (
    <Shell
      t={t}
      count={n}
      stage={
        <div className="ee-ring" style={{ ['--spin' as string]: `${spin}deg` } as CSSProperties}>
          <div className="ee-ring-floor" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="ee-ring-wheel" role="group" aria-label={`${t.title}: choose a rose`}>
            {people.map((x, i) => (
              <button
                key={x.id}
                className={`ee-ring-rose ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''} ${x.featured ? 'is-featured' : ''}`}
                style={{ ['--a' as string]: `${(i / n) * 360}deg` } as CSSProperties}
                onClick={() => pick(i)}
                aria-pressed={sel === i}
                aria-label={`Dance ${i + 1}: ${x.name}`}
              >
                <span className="ee-ring-num">{i + 1}</span>
                <Rose />
              </button>
            ))}
          </div>
          <div className="ee-ring-center" aria-live="polite">
            {p ? (
              <div key={p.id} className="ee-ring-who">
                <p className="ee-ring-no">Dance No. {no(sel!)}</p>
                <p className="ee-ring-name">{p.name}</p>
                {p.relation && <p className="ee-ring-rel">{p.relation}</p>}
                {p.song && <p className="ee-ring-song">“{p.song}”</p>}
              </div>
            ) : (
              <p className="ee-ring-hint">
                Eighteen dances.
                <br />
                Choose a rose.
              </p>
            )}
          </div>
        </div>
      }
      side={<Spotlight t={t} p={p} i={sel ?? 0} hint="Each rose is a dance. Choose one to meet her partner." onMore={() => sel !== null && c.d.show(sel)} />}
      after={<Extras t={t} c={c} />}
    />
  );
}

// ── II. White roses: a bouquet of promises ──────────────────────────────────

export function WhiteRoses({ t }: { t: Tradition }) {
  const c = useChoice(t);
  const { people, me, sel, n } = c;
  return (
    <Shell
      t={t}
      count={n}
      stage={
        <div className="ee-bouquet" role="group" aria-label={`${t.title}: choose a white rose`}>
          {people.map((x, i) => {
            const a = n < 2 ? 0 : -54 + (108 * i) / (n - 1);
            const long = i % 2 === 0;
            return (
              <span key={x.id} className={`ee-stem ${long ? 'is-long' : ''}`} style={{ ['--a' as string]: `${a}deg`, ['--k' as string]: i } as CSSProperties}>
                <button
                  className={`ee-stem-rose ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
                  onClick={() => {
                    c.setSel(i);
                    chime('light');
                  }}
                  aria-pressed={sel === i}
                  aria-label={`White rose ${i + 1}: ${x.name}`}
                >
                  <Rose white />
                  {i === me && <Butterfly tone="pearl" flap className="ee-stem-bf" />}
                </button>
              </span>
            );
          })}
          <Bow className="is-pearl" />
        </div>
      }
      side={<Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} hint="Every white rose is a promise of friendship. Choose one." onMore={() => sel !== null && c.d.show(sel)} />}
      after={<Extras t={t} c={c} />}
    />
  );
}

// ── III. Candles: a crescent of wishes ──────────────────────────────────────

/** Candles stand along the curve of a crescent moon, evenly spaced, in two staggered rows. */
function crescent(n: number): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const f = n < 2 ? 0.5 : i / (n - 1);
    const x = 7 + 86 * f;
    const u = (x - 50) / 46;
    const y = 30 + 50 * (1 - u * u) - (i % 2 ? 17 : 0);
    return [x, y];
  });
}

const LIT_KEY = 'ee-candles-lit';

export function Candles({ t }: { t: Tradition }) {
  const c = useChoice(t);
  const { people, me, sel, n } = c;
  const pos = useMemo(() => crescent(n), [n]);
  const [lit, setLit] = useState<Set<number>>(() => {
    try {
      return new Set(JSON.parse(sessionStorage.getItem(LIT_KEY) || '[]') as number[]);
    } catch {
      return new Set();
    }
  });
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
      c.setSel(i);
      chime('light');
    }
  };
  const all = () => {
    people.forEach((_, i) => timers.current.push(window.setTimeout(() => light(i, true), i * 120)));
    timers.current.push(window.setTimeout(() => chime('done'), n * 120));
  };
  const litList = [...lit].filter((i) => i < n).sort((a, b) => a - b);
  return (
    <Shell
      t={t}
      count={n}
      stage={
        <>
          <div className={`ee-csky ${litList.length === n ? 'is-full' : ''}`} role="group" aria-label={`${t.title}: tap a candle to light it`}>
            <span className="ee-csky-moon" aria-hidden="true" />
            <svg className="ee-const" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {litList.slice(1).map((i, k) => {
                const a = pos[litList[k]];
                const b = pos[i];
                return <line key={i} x1={a[0]} y1={a[1] - 13} x2={b[0]} y2={b[1] - 13} pathLength={1} />;
              })}
            </svg>
            {people.map((x, i) => (
              <button
                key={x.id}
                className={`ee-cand ${lit.has(i) ? 'is-lit' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
                style={{ left: `${pos[i][0]}%`, top: `${pos[i][1]}%` }}
                onClick={() => light(i)}
                aria-pressed={lit.has(i)}
                aria-label={`Candle ${i + 1}: ${x.name}`}
              >
                <Candle lit={lit.has(i)} />
                <span className="ee-cand-name">{callName(x.name)}</span>
                <span className="ee-cand-no" aria-hidden="true">
                  {i + 1}
                </span>
              </button>
            ))}
          </div>
          <div className="ee-tr-actions">
            <button className="ee-btn" onClick={all} disabled={lit.size >= n}>
              {lit.size >= n ? 'Every candle is lit' : 'Light every candle'}
            </button>
          </div>
        </>
      }
      side={<Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} hint="Each flame carries a wish. Light one to read it." onMore={() => sel !== null && c.d.show(sel)} />}
      after={<Extras t={t} c={c} />}
    />
  );
}

// ── IV. Balloons: a bouquet of dreams ───────────────────────────────────────

/** A cloud of balloons, packed on a golden-angle spiral. */
function cluster(n: number): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / n) * 33;
    const a = i * 2.39996;
    return [50 + r * Math.cos(a) * 1.18, 36 + r * Math.sin(a) * 0.95];
  });
}

export function Balloons({ t }: { t: Tradition }) {
  const c = useChoice(t);
  const { people, me, sel, n } = c;
  const pos = useMemo(() => cluster(n), [n]);
  const [released, setReleased] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const release = () => {
    setReleased(true);
    chime('done');
    timers.current.push(window.setTimeout(() => setReleased(false), 5600));
  };
  return (
    <Shell
      t={t}
      count={n}
      stage={
        <>
          <div className={`ee-bunch ${released ? 'is-released' : ''}`} role="group" aria-label={`${t.title}: tap a balloon`}>
            <div className="ee-bunch-in">
              <svg className="ee-strings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {pos.map(([x, y], i) => (
                  <path key={i} d={`M${x.toFixed(1)} ${(y + 9).toFixed(1)} Q ${((x + 50) / 2 + (x < 50 ? -5 : 5)).toFixed(1)} ${((y + 92) / 2).toFixed(1)} 50 92`} />
                ))}
              </svg>
              {people.map((x, i) => (
                <button
                  key={x.id}
                  className={`ee-bal ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
                  style={{ left: `${pos[i][0]}%`, top: `${pos[i][1]}%`, ['--sway' as string]: `${(i % 5) * -0.8}s` } as CSSProperties}
                  onClick={() => {
                    c.setSel(i);
                    chime('rise');
                  }}
                  aria-pressed={sel === i}
                  aria-label={`Balloon ${i + 1}: ${x.name}`}
                >
                  <span className="ee-bal-float">
                    <Balloon hue={i} />
                  </span>
                  {(sel === i || i === me) && <Butterfly tone="blush" flap className="ee-bal-bf" />}
                </button>
              ))}
              <Bow className="is-blush ee-bunch-bow" />
            </div>
          </div>
          <div className="ee-tr-actions">
            <button className="ee-btn" onClick={release} disabled={released}>
              Release the dreams
            </button>
          </div>
        </>
      }
      side={<Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} hint="Every balloon holds someone’s dream for her." onMore={() => sel !== null && c.d.show(sel)} />}
      after={<Extras t={t} c={c} />}
    />
  );
}

// ── V. Blue bills: the sapphire letter cabinet ──────────────────────────────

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

function BlessingSide({ t, c, gold }: { t: Tradition; c: ReturnType<typeof useChoice>; gold: boolean }) {
  const stage = useShowOnChange(c.sel);
  return (
    <div className="ee-stage" aria-live="polite" ref={stage}>
      {c.sel !== null ? <BlessingCard t={t} p={c.people[c.sel]} i={c.sel} gold={gold} onMore={() => c.d.show(c.sel!)} /> : <p className="ee-spot-hint">{PLAY_HINT[t.id]}</p>}
    </div>
  );
}

export function BlueBills({ t }: { t: Tradition }) {
  const c = useChoice(t);
  const { people, me, sel, n } = c;
  const [opened, setOpened] = useState<Set<number>>(new Set());
  return (
    <Shell
      t={t}
      count={n}
      stage={
        <div className="ee-cabinet">
          <p className="ee-cabinet-crest" aria-hidden="true">
            {t.name}
          </p>
          <div className="ee-cubbies" role="group" aria-label={`${t.title}: open a letter`}>
            {people.map((x, i) => (
              <button
                key={x.id}
                className={`ee-cubby ${opened.has(i) ? 'is-open' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
                style={{ ['--k' as string]: i } as CSSProperties}
                onClick={() => {
                  setOpened((s) => new Set(s).add(i));
                  c.setSel(i);
                  chime('open');
                }}
                aria-pressed={sel === i}
                aria-label={`Letter ${i + 1}: ${x.name}`}
              >
                <span className="ee-cubby-hole">
                  <Envelope no={i + 1} />
                </span>
                <span className="ee-cubby-plate">{callName(x.name)}</span>
              </button>
            ))}
          </div>
        </div>
      }
      side={<BlessingSide t={t} c={c} gold={false} />}
      after={<Extras t={t} c={c} />}
    />
  );
}

// ── VI. Bills: golden keepsakes hanging from garlands ───────────────────────

export function Bills({ t }: { t: Tradition }) {
  const c = useChoice(t);
  const { people, me, sel, n } = c;
  const per = useCols(6, 9);
  const [opened, setOpened] = useState<Set<number>>(new Set());
  const rows: number[][] = [];
  for (let i = 0; i < n; i += per) rows.push(Array.from({ length: Math.min(per, n - i) }, (_, k) => i + k));
  return (
    <Shell
      t={t}
      count={n}
      stage={
        <div className="ee-swags" role="group" aria-label={`${t.title}: untie a keepsake`}>
          {rows.map((row, r) => (
            <div className="ee-swag" key={r}>
              <svg className="ee-swag-rope" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 2 Q 50 38 100 2" />
              </svg>
              {row.map((i, j) => {
                const x = (j + 0.5) / row.length;
                const top = 4 + 72 * x * (1 - x);
                const len = 18 + ((i * 37) % 3) * 22;
                const p = people[i];
                return (
                  <button
                    key={p.id}
                    className={`ee-hang ${opened.has(i) ? 'is-open' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
                    style={{ left: `${x * 100}%`, top: `${top.toFixed(1)}px`, ['--len' as string]: `${len}px`, ['--k' as string]: i } as CSSProperties}
                    onClick={() => {
                      setOpened((s) => new Set(s).add(i));
                      c.setSel(i);
                      chime('open');
                    }}
                    aria-pressed={sel === i}
                    aria-label={`Keepsake ${i + 1}: ${p.name}`}
                  >
                    <span className="ee-hang-ribbon" aria-hidden="true" />
                    <GiftCard no={i + 1} />
                    <span className="ee-hang-name">{callName(p.name)}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      }
      side={<BlessingSide t={t} c={c} gold />}
      after={<Extras t={t} c={c} />}
    />
  );
}

// ── VII. Toasts: the champagne tower ────────────────────────────────────────

/** Rows of a champagne tower, widest at the bottom: 18 glasses stand 6, 5, 4, 3. */
function tower(n: number, widest: number): number[][] {
  const rows: number[][] = [];
  let i = 0;
  let size = widest;
  while (i < n) {
    const take = Math.min(Math.max(1, size), n - i);
    rows.push(Array.from({ length: take }, (_, k) => i + k));
    i += take;
    size -= 1;
  }
  return rows.reverse();
}

export function Toasts({ t }: { t: Tradition }) {
  const c = useChoice(t);
  const { people, me, sel, n } = c;
  const rows = useMemo(() => tower(n, 6), [n]);
  const [lit, setLit] = useState<Set<number>>(new Set());
  const [pouring, setPouring] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const pick = (i: number) => {
    setLit((s) => new Set(s).add(i));
    c.setSel(i);
    chime('toast');
  };
  // the champagne is poured at the top and cascades, row by row, to the base
  const raise = () => {
    chime('toast');
    setPouring(true);
    rows.forEach((row, r) => timers.current.push(window.setTimeout(() => setLit((s) => new Set([...s, ...row])), 300 + r * 380)));
    timers.current.push(
      window.setTimeout(() => {
        setPouring(false);
        chime('done');
      }, 600 + rows.length * 380),
    );
  };
  return (
    <Shell
      t={t}
      count={n}
      stage={
        <>
          <div className={`ee-tower ${pouring ? 'is-pouring' : ''}`} role="group" aria-label={`${t.title}: choose a glass`}>
            <span className="ee-tower-pour" aria-hidden="true" />
            {rows.map((row, r) => (
              <div className="ee-tower-row" key={r}>
                {row.map((i) => (
                  <button
                    key={people[i].id}
                    className={`ee-glassbtn ${lit.has(i) ? 'is-lit' : ''} ${sel === i ? 'is-sel' : ''} ${i === me ? 'is-you' : ''}`}
                    onClick={() => pick(i)}
                    aria-pressed={sel === i}
                    aria-label={`Glass ${i + 1}: ${people[i].name}`}
                  >
                    <Glass />
                  </button>
                ))}
              </div>
            ))}
            <span className="ee-tower-tray" aria-hidden="true" />
          </div>
          <div className="ee-tr-actions">
            <button className="ee-btn" onClick={raise} disabled={pouring}>
              Raise a toast
            </button>
          </div>
        </>
      }
      side={<Spotlight t={t} p={sel !== null ? people[sel] : null} i={sel ?? 0} hint="Each glass holds a toast to her. Choose one." onMore={() => sel !== null && c.d.show(sel)} />}
      after={<Extras t={t} c={c} />}
    />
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
