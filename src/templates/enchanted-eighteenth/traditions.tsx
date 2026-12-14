/**
 * The seven debut traditions. One participant data system (Tradition /
 * Participant in sample.ts), seven pages, each on its own paper:
 *   Roses — a dance card on crimson        White roses — a garden bed
 *   Candles — a dark table you light up    Balloons — loose in a powder sky
 *   Blue bills — post laid on sapphire     Bills — gifts on gold leaf
 *   Toasts — coupes standing along a bar
 * Every name is set in type; tapping one pulls out a paper slip.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { guest } from '../../invitation/kit';
import { art } from './art';
import { chime } from './sound';
import { Sec, Tear, reduced, type Stock } from './story';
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

/** The painted object that stands for each tradition. */
export const PROP: Record<Tradition['id'], string> = {
  roses: 'prop-rose',
  whiteRoses: 'prop-white-rose',
  candles: 'prop-candle',
  balloons: 'prop-balloon',
  blueBills: 'prop-blue-envelope',
  bills: 'prop-gold-envelope',
  toasts: 'prop-glass',
};

export const Png = ({ n, className = '', style }: { n: string; className?: string; style?: CSSProperties }) => (
  <img className={className} style={style} src={art(n)} alt="" loading="lazy" decoding="async" draggable={false} />
);

/** Four tints of the same painted balloon: lilac, blush, sky, champagne. */
const BALLOON_TINT = ['none', 'hue-rotate(48deg) saturate(.9)', 'hue-rotate(-52deg) saturate(1.1)', 'sepia(.55) hue-rotate(-18deg) saturate(.9) brightness(1.06)'];

// ── the slip pulled out of the page ─────────────────────────────────────────

function Slip({ t, people, i, go, onClose }: { t: Tradition; people: Participant[]; i: number; go: (i: number) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const p = people[i];
  const step = (d: number) => go((i + d + people.length) % people.length);
  const latest = useRef({ step, onClose });
  latest.current = { step, onClose };
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') latest.current.onClose();
      if (e.key === 'ArrowRight') latest.current.step(1);
      if (e.key === 'ArrowLeft') latest.current.step(-1);
      if (e.key === 'Tab' && box.current) {
        const f = box.current.querySelectorAll<HTMLElement>('button, video');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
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
      prev?.focus?.({ preventScroll: true });
    };
  }, []);
  // portalled: each page is its own layer, and the slip must lie above them all
  return createPortal(
    <div className="ee-veil" onClick={onClose}>
      <div ref={box} tabIndex={-1} className={`ee-slip is-${t.id}`} role="dialog" aria-modal="true" aria-labelledby="ee-slip-name" onClick={(e) => e.stopPropagation()}>
        <Tear />
        <Png n={PROP[t.id]} className="ee-slip-prop" />
        <button className="ee-x" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <div className="ee-slip-body" key={p.id} aria-live="polite">
          <p className="ee-slip-no">
            {SINGULAR[t.id]} {i + 1} of {people.length}
          </p>
          <h3 id="ee-slip-name">{p.name}</h3>
          {p.nickname && <p>“{p.nickname}”</p>}
          {p.relation && <p>{p.relation}</p>}
          {p.video && <video src={p.video} controls playsInline preload="none" />}
          {p.message && <blockquote>{p.message}</blockquote>}
          {p.song && (
            <p className="ee-slip-meta">
              Their dance: <i>{p.song}</i>
            </p>
          )}
          {t.showAmounts && p.amount && <p className="ee-slip-meta">Blessing: {p.amount}</p>}
        </div>
        <div className="ee-slip-nav">
          <button onClick={() => step(-1)} aria-label="Previous">
            <ChevronLeft size={20} />
          </button>
          <button onClick={() => step(1)} aria-label="Next">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>,
    document.querySelector('.ee-root') ?? document.body,
  );
}

// ── one page per tradition ──────────────────────────────────────────────────

interface Scene {
  people: Participant[];
  me: number;
  seen: Set<number>;
  pick: (i: number) => void;
}

function Page({ t, stock, children }: { t: Tradition; stock: Stock; children: (s: Scene) => ReactNode }) {
  const people = useMemo(() => visiblePeople(t), [t]);
  const me = guestSlot(t);
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const show = (i: number) => {
    setOpen(i);
    setSeen((s) => new Set(s).add(i));
  };
  const pick = (i: number) => {
    chime(t.id === 'toasts' ? 'toast' : t.id === 'candles' ? 'light' : 'rise');
    show(i);
  };
  const m = t.title.trim().match(/^(\d+)\s+(.+)$/);
  return (
    <Sec id={t.id} stock={stock} label={t.title} className={`ee-tr is-${t.id}`} style={{ ['--acc' as string]: t.accent } as CSSProperties}>
      <div className="ee-in">
        <header className="ee-th" data-reveal>
          <h2 aria-label={t.title}>
            {m ? (
              <>
                <b aria-hidden="true">{m[1]}</b>
                <span aria-hidden="true">{m[2]}</span>
              </>
            ) : (
              <span aria-hidden="true">{t.title}</span>
            )}
          </h2>
          <p className="ee-th-name">
            {t.chapter}, {t.name}
          </p>
          <p className="ee-th-sub">{t.subtitle}</p>
          {t.description && <p className="ee-th-desc">{t.description}</p>}
          {me >= 0 && (
            <button className="ee-you" onClick={() => show(me)}>
              You are {SINGULAR[t.id]} No. {no(me)}. Open your page.
            </button>
          )}
        </header>
        {children({ people, me, seen, pick })}
      </div>
      {open !== null && <Slip t={t} people={people} i={open} go={show} onClose={() => setOpen(null)} />}
    </Sec>
  );
}

