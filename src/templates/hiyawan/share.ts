/**
 * The share card: a 1080 x 1920 picture made on the device. The guest's ticket on the arena floor, with
 * their first name, the tour, the date and a small "Made with Kumbida". Nothing is uploaded.
 */
import { artUrl } from './assets';
import { H, dateParts, guest, inv, up, wrap } from './config';
import { TOPPERS, topperCanvas, type Topper } from './ui';

const load = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });

export async function makeCard(opts: { name: string; color: string; topper: Topper; seats: number }): Promise<Blob | null> {
  await Promise.all(['1em Anton', '1em "Martian Mono"', '1em "Familjen Grotesk"'].map((f) => document.fonts?.load(f).catch(() => null)));
  const W = 1080;
  const Hh = 1920;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = Hh;
  const g = cv.getContext('2d')!;
  const [arena, main, stub, front] = await Promise.all([load(artUrl('arena-dark', true)), load(artUrl('ticket-main', true)), load(artUrl('ticket-stub', true)), load(artUrl('crowd-front', true))]);

  g.fillStyle = '#05060a';
  g.fillRect(0, 0, W, Hh);
  if (arena) {
    const k = Math.max(W / arena.width, Hh / arena.height);
    g.globalAlpha = 0.9;
    g.drawImage(arena, (W - arena.width * k) / 2, 0, arena.width * k, arena.height * k);
    g.globalAlpha = 1;
  }
  // a pool of the guest's colour on the floor
  const pool = g.createRadialGradient(W / 2, 1500, 20, W / 2, 1500, 700);
  pool.addColorStop(0, opts.color + '88');
  pool.addColorStop(1, opts.color + '00');
  g.fillStyle = pool;
  g.fillRect(0, 900, W, 1020);

  // the ticket, upright, tilted a little
  const tw = 560;
  const th = main && stub ? (tw * (main.height + stub.height - 0.06 * main.width)) / main.width : 1380;
  g.save();
  g.translate(W / 2, 960);
  g.rotate(-0.045);
  g.shadowColor = 'rgba(0,0,0,.7)';
  g.shadowBlur = 60;
  g.shadowOffsetY = 30;
  const x0 = -tw / 2;
  const y0 = -th / 2;
  const mh = main ? (tw * main.height) / main.width : th * 0.78;
  if (main) g.drawImage(main, x0, y0, tw, mh);
  else {
    g.fillStyle = '#f1e4cb';
    g.fillRect(x0, y0, tw, mh);
  }
  g.shadowBlur = 0;
  const sy = y0 + mh - tw * 0.03 * 2;
  if (stub) g.drawImage(stub, x0, sy, tw, (tw * stub.height) / stub.width);
  // live text on the ticket
  const ink = '#0b0c10';
  const pad = tw * 0.075;
  const band = mh * 0.135;
  g.fillStyle = ink;
  g.textBaseline = 'alphabetic';
  g.font = `600 22px "Martian Mono", monospace`;
  g.fillText('HIYAWAN LIVE', x0 + pad, y0 + band * 0.78);
  g.textAlign = 'right';
  g.fillText('Nº 000018', x0 + tw - pad, y0 + band * 0.78);
  g.textAlign = 'left';
  g.font = `600 24px "Martian Mono", monospace`;
  g.fillStyle = ink;
  g.fillText(up(H.words.headliner), x0 + pad, y0 + band + 70);
  const first = up(opts.name.split(' ')[0] || inv.couple.one.first);
  let fs = 210;
  g.font = `${fs}px Anton, Impact, sans-serif`;
  while (g.measureText(first).width > tw - pad * 2 && fs > 60) {
    fs -= 6;
    g.font = `${fs}px Anton, Impact, sans-serif`;
  }
  g.fillText(first, x0 + pad, y0 + band + 70 + fs * 0.98);
  const tour = wrap(up(H.tourName), 12, 3);
  const tf = 100;
  g.font = `${tf}px Anton, Impact, sans-serif`;
  let ty = y0 + band + 70 + fs * 0.98 + 120;
  tour.forEach((l) => {
    g.fillText(l, x0 + pad, ty);
    ty += tf * 0.98;
  });
  g.fillRect(x0 + pad, ty + 24, tw - pad * 2, 4);
  const dp = dateParts();
  g.font = `600 30px "Martian Mono", monospace`;
  g.fillText(dp.short, x0 + pad, ty + 80);
  g.fillText(dp.time, x0 + pad + 260, ty + 80);
  g.font = `600 26px "Martian Mono", monospace`;
  g.fillText(up(`${inv.wedding.venueShort}, ${inv.wedding.cityShort}`).slice(0, 34), x0 + pad, ty + 130);
  // the stub
  if (stub) {
    g.font = `${70}px Anton, Impact, sans-serif`;
    g.fillText(`ADMIT ${(H.words.admit[opts.seats] || String(opts.seats)).toUpperCase()}`, x0 + tw * 0.4, sy + 135);
    g.fillStyle = ink;
    for (let i = 0; i < 26; i++) g.fillRect(x0 + pad + i * 8, sy + 60, i % 3 === 0 ? 5 : 2.5, 120);
  }
  // their topper rides on the ticket's corner
  g.restore();
  const tp = topperCanvas(opts.topper, opts.color, 260);
  g.save();
  g.translate(W / 2 + tw / 2 - 30, 960 - th / 2 + 40);
  g.rotate(0.2);
  g.shadowColor = opts.color;
  g.shadowBlur = 50;
  g.drawImage(tp, -130, -130, 260, 260);
  g.restore();

  if (front) {
    const k = Math.max(W / front.width, 1);
    const h2 = front.height * k;
    g.drawImage(front, (W - front.width * k) / 2, Hh - h2, front.width * k, h2);
  }
  g.textAlign = 'center';
  g.fillStyle = '#f4efe3';
  g.font = `400 84px Anton, Impact, sans-serif`;
  g.fillText(up(H.words.shareText), W / 2, 190);
  g.font = `500 30px "Martian Mono", monospace`;
  g.globalAlpha = 0.85;
  g.fillText('MADE WITH KUMBIDA', W / 2, Hh - 52);
  g.globalAlpha = 1;
  void guest;
  void TOPPERS;
  return new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
}
