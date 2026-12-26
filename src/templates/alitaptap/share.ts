/** The guest's share card, drawn on their own device: 1080 x 1920, nothing is uploaded. */
import { artSrc } from './art';
import { A, dateParts, inv, nameLines } from './config';

const W = 1080;
const H = 1920;

const load = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });

function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, col = '230,242,122') {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`);
  g.addColorStop(0.35, `rgba(${col},${a * 0.28})`);
  g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Fit text on one line by shrinking the font until it fits `max` px. */
function fit(c: CanvasRenderingContext2D, text: string, family: string, start: number, max: number, weight = '400') {
  let s = start;
  for (; s > 24; s -= 4) {
    c.font = `${weight} ${s}px ${family}`;
    if (c.measureText(text).width <= max) break;
  }
  return s;
}

export async function makeCard(o: { guest: string; fly: { name: string; line: string }; seed: number }): Promise<Blob | null> {
  try {
    await Promise.all([document.fonts.load('120px Italianno'), document.fonts.load('40px Gloock'), document.fonts.load('40px "Alegreya Sans"'), document.fonts.load('italic 40px Alegreya')]).catch(() => undefined);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#06201e';
    c.fillRect(0, 0, W, H);
    const [back, moon] = await Promise.all([load(artSrc('forest-back')), load(artSrc('moon'))]);
    if (back) {
      const k = Math.max(W / back.width, H / back.height);
      c.drawImage(back, (W - back.width * k) / 2, (H - back.height * k) / 2, back.width * k, back.height * k);
    }
    c.fillStyle = 'rgba(2,10,9,0.38)';
    c.fillRect(0, 0, W, H);
    if (moon) c.drawImage(moon, W / 2 - 230, 120, 460, 460);
    // a scatter of fireflies, the same every time for the same guest
    let s = (o.seed || 7) >>> 0;
    const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) glow(c, rnd() * W, 640 + rnd() * 1180, 10 + rnd() * 34, 0.35 + rnd() * 0.5);
    glow(c, 160 + rnd() * 760, 1500 + rnd() * 100, 120, 0.9);
    c.globalCompositeOperation = 'source-over';

    c.textAlign = 'center';
    c.fillStyle = '#f3ebd3';
    c.shadowColor = 'rgba(230,242,122,0.9)';
    c.shadowBlur = 36;
    const lines = nameLines();
    let y = 760;
    lines.forEach((l) => {
      const sz = fit(c, l, 'Italianno, cursive', 260, W - 140);
      c.font = `400 ${sz}px Italianno, cursive`;
      c.fillText(l, W / 2, y + sz * 0.7);
      y += sz * 0.92;
    });
    c.shadowBlur = 0;
    c.font = '400 54px Gloock, Georgia, serif';
    c.fillText(A.lang === 'en' ? dateParts().en : dateParts().tl, W / 2, y + 90);
    c.font = '500 34px "Alegreya Sans", sans-serif';
    c.fillStyle = 'rgba(243,235,211,0.9)';
    c.fillText([inv.wedding.venueShort, inv.wedding.cityShort].filter(Boolean).join(' · ').toLocaleUpperCase(), W / 2, y + 150);

    // the guest and their firefly
    const gy = 1330;
    c.fillStyle = 'rgba(3,18,16,0.62)';
    const bw = 880;
    c.beginPath();
    c.roundRect(W / 2 - bw / 2, gy - 150, bw, 380, 40);
    c.fill();
    c.strokeStyle = 'rgba(230,242,122,0.6)';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = '#e6f27a';
    c.font = 'italic 400 40px Alegreya, Georgia, serif';
    c.fillText(A.words.youAre, W / 2, gy - 80);
    c.fillStyle = '#f3ebd3';
    const g1 = o.guest.trim().split(/\s+/)[0] || '';
    const gs = fit(c, g1, 'Italianno, cursive', 150, bw - 100);
    c.font = `400 ${gs}px Italianno, cursive`;
    c.fillText(g1, W / 2, gy + 20);
    const fs = fit(c, o.fly.name, 'Gloock, Georgia, serif', 52, bw - 80);
    c.font = `400 ${fs}px Gloock, Georgia, serif`;
    c.fillText(o.fly.name, W / 2, gy + 100);
    c.font = 'italic 400 34px Alegreya, Georgia, serif';
    c.fillStyle = 'rgba(243,235,211,0.92)';
    // the line may be long: wrap to two lines
    const words = o.fly.line.split(' ');
    let l1 = '';
    let l2 = '';
    words.forEach((w) => (c.measureText(`${l1} ${w}`).width < bw - 100 && !l2 ? (l1 = `${l1} ${w}`.trim()) : (l2 = `${l2} ${w}`.trim())));
    c.fillText(l1, W / 2, gy + 160);
    if (l2) c.fillText(l2, W / 2, gy + 204);

    c.fillStyle = 'rgba(243,235,211,0.8)';
    c.font = '500 30px "Alegreya Sans", sans-serif';
    c.fillText('Made with Kumbida', W / 2, H - 80);
    return await new Promise<Blob | null>((r) => cv.toBlob((b) => r(b), 'image/png'));
  } catch {
    return null;
  }
}