/** One person: their object and their name. */
function Pick({ s, i, label, children, on = false }: { s: Scene; i: number; label: string; children: ReactNode; on?: boolean }) {
  return (
    <li style={{ ['--k' as string]: i } as CSSProperties}>
      <button className={`ee-pick ${s.seen.has(i) || on ? 'is-on' : ''} ${i === s.me ? 'is-you' : ''}`} onClick={() => s.pick(i)} aria-label={`${label} ${i + 1}: ${s.people[i].name}`}>
        <span className="ee-pick-art">{children}</span>
        <span className="ee-pick-name">{callName(s.people[i].name)}</span>
      </button>
    </li>
  );
}

export function Roses({ t }: { t: Tradition }) {
  return (
    <Page t={t} stock="rose">
      {(s) => (
        <div className="ee-dancecard">
          <Png n="prop-rose" className="ee-dancecard-rose" />
          <p className="ee-dancecard-title">Her dance card</p>
          <ol>
            {s.people.map((p, i) => (
              <li key={p.id} className={p.featured ? 'is-first' : ''}>
                <button className={`${s.seen.has(i) ? 'is-on' : ''} ${i === s.me ? 'is-you' : ''}`} onClick={() => s.pick(i)}>
                  <span className="ee-dc-no">{i + 1}</span>
                  <span className="ee-dc-name">
                    {p.name}
                    {p.relation && <small>{p.relation}</small>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Page>
  );
}

export function WhiteRoses({ t }: { t: Tradition }) {
  return (
    <Page t={t} stock="sage">
      {(s) => (
        <div className="ee-bed">
          <ul className="ee-grid">
            {s.people.map((p, i) => (
              <Pick key={p.id} s={s} i={i} label="White rose">
                <Png n="prop-white-rose" />
              </Pick>
            ))}
          </ul>
          <Png n="castle-5-foreground" className="ee-bed-soil" />
        </div>
      )}
    </Page>
  );
}

function CandleTable({ s }: { s: Scene }) {
  const [lit, setLit] = useState<Set<number>>(new Set());
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const count = s.people.filter((_, i) => lit.has(i) || s.seen.has(i)).length;
  const all = () => {
    s.people.forEach((_, i) => timers.current.push(window.setTimeout(() => setLit((x) => new Set(x).add(i)), reduced() ? 0 : i * 110)));
    chime('done');
  };
  return (
    <div className="ee-table" style={{ ['--glow' as string]: count / Math.max(1, s.people.length) } as CSSProperties}>
      <ul className="ee-grid">
        {s.people.map((p, i) => (
          <Pick key={p.id} s={s} i={i} label="Candle" on={lit.has(i)}>
            <Png n="prop-candle" className="ee-taper" />
            <Png n="prop-candle-flame" className="ee-flame" />
          </Pick>
        ))}
      </ul>
      <div className="ee-table-foot">
        <p aria-live="polite">
          {count} of {s.people.length} wishes lit
        </p>
        <button className="ee-btn" onClick={all} disabled={count >= s.people.length}>
          Light every candle
        </button>
      </div>
    </div>
  );
}

export function Candles({ t }: { t: Tradition }) {
  return (
    <Page t={t} stock="ink">
      {(s) => <CandleTable s={s} />}
    </Page>
  );
}

function BalloonSky({ s }: { s: Scene }) {
  const [up, setUp] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const release = () => {
    setUp(true);
    chime('done');
    timer.current = window.setTimeout(() => setUp(false), 5200);
  };
  return (
    <div className={`ee-air ${up ? 'is-released' : ''}`}>
      <ul className="ee-grid">
        {s.people.map((p, i) => (
          <Pick key={p.id} s={s} i={i} label="Balloon">
            <Png n="prop-balloon" style={{ filter: BALLOON_TINT[i % 4] }} />
          </Pick>
        ))}
      </ul>
      <button className="ee-btn" onClick={release} disabled={up}>
        Release the dreams
      </button>
    </div>
  );
}

export function Balloons({ t }: { t: Tradition }) {
  return (
    <Page t={t} stock="powder">
      {(s) => <BalloonSky s={s} />}
    </Page>
  );
}

export function BlueBills({ t }: { t: Tradition }) {
  return (
    <Page t={t} stock="sapphire">
      {(s) => (
        <ul className="ee-grid ee-post">
          {s.people.map((p, i) => (
            <Pick key={p.id} s={s} i={i} label="Letter">
              <Png n="prop-blue-envelope" />
            </Pick>
          ))}
        </ul>
      )}
    </Page>
  );
}

export function Bills({ t }: { t: Tradition }) {
  return (
    <Page t={t} stock="gold">
      {(s) => (
        <ul className="ee-grid ee-gifts">
          {s.people.map((p, i) => (
            <Pick key={p.id} s={s} i={i} label="Gift">
              <Png n="prop-gold-envelope" />
            </Pick>
          ))}
        </ul>
      )}
    </Page>
  );
}

function Bar({ s }: { s: Scene }) {
  const [clink, setClink] = useState(0);
  const raise = () => {
    setClink((n) => n + 1);
    chime('toast');
  };
  return (
    <div className="ee-bar">
      <ul className={`ee-grid ${clink ? 'is-clink' : ''}`} key={clink}>
        {s.people.map((p, i) => (
          <Pick key={p.id} s={s} i={i} label="Glass">
            <Png n="prop-glass" />
          </Pick>
        ))}
      </ul>
      <button className="ee-btn" onClick={raise}>
        Raise a toast
      </button>
    </div>
  );
}

export function Toasts({ t }: { t: Tradition }) {
  return (
    <Page t={t} stock="wine">
      {(s) => <Bar s={s} />}
    </Page>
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
