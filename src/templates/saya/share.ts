/** The guest's share card and the host's keepsake poster, drawn on the device (1080 x 1920 / 1080 x 1620). */
import { Gown, H, W, bellPath, layout, type Sewn } from './Gown';
import { COLORS, FLOWER_NAMES, drawBloom } from './flowers';
import { S, celebrant, dateParts, fmt, inv } from './config';

void Gown;

function drawGown(c: CanvasRenderingContext2D, flowers: Sewn[], ox: number, oy: number, k: number) {
  c.save();
  c.translate(ox, oy);
  c.scale(k, k);
  const bell = new Path2D(bellPath());
  const g = c.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, '#ffc9d5');
  g.addColorStop(0.5, '#ffe3e8');
  g.addColorStop(1, '#ffc9d5');
  c.fillStyle = g;
  c.fill(bell);
  c.fillStyle = '#b9152f';
  c.fillRect(W / 2 - 32, 144, 64, 9);
  c.save();
  c.clip(bell);
  const pos = layout(flowers.length);
  pos.forEach((p, i) => {
    c.save();
    c.translate(p.x, p.y);
    c.rotate((p.r * Math.PI) / 180);
    drawBloom(c, flowers[i].f, COLORS[flowers[i].c % 6].hex, 0, 0, p.s);
    c.restore();
  });
  c.restore();
  c.strokeStyle = 'rgba(185,21,47,0.4)';
  c.lineWidth = 1.5;
  c.stroke(bell);
  c.restore();
}

const wrap = (c: CanvasRenderingContext2D, text: string, max: number) => {
  const lines: string[] = [];
  let cur = '';
  text.split(' ').forEach((w) => (c.measureText(`${cur} ${w}`.trim()).width > max && cur ? (lines.push(cur), (cur = w)) : (cur = `${cur} ${w}`.trim())));
  if (cur) lines.push(cur);
  return lines;
};

export async function makeCard(o: { kind: 'card' | 'poster'; flowers: Sewn[]; mine?: { f: number; c: number } | null; guest?: string }): Promise<Blob | null> {
  try {
    await Promise.all([document.fonts.load('italic 80px "Bodoni Moda"'), document.fonts.load('80px "Mea Culpa"'), document.fonts.load('700 30px "Hanken Grotesk"')]).catch(() => undefined);
    const poster = o.kind === 'poster';
    const CH = poster ? 1620 : 1920;
    const cv = document.createElement('canvas');
    cv.width = 1080;
    cv.height = CH;
    const c = cv.getContext('2d')!;
    const bg = c.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, '#ffd0dc');
    bg.addColorStop(0.55, '#ffe3e8');
    bg.addColorStop(1, '#fbe9ec');
    c.fillStyle = bg;
    c.fillRect(0, 0, 1080, CH);
    c.textAlign = 'center';
    c.fillStyle = '#26392b';
    const name = celebrant();
    if (!poster) {
      c.font = 'italic 500 64px "Bodoni Moda", Georgia, serif';
      const lines = wrap(c, fmt(S.words.oneOf, { name }), 880);
      lines.forEach((l, i) => c.fillText(l, 540, 150 + i * 74));
    } else {
      c.fillStyle = '#b9152f';
      let sz = 260;
      do c.font = `400 ${(sz -= 10)}px "Mea Culpa", cursive`;
      while (c.measureText(name).width > 880 && sz > 60);
      c.fillText(name, 540, 230);
      c.fillStyle = '#26392b';
    }
    const dateY = poster ? 300 : 150 + 74 * 2 + 20;
    c.font = '700 32px "Hanken Grotesk", sans-serif';
    c.fillText((S.lang === 'en' ? dateParts().en : dateParts().tl).toLocaleUpperCase(), 540, dateY);
    // the gown, large, with every flower
    const k = poster ? 2.3 : 2.4;
    const top = poster ? 360 : dateY + 60;
    drawGown(c, o.flowers, 540 - (W * k) / 2, top - 150 * k, k);
    if (!poster && o.mine) {
      const fx = 540;
      const fy = top + 520;
      c.fillStyle = 'rgba(255,255,255,0.78)';
      c.beginPath();
      c.arc(fx, fy, 130, 0, Math.PI * 2);
      c.fill();
      drawBloom(c, o.mine.f, COLORS[o.mine.c % 6].hex, fx, fy, 200);
      c.strokeStyle = '#b9152f';
      c.lineWidth = 5;
      c.setLineDash([14, 12]);
      c.beginPath();
      c.arc(fx, fy, 150, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#26392b';
      c.font = 'italic 500 56px "Bodoni Moda", Georgia, serif';
      c.fillText(o.guest?.trim().split(/\s+/)[0] || '', 540, 1640);
      c.font = '700 28px "Hanken Grotesk", sans-serif';
      c.fillStyle = '#b9152f';
      c.fillText(FLOWER_NAMES[S.lang][o.mine.f % 8].toLocaleUpperCase(), 540, 1692);
    }
    c.fillStyle = 'rgba(38,57,43,0.8)';
    c.font = '500 28px "Hanken Grotesk", sans-serif';
    c.fillText([inv.wedding.venueShort, inv.wedding.cityShort].filter(Boolean).join(' · ').toLocaleUpperCase(), 540, CH - 120);
    c.fillText(S.words.madeWith, 540, CH - 70);
    void H;
    return await new Promise<Blob | null>((r) => cv.toBlob((b) => r(b), 'image/png'));
  } catch {
    return null;
  }
}
