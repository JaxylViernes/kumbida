/** The Eighteens: every tradition is one ruffle of the gown, with a different flower for each person. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, List } from 'lucide-react';
import { asset } from '../../invitation/config/types';
import type { Participant, Tradition } from '../enchanted-eighteenth/sample';
import { initials, visiblePeople } from '../enchanted-eighteenth/traditions';
import { Bloom, COLORS } from './flowers';
import { Sec, useLit } from './Parts';
import { D, S, celebrant } from './config';
import { Dialog } from './ui';

const css = (o: Record<string, string | number>) => o as CSSProperties;
const T = S.words;

/** No two flowers in a set are alike: the flower and colour pair never repeats within 18. */
const look = (i: number, t: number) => ({ kind: (i + t * 3) % 8, color: (Math.floor(i / 8) * 2 + t + (i % 2)) % 6 });

function Person({ p, t, tIdx, i, n, onClose, go }: { p: Participant; t: Tradition; tIdx: number; i: number; n: number; onClose: () => void; go: (d: number) => void }) {
  const l = look(i, tIdx);
  return (
    <Dialog label={p.name} closeLabel={T.closeLbl} onClose={onClose} className="is-person">
      <div className="sy-person" style={css({ '--turn': (i % n) * 7 })}>
        <div className={`sy-portrait ${t.id === 'roses' ? 'is-waltz' : ''}`}>
          <Bloom kind={l.kind} color={COLORS[l.color].hex} size={150} className="sy-pbloom" />
          {p.photo ? <img src={asset(p.photo)} alt={p.name} /> : <span aria-hidden="true">{initials(p.name)}</span>}
        </div>
        <p className="sy-pno">{t.title} · {i + 1}/{n}</p>
        <h3>{p.name}</h3>
        {p.relation && <p className="sy-rel">{p.relation}</p>}
        <div className="sy-petal-note"><p>{p.message || T.noMessage}</p></div>
        {n > 1 && (
          <div className="sy-lb-nav">
            <button type="button" onClick={() => go(-1)} aria-label={T.prev}><ChevronLeft size={24} aria-hidden="true" /></button>
            <button type="button" onClick={() => go(1)} aria-label={T.next}><ChevronRight size={24} aria-hidden="true" /></button>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function Ruffle({ t, tIdx }: { t: Tradition; tIdx: number }) {
  const people = visiblePeople(t);
  const [open, setOpen] = useState<number | null>(null);
  const [list, setList] = useState(false);
  const ref = useLit<HTMLDivElement>();
  const gown = useRef<HTMLDivElement>(null);
  const n = people.length;
  const go = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + n) % n)), [n]);
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => (e.key === 'ArrowRight' ? go(1) : e.key === 'ArrowLeft' ? go(-1) : null);
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, go]);
  if (!n) return null;
  const candles = t.id === 'candles';
  return (
    <div className={`sy-ruffle ${candles ? 'is-candles' : ''}`} ref={ref} data-reveal>
      <div className="sy-ruffle-head">
        <div>
          <p className="sy-chap">{t.chapter}</p>
          <h3>{t.title}</h3>
        </div>
        <button type="button" className="sy-toggle" onClick={() => setList((v) => !v)} aria-pressed={list}>
          <List size={16} aria-hidden="true" /> {list ? T.viewFlowers : T.viewList}
        </button>
      </div>
      {t.description && <p className="sy-desc">{t.description}</p>}
      {list ? (
        <ol className="sy-plain">
          {people.map((p, i) => (
            <li key={p.id}><button type="button" onClick={() => setOpen(i)}><b>{p.name}</b>{p.relation ? ` · ${p.relation}` : ''}</button></li>
          ))}
        </ol>
      ) : (
        <ul className="sy-blooms" ref={gown as unknown as React.RefObject<HTMLUListElement>}>
          {people.map((p, i) => {
            const l = look(i, tIdx);
            return (
              <li key={p.id} style={css({ '--i': i, '--w': `${Math.sin(i * 0.9) * 10}px` })}>
                <button type="button" className="sy-flowerbtn" onClick={() => setOpen(i)} aria-label={`${p.name}${p.relation ? `, ${p.relation}` : ''}`}>
                  <Bloom kind={l.kind} color={COLORS[l.color].hex} size={62} className="sy-b" glow={candles} style={css({ transform: `rotate(${(i * 47) % 360}deg)` })} />
                  <span className="sy-fn">{p.nickname || p.name.split(/\s+/).slice(-1)[0]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {open !== null && <Person p={people[open]} t={t} tIdx={tIdx} i={open} n={n} onClose={() => setOpen(null)} go={go} />}
    </div>
  );
}

export function Eighteens() {
  const ts = (D.traditions || []).filter((t) => t.visible && visiblePeople(t).length);
  if (!ts.length) return null;
  return (
    <Sec cls="sy-eight" title={T.eightTitle} sub={T.eightSub}>
      {ts.map((t, i) => (
        <Ruffle key={t.id} t={t} tIdx={i} />
      ))}
      <span className="sy-sr">{celebrant()}</span>
    </Sec>
  );
}
