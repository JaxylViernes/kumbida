/**
 * "Magpa-picture ka": the guest's own photo strip. Camera, upload, or a cute avatar; stickers;
 * save, share, or send to the host. Photos stay on the device unless the guest taps "Send to the host".
 * Loaded only when the guest opens it (camera, canvas and sticker code are not in the main bundle).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as RPointerEvent } from 'react';
import { Camera, Download, ImagePlus, RotateCw, Send, Share2, Smile, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { invitation as inv } from '../../invitation/kit';
import { getInvitationMeta } from '../../invitation/config/invitation';
import { deviceKey, isLive, readLocal, rpc, writeLocal } from '../../invitation/lib/backend';
import type { KislapConfig } from './sample';
import { testFlags } from './testHook';
import { FRAMES, allStickers, STRIP_H, STRIP_W, clearStickerCache, compose, stickerBitmap, stickerSize, toBlob, toShot } from './strip';
import type { Placed, Shot } from './strip';

type Stage = 'choose' | 'camera' | 'edit';
type Source = 'camera' | 'upload' | 'avatar';
type Send = 'idle' | 'sending' | 'slow' | 'sent' | 'failed';

const MAX_FILE = 12 * 1024 * 1024; // a phone photo is rarely over 8 MB
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const IN_APP = /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|MicroMessenger/i;

const PB_TL = {
  title: 'Magpa-picture ka!',
  intro: 'Gumawa ng sarili mong photo strip. Opsyonal ito. Hindi kailangan para sa RSVP mo.',
  camera: 'Gamitin ang camera',
  upload: 'Mag-upload ng photos',
  avatar: 'Skip, cute avatar na lang',
  why: 'Hihingi ng permission ang browser para sa camera. Nasa phone mo lang ang mga litrato maliban kung pipindutin mo ang “Send to the host”.',
  privacy: 'Nasa phone mo lang ito. Walang ipinapadala maliban kung pipindutin mo ang “Send to the host”. Makikita lang ito ng host hanggang ma-approve.',
  saved: 'Naka-save na ang strip mo.',
  shareNo: 'Hindi sinusuportahan ng browser na ito ang share, kaya na-download na lang ang strip.',
  shareFail: 'Hindi nag-share. Subukan ang Save.',
  tooBig: 'Masyadong malaki ang strip. Subukang bawasan ang stickers.',
  sendFail: 'Hindi naipadala. Tingnan ang internet at subukan ulit.',
  canvasLabel: 'Ang strip mo para sa {names}. Gamitin ang arrow keys para igalaw ang napiling sticker.',
  frameColour: 'Kulay ng strip',
  smaller: 'Paliitin',
  bigger: 'Palakihin',
  turn: 'Ikutin',
  remove: 'Alisin ang sticker',
  stickersHint: 'Mga sticker · tap para idagdag, hatakin para igalaw',
  replace: 'Palitan ang litrato',
  again: 'Ulit #{n}',
  sent: 'Naipadala na',
  sending: 'Ipinapadala…',
  send: 'Send to the host',
  slow: 'Medyo mabagal ang internet. Sandali lang, ipinapadala pa rin.',
  sentOk: 'Naipadala na sa host! Makikita nila ito at pwede nilang i-approve.',
  retry: 'Subukan ulit',
  restart: '← Magsimula ulit',
  opening: 'Binubuksan…',
  inApp: 'Mukhang nasa Messenger o Facebook ka. Minsan hindi gumagana ang camera dito. Kung ganoon, mag-upload na lang o buksan ang link sa Chrome o Safari.',
  denied: 'Hindi pinayagan ang camera. Okay lang! Puwede kang mag-upload ng photos o mag-skip.',
  none: 'Walang camera na mahanap sa device na ito.',
  busy: 'Ginagamit ng ibang app ang camera. Isara muna ito, o mag-upload na lang.',
  failed: 'Hindi namin mabuksan ang camera dito (baka in-app browser ito). Mag-upload na lang.',
  back: 'Bumalik',
  backArrow: '← Bumalik',
  camPreview: 'Preview ng camera (salamin)',
  camSlow: 'Medyo matagal… Pindutin ang “Allow” kung may lumabas.',
  camWait: 'Hinihintay ang camera…',
  shots: 'Mga kuha',
  shotN: 'Kuha {n}',
  retakeBtn: 'Ulitin',
  notYet: 'Hindi pa',
  smile: 'Smile!',
  shoot: 'Kuha! ({n}/3)',
  make: 'Gawin ang strip',
  useN: 'Gamitin ang {n}',
  wait: 'Sandali…',
  badType: '{f}: hindi ito litrato na kaya naming buksan (JPG, PNG o WebP lang).',
  tooLarge: '{f}: sobrang laki (hanggang 12 MB).',
  cantOpen: '{f}: hindi namin mabuksan ang litratong ito.',
  addSticker: 'Idagdag: {s}',
  selected: 'Napiling sticker',
};
const PB_EN: typeof PB_TL = {
  title: 'Make your photo strip!',
  intro: 'Make your own photo strip. It’s optional and not needed for your RSVP.',
  camera: 'Use the camera',
  upload: 'Upload photos',
  avatar: 'Skip, use a cute avatar',
  why: 'Your browser will ask for camera permission. Your pictures stay on your phone unless you tap “Send to the host”.',
  privacy: 'This stays on your phone. Nothing is sent unless you tap “Send to the host”. Only the host can see it until they approve it.',
  saved: 'Your strip is saved.',
  shareNo: 'This browser can’t share, so the strip was downloaded instead.',
  shareFail: 'Couldn’t share. Try Save.',
  tooBig: 'The strip is too big. Try fewer stickers.',
  sendFail: 'Couldn’t send. Check your connection and try again.',
  canvasLabel: 'Your strip for {names}. Use the arrow keys to move the selected sticker.',
  frameColour: 'Strip colour',
  smaller: 'Smaller',
  bigger: 'Bigger',
  turn: 'Rotate',
  remove: 'Remove sticker',
  stickersHint: 'Stickers · tap to add, drag to move',
  replace: 'Change a photo',
  again: 'Retake #{n}',
  sent: 'Sent',
  sending: 'Sending…',
  send: 'Send to the host',
  slow: 'The connection is slow. Hang on, still sending.',
  sentOk: 'Sent to the host! They can see it and approve it.',
  retry: 'Try again',
  restart: '← Start over',
  opening: 'Opening…',
  inApp: 'It looks like you’re in Messenger or Facebook. The camera sometimes doesn’t work here. If so, upload instead, or open the link in Chrome or Safari.',
  denied: 'Camera permission was denied. That’s okay! You can upload photos or skip.',
  none: 'No camera was found on this device.',
  busy: 'Another app is using the camera. Close it, or upload instead.',
  failed: 'We couldn’t open the camera here (it may be an in-app browser). Please upload instead.',
  back: 'Back',
  backArrow: '← Back',
  camPreview: 'Camera preview (mirror)',
  camSlow: 'Taking a while… tap “Allow” if you see a prompt.',
  camWait: 'Waiting for the camera…',
  shots: 'Shots',
  shotN: 'Shot {n}',
  retakeBtn: 'Retake',
  notYet: 'Not yet',
  smile: 'Smile!',
  shoot: 'Shoot! ({n}/3)',
  make: 'Make the strip',
  useN: 'Use {n}',
  wait: 'One moment…',
  badType: '{f}: this isn’t a picture we can open (JPG, PNG or WebP only).',
  tooLarge: '{f}: too large (up to 12 MB).',
  cantOpen: '{f}: we couldn’t open this picture.',
  addSticker: 'Add: {s}',
  selected: 'Selected sticker',
};
const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
type PB = typeof PB_TL;

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function Photobooth({ K, guestName }: { K: KislapConfig; guestName: string }) {
  const T: PB = K.lang === 'en' ? PB_EN : PB_TL;
  const SK = useMemo(() => allStickers(), []);
  const [stage, setStage] = useState<Stage>('choose');
  const [source, setSource] = useState<Source>('avatar');
  const [shots, setShots] = useState<Shot[]>([null, null, null]);
  const [frame, setFrame] = useState(0);
  const [stickers, setStickers] = useState<Placed[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sendState, setSendState] = useState<Send>(() => (readLocal<boolean>(deviceKey('strip-sent')) ? 'sent' : 'idle'));
  const [sendNote, setSendNote] = useState('');
  const [saved, setSaved] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const retakeIdx = useRef<number | null>(null);
  const uid = useRef(1);

  const names = useMemo(() => (K.occasion === 'wedding' && inv.couple.two.first ? `${inv.couple.one.first} & ${inv.couple.two.first}` : inv.couple.one.first), [K.occasion]);
  const w = inv.wedding;
  const date = `${w.month.slice(0, 3).toUpperCase()} ${w.day} ’${w.year.slice(2)}`;

  // fonts must be ready before the canvas uses them
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all(['40px "Bagel Fat One"', '700 40px Gaegu', '40px DotGothic16', '600 40px "Instrument Sans"'].map((f) => document.fonts.load(f).catch(() => null))).then(() => {
      clearStickerCache();
      if (live) setFontsReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  // ── Photos from files ──
  const readFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    setNotice(null);
    const next = [...shots];
    const skipped: string[] = [];
    try {
      const list = Array.from(files).slice(0, retakeIdx.current !== null ? 1 : 3);
      let slot = retakeIdx.current ?? 0;
      for (const f of list) {
        if (!OK_TYPES.includes(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) {
          skipped.push(fmt(T.badType, { f: f.name }));
          continue;
        }
        if (f.size > MAX_FILE) {
          skipped.push(fmt(T.tooLarge, { f: f.name }));
          continue;
        }
        try {
          next[slot] = await toShot(f);
          slot++;
        } catch {
          skipped.push(fmt(T.cantOpen, { f: f.name }));
        }
      }
    } finally {
      setBusy(false);
      retakeIdx.current = null;
      if (fileRef.current) fileRef.current.value = '';
    }
    if (skipped.length) setNotice(skipped.join(' '));
    if (next.some(Boolean) && next !== shots) {
      setShots(next);
      setSource('upload');
      setStage('edit');
    }
  };
  const pickFiles = (idx: number | null) => {
    retakeIdx.current = idx;
    fileRef.current?.click();
  };

  const goAvatar = () => {
    setSource('avatar');
    setShots([null, null, null]);
    setStage('edit');
  };

  // ── Stickers: add, drag, resize, rotate, delete ──
  const addSticker = (id: string) => {
    const n = stickers.length;
    const p: Placed = { uid: uid.current++, id, x: 0.3 + ((n * 0.17) % 0.45), y: 0.2 + ((n * 0.21) % 0.6), s: SK.find((s) => s.id === id)!.w > 300 ? 0.44 : 0.28, r: ((n % 3) - 1) * 0.12 };
    setStickers((s) => [...s, p]);
    setSelected(p.uid);
  };
  const edit = (fn: (p: Placed) => Placed) => selected !== null && setStickers((s) => s.map((p) => (p.uid === selected ? fn(p) : p)));
  const remove = () => {
    setStickers((s) => s.filter((p) => p.uid !== selected));
    setSelected(null);
  };

  // ── The preview canvas ──
  const preview = useRef<HTMLCanvasElement>(null);
  const PW = 360;
  const stage_ = stage;
  useEffect(() => {
    if (stage_ !== 'edit') return;
    const cv = preview.current;
    if (!cv) return;
    const r = requestAnimationFrame(() => {
      const out = compose({ shots, frame: FRAMES[frame], stickers, guest: guestName, names, date, width: PW, selected });
      cv.width = out.width;
      cv.height = out.height;
      cv.getContext('2d')!.drawImage(out, 0, 0);
    });
    return () => cancelAnimationFrame(r);
  }, [stage_, shots, frame, stickers, selected, guestName, names, date, fontsReady]);

  const drag = useRef<{ uid: number; dx: number; dy: number } | null>(null);
  const toStrip = (e: RPointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height };
  };
  const hit = (x: number, y: number) => {
    for (let i = stickers.length - 1; i >= 0; i--) {
      const p = stickers[i];
      const { w: sw, h: sh } = stickerSize(p);
      // undo the sticker's rotation, then test its box
      const dx = (x - p.x) * STRIP_W;
      const dy = (y - p.y) * STRIP_H;
      const rx = dx * Math.cos(-p.r) - dy * Math.sin(-p.r);
      const ry = dx * Math.sin(-p.r) + dy * Math.cos(-p.r);
      if (Math.abs(rx) <= sw / 2 + 12 && Math.abs(ry) <= sh / 2 + 12) return p;
    }
    return null;
  };
  const onDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toStrip(e);
    const p = hit(x, y);
    setSelected(p ? p.uid : null);
    if (p) {
      drag.current = { uid: p.uid, dx: p.x - x, dy: p.y - y };
      e.currentTarget.setPointerCapture(e.pointerId);
      // bring it to the front
      setStickers((s) => [...s.filter((q) => q.uid !== p.uid), p]);
    }
  };
  const onMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const { x, y } = toStrip(e);
    setStickers((s) => s.map((p) => (p.uid === d.uid ? { ...p, x: Math.min(1, Math.max(0, x + d.dx)), y: Math.min(1, Math.max(0, y + d.dy)) } : p)));
  };
  const onUp = () => {
    drag.current = null;
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = 0.015;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (e.key in moves && selected !== null) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      edit((p) => ({ ...p, x: Math.min(1, Math.max(0, p.x + dx)), y: Math.min(1, Math.max(0, p.y + dy)) }));
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected !== null) {
      e.preventDefault();
      remove();
    }
  };

  // ── Save, share, send ──
  const full = useCallback(() => compose({ shots, frame: FRAMES[frame], stickers, guest: guestName, names, date }), [shots, frame, stickers, guestName, names, date]);
  const fileName = `kislap-${names.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
  const download = (b: Blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const save = async () => {
    try {
      download(await toBlob(full(), 'image/png'));
      setSaved(T.saved);
    } catch (e) {
      setSaved(errText(e));
    }
  };
  const share = async () => {
    try {
      const blob = await toBlob(full(), 'image/png');
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: names, text: `${names} · ${date}` });
        setSaved('');
      } else {
        download(blob);
        setSaved(T.shareNo);
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setSaved(T.shareFail);
    }
  };
  const sendToHost = async () => {
    setSendState('sending');
    setSendNote('');
    const slow = window.setTimeout(() => setSendState((s) => (s === 'sending' ? 'slow' : s)), 5000);
    try {
      // a smaller JPEG for the host (about 100–200 KB); re-drawing the picture also drops any hidden camera data
      const small = compose({ shots, frame: FRAMES[frame], stickers, guest: guestName, names, date, width: 540 });
      const blob = await toBlob(small, 'image/jpeg', 0.82);
      const data = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.onerror = () => rej(new Error('Could not read the picture.'));
        r.readAsDataURL(blob);
      });
      if (data.length > 650000) throw new Error(T.tooBig);
      if (isLive()) {
        const m = getInvitationMeta()!;
        await Promise.race([
          rpc('submit_rsvp_strip', { p_slug: m.slug, p_guest_token: m.guestToken, p_name: guestName, p_image: data }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 30000)),
        ]);
      } else {
        const mode = import.meta.env.DEV ? testFlags().sendMode : undefined;
        if (mode === 'slow') await new Promise((r) => setTimeout(r, 7000));
        if (mode === 'fail') throw new Error('Failed to fetch');
        await new Promise((r) => setTimeout(r, 1200)); // demo: nothing is stored anywhere
      }
      writeLocal(deviceKey('strip-sent'), true);
      setSendState('sent');
    } catch (e) {
      const m = errText(e);
      setSendNote(m === 'timeout' || /fetch|network|Failed/i.test(m) ? 'Hindi naipadala. Tingnan ang internet at subukan ulit.' : m);
      setSendState('failed');
    } finally {
      clearTimeout(slow);
    }
  };

  // ── Views ──
  if (stage === 'camera') {
    return (
      <CameraStage
        T={T}
        shots={shots}
        onDone={(s) => {
          setShots(s);
          setSource('camera');
          setStage('edit');
        }}
        onBack={(msg) => {
          if (msg) setNotice(msg);
          setStage('choose');
        }}
        onUpload={() => pickFiles(null)}
        retake={retakeIdx.current}
      />
    );
  }

  if (stage === 'edit') {
    return (
      <div className="kl-pb">
        <h3 className="kl-pb-h">{T.title}</h3>
        <div className="kl-pb-canvas">
          <canvas
            ref={preview}
            width={PW}
            height={Math.round((PW * STRIP_H) / STRIP_W)}
            tabIndex={0}
            role="img"
            aria-label={fmt(T.canvasLabel, { names })}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
          />
        </div>

        <div className="kl-pb-row" role="group" aria-label={T.frameColour}>
          {FRAMES.map((f, i) => (
            <button key={f.id} type="button" className="kl-swatch" style={{ background: f.bg }} aria-label={f.label} aria-pressed={frame === i} onClick={() => setFrame(i)} />
          ))}
        </div>

        {selected !== null && (
          <div className="kl-pb-tools" role="group" aria-label={T.selected}>
            <button type="button" onClick={() => edit((p) => ({ ...p, s: Math.max(0.12, p.s * 0.88) }))} aria-label={T.smaller}>
              <ZoomOut size={20} />
            </button>
            <button type="button" onClick={() => edit((p) => ({ ...p, s: Math.min(0.9, p.s * 1.14) }))} aria-label={T.bigger}>
              <ZoomIn size={20} />
            </button>
            <button type="button" onClick={() => edit((p) => ({ ...p, r: p.r + 0.2 }))} aria-label={T.turn}>
              <RotateCw size={20} />
            </button>
            <button type="button" onClick={remove} aria-label={T.remove}>
              <Trash2 size={20} />
            </button>
          </div>
        )}

        <p className="kl-pb-label">{T.stickersHint}</p>
        <div className="kl-pb-stickers" role="list">
          {SK.map((s) => (
            <button key={s.id} type="button" role="listitem" aria-label={fmt(T.addSticker, { s: s.label })} onClick={() => addSticker(s.id)}>
              <StickerThumb id={s.id} ready={fontsReady} />
            </button>
          ))}
        </div>

        {source !== 'avatar' && (
          <>
            <p className="kl-pb-label">{T.replace}</p>
            <div className="kl-pb-row">
              {shots.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  className="kl-retake"
                  onClick={() => {
                    if (source === 'camera') {
                      retakeIdx.current = i;
                      setStage('camera');
                    } else pickFiles(i);
                  }}
                >
                  {s ? <img alt="" src={s.toDataURL('image/jpeg', 0.4)} /> : <Smile size={22} />}
                  <span>{fmt(T.again, { n: i + 1 })}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="kl-pb-actions">
          <button type="button" onClick={save}>
            <Download size={18} /> Save
          </button>
          <button type="button" onClick={share}>
            <Share2 size={18} /> Share
          </button>
          <button type="button" className="is-host" onClick={sendToHost} disabled={sendState === 'sending' || sendState === 'slow' || sendState === 'sent'}>
            <Send size={18} /> {sendState === 'sent' ? T.sent : sendState === 'sending' || sendState === 'slow' ? T.sending : T.send}
          </button>
        </div>
        <p className="kl-pb-priv">{T.privacy}</p>
        <div aria-live="polite" className="kl-pb-status">
          {saved && <p>{saved}</p>}
          {sendState === 'slow' && <p>{T.slow}</p>}
          {sendState === 'sent' && <p className="is-good">{T.sentOk}</p>}
          {sendState === 'failed' && (
            <p className="is-bad">
              {sendNote}{' '}
              <button type="button" className="kl-link" onClick={sendToHost}>
                {T.retry}
              </button>
            </p>
          )}
        </div>
        <button type="button" className="kl-link" onClick={() => setStage('choose')}>
          {T.restart}
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple className="kl-file" onChange={(e) => readFiles(e.target.files)} tabIndex={-1} aria-hidden="true" />
      </div>
    );
  }

  const inApp = typeof navigator !== 'undefined' && IN_APP.test(navigator.userAgent);
  return (
    <div className="kl-pb">
      <h3 className="kl-pb-h">{T.title}</h3>
      <p className="kl-pb-intro">{T.intro}</p>
      <div className="kl-pb-choices">
        <button type="button" onClick={() => setStage('camera')} disabled={busy}>
          <Camera size={26} />
          <b>{T.camera}</b>
        </button>
        <button type="button" onClick={() => pickFiles(null)} disabled={busy}>
          <ImagePlus size={26} />
          <b>{busy ? 'Binubuksan…' : T.upload}</b>
        </button>
        <button type="button" onClick={goAvatar} disabled={busy}>
          <Smile size={26} />
          <b>{T.avatar}</b>
        </button>
      </div>
      <p className="kl-pb-why">{T.why}</p>
      {inApp && <p className="kl-pb-warn">{T.inApp}</p>}
      <div aria-live="polite">{notice && <p className="kl-pb-warn">{notice}</p>}</div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple className="kl-file" onChange={(e) => readFiles(e.target.files)} tabIndex={-1} aria-hidden="true" />
    </div>
  );
}

function StickerThumb({ id, ready }: { id: string; ready: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const b = stickerBitmap(id);
    cv.width = 112;
    cv.height = Math.round((112 * b.height) / b.width);
    const c = cv.getContext('2d')!;
    c.clearRect(0, 0, cv.width, cv.height);
    c.drawImage(b, 0, 0, cv.width, cv.height);
  }, [id, ready]);
  return <canvas ref={ref} aria-hidden="true" />;
}

// ── The camera ──────────────────────────────────────────────────────────────

function CameraStage({ T, shots, onDone, onBack, onUpload, retake }: { T: PB; shots: Shot[]; onDone: (s: Shot[]) => void; onBack: (msg?: string) => void; onUpload: () => void; retake: number | null }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [state, setState] = useState<'asking' | 'live' | 'slow' | 'denied' | 'none' | 'busy' | 'failed'>('asking');
  const [taken, setTaken] = useState<Shot[]>(retake === null ? [null, null, null] : shots);
  const [count, setCount] = useState(0);
  const [flash, setFlash] = useState(false);
  const target = useRef<number | null>(retake);
  const timers = useRef<number[]>([]);

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => {
    let dead = false;
    if (!navigator.mediaDevices?.getUserMedia || (typeof isSecureContext !== 'undefined' && !isSecureContext)) {
      setState('none');
      return;
    }
    const slow = window.setTimeout(() => setState((s) => (s === 'asking' ? 'slow' : s)), 9000);
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      .then((s) => {
        if (dead) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        const v = video.current;
        if (v) {
          v.srcObject = s;
          v.play().catch(() => undefined);
        }
        setState('live');
      })
      .catch((e: DOMException) => {
        if (dead) return;
        const n = e?.name;
        setState(n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' || n === 'TypeError' ? 'none' : n === 'NotReadableError' || n === 'AbortError' ? 'busy' : 'failed');
      })
      .finally(() => clearTimeout(slow));
    return () => {
      dead = true;
      clearTimeout(slow);
      timers.current.forEach(clearTimeout);
      stop();
    };
  }, []);

  const nextSlot = () => (target.current !== null ? target.current : taken.findIndex((s) => !s));
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const shoot = () => {
    const slot = nextSlot();
    if (slot < 0 || count > 0) return;
    const after = () => {
      const v = video.current;
      if (!v || !v.videoWidth) return setCount(0);
      toShot(v, true).then((cv) => {
        setTaken((t) => t.map((s, i) => (i === slot ? cv : s)));
        target.current = null;
        setCount(0);
        if (!reduced) {
          setFlash(true);
          timers.current.push(window.setTimeout(() => setFlash(false), 380));
        }
      });
    };
    setCount(3);
    timers.current.push(window.setTimeout(() => setCount(2), 900), window.setTimeout(() => setCount(1), 1800), window.setTimeout(after, 2700));
  };

  const trouble = state === 'denied' || state === 'none' || state === 'busy' || state === 'failed';
  const msg =
    state === 'denied'
      ? 'Hindi pinayagan ang camera. Okay lang! Puwede kang mag-upload ng photos o mag-skip.'
      : state === 'none'
        ? 'Walang camera na mahanap sa device na ito.'
        : state === 'busy'
          ? 'Ginagamit ng ibang app ang camera. Isara muna ito, o mag-upload na lang.'
          : state === 'failed'
            ? 'Hindi namin mabuksan ang camera dito (baka in-app browser ito). Mag-upload na lang.'
            : '';
  const filled = taken.filter(Boolean).length;
  const slot = nextSlot();

  return (
    <div className="kl-pb">
      <h3 className="kl-pb-h">{T.title}</h3>
      {trouble ? (
        <div className="kl-pb-trouble" role="alert">
          <p>{msg}</p>
          <div className="kl-pb-choices">
            <button type="button" onClick={onUpload}>
              <ImagePlus size={26} />
              <b>{T.upload}</b>
            </button>
            <button type="button" onClick={() => onBack()}>
              <Smile size={26} />
              <b>{T.back}</b>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="kl-cam-view">
            <video ref={video} playsInline muted autoPlay aria-label={T.camPreview} />
            {state !== 'live' && <p className="kl-cam-wait">{state === 'slow' ? T.camSlow : T.camWait}</p>}
            {count > 0 && (
              <span className="kl-cam-count" aria-hidden="true">
                {count}
              </span>
            )}
            {flash && <span className="kl-cam-flash" aria-hidden="true" />}
          </div>
          <p className="sr-only" aria-live="assertive">
            {count > 0 ? count : ''}
          </p>
          <div className="kl-pb-row" role="group" aria-label={T.shots}>
            {taken.map((s, i) => (
              <button
                key={i}
                type="button"
                className={`kl-retake${slot === i ? ' is-next' : ''}`}
                disabled={!s || count > 0}
                onClick={() => {
                  target.current = i;
                  setTaken((t) => t.map((x, j) => (j === i ? null : x)));
                }}
              >
                {s ? <img alt={fmt(T.shotN, { n: i + 1 })} src={s.toDataURL('image/jpeg', 0.4)} /> : <span className="kl-retake-no">{i + 1}</span>}
                <span>{s ? T.retakeBtn : T.notYet}</span>
              </button>
            ))}
          </div>
          <div className="kl-pb-actions is-two">
            {slot >= 0 ? (
              <button type="button" className="is-host" onClick={shoot} disabled={state !== 'live' || count > 0}>
                <Camera size={18} /> {count > 0 ? T.smile : fmt(T.shoot, { n: slot + 1 })}
              </button>
            ) : (
              <button type="button" className="is-host" onClick={() => onDone(taken)}>
                {T.make}
              </button>
            )}
            {filled > 0 && slot >= 0 && (
              <button type="button" onClick={() => onDone(taken)}>
                {fmt(T.useN, { n: filled })}
              </button>
            )}
          </div>
          <button type="button" className="kl-link" onClick={() => onBack()}>
            {T.backArrow}
          </button>
        </>
      )}
    </div>
  );
}
