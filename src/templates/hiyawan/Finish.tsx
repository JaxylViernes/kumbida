/** Step C/D tail: the fan wall of cardboard banners, and the final bow. */
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useGuestbook } from '../../invitation/kit';
import { invitation } from '../../invitation/config/invitation';
import { H, inv } from './config';
import { Dialog } from './ui';

const css = (o: Record<string, string | number>) => o as CSSProperties;
const still = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TILT = [-3, 2, -1.5, 3, -2.5, 1.5];

export function FanWall() {
  const t = H.words;
  const g = useGuestbook();
  const cards = [
    ...H.banners.map((b) => ({ k: `h${b.name}${b.text}`, name: b.name, message: b.text, mine: false })),
    ...g.mine.map((m) => ({ k: `m${m.at}`, name: m.name, message: m.message, mine: true })),
  ];
  return (
    <section className="hy-sec hy-fans" aria-labelledby="hy-wall-h">
      <h2 id="hy-wall-h" className="hy-h2">
        {t.wallTitle}
      </h2>
      <p className="hy-hint2">{t.wallSub}</p>
      <ul className="hy-banners">
        {cards.map((c, i) => (
          <li key={c.k} className={c.mine ? 'is-mine' : ''} style={css({ '--tilt': `${TILT[i % TILT.length]}deg` })}>
            <q>{c.message}</q>
            <b>{c.name}</b>
          </li>
        ))}
      </ul>
      {g.sent ? (
        <p className="hy-note" role="status">
          {t.wallThanks}
        </p>
      ) : g.full ? null : (
        <form
          className="hy-form hy-wallform"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void g.submit();
          }}
        >
          <label className="hy-field">
            <span>{t.wallName}</span>
            <input value={g.name} onChange={(e) => g.setName(e.target.value)} autoComplete="name" aria-invalid={!!g.errors.name} />
            {g.errors.name && <em role="alert">{g.errors.name}</em>}
          </label>
          <label className="hy-field">
            <span>{t.wallMessage}</span>
            <textarea rows={3} maxLength={300} value={g.message} onChange={(e) => g.setMessage(e.target.value)} aria-invalid={!!g.errors.message} />
            {g.errors.message && <em role="alert">{g.errors.message}</em>}
          </label>
          <label className="hy-check">
            <input type="checkbox" checked={g.shareable} onChange={(e) => g.setShareable(e.target.checked)} />
            <span>{invitation.guestbook.shareLabel}</span>
          </label>
          <small>{invitation.guestbook.privacyNote}</small>
          {g.errors.form && (
            <p className="hy-note is-bad" role="alert">
              {g.errors.form}
            </p>
          )}
          <button type="submit" className="hy-btn-big" disabled={g.status === 'sending'}>
            {g.status === 'sending' ? t.fSending : g.status === 'error' ? t.fRetry : t.wallSend}
          </button>
        </form>
      )}
    </section>
  );
}

export function Finale() {
  const t = H.words;
  const ref = useRef<HTMLElement>(null);
  const [warm, setWarm] = useState(false);
  const [taps, setTaps] = useState(0);
  const [secret, setSecret] = useState(false);
  const bits = useRef<number[]>([]);
  if (!bits.current.length) bits.current = Array.from({ length: 28 }, (_, i) => i);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setWarm(true), io.disconnect()), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hit = () => {
    if (!H.hostMessage) return;
    const n = taps + 1;
    if (n >= 3) {
      setTaps(0);
      setSecret(true);
    } else setTaps(n);
  };

  return (
    <section ref={ref} className={`hy-sec hy-finale ${warm ? 'is-warm' : ''}`} aria-labelledby="hy-fin-h">
      {warm && !still() && (
        <div className="hy-confetti" aria-hidden="true">
          {bits.current.map((i) => (
            <i key={i} style={css({ '--x': `${(i * 37) % 100}%`, '--d': `${(i % 7) * 0.18}s`, '--r': `${(i * 53) % 360}deg`, '--k': i % 4 })} />
          ))}
        </div>
      )}
      <h2 id="hy-fin-h" className="hy-fin-h">
        <span>{t.finaleLine1}</span>
        <span>{t.finaleLine2}</span>
      </h2>
      <p className="hy-fin-sub">{inv.couple.one.first}</p>
      <div className="hy-kit">
      <svg className="hy-drum" viewBox="0 0 200 120" aria-hidden="true">
        <ellipse cx="100" cy="92" rx="70" ry="14" fill="currentColor" opacity=".25" />
        <rect x="52" y="52" width="96" height="40" rx="6" fill="currentColor" opacity=".9" />
        <ellipse cx="100" cy="52" rx="48" ry="9" fill="currentColor" />
      </svg>
      {H.hostMessage ? (
        <button type="button" className="hy-cymbal" onClick={hit} aria-label={t.cymbal} data-taps={taps}>
          <span aria-hidden="true" />
        </button>
      ) : null}
      </div>
      <p className="hy-made">Made with Kumbida</p>
      {secret && (
        <Dialog label={t.secretTitle} closeLabel={t.secretClose} onClose={() => setSecret(false)}>
          <h3 className="hy-h3">{t.secretTitle}</h3>
          <p className="hy-secret">{H.hostMessage}</p>
        </Dialog>
      )}
    </section>
  );
}
