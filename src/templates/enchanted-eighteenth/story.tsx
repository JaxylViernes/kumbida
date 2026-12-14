/**
 * The book's binding: every chapter is either a night *plate* (an illustrated
 * spread on the sky) or an ivory *page* (printed text on paper). Where the
 * ground changes, the paper shows a deckled edge, so the order the organizer
 * chooses always reads like a gift book of tipped-in colour plates.
 */
import { Fragment, createContext, useContext } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Rule } from './art';
import type { SectionId } from './sample';

export type Ground = 'plate' | 'page';

export const GROUND: Record<SectionId, Ground> = {
  hero: 'plate',
  intro: 'page',
  interlude: 'plate',
  timeline: 'page',
  event: 'page',
  treasures: 'page',
  roses: 'page',
  whiteRoses: 'page',
  candles: 'plate',
  balloons: 'plate',
  blueBills: 'page',
  bills: 'page',
  toasts: 'plate',
  program: 'plate',
  film: 'plate',
  venue: 'page',
  dress: 'page',
  wishes: 'plate',
  rsvp: 'page',
  finale: 'plate',
};

const Order = createContext<SectionId[]>([]);
export const OrderProvider = Order.Provider;

export function roman(n: number) {
  const r: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, l] of r) while (n >= v) (out += l), (n -= v);
  return out;
}

export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });

/** A chapter of the book, on its plate or page, with deckled edges where the ground changes. */
export function Sec({ id, className = '', label, style, children, innerRef }: { id: SectionId; className?: string; label: string; style?: CSSProperties; children: ReactNode; innerRef?: React.Ref<HTMLElement> }) {
  const order = useContext(Order);
  const i = order.indexOf(id);
  const g = GROUND[id];
  const prev = i > 0 ? GROUND[order[i - 1]] : 'plate';
  const next = i >= 0 && i < order.length - 1 ? GROUND[order[i + 1]] : 'plate';
  const edges = g === 'page' ? `${prev !== 'page' ? 'edge-t' : ''} ${next !== 'page' ? 'edge-b' : ''}` : '';
  return (
    <section ref={innerRef} id={`ee-${id}`} className={`ee-sec is-${g} ${edges} ${className}`} data-chapter={label} style={style}>
      {/* the folio: a chapter number set huge in the margin, recto and verso like a printed book */}
      {i > 0 && (
        <span className={`ee-folio ${i % 2 ? 'is-recto' : 'is-verso'}`} aria-hidden="true">
          {roman(i)}
        </span>
      )}
      {children}
    </section>
  );
}

/** A title whose words rise into place one after another when it is revealed. */
export const Words = ({ text }: { text: string }) => (
  <>
    {text
      .trim()
      .split(/\s+/)
      .map((w, i, a) => (
        <Fragment key={i}>
          <span className="ee-w">
            <span style={{ ['--i' as string]: i } as CSSProperties}>{w}</span>
          </span>
          {i < a.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
  </>
);

/** A chapter heading: a quiet italic line, the title, the butterfly rule, a subtitle. */
export function Head({ kicker, title, sub, className = '', level = 2 }: { kicker?: ReactNode; title: string; sub?: ReactNode; className?: string; level?: 2 | 3 }) {
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <header className={`ee-head ${className}`} data-reveal="head">
      {kicker && <p className="ee-head-kicker">{kicker}</p>}
      <H className="ee-head-title">
        <Words text={title} />
      </H>
      <Rule className="ee-head-rule" perch />
      {sub && <p className="ee-head-sub">{sub}</p>}
    </header>
  );
}
