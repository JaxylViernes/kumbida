/**
 * Step C: the RSVP, and what a guest gets for saying yes.
 *   name -> attending or not -> how many -> a message -> (yes) pick a light stick colour and topper ->
 *   the light flies into the crowd and stays -> turn the phone into a light stick -> a share card.
 * Every state is designed: already replied, closed, slow network, failed with retry, no personal link,
 * and no wake lock or tilt support.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Download, Share2, Smartphone } from 'lucide-react';
import { asset } from '../../invitation/config/types';
import { getDeviceReply, submitRsvp, validate, type RsvpErrors, type StoredReply } from '../../invitation/lib/rsvp';
import { rpc } from '../../invitation/lib/backend';
import { artUrl } from './assets';
import { H, fmt, guest, inv, isDemo, slug, stickColor } from './config';
import { Crowd, type CrowdGeo } from './Crowd';
import { LightMode } from './LightMode';
import { makeCard } from './share';
import { testFlags } from './testHook';
import { TOPPERS, TopperSvg, topperCanvas } from './ui';

void asset;
const css = (o: Record<string, string | number>) => o as CSSProperties;
const still = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const COLORS = [
  { hex: '#d6ff3d', tl: 'Lime', en: 'Lime' },
  { hex: '#ff4f3a', tl: 'Coral', en: 'Coral' },
  { hex: '#6fe3ff', tl: 'Cyan', en: 'Cyan' },
  { hex: '#f4efe3', tl: 'Puti', en: 'White' },
  { hex: '#ff8fd0', tl: 'Rosas', en: 'Rose' },
];

const MINI: CrowdGeo = { horizon: 0.3, reach: 1.0, smax: 0.7 };

interface MyLight {
  color: string;
  topper: string;
}
const lightKey = `hiyawan:light:${slug()}`;
const readLight = (): MyLight | null => {
  try {
    return JSON.parse(localStorage.getItem(lightKey) || 'null');
  } catch {
    return null;
  }
};

/** A rounded count of confirmed guests, if the host allows it. null = don't show. */
function useCrowdCount(bump: number) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!H.showCrowd) return;
    if (isDemo()) return setN(120 + bump * 5);
    rpc<number | null>('crowd_count', { p_slug: slug() })
      .then((v) => setN(typeof v === 'number' ? v : null))
      .catch(() => setN(null));
  }, [bump]);
  return n;
}

