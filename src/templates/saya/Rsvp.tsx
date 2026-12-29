/**
 * The sewing table. A guest replies, then picks one of eight flowers in one of six colours and sews it onto the gown.
 * Every state is designed: closed, already replied, slow network, failed with retry, no personal link, and a share card
 * that falls back to saving when sharing isn't supported.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Download, Share2 } from 'lucide-react';
import { rpc } from '../../invitation/lib/backend';
import { getDeviceReply, submitRsvp, validate, type RsvpErrors, type StoredReply } from '../../invitation/lib/rsvp';
import { COLORS, FLOWER_NAMES, Bloom } from './flowers';
import { Gown, type Sewn } from './Gown';
import { Sec } from './Parts';
import { S, celebrant, fmt, guest, inv, isDemo, mineFlower, slug, useMine } from './config';
import { makeCard } from './share';
import { testFlags } from './testHook';

const css = (o: Record<string, string | number>) => o as CSSProperties;
const T = S.words;

/** Every flower on the gown. The demo seeds a believable crowd; ?replies=0 shows the empty gown, ?replies=200 a full one. */
export function useFlowers(bump: number): Sewn[] {
  const [list, setList] = useState<Sewn[]>([]);
  useEffect(() => {
    let live = true;
    if (isDemo()) {
      const q = new URLSearchParams(location.search).get('replies');
      const n = Math.max(0, Math.min(300, testFlags().replies ?? (q !== null ? +q : 46)));
      const names = ['Mika', 'Jo', 'Ria', 'Paolo', 'Tin', 'Carlo', 'Bea', 'Migs', 'Lyn', 'Dani', 'Kim', 'Noel', 'Ana', 'Gab'];
      setList(Array.from({ length: n }, (_, i) => ({ n: S.showNames ? names[i % names.length] : null, f: (i * 3 + (i >> 3)) % 8, c: (i * 5 + (i >> 2)) % 6 })));
      return;
    }
    rpc<Sewn[] | null>('get_flowers', { p_slug: slug() })
      .then((v) => live && setList(Array.isArray(v) ? v : []))
      .catch(() => live && setList([]));
    return () => void (live = false);
  }, [bump]);
  return list;
}

/** Everything on the gown, with the guest's own flower last (demo and not yet fetched). */
export function useGown(bump: number) {
  const base = useFlowers(bump);
  const mine = useMine();
  const first = (guest.name || '').split(/\s+/)[0] || null;
  return useMemo(() => {
    if (!mine || !isDemo()) return { flowers: base, mine: -1 };
    return { flowers: [...base, { n: S.showNames ? first || 'Ikaw' : null, f: mine.f, c: mine.c }], mine: base.length };
  }, [base, mine, first]);
}

function Needle({ on }: { on: boolean }) {
  return (
    <svg className={`sy-needle ${on ? 'is-on' : ''}`} viewBox="0 0 200 60" aria-hidden="true" focusable="false">
      {[0, 1, 2].map((i) => (
        <path key={i} pathLength={100} d={`M${40 + i * 50} 40 L${70 + i * 50} 20`} className="sy-stitch-line" style={css({ '--i': i })} />
      ))}
    </svg>
  );
}

