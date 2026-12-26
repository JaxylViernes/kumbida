/**
 * The river. A guest says yes, and their own firefly crosses the water and joins the others.
 * Every state is designed: closed, already replied, slow network, failed with retry, no personal link,
 * and a share card that falls back to saving when sharing isn't supported.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Download, Share2, Shuffle } from 'lucide-react';
import { rpc } from '../../invitation/lib/backend';
import { getDeviceReply, submitRsvp, validate, type RsvpErrors, type StoredReply } from '../../invitation/lib/rsvp';
import { A, fmt, guest, hash, inv, isDemo, myFirefly, slug, useStore } from './config';
import { makeCard } from './share';
import { testFlags } from './testHook';

const css = (o: Record<string, string | number>) => o as CSSProperties;
const T = A.words;
const still = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A rounded count of fireflies on their way, if the host allows it. null = not shown. */
function useCount(bump: number) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!A.showCount) return;
    if (isDemo()) return setN(40 + bump * 5);
    rpc<number | null>('firefly_count', { p_slug: slug() })
      .then((v) => setN(typeof v === 'number' ? v : null))
      .catch(() => setN(null));
  }, [bump]);
  return n;
}

function River({ n, mine }: { n: number | null; mine: boolean }) {
  const dots = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ x: 8 + ((i * 53) % 84), y: 8 + ((i * 37) % 30), d: (i % 5) * 0.8 })), []);
  return (
    <div className={`al-river ${mine ? 'is-crossing' : ''}`} role="img" aria-label={n ? fmt(T.crowdCount, { n }) : T.yourFly}>
      <svg className="al-water-svg" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 70 Q60 52 120 70 T240 70 T400 66 V120 H0Z" />
        <path d="M0 92 Q70 78 140 92 T280 90 T400 88" className="al-ripple" />
      </svg>
      {dots.map((d, i) => (
        <i key={i} className="al-fdot" style={css({ left: `${d.x}%`, top: `${d.y}%`, '--dl': `${d.d}s` })} />
      ))}
      {mine && <i className="al-fdot is-mine" aria-hidden="true" />}
      {n !== null && <p className="al-crowd">{fmt(T.crowdCount, { n })}</p>}
    </div>
  );
}

