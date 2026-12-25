/**
 * Kislap — the page below the opening (Step B): the digicam countdown, the two
 * thermal tickets and the RSVP booth. Loaded only once the strip has printed.
 */
import { lazy, Suspense, useRef, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';
import { CalendarPlus, Download, MapPin } from 'lucide-react';
import { downloadIcs, googleCalendarUrl, invitation as inv, mapsLink, phase, two, useAmbientMusic, useCountdown, useReveal, useRsvp } from '../../invitation/kit';
import { Closing, Corkboard, Negative, Pile, Rail, Story, Viewfinder, Yearbook } from './More';
import type { Venue } from '../../invitation/config/types';
import type { KislapConfig } from './sample';

const Photobooth = lazy(() => import('./Photobooth'));

const css = (o: Record<string, string | number>) => o as React.CSSProperties;

// ── The digicam countdown ───────────────────────────────────────────────────

function Digicam({ K }: { K: KislapConfig }) {
  const c = useCountdown(inv.wedding.iso, true);
  const w = inv.wedding;
  const day = phase === 'day';
  const nums = [c.days, c.hours, c.minutes, c.seconds];
  return (
    <section className="kl-sec" aria-label="Countdown">
      <div className="kl-cam" data-reveal>
        <div className="kl-cam-top" aria-hidden="true">
          <i className="kl-cam-lens" />
          <i className="kl-cam-flash" />
          <i className="kl-cam-dial" />
        </div>
        <div className="kl-lcd" role="timer" aria-live="off">
          <div className="kl-lcd-bar" aria-hidden="true">
            <span className="kl-rec">
              <i />
              {K.words.rec}
            </span>
            <span className="kl-batt">
              <i />
              <i />
              <i />
            </span>
          </div>
          {day ? (
            <p className="kl-lcd-today">{K.words.today}</p>
          ) : phase === 'after' || c.done ? (
            <p className="kl-lcd-today">{K.words.thanks}</p>
          ) : (
            <div className="kl-digits">
              {nums.map((n, i) => (
                <div key={i}>
                  <b aria-label={`${n} ${K.words.units[i]}`}>{two(n)}</b>
                  <small>{K.words.units[i]}</small>
                </div>
              ))}
            </div>
          )}
          <p className="kl-lcd-stamp">
            {w.month.slice(0, 3).toUpperCase()} {w.day} ’{w.year.slice(2)}
          </p>
        </div>
        <div className="kl-cam-btns">
          <a className="kl-shutter" href={googleCalendarUrl()} target="_blank" rel="noreferrer">
            <span aria-hidden="true">
              <CalendarPlus size={20} />
            </span>
            {K.words.google}
          </a>
          <button type="button" className="kl-shutter" onClick={downloadIcs}>
            <span aria-hidden="true">
              <Download size={20} />
            </span>
            {K.words.apple}
          </button>
        </div>
      </div>
    </section>
  );
}

// ── Thermal tickets ─────────────────────────────────────────────────────────

function Ticket({ v, no, K }: { v: Venue; no: string; K: KislapConfig }) {
  const lines = [v.date, v.time, v.name, ...v.address];
  return (
    <article className="kl-ticket" data-reveal style={css({ '--tilt': no === '01' ? '-1.4deg' : '1.2deg' })}>
      <header>
        <span>{v.label}</span>
        <b>
          {K.words.ticketNo} {no}
        </b>
      </header>
      <div className="kl-ticket-body">
        {lines.map((l, i) => (
          <p key={i} className={i === 2 ? 'is-name' : ''} style={css({ '--k': i })}>
            {l}
          </p>
        ))}
      </div>
      <div className="kl-perf" aria-hidden="true" />
      <a className="kl-ticket-btn" href={mapsLink(v)} target="_blank" rel="noreferrer">
        <MapPin size={16} /> {K.words.directions}
      </a>
    </article>
  );
}

function Tickets({ K }: { K: KislapConfig }) {
  const d = inv.details;
  return (
    <section className="kl-sec" aria-label={K.words.whereTitle}>
      <h2 className="kl-h2">{K.words.whereTitle}</h2>
      <div className="kl-tickets">
        <Ticket v={d.ceremony} no="01" K={K} />
        <Ticket v={d.reception} no="02" K={K} />
      </div>
    </section>
  );
}

// ── The RSVP booth (no camera yet) ──────────────────────────────────────────

/** Tap the coin slot five times: coins rain, and a secret sticker joins the photo strip's set. */
function CoinSlot({ K }: { K: KislapConfig }) {
  const taps = useRef(0);
  const timer = useRef<number>();
  const [rain, setRain] = useState(0);
  const [msg, setMsg] = useState('');
  const tap = () => {
    taps.current += 1;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => (taps.current = 0), 1800);
    if (taps.current >= 5) {
      taps.current = 0;
      try {
        localStorage.setItem('kislap:coin', '1');
      } catch {
        /* private mode */
      }
      setRain((n) => n + 1);
      setMsg(K.words.coinFound);
      window.setTimeout(() => setMsg(''), 4000);
    }
  };
  return (
    <>
      <button type="button" className="kl-coin" onClick={tap} aria-label="Coin slot">
        <i aria-hidden="true" />
      </button>
      {rain > 0 && (
        <div key={rain} className="kl-rain" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 96}%`, animationDelay: `${(i % 6) * 0.12}s`, ['--s' as string]: `${(i % 4) * 8}deg` }} />
          ))}
        </div>
      )}
      <p className="sr-only" role="status">
        {msg}
      </p>
      {msg && <p className="kl-coin-msg">{msg}</p>}
    </>
  );
}

function Booth({ K }: { K: KislapConfig }) {
  const f = useRsvp();
  const [pic, setPic] = useState(false);
  const r = f.reply;
  const w = inv.wedding;
  const seatLabel = (n: number) => `${n} ${n === 1 ? K.words.seatWord : K.words.seatsWord}`;
  return (
    <section className="kl-sec" aria-label={K.words.rsvpTitle} id="rsvp">
      <div className="kl-rsvp" data-reveal>
        <div className="kl-rsvp-head">
          <h2 className="kl-h2 is-light">{K.words.rsvpTitle}</h2>
          <CoinSlot K={K} />
        </div>
        {r ? (
          <div className="kl-stub-wrap">
            {r.attending ? (
              <article className="kl-ticket is-stub" style={css({ '--tilt': '-1deg' })}>
                <header>
                  <span>{K.words.reserved}</span>
                  <b>{seatLabel(Math.max(1, r.guests))}</b>
                </header>
                <div className="kl-ticket-body is-printing">
                  <p style={css({ '--k': 0 })} className="is-name">
                    {r.name}
                  </p>
                  <p style={css({ '--k': 1 })}>{inv.couple.one.first + (inv.couple.two.first ? ` & ${inv.couple.two.first}` : '')}</p>
                  <p style={css({ '--k': 2 })}>
                    {w.weekday}, {w.month} {w.day}, {w.year}
                  </p>
                  <p style={css({ '--k': 3 })}>{inv.wedding.venueShort}</p>
                </div>
                <div className="kl-perf" aria-hidden="true" />
                <p className="kl-stub-foot">{f.fresh ? K.words.saved : K.words.again}</p>
              </article>
            ) : null}
            {r.attending ? (
              <div className="kl-pb-wrap">
                {pic ? (
                  <Suspense fallback={<p className="kl-pb-intro">…</p>}>
                    <Photobooth K={K} guestName={r.name} />
                  </Suspense>
                ) : (
                  <button type="button" className="kl-go is-alt" onClick={() => setPic(true)}>
                    {K.words.pictureCta}
                  </button>
                )}
              </div>
            ) : (
              <p className="kl-declined" role="status">
                {K.words.declined}
              </p>
            )}
          </div>
        ) : K.rsvpClosed ? (
          <p className="kl-declined" role="status">
            {K.words.closed}
          </p>
        ) : (
          <form
            className="kl-form"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              f.submit();
            }}
          >
            <p className="kl-rsvp-intro">{K.words.rsvpIntro}</p>
            <label>
              <span>{K.words.nameLabel}</span>
              <input value={f.name} onChange={(e) => f.setName(e.target.value)} readOnly={f.nameLocked} autoComplete="name" aria-invalid={!!f.errors.name} />
              {f.errors.name && <em role="alert">{f.errors.name}</em>}
            </label>
            <div className="kl-choice" role="radiogroup" aria-label={K.words.comeQ}>
              <button type="button" role="radio" aria-checked={f.attending === true} onClick={() => f.setAttending(true)}>
                {K.words.yes}
              </button>
              <button type="button" role="radio" aria-checked={f.attending === false} onClick={() => f.setAttending(false)}>
                {K.words.no}
              </button>
            </div>
            {f.errors.attending && <em role="alert">{f.errors.attending}</em>}
            {f.attending && f.maxGuests > 1 && (
              <div>
                <span className="kl-label">{K.words.seatsQ.replace('{n}', String(f.maxGuests))}</span>
                <div className="kl-seats">
                  {Array.from({ length: f.maxGuests }, (_, i) => (
                    <button key={i} type="button" aria-pressed={f.guests === i + 1} onClick={() => f.setGuests(i + 1)}>
                      {i + 1}
                    </button>
                  ))}
                </div>
                {f.errors.guests && <em role="alert">{f.errors.guests}</em>}
              </div>
            )}
            <label>
              <span>{K.words.note}</span>
              <textarea rows={2} value={f.message} onChange={(e) => f.setMessage(e.target.value)} />
            </label>
            {f.errors.form && <em role="alert">{f.errors.form} {K.words.retry}.</em>}
            <button type="submit" className="kl-go" disabled={f.status === 'sending'}>
              {f.status === 'sending' ? K.words.printing : K.words.print}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

/** The music lives in a chunky portable CD player. It is off until the guest turns it on. */
function Player({ K }: { K: KislapConfig }) {
  const m = useAmbientMusic();
  return (
    <button type="button" className={`kl-cd${m.playing ? ' is-on' : ''}`} onClick={m.toggle} aria-pressed={m.playing} aria-label={m.playing ? K.words.playerPause : K.words.playerPlay}>
      <span className="kl-cd-disc" aria-hidden="true" />
      <span className="kl-cd-btn" aria-hidden="true">
        {m.playing ? <Music size={16} /> : <VolumeX size={16} />}
      </span>
    </button>
  );
}

export default function Sections({ K }: { K: KislapConfig }) {
  const root = useRef<HTMLElement>(null);
  useReveal(root as React.RefObject<HTMLElement>);
  return (
    <main className="kl-main" ref={root}>
      <Digicam K={K} />
      <Story K={K} />
      <Pile K={K} />
      <Viewfinder K={K} />
      <Tickets K={K} />
      <Negative K={K} />
      <Yearbook K={K} />
      <Rail K={K} />
      <Booth K={K} />
      <Corkboard K={K} />
      <Closing K={K} />
      <footer className="kl-foot">{K.words.madeWith}</footer>
      <Player K={K} />
    </main>
  );
}
