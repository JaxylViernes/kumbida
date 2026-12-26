/** Everything below the hero: the train of the gown. Lazy-loaded once the opening is done. */
import { useEffect, useRef, useState } from 'react';
import { useReveal } from '../../invitation/kit';
import { Eighteens } from './Eighteens';
import { Gown } from './Gown';
import { Buttons, HemMap, Lining, Lookbook, Mirror, Pockets, Sec, Swatches, Tape } from './Parts';
import { Rsvp, useGown } from './Rsvp';
import { Dialog } from './ui';
import { S, celebrant, dayPhase, fmt } from './config';
import { makeCard } from './share';
import './sections.css';

const T = S.words;

/** The ball: evening, the whole gown from far away, glowing. Tap the bud eighteen times for the host's secret. */
function Ball({ bump }: { bump: number }) {
  const { flowers } = useGown(bump);
  const [taps, setTaps] = useState(0);
  const [open, setOpen] = useState(false);
  const keepsake = new URLSearchParams(location.search).has('k');
  const secret = S.secretMessage.trim();
  const tap = () => {
    if (!secret) return;
    const n = taps + 1;
    setTaps(n);
    if (n >= 18) {
      setTaps(0);
      setOpen(true);
    }
  };
  const download = async () => {
    const blob = await makeCard({ kind: 'poster', flowers });
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'saya-gown.png';
    a.click();
  };
  return (
    <Sec cls="sy-ball" title={T.ballTitle} tone="eve">
      <div className="sy-far" data-reveal>
        <Gown flowers={flowers} glow label={fmt(T.gownLabel, { name: celebrant(), n: flowers.length })} />
      </div>
      <p className="sy-bye" data-reveal>{dayPhase === 'after' ? T.buttonsDone : T.ballLine}</p>
      {keepsake && <button type="button" className="sy-btn is-ghost" onClick={() => void download()}>{T.keepsake}</button>}
      <button type="button" className="sy-bud" onClick={tap} aria-label={secret ? `${celebrant()}` : undefined} aria-hidden={secret ? undefined : true} tabIndex={secret ? 0 : -1} style={{ visibility: secret ? 'visible' : 'hidden' }}>
        <svg viewBox="-30 -40 60 80" aria-hidden="true" focusable="false"><path d="M0 30 C-22 22 -22 -14 0 -34 C22 -14 22 22 0 30Z" fill="#F6A9BE" /><path d="M-20 24 C-14 34 14 34 20 24" stroke="#26392b" strokeWidth="2" fill="none" /></svg>
      </button>
      <p className="sy-made">{T.madeWith}</p>
      {open && (
        <Dialog label={fmt(T.secretTitle, { name: celebrant() })} closeLabel={T.closeLbl} onClose={() => setOpen(false)} className="is-note">
          <h2 className="sy-h2">{fmt(T.secretTitle, { name: celebrant() })}</h2>
          <p className="sy-hostnote">{secret}</p>
        </Dialog>
      )}
    </Sec>
  );
}

export default function Sections() {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  const [bump, setBump] = useState(0);
  const [tint, setTint] = useState<string | null>(null);
  useEffect(() => {
    document.querySelector<HTMLElement>('.sy-root')?.style.setProperty('--tint', tint ?? '');
  }, [tint]);
  return (
    <div ref={ref} className="sy-sections">
      <i className="sy-train" aria-hidden="true" />
      <Buttons />
      <Lining />
      <Lookbook />
      <Mirror />
      <HemMap />
      <Tape />
      <Eighteens />
      <Swatches tint={tint} onTint={setTint} />
      <Rsvp bump={bump} onSewn={() => setBump((b) => b + 1)} />
      <Pockets />
      <Ball bump={bump} />
    </div>
  );
}