export function Rsvp({ crowdFor }: { crowdFor: () => Crowd | null }) {
  void crowdFor;
  const maxGuests = Math.max(1, guest.seats);
  const [reply, setReply] = useState<StoredReply | null>(() => getDeviceReply());
  const [name, setName] = useState(guest.name);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<RsvpErrors & { attending?: string; form?: string }>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'slow' | 'error'>('idle');
  const [mine, setMine] = useState<MyLight | null>(readLight);
  const [color, setColor] = useState(() => stickColor.get() ?? COLORS[0].hex);
  const [topper, setTopper] = useState('sampaguita');
  const [stickOpen, setStickOpen] = useState(false);
  const [note, setNote] = useState('');
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mini = useRef<Crowd | null>(null);
  const slowTimer = useRef(0);
  const count = useCrowdCount(mine ? 1 : 0);
  const t = H.words;
  const topperObj = TOPPERS.find((x) => x.id === (mine?.topper ?? topper)) ?? TOPPERS[0];
  const lang = H.lang;
  const yes = reply ? reply.attending : null;
  const nameFixed = !!guest.name;
  const closed = H.rsvpClosed && !reply;

  // the little crowd that holds the guest's light
  const showCrowd = yes === true;
  useEffect(() => {
    const cv = canvasRef.current;
    if (!showCrowd || !cv) return;
    const root = cv.closest<HTMLElement>('.hy-root')!;
    const cs = getComputedStyle(root);
    const col = (v: string) => cs.getPropertyValue(v).trim();
    const c = new Crowd(cv, { pri: col('--hy-pri'), acc: col('--hy-acc'), beam: col('--hy-beam'), paper: col('--hy-paper') }, document.documentElement.classList.contains('lite'), still(), MINI);
    mini.current = c;
    const fit = () => c.resize(cv.clientWidth, cv.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const img = new Image();
    img.onload = () => c.setStickImage(img);
    img.src = artUrl('light-stick', true);
    c.lightAll(1200);
    const m = readLight();
    if (m) c.addMine(m.color, topperCanvas(TOPPERS.find((x) => x.id === m.topper) ?? TOPPERS[0], m.color), 0.5);
    return () => {
      ro.disconnect();
      c.destroy();
      mini.current = null;
    };
  }, [showCrowd]);

  const send = useCallback(async () => {
    if (attending === null) return setErrors({ attending: lang === 'en' ? 'Please tell us if you can come.' : 'Sabihin kung makakapunta ka.' });
    const input = { name, attending, guests: attending ? guests : 0, message };
    const errs = validate(input, maxGuests);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus('sending');
    window.clearTimeout(slowTimer.current);
    slowTimer.current = window.setTimeout(() => setStatus((s) => (s === 'sending' ? 'slow' : s)), 5000);
    const flag = testFlags().sendMode;
    if (flag === 'slow') await new Promise((r) => setTimeout(r, 7000));
    const res = flag === 'fail' ? ({ ok: false, message: t.fFailed } as const) : await submitRsvp(input);
    window.clearTimeout(slowTimer.current);
    if (res.ok) {
      setReply(res.reply);
      setStatus('idle');
    } else {
      setErrors({ form: res.message || t.fFailed });
      setStatus('error');
    }
  }, [attending, name, guests, message, maxGuests, lang, t.fFailed]);

  /** The guest's light leaves the picker, crosses the screen and settles in the crowd. */
  const release = () => {
    const m = { color, topper };
    try {
      localStorage.setItem(lightKey, JSON.stringify(m));
    } catch {
      /* private mode */
    }
    stickColor.set(color);
    const from = previewRef.current?.getBoundingClientRect();
    const to = canvasRef.current?.getBoundingClientRect();
    const land = () => {
      setMine(m);
      mini.current?.addMine(m.color, topperCanvas(topperObj, m.color), 0.5);
    };
    if (!from || !to || still()) return land();
    const root = document.querySelector<HTMLElement>('.hy-root')!;
    const fly = document.createElement('div');
    fly.className = 'hy-fly';
    fly.innerHTML = previewRef.current!.innerHTML;
    Object.assign(fly.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
    root.appendChild(fly);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height * 0.78 - (from.top + from.height / 2);
    const a = fly.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 90}px) scale(0.9)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.45)`, opacity: 0.4 },
      ],
      { duration: 950, easing: 'cubic-bezier(.3,.7,.3,1)' },
    );
    a.onfinish = () => {
      fly.remove();
      land();
    };
  };

  const [busy, setBusy] = useState(false);
  const card = async (mode: 'save' | 'share') => {
    setBusy(true);
    setNote('');
    const first = reply?.name || name || inv.couple.one.first;
    const blob = await makeCard({ name: first, color: mine?.color ?? color, topper: topperObj, seats: reply?.guests || (guest.name ? guest.seats : 1) });
    setBusy(false);
    if (!blob) return setNote(t.fFailed);
    const url = URL.createObjectURL(blob);
    setCardUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return url;
    });
    const file = new File([blob], 'hiyawan-ticket.png', { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (mode === 'share' && nav.share && nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], text: t.shareText });
        return;
      } catch {
        /* cancelled */
      }
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hiyawan-ticket.png';
    a.click();
    if (mode === 'share') setNote(t.shareFail);
  };

  const sending = status === 'sending' || status === 'slow';

  return (
    <section className="hy-sec hy-rsvp" id="rsvp" aria-labelledby="hy-rsvp-h">
      <h2 id="hy-rsvp-h" className="hy-h2">
        {t.rsvpTitle}
      </h2>
      {!reply && <p className="hy-hint2">{fmt(t.rsvpSub, { deadline: inv.rsvp.deadline })}</p>}

      {closed && (
        <div className="hy-panel" role="status">
          <p>{t.closed}</p>
        </div>
      )}

      {!closed && !reply && (
        <form
          className="hy-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label className="hy-field">
            <span>{t.fName}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} readOnly={nameFixed} autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'hy-e-name' : undefined} />
            {!nameFixed && <small>{t.noLink}</small>}
            {errors.name && (
              <em id="hy-e-name" role="alert">
                {errors.name}
              </em>
            )}
          </label>
          <fieldset className="hy-choice">
            <legend className="sr-only">RSVP</legend>
            <button type="button" aria-pressed={attending === true} className={attending === true ? 'is-on' : ''} onClick={() => setAttending(true)}>
              {t.fYes}
            </button>
            <button type="button" aria-pressed={attending === false} className={attending === false ? 'is-on' : ''} onClick={() => setAttending(false)}>
              {t.fNo}
            </button>
            {errors.attending && <em role="alert">{errors.attending}</em>}
          </fieldset>
          {attending && maxGuests > 1 && (
            <div className="hy-field">
              <span id="hy-g-l">
                {t.fGuests} <small>({fmt(t.fSeats, { n: maxGuests })})</small>
              </span>
              <div className="hy-step" role="group" aria-labelledby="hy-g-l">
                <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="−1">
                  −
                </button>
                <output aria-live="polite">{guests}</output>
                <button type="button" onClick={() => setGuests((g) => Math.min(maxGuests, g + 1))} aria-label="+1">
                  +
                </button>
              </div>
            </div>
          )}
          <label className="hy-field">
            <span>{t.fMessage}</span>
            <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} />
          </label>
          {status === 'slow' && (
            <p className="hy-note" role="status">
              {t.fSlow}
            </p>
          )}
          {status === 'error' && (
            <p className="hy-note is-bad" role="alert">
              {errors.form || t.fFailed}
            </p>
          )}
          <button type="submit" className="hy-btn-big" disabled={sending}>
            {sending ? t.fSending : status === 'error' ? t.fRetry : t.fSend}
          </button>
        </form>
      )}

      {reply && yes === false && (
        <div className="hy-panel" role="status">
          <p className="hy-big">{t.thanksNo}</p>
        </div>
      )}

      {reply && yes === true && (
        <div className="hy-reward">
          <p className="hy-big" role="status">
            {mine ? t.released : t.thanksYes}
          </p>
          {!mine && (
            <div className="hy-pick">
              <div className="hy-stage-pick">
                <div className="hy-prev" ref={previewRef} style={css({ '--c': color })}>
                  <TopperSvg topper={topperObj} color={color} size={120} />
                  <i className="hy-prev-stick" aria-hidden="true" />
                </div>
              </div>
              <fieldset>
                <legend>{t.pickColor}</legend>
                <div className="hy-swatches" role="radiogroup" aria-label={t.pickColor}>
                  {COLORS.map((c) => (
                    <button key={c.hex} type="button" role="radio" aria-checked={color === c.hex} aria-label={c[lang]} className={color === c.hex ? 'is-on' : ''} style={css({ '--c': c.hex })} onClick={() => setColor(c.hex)} />
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>{t.pickTopper}</legend>
                <div className="hy-toppers" role="radiogroup" aria-label={t.pickTopper}>
                  {TOPPERS.map((p) => (
                    <button key={p.id} type="button" role="radio" aria-checked={topper === p.id} aria-label={p.label[lang]} className={topper === p.id ? 'is-on' : ''} onClick={() => setTopper(p.id)}>
                      <TopperSvg topper={p} color={topper === p.id ? '#0b0c10' : '#f4efe3'} size={38} />
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          )}
          <div className="hy-crowdbox">
            <canvas ref={canvasRef} className="hy-mini" aria-hidden="true" />
            <p className="hy-crowd-n">
              <b>{t.crowd}</b>
              {count !== null && <span>{fmt(t.crowdCount, { n: count })}</span>}
            </p>
          </div>
          {!mine && (
            <button type="button" className="hy-btn-big" onClick={release}>
              {t.release}
            </button>
          )}
          {mine && (
            <div className="hy-after">
              <button type="button" className="hy-btn-big" onClick={() => setStickOpen(true)}>
                <Smartphone size={20} aria-hidden="true" /> {t.phoneStick}
              </button>
              <div className="hy-cardbtns">
                <button type="button" className="hy-btn-big is-ghost" disabled={busy} onClick={() => card('save')}>
                  <Download size={18} aria-hidden="true" /> {t.save}
                </button>
                <button type="button" className="hy-btn-big is-ghost" disabled={busy} onClick={() => card('share')}>
                  <Share2 size={18} aria-hidden="true" /> {t.share}
                </button>
              </div>
              {note && (
                <p className="hy-note" role="status">
                  {note}
                </p>
              )}
              {cardUrl && <img className="hy-card" src={cardUrl} alt={t.shareTitle} />}
            </div>
          )}
        </div>
      )}

      {reply && (
        <p className="hy-already" role="status">
          {t.already} <span>{reply.name}</span>
        </p>
      )}
      {stickOpen && <LightMode color={mine?.color ?? color} topper={topperObj} onClose={() => setStickOpen(false)} />}
    </section>
  );
}
