/**
 * The guest's photo strip: stickers, frames and the canvas that turns it into a 1080 × 1920 PNG.
 * Everything is drawn here, so there are no sticker image files to load, and nothing leaves the
 * device until the guest chooses to send it.
 */

export const STRIP_W = 1080;
export const STRIP_H = 1920;
const PHOTO = { x: 64, w: 952, h: 480, gap: 24, y: 128 };

export type Shot = HTMLCanvasElement | null;

export interface Frame {
  id: string;
  label: string;
  bg: string;
  fg: string;
  accent: string;
}
export const FRAMES: Frame[] = [
  { id: 'cherry', label: 'Cherry', bg: '#c81e3a', fg: '#fffdf8', accent: '#ffe9a3' },
  { id: 'butter', label: 'Butter', bg: '#ffe9a3', fg: '#1b1719', accent: '#c81e3a' },
  { id: 'sky', label: 'Baby blue', bg: '#a9d3f5', fg: '#1b1719', accent: '#c81e3a' },
  { id: 'ink', label: 'Ink', bg: '#1b1719', fg: '#fffdf8', accent: '#ffe9a3' },
];

// ── Stickers ────────────────────────────────────────────────────────────────

export interface StickerDef {
  id: string;
  label: string;
  w: number;
  h: number;
  draw: (c: CanvasRenderingContext2D) => void;
}

const path = (c: CanvasRenderingContext2D, d: string, fill?: string, stroke?: string, lw = 5) => {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke(p);
  }
};
const INK = '#1b1719';
const circle = (c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke?: string, lw = 5) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
};
/** a pill with a line of marker text on it */
const pill = (text: string, bg: string, fg: string): StickerDef['draw'] => (c) => {
  c.fillStyle = bg;
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.beginPath();
  c.roundRect(6, 6, 348, 98, 49);
  c.fill();
  c.stroke();
  c.fillStyle = fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let size = 54;
  const font = (s: number) => `700 ${s}px Gaegu, "Segoe Print", cursive`;
  c.font = font(size);
  while (c.measureText(text).width > 310 && size > 24) c.font = font((size -= 2));
  c.fillText(text, 180, 58);
};

