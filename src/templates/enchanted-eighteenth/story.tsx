/**
 * The pages. Every chapter is one sheet of paper with a torn top edge, laid
 * over the page before it. A still anchor sits above each sheet, because the
 * sheets themselves stick to the screen while the next one slides across.
 */
import type { CSSProperties, ReactNode } from 'react';
import type { SectionId } from './sample';

export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });

/** The paper stock a page is cut from. */
export type Stock = 'ivory' | 'lilac' | 'blush' | 'plum' | 'night' | 'rose' | 'sage' | 'ink' | 'powder' | 'sapphire' | 'gold' | 'wine';

/** A torn edge in the colour of the sheet it belongs to. */
export const Tear = () => (
  <span className="ee-tear" aria-hidden="true">
    <i />
  </span>
);

export function Sec({ id, stock, label, className = '', style, children }: { id: SectionId; stock: Stock; label: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <>
      <span id={`ee-${id}`} className="ee-anchor" data-sec={id} />
      <section className={`ee-sheet on-${stock} ${className}`} style={style} aria-label={label}>
        {id !== 'hero' && <Tear />}
        {children}
      </section>
    </>
  );
}
