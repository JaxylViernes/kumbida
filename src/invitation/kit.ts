/**
 * Shared behaviour for every invitation layout (forms, calendar, maps, reveal-on-scroll,
 * fonts). Each layout brings its own look; the logic lives here once.
 */
import { useCallback, useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { invitation, type Venue } from './config/invitation';
import { guest } from './lib/guest';
import { getDeviceReply, submitRsvp, validate, type RsvpErrors, type StoredReply } from './lib/rsvp';
import { myEntries, signGuestbook, validateEntry } from './lib/guestbook';

export { invitation, guest };
export { phase } from './lib/phase';
export { useCountdown } from './hooks/useCountdown';
export { useAmbientMusic } from './hooks/useAmbientMusic';
export { googleCalendarUrl, downloadIcs } from './lib/calendar';

export const mapsLink = (v: Venue) =>
  v.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([v.name, ...v.address].join(', '))}`;

/** "Dear Maria, …" for personal links, or null. */
export const greeting = () => (guest.name ? invitation.greeting.line.replace('{name}', guest.name) : null);

/** Loads a layout's Google Fonts once. */
export function useFonts(families: string) {
  useEffect(() => {
    const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    if (document.querySelector(`link[href="${href}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }, [families]);
}

/**
 * Adds `is-in` to every `[data-reveal]` inside `root` when it scrolls into view
 * (CSS does the animating — no per-frame JavaScript).
 */
export function useReveal(root: RefObject<HTMLElement>, deps: unknown[] = []) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { root: null, threshold: 0.18 },
    );
    const watch = (root: ParentNode) => root.querySelectorAll('[data-reveal]:not(.is-in)').forEach((n) => io.observe(n));
    watch(el);
    // content that appears later (e.g. a thank-you card after a form) reveals too
    const mo = new MutationObserver((records) =>
      records.forEach((r) =>
        r.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.matches('[data-reveal]:not(.is-in)')) io.observe(n);
          watch(n);
        }),
      ),
    );
    mo.observe(el, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export type FormStatus = 'idle' | 'sending' | 'error';

/** RSVP form state + submit, shared by every layout. */
export function useRsvp() {
  const maxGuests = Math.max(1, guest.seats);
  const [reply, setReply] = useState<StoredReply | null>(() => getDeviceReply());
  const [name, setName] = useState(guest.name);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<RsvpErrors & { attending?: string; form?: string }>({});
  const [status, setStatus] = useState<FormStatus>('idle');
  const [fresh, setFresh] = useState(false);

  const submit = useCallback(async () => {
    if (attending === null) return setErrors({ attending: 'Please let us know if you can come.' });
    const input = { name, attending, guests, message };
    const errs = validate(input, maxGuests);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus('sending');
    const res = await submitRsvp(input);
    if (res.ok) {
      setReply(res.reply);
      setFresh(true);
      setStatus('idle');
    } else {
      setErrors({ form: res.message });
      setStatus('error');
    }
  }, [name, attending, guests, message, maxGuests]);

  return {
    reply,
    fresh,
    maxGuests,
    name,
    setName,
    attending,
    setAttending,
    guests,
    setGuests,
    message,
    setMessage,
    errors,
    status,
    submit,
    nameLocked: Boolean(guest.name),
  };
}

/** Guestbook form state + submit. */
export function useGuestbook() {
  const [mine, setMine] = useState(() => myEntries());
  const [name, setName] = useState(guest.name);
  const [message, setMessage] = useState('');
  const [shareable, setShareable] = useState(true);
  const [errors, setErrors] = useState<{ name?: string; message?: string; form?: string }>({});
  const [status, setStatus] = useState<FormStatus>('idle');
  const [sent, setSent] = useState(false);

  const submit = useCallback(async () => {
    const errs = validateEntry(name, message);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setStatus('sending');
    const res = await signGuestbook({ name, message, shareable });
    if (res.ok) {
      setMine(myEntries());
      setMessage('');
      setSent(true);
      setStatus('idle');
    } else {
      setErrors({ form: res.message });
      setStatus('error');
    }
  }, [name, message, shareable]);

  const full = mine.length >= invitation.guestbook.maxPerDevice;
  return { mine, name, setName, message, setMessage, shareable, setShareable, errors, status, sent, setSent, submit, full };
}

/** Two-digit padding for countdowns and dates. */
export const two = (n: number) => String(n).padStart(2, '0');

// ── Photos & film ───────────────────────────────────────────────────────────

/** One photo (and maybe a clip) for a gallery. */
export interface Shot {
  src: string;
  title: string;
  caption?: string;
  /** a short clip; `src` is its poster */
  video?: string;
}

/**
 * Every photo and clip the couple added, gathered from their story (film
 * strip, collage, chapters) and intro, without repeats. Layouts lay these out
 * however suits them; `film` is the one clip to feature.
 */
export function gallery(): { photos: Shot[]; film: Shot | null } {
  const s = invitation.story;
  const seen = new Set<string>();
  const photos: Shot[] = [];
  const add = (x: Shot | null) => {
    if (!x || !x.src || seen.has(x.src)) return;
    seen.add(x.src);
    photos.push(x);
  };
  s.film.forEach((f) => f.photo && !f.video && add({ src: f.photo, title: f.title, caption: f.caption }));
  s.collage.forEach((c) => c.photo && add({ src: c.photo, title: c.caption }));
  s.moments.forEach((m) => m.photo && add({ src: m.photo, title: m.title, caption: m.text }));
  const clip = s.film.find((f) => f.video);
  const intro = invitation.intro;
  const film: Shot | null = clip
    ? { src: clip.photo || intro.poster, title: clip.title, caption: clip.caption, video: clip.video }
    : intro.enabled && intro.video
      ? { src: intro.poster, title: intro.replayLabel || 'Our film', caption: intro.lines.join(' '), video: intro.video }
      : null;
  return { photos, film };
}