export function Rsvp() {
  const maxGuests = Math.max(1, guest.seats);
  const [reply, setReply] = useState<StoredReply | null>(() => getDeviceReply());
  const [name, setName] = useState(guest.name);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<RsvpErrors & { attending?: string; form?: string }>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'slow' | 'error'>('idle');
  const [note, setNote] = useState('');
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const slow = useRef(0);
  const mine = useStore(myFirefly);
  const yes = reply ? reply.attending : null;
  const count = useCount(yes ? 1 : 0);
  const closed = A.rsvpClosed && !reply;
  const sending = status === 'sending' || status === 'slow';

  const seed = hash(reply?.name || name || 'alitaptap') + (mine?.shuffle ?? 0);
  const fly = T.personalities[seed % T.personalities.length];

  const send = useCallback(async () => {
    if (attending === null) return setErrors({ attending: A.lang === 'en' ? 'Please tell us if you can come.' : 'Sabihin kung makakapunta ka.' });
    const input = { name, attending, guests: attending ? guests : 0, message };
    const errs = validate(input, maxGuests);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus('sending');
    window.clearTimeout(slow.current);
    slow.current = window.setTimeout(() => setStatus((s) => (s === 'sending' ? 'slow' : s)), 4500);
    const flag = testFlags().sendMode;
    if (flag === 'slow') await new Promise((r) => setTimeout(r, 7000));
    const res = flag === 'fail' ? ({ ok: false, message: '' } as const) : await submitRsvp(input);
    window.clearTimeout(slow.current);
    if (res.ok) {
      setReply(res.reply);
      setStatus('idle');
      if (res.reply.attending && !myFirefly.get()) myFirefly.set({ shuffle: 0 });
    } else {
      setErrors({ form: res.message || T.fFailed });
      setStatus('error');
    }
  }, [attending, name, guests, message, maxGuests]);

  useEffect(
    () => () => {
      window.clearTimeout(slow.current);
      if (cardUrl) URL.revokeObjectURL(cardUrl);
    },
    [cardUrl],
  );

  const card = async (mode: 'save' | 'share') => {
    setBusy(true);
    setNote('');
    const blob = await makeCard({ guest: reply?.name || name || inv.couple.one.first, fly, seed });
    setBusy(false);
    if (!blob) return setNote(T.fFailed);
    const url = URL.createObjectURL(blob);
    setCardUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return url;
    });
    const file = new File([blob], 'alitaptap.png', { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    const names = [inv.couple.one.first, inv.couple.two.first].filter(Boolean).join(' & ');
    if (mode === 'share' && nav.share && nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], text: fmt(T.shareText, { names }) });
        return;
      } catch {
        /* cancelled */
      }
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alitaptap.png';
    a.click();
    if (mode === 'share') setNote(T.shareFail);
  };

  const field = (k: keyof RsvpErrors) => (errors[k] ? <small className="al-err" role="alert">{errors[k]}</small> : null);

  return (
    <section className="al-sec al-rsvp" id="al-rsvp" aria-labelledby="al-rsvp-h">
      <header className="al-sec-head" data-reveal>
        <h2 className="al-h2" id="al-rsvp-h" data-guide>
          {T.rsvpTitle}
        </h2>
        {!reply && !closed && <p className="al-sub">{fmt(T.rsvpSub, { deadline: inv.rsvp.deadline })}</p>}
      </header>

      {closed && (
        <div className="al-panel" role="status">
          <p>{T.closed}</p>
        </div>
      )}

      {!closed && !reply && (
        <form
          className="al-form"
          noValidate
          data-reveal
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label>
            <span>{T.fName}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} readOnly={!!guest.name} autoComplete="name" maxLength={80} aria-invalid={!!errors.name} aria-describedby={guest.name ? undefined : 'al-nolink'} />
            {field('name')}
          </label>
          {!guest.name && (
            <small className="al-note" id="al-nolink">
              {T.noLink}
            </small>
          )}
          <fieldset className="al-choice">
            <legend className="al-sr">{T.rsvpTitle}</legend>
            <label className={attending === true ? 'is-on' : ''}>
              <input type="radio" name="al-att" checked={attending === true} onChange={() => setAttending(true)} />
              <span>{T.fYes}</span>
            </label>
            <label className={attending === false ? 'is-on' : ''}>
              <input type="radio" name="al-att" checked={attending === false} onChange={() => setAttending(false)} />
              <span>{T.fNo}</span>
            </label>
          </fieldset>
          {errors.attending && <small className="al-err" role="alert">{errors.attending}</small>}
          {attending === true && maxGuests > 1 && (
            <label>
              <span>
                {T.fGuests} <em>({fmt(T.fSeats, { n: maxGuests })})</em>
              </span>
              <select value={guests} onChange={(e) => setGuests(+e.target.value)}>
                {Array.from({ length: maxGuests }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
              {field('guests')}
            </label>
          )}
          <label>
            <span>{T.fMessage}</span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={500} />
            {field('message')}
          </label>
          <div aria-live="polite">
            {status === 'slow' && <p className="al-note is-slow">{T.fSlow}</p>}
            {errors.form && <p className="al-err" role="alert">{errors.form}</p>}
          </div>
          <button type="submit" className="al-btn" disabled={sending}>
            {sending ? T.fSending : status === 'error' ? T.fRetry : T.fSend}
          </button>
        </form>
      )}

      {reply && (
        <div className="al-panel al-done" role="status" data-reveal>
          {yes ? (
            <>
              <p className="al-thx">{T.thanksYes}</p>
              <River n={count} mine />
            </>
          ) : (
            <p className="al-thx">{T.thanksNo}</p>
          )}
          <p className="al-note">
            {T.already} {reply.name}.
          </p>
        </div>
      )}

      {reply && yes && (
        <div className="al-sharebox" data-reveal>
          <h3>{T.shareTitle}</h3>
          <p className="al-note">{T.shareHint}</p>
          <p className="al-fly">
            <b>{fly.name}</b>
            <span>{fly.line}</span>
          </p>
          {cardUrl && <img className="al-cardimg" src={cardUrl} alt={`${T.shareTitle}: ${fly.name}`} width={270} height={480} />}
          <div className="al-actions">
            <button type="button" className="al-btn is-soft" onClick={() => void card('save')} disabled={busy}>
              <Download size={18} aria-hidden="true" /> {T.save}
            </button>
            <button type="button" className="al-btn" onClick={() => void card('share')} disabled={busy}>
              <Share2 size={18} aria-hidden="true" /> {T.share}
            </button>
            <button type="button" className="al-btn is-soft" onClick={() => myFirefly.set({ shuffle: (mine?.shuffle ?? 0) + 1 })}>
              <Shuffle size={18} aria-hidden="true" /> {T.shuffle}
            </button>
          </div>
          {note && <p className="al-note" role="status">{note}</p>}
        </div>
      )}
    </section>
  );
}
void still;