export const STICKERS: StickerDef[] = [
  {
    id: 'sampaguita',
    label: 'Sampaguita',
    w: 200,
    h: 200,
    draw: (c) => {
      path(c, 'M100 112 C70 140 40 150 22 138 C34 112 66 100 100 112Z', '#4f9a52', INK);
      path(c, 'M100 112 C130 140 160 150 178 138 C166 112 134 100 100 112Z', '#4f9a52', INK);
      for (let i = 0; i < 6; i++) {
        c.save();
        c.translate(100, 82);
        c.rotate((i * Math.PI) / 3);
        path(c, 'M0 0 C-22 -22 -18 -56 0 -64 C18 -56 22 -22 0 0Z', '#fffdf8', INK, 4);
        c.restore();
      }
      circle(c, 100, 82, 13, '#ffe9a3', INK, 4);
    },
  },
  {
    id: 'jeepney',
    label: 'Jeepney',
    w: 240,
    h: 170,
    draw: (c) => {
      path(c, 'M14 128 L14 70 Q14 54 30 54 L30 40 L206 40 Q226 40 226 62 L226 128Z', '#c81e3a', INK);
      path(c, 'M14 96 L226 96 L226 112 L14 112Z', '#ffe9a3');
      for (let i = 0; i < 4; i++) path(c, `M${50 + i * 42} 52 h30 v30 h-30z`, '#a9d3f5', INK, 4);
      path(c, 'M30 40 L206 40', undefined, INK);
      path(c, 'M60 28 h120 v12 h-120z', '#ffe9a3', INK, 4);
      circle(c, 66, 134, 20, INK);
      circle(c, 66, 134, 8, '#d8d2c4');
      circle(c, 176, 134, 20, INK);
      circle(c, 176, 134, 8, '#d8d2c4');
      path(c, 'M14 128 L226 128', undefined, INK);
    },
  },
  {
    id: 'parol',
    label: 'Parol',
    w: 200,
    h: 230,
    draw: (c) => {
      const star = (r: number, rot: number, fill: string) => {
        c.save();
        c.translate(100, 96);
        c.rotate(rot);
        c.beginPath();
        for (let i = 0; i < 16; i++) {
          const rr = i % 2 ? r * 0.42 : r;
          const a = (i * Math.PI) / 8;
          c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.lineJoin = 'round';
        c.stroke();
        c.restore();
      };
      star(88, 0, '#c81e3a');
      star(60, Math.PI / 16, '#ffe9a3');
      circle(c, 100, 96, 16, '#fffdf8', INK, 4);
      for (let i = 0; i < 3; i++) path(c, `M${76 + i * 24} 182 L${70 + i * 30} 224`, undefined, '#ffe9a3', 7);
      for (let i = 0; i < 3; i++) path(c, `M${76 + i * 24} 182 L${70 + i * 30} 224`, undefined, INK, 2);
    },
  },
  {
    id: 'lumpia',
    label: 'Lumpia',
    w: 220,
    h: 150,
    draw: (c) => {
      path(c, 'M26 100 L150 28 Q176 18 190 42 Q200 64 176 78 L52 128 Q22 140 14 116 Q12 106 26 100Z', '#e2a24a', INK);
      path(c, 'M176 78 Q196 60 190 42', undefined, INK, 4);
      circle(c, 182, 60, 18, '#8a4b1c', INK, 4);
      path(c, 'M60 92 L88 76 M84 108 L116 90 M112 70 L140 54 M104 98 L134 82', undefined, '#b8742a', 5);
    },
  },
  {
    id: 'disco',
    label: 'Disco ball',
    w: 200,
    h: 220,
    draw: (c) => {
      path(c, 'M100 6 L100 40', undefined, INK, 5);
      circle(c, 100, 124, 80, '#c8ccd6', INK);
      c.save();
      c.beginPath();
      c.arc(100, 124, 78, 0, Math.PI * 2);
      c.clip();
      c.strokeStyle = 'rgb(27 23 25 / 0.45)';
      c.lineWidth = 3;
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.moveTo(100 + i * 24, 44);
        c.lineTo(100 + i * 24, 204);
        c.stroke();
        c.beginPath();
        c.moveTo(20, 124 + i * 24);
        c.lineTo(180, 124 + i * 24);
        c.stroke();
      }
      path(c, 'M62 96 h22 v22 h-22z', '#fffdf8');
      path(c, 'M118 134 h22 v22 h-22z', '#a9d3f5');
      path(c, 'M92 160 h22 v22 h-22z', '#ffe9a3');
      c.restore();
    },
  },
  {
    id: 'sparkle',
    label: 'Kislap',
    w: 200,
    h: 200,
    draw: (c) => {
      path(c, 'M100 8 Q108 92 192 100 Q108 108 100 192 Q92 108 8 100 Q92 92 100 8Z', '#ffe9a3', INK);
      path(c, 'M160 24 Q162 44 182 46 Q162 48 160 68 Q158 48 138 46 Q158 44 160 24Z', '#fffdf8', INK, 3);
    },
  },
  {
    id: 'heart',
    label: 'Puso',
    w: 200,
    h: 190,
    draw: (c) => {
      path(c, 'M100 176 C20 120 6 70 34 42 C58 20 90 34 100 62 C110 34 142 20 166 42 C194 70 180 120 100 176Z', '#c81e3a', INK);
      path(c, 'M40 66 Q44 50 62 48', undefined, '#fffdf8', 7);
    },
  },
  {
    id: 'flash',
    label: 'Flash',
    w: 180,
    h: 220,
    draw: (c) => {
      path(c, 'M110 8 L28 124 L84 124 L62 212 L158 84 L98 84Z', '#ffe9a3', INK);
    },
  },
  { id: 't-ganda', label: '“Ang ganda mo beh”', w: 360, h: 110, draw: pill('Ang ganda mo beh', '#ffc9d6', INK) },
  { id: 't-plus1', label: '“+1 lang po”', w: 360, h: 110, draw: pill('+1 lang po', '#ffe9a3', INK) },
  { id: 't-late', label: '“Late pero present”', w: 360, h: 110, draw: pill('Late pero present', '#a9d3f5', INK) },
  { id: 't-smile', label: '“Smile lang!”', w: 360, h: 110, draw: pill('Smile lang!', '#c81e3a', '#fffdf8') },
];