export function Rsvp({ bump, onSewn }: { bump: number; onSewn: () => void }) {
  const maxGuests = Math.max(1, guest.seats);
  const [reply, setReply] = useState<StoredReply | null>(() => getDeviceReply());
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(guest.name);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<RsvpErrors & { attending?: string; form?: string }>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'slow' | 'error'>('idle');
  const [kind, setKind] = useState(0);
  const [color, setColor] = useState(0);
  const [sew, setSew] = useState<'idle' | 'sewing' | 'fail'>('idle');
  const [note, setNote] = useState('');
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mine = useMine();
  const slowT = useRef(0);
  const { flowers, mine: mineIdx } = useGown(bump);
  const yes = reply ? reply.attending : null;
  const closed = (S.rsvpClosed || testFlags().rsvpClosed) && !reply;
  const sending = status === 'sending' || status === 'slow';
  const who = celebrant();
  const showForm = !closed && (!reply || editing);

  useEffect(() => {
    if (mine) {
      setKind(mine.f);
      setColor(mine.c);
    }
  }, [mine]);

  const send = useCallback(async () => {
    if (attending === null) return setErrors({ attending: S.lang === 'en' ? 'Please tell us if you can come.' : 'Sabihin kung makakapunta ka.' });
    const input = { name, attending, guests: attending ? guests : 0, message };
    const errs = validate(input, maxGuests);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus('sending');
    window.clearTimeout(slowT.current);
    slowT.current = window.setTimeout(() => setStatus((s) => (s === 'sending' ? 'slow' : s)), 4500);
    const flag = testFlags().sendMode;
    if (flag === 'slow') await new Promise((r) => setTimeout(r, 7000));
    const res = flag === 'fail' ? ({ ok: false, message: '' } as const) : await submitRsvp(input);
    window.clearTimeout(slowT.current);
    if (res.ok) {
      setReply(res.reply);
      setEditing(false);
      setStatus('idle');
    } else {
      setErrors({ form: res.message || T.fFailed });
      setStatus('error');
    }
  }, [attending, name, guests, message, maxGuests]);

  useEffect(() => () => window.clearTimeout(slowT.current), []);
  useEffect(() => () => void (cardUrl && URL.revokeObjectURL(cardUrl)), [cardUrl]);

  /** Needle and cherry thread: three stitches, then the flower is on the gown. */
  const place = async () => {
    setSew('sewing');
    const first = (reply?.name || name).trim().split(/\s+/)[0];
    const flag = testFlags().sewMode;
    await new Promise((r) => setTimeout(r, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 1700));
    try {
      if (flag === 'fail') throw new Error('x');
      if (!isDemo()) await rpc('sew_flower', { p_slug: slug(), p_first: first, p_flower: kind, p_color: color });
      mineFlower.set({ f: kind, c: color });
      setSew('idle');
      onSewn();
    } catch {
      setSew('fail');
    }
  };

  const card = async (mode: 'save' | 'share') => {
    setBusy(true);
    setNote('');
    const blob = await makeCard({ kind: 'card', flowers: flowers.filter((_, i) => i !== mineIdx), mine, guest: reply?.name || name });
    setBusy(false);
    if (!blob) return setNote(T.fFailed);
    const url = URL.createObjectURL(blob);
    setCardUrl((old) => (old && URL.revokeObjectURL(old), url));
    const file = new File([blob], 'saya.png', { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (mode === 'share' && nav.share && nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], text: fmt(T.shareText, { name: who }) });
        return;
      } catch {
        /* cancelled */
      }
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = 'saya.png';
    a.click();
    if (mode === 'share') setNote(T.shareFail);
  };

  const field = (k: keyof RsvpErrors) => (errors[k] ? <small className="sy-err" role="alert">{errors[k]}</small> : null);

  return (
    <Sec id="sy-rsvp" cls="sy-rsvp" title={T.rsvpTitle} sub={!reply && !closed ? fmt(T.rsvpSub, { deadline: inv.rsvp.deadline }) : undefined}>
      {closed && (
        <div className="sy-panel" role="status"><p>{T.closed}</p></div>
      )}

      {showForm && (
        <form className="sy-form" noValidate data-reveal onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <label><span>{T.fName}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} readOnly={!!guest.name} autoComplete="name" maxLength={80} aria-invalid={!!errors.name} aria-describedby={guest.name ? undefined : 'sy-nolink'} />
            {field('name')}
          </label>
          {!guest.name && <small className="sy-note" id="sy-nolink">{T.noLink}</small>}
          <fieldset className="sy-choice">
            <legend className="sy-sr">{T.rsvpTitle}</legend>
            <label className={attending === true ? 'is-on' : ''}><input type="radio" name="sy-att" checked={attending === true} onChange={() => setAttending(true)} /><span>{T.fYes}</span></label>
            <label className={attending === false ? 'is-on' : ''}><input type="radio" name="sy-att" checked={attending === false} onChange={() => setAttending(false)} /><span>{T.fNo}</span></label>
          </fieldset>
          {errors.attending && <small className="sy-err" role="alert">{errors.attending}</small>}
          {attending === true && maxGuests > 1 && (
            <label><span>{T.fGuests} <em>({fmt(T.fSeats, { n: maxGuests })})</em></span>
              <select value={guests} onChange={(e) => setGuests(+e.target.value)}>
                {Array.from({ length: maxGuests }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
              {field('guests')}
            </label>
          )}
          <label><span>{T.fMessage}</span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={500} />
            {field('message')}
          </label>
          <div aria-live="polite">
            {status === 'slow' && <p className="sy-note is-slow">{T.fSlow}</p>}
            {errors.form && <p className="sy-err" role="alert">{errors.form}</p>}
          </div>
          <button type="submit" className="sy-btn" disabled={sending}>{sending ? T.fSending : status === 'error' ? T.fRetry : T.fSend}</button>
        </form>
      )}

      {reply && !editing && (
        <div className="sy-panel sy-done" role="status" data-reveal>
          <p className="sy-thx">{yes ? (mine ? T.sewn : T.thanksYes) : T.thanksNo}</p>
          <p className="sy-note">{T.already} {reply.name}.</p>
          <button type="button" className="sy-link" onClick={() => { setEditing(true); setAttending(reply.attending); setName(reply.name); setGuests(Math.max(1, reply.guests)); setMessage(reply.message || ''); }}>{T.edit}</button>
        </div>
      )}

      {reply && yes && !editing && (
        <div className="sy-sewing" data-reveal>
          <h3>{mine ? T.changeFlower : T.chooseFlower}</h3>
          <ul className="sy-kinds" role="radiogroup" aria-label={T.chooseFlower}>
            {FLOWER_NAMES[S.lang].map((n, i) => (
              <li key={n}>
                <button type="button" role="radio" aria-checked={kind === i} className={kind === i ? 'is-on' : ''} onClick={() => setKind(i)} aria-label={n}>
                  <Bloom kind={i} color={COLORS[color].hex} size={46} />
                  <span>{n}</span>
                </button>
              </li>
            ))}
          </ul>
          <h3>{T.chooseColor}</h3>
          <ul className="sy-colors" role="radiogroup" aria-label={T.chooseColor}>
            {COLORS.map((c, i) => (
              <li key={c.hex}>
                <button type="button" role="radio" aria-checked={color === i} className={color === i ? 'is-on' : ''} style={{ background: c.hex }} onClick={() => setColor(i)} aria-label={c[S.lang]} />
              </li>
            ))}
          </ul>
          <div className="sy-preview"><Bloom kind={kind} color={COLORS[color].hex} size={110} /><Needle on={sew === 'sewing'} /></div>
          {sew === 'fail' && <p className="sy-err" role="alert">{T.sewFail}</p>}
          <button type="button" className="sy-btn" onClick={() => void place()} disabled={sew === 'sewing'}>{sew === 'sewing' ? T.sewing : sew === 'fail' ? T.fRetry : T.place}</button>
        </div>
      )}

      <div className="sy-gownbox" data-reveal>
        <Gown flowers={flowers} mine={mineIdx} twirl label={fmt(T.gownLabel, { name: who, n: flowers.length })} />
        <p className="sy-twirl"><b>{T.twirl}</b> {T.twirlHint}</p>
      </div>

      {reply && yes && mine && !editing && (
        <div className="sy-sharebox" data-reveal>
          <h3>{T.shareTitle}</h3>
          <p className="sy-note">{T.shareHint}</p>
          {cardUrl && <img className="sy-cardimg" src={cardUrl} alt={`${T.shareTitle}: ${FLOWER_NAMES[S.lang][mine.f]}`} width={270} height={480} />}
          <div className="sy-actions">
            <button type="button" className="sy-btn is-ghost" onClick={() => void card('save')} disabled={busy}><Download size={18} aria-hidden="true" /> {T.save}</button>
            <button type="button" className="sy-btn" onClick={() => void card('share')} disabled={busy}><Share2 size={18} aria-hidden="true" /> {T.share}</button>
          </div>
          {note && <p className="sy-note" role="status">{note}</p>}
        </div>
      )}
    </Sec>
  );
}