/** the secret sticker, unlocked by tapping the coin slot five times */
export const COIN: StickerDef = {
  id: 'coin',
  label: 'Barya',
  w: 200,
  h: 200,
  draw: (c) => {
    circle(c, 100, 100, 86, '#f2b632', INK, 6);
    circle(c, 100, 100, 64, '#ffd45f', INK, 4);
    c.fillStyle = INK;
    c.font = '400 84px "Bagel Fat One", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('₱', 100, 106);
    path(c, 'M52 60 Q70 40 98 38', undefined, '#fffdf8', 6);
  },
};
export const coinUnlocked = () => {
  try {
    return localStorage.getItem('kislap:coin') === '1';
  } catch {
    return false;
  }
};
export const allStickers = () => (coinUnlocked() ? [...STICKERS, COIN] : STICKERS);
const findSticker = (id: string) => (id === 'coin' ? COIN : STICKERS.find((s) => s.id === id)!);

const bitmaps = new Map<string, HTMLCanvasElement>();
/** a sticker drawn once at 2× and reused for both the preview and the export */
export function stickerBitmap(id: string): HTMLCanvasElement {
  let b = bitmaps.get(id);
  if (b) return b;
  const d = findSticker(id);
  b = document.createElement('canvas');
  b.width = d.w * 2;
  b.height = d.h * 2;
  const c = b.getContext('2d')!;
  c.scale(2, 2);
  d.draw(c);
  bitmaps.set(id, b);
  return b;
}
export const clearStickerCache = () => bitmaps.clear(); // after fonts load, so the text stickers redraw in Gaegu

/** A sticker placed on the strip. x, y are its centre as a fraction of the strip; `s` is its width in strip widths. */
export interface Placed {
  uid: number;
  id: string;
  x: number;
  y: number;
  s: number;
  r: number;
}
export const stickerSize = (p: Placed) => {
  const d = findSticker(p.id);
  const w = p.s * STRIP_W;
  return { w, h: (w * d.h) / d.w };
};

// ── Photos ──────────────────────────────────────────────────────────────────

const MAX_SIDE = 1280;

/** Shrinks any picture to a sensible size (and reads it the right way up). */
export async function toShot(src: Blob | HTMLVideoElement, mirror = false): Promise<HTMLCanvasElement> {
  let w: number, h: number;
  let img: CanvasImageSource;
  if (src instanceof Blob) {
    const bmp = await createImageBitmap(src, { imageOrientation: 'from-image' });
    img = bmp;
    w = bmp.width;
    h = bmp.height;
  } else {
    img = src;
    w = src.videoWidth;
    h = src.videoHeight;
  }
  const k = Math.min(1, MAX_SIDE / Math.max(w, h));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * k));
  cv.height = Math.max(1, Math.round(h * k));
  const c = cv.getContext('2d')!;
  if (mirror) {
    c.translate(cv.width, 0);
    c.scale(-1, 1);
  }
  c.drawImage(img, 0, 0, cv.width, cv.height);
  if ('close' in img) (img as ImageBitmap).close();
  return cv;
}

const drawCover = (c: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, w: number, h: number) => {
  const k = Math.max(w / img.width, h / img.height);
  const sw = w / k;
  const sh = h / k;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
};

/** A cheerful stand-in for a guest who would rather not use a photo. */
function drawAvatar(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, i: number) {
  const tones = ['#ffb3c1', '#a9d3f5', '#ffe9a3'];
  c.fillStyle = tones[i % 3];
  c.fillRect(x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = h * 0.34;
  circle(c, cx, cy, r, '#fffdf8', INK, 7);
  circle(c, cx - r * 0.36, cy - r * 0.12, r * 0.09, INK);
  circle(c, cx + r * 0.36, cy - r * 0.12, r * 0.09, INK);
  c.beginPath();
  c.arc(cx, cy + r * 0.1, r * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
  c.strokeStyle = INK;
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.stroke();
  circle(c, cx - r * 0.62, cy + r * 0.2, r * 0.13, 'rgb(255 120 150 / 0.55)');
  circle(c, cx + r * 0.62, cy + r * 0.2, r * 0.13, 'rgb(255 120 150 / 0.55)');
  // little sparkles
  for (const [dx, dy] of [[-1.25, -0.8], [1.2, -0.6], [1.05, 0.95]] as const) {
    path(c, `M${cx + dx * r} ${cy + dy * r - 22} Q${cx + dx * r + 4} ${cy + dy * r - 4} ${cx + dx * r + 22} ${cy + dy * r} Q${cx + dx * r + 4} ${cy + dy * r + 4} ${cx + dx * r} ${cy + dy * r + 22} Q${cx + dx * r - 4} ${cy + dy * r + 4} ${cx + dx * r - 22} ${cy + dy * r} Q${cx + dx * r - 4} ${cy + dy * r - 4} ${cx + dx * r} ${cy + dy * r - 22}Z`, '#fffdf8', INK, 3);
  }
}

// ── The strip ───────────────────────────────────────────────────────────────

export interface ComposeInput {
  shots: Shot[];
  frame: Frame;
  stickers: Placed[];
  guest: string;
  names: string;
  date: string;
  /** output width in pixels (1080 for the real thing, smaller for the live preview) */
  width?: number;
  /** leave out the stickers' selection ring etc. */
  selected?: number | null;
}

const fitText = (c: CanvasRenderingContext2D, text: string, maxW: number, size: number, family: string, weight = 400) => {
  let s = size;
  c.font = `${weight} ${s}px ${family}`;
  while (c.measureText(text).width > maxW && s > 18) c.font = `${weight} ${(s -= 2)}px ${family}`;
};

export function compose(input: ComposeInput): HTMLCanvasElement {
  const width = input.width ?? STRIP_W;
  const k = width / STRIP_W;
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = Math.round(STRIP_H * k);
  const c = cv.getContext('2d')!;
  c.scale(k, k);
  const f = input.frame;

  c.fillStyle = f.bg;
  c.fillRect(0, 0, STRIP_W, STRIP_H);
  // film-edge dots
  c.fillStyle = f.fg;
  c.globalAlpha = 0.18;
  for (let y = 24; y < STRIP_H; y += 64) {
    circle(c, 28, y, 8, f.fg);
    circle(c, STRIP_W - 28, y, 8, f.fg);
  }
  c.globalAlpha = 1;

  // who it is for
  c.fillStyle = f.fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  fitText(c, input.guest, 880, 66, '"Bagel Fat One", "Instrument Sans", sans-serif');
  c.fillText(input.guest, STRIP_W / 2, 72);

  // three photos, each with a paper border
  for (let i = 0; i < 3; i++) {
    const y = PHOTO.y + i * (PHOTO.h + PHOTO.gap);
    c.fillStyle = '#fffdf8';
    c.beginPath();
    c.roundRect(PHOTO.x - 10, y - 10, PHOTO.w + 20, PHOTO.h + 20, 14);
    c.fill();
    c.save();
    c.beginPath();
    c.roundRect(PHOTO.x, y, PHOTO.w, PHOTO.h, 6);
    c.clip();
    const shot = input.shots[i];
    if (shot) drawCover(c, shot, PHOTO.x, y, PHOTO.w, PHOTO.h);
    else drawAvatar(c, PHOTO.x, y, PHOTO.w, PHOTO.h, i);
    c.restore();
  }

  // the footer: names, a date stamp and a small credit
  const fy = PHOTO.y + 3 * PHOTO.h + 2 * PHOTO.gap + 50;
  c.fillStyle = f.fg;
  fitText(c, input.names, 860, 58, '"Bagel Fat One", "Instrument Sans", sans-serif');
  c.fillText(input.names, STRIP_W / 2, fy + 10);
  c.font = '400 40px DotGothic16, "Courier New", monospace';
  const dw = c.measureText(input.date).width + 56;
  c.fillStyle = '#fffdf8';
  c.beginPath();
  c.roundRect((STRIP_W - dw) / 2, fy + 52, dw, 62, 10);
  c.fill();
  c.fillStyle = '#9c4400';
  c.fillText(input.date, STRIP_W / 2, fy + 85);
  c.fillStyle = f.fg;
  c.globalAlpha = 0.75;
  c.font = '600 26px "Instrument Sans", sans-serif';
  c.fillText('Made with Kumbida', STRIP_W / 2, STRIP_H - 34);
  c.globalAlpha = 1;

  // stickers on top
  input.stickers.forEach((p) => {
    const { w, h } = stickerSize(p);
    c.save();
    c.translate(p.x * STRIP_W, p.y * STRIP_H);
    c.rotate(p.r);
    c.drawImage(stickerBitmap(p.id), -w / 2, -h / 2, w, h);
    if (input.selected === p.uid) {
      c.setLineDash([14, 10]);
      c.strokeStyle = '#fffdf8';
      c.lineWidth = 6;
      c.strokeRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16);
      c.strokeStyle = INK;
      c.lineDashOffset = 12;
      c.strokeRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16);
    }
    c.restore();
  });
  return cv;
}

export const toBlob = (cv: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('Could not make the picture.'))), type, q));
