/**
 * The arena crowd, drawn on ONE canvas.
 *
 * Rows of silhouettes from the back of the hall to the front, each (mostly) holding a light stick.
 * Everything is stamped from a handful of pre-drawn sprites (one silhouette, one glow and one stick per
 * colour), so a frame is a few hundred drawImage calls and no gradients are built while animating.
 * Confetti is a pooled set of paper pieces on the same canvas.
 *
 * It only runs while it is on screen and the tab is visible, and it drops to 30 fps on weak devices.
 */
export interface CrowdColors {
  pri: string;
  acc: string;
  beam: string;
  paper: string;
}

interface Person {
  x: number;
  y: number;
  s: number;
  ph: number;
  color: number;
  stick: boolean;
  row: number;
  /** when this person's light comes on (ms, relative to the start of the wave) */
  delay: number;
  side: number;
  /** louder crowd: this person only lights up when the cheer is above `thr` */
  extra: boolean;
  thr: number;
}

interface Paper {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  fl: number;
  vfl: number;
  color: number;
  sw: number;
  live: boolean;
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Where the rows stand: the horizon, how far down the front row reaches (x height), and the biggest person's scale. */
export interface CrowdGeo {
  horizon: number;
  reach: number;
  smax: number;
}
export const GEO_PLAIN: CrowdGeo = { horizon: 0.53, reach: 1.12, smax: 1.54 };
export const GEO_ARENA: CrowdGeo = { horizon: 0.66, reach: 0.95, smax: 0.8 };

function sprite(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  return c;
}

export class Crowd {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private people: Person[] = [];
  private paper: Paper[] = [];
  private raf = 0;
  private on = false;
  private onScreen = true;
  private last = 0;
  private skipTick = false;
  private waveAt = Infinity;
  private waveMs = 2400;
  private amp = 1;
  private confetti = false;
  private sil: HTMLCanvasElement;
  private glows: HTMLCanvasElement[] = [];
  private sticks: HTMLCanvasElement[] = [];
  private cols: string[];
  private stickImg: HTMLImageElement | null = null;
  private cheer = 0;
  /** the guest's own light: it flies in and stays */
  private mine: { x: number; y: number; color: string; topper: HTMLCanvasElement | null; at: number } | null = null;
  private colors: CrowdColors;
  private io?: IntersectionObserver;
  private vis = () => this.sync();

  constructor(
    private canvas: HTMLCanvasElement,
    colors: CrowdColors,
    private lite: boolean,
    private still: boolean,
    private geo: CrowdGeo = GEO_PLAIN,
    stickImg?: HTMLImageElement | null,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.colors = colors;
    this.cols = [colors.acc, colors.pri, colors.acc, colors.beam, colors.pri];
    this.amp = still ? 0 : 1;
    this.stickImg = stickImg ?? null;

    // one silhouette: head, neck and shoulders in a single shape, with a faint rim of stage light on top
    this.sil = sprite(72, 88, (c) => {
      const g = c.createLinearGradient(0, 8, 0, 88);
      g.addColorStop(0, '#10131b');
      g.addColorStop(1, '#030405');
      c.fillStyle = g;
      c.beginPath();
      c.arc(36, 23, 12.5, 0, Math.PI * 2);
      c.moveTo(31, 33);
      c.lineTo(41, 33);
      c.lineTo(42, 47);
      c.bezierCurveTo(58, 50, 69, 60, 70, 88);
      c.lineTo(2, 88);
      c.bezierCurveTo(3, 60, 14, 50, 30, 47);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.08)';
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(36, 23, 11.8, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
      c.beginPath();
      c.moveTo(4, 74);
      c.bezierCurveTo(8, 56, 18, 50, 30, 47.6);
      c.moveTo(42, 47.6);
      c.bezierCurveTo(54, 50, 64, 56, 68, 74);
      c.stroke();
    });

    this.buildSprites();

    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver((e) => {
        this.onScreen = e[e.length - 1].isIntersecting;
        this.sync();
      });
      this.io.observe(canvas);
    }
    document.addEventListener('visibilitychange', this.vis);
  }

  /** A glow and a stick for each colour (the stick is the supplied artwork, tinted, or a plain bar). */
  private buildSprites() {
    this.glows = [];
    this.sticks = [];
    this.cols.forEach((col, i) => {
      this.glows[i] = sprite(96, 96, (c) => {
        const g = c.createRadialGradient(48, 48, 2, 48, 48, 48);
        g.addColorStop(0, col + 'ee');
        g.addColorStop(0.25, col + '88');
        g.addColorStop(1, col + '00');
        c.fillStyle = g;
        c.fillRect(0, 0, 96, 96);
      });
      this.sticks[i] = this.stick(col);
    });
  }

  private stick(col: string): HTMLCanvasElement {
    const img = this.stickImg;
    if (img && img.complete && img.naturalWidth) {
      const w = 64;
      const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
      return sprite(w, h, (c) => {
        c.drawImage(img, 0, 0, w, h);
        c.globalCompositeOperation = 'color';
        c.fillStyle = col;
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'destination-in';
        c.drawImage(img, 0, 0, w, h);
      });
    }
    return sprite(14, 64, (c) => {
      c.fillStyle = col;
      c.fillRect(3, 2, 8, 60);
      c.fillStyle = 'rgba(255,255,255,.75)';
      c.fillRect(5.4, 4, 3.2, 54);
    });
  }

  /** Use the real light-stick picture once it has loaded. */
  setStickImage(img: HTMLImageElement) {
    this.stickImg = img;
    this.buildSprites();
  }

  /** Recolour the crowd's sticks (the merch booth, a chosen colour); null restores the theme. */
  setTint(hex: string | null) {
    const c = this.colors;
    this.cols = hex ? [hex, c.pri, hex, c.beam, hex] : [c.acc, c.pri, c.acc, c.beam, c.pri];
    this.buildSprites();
    if (!this.on) this.draw(performance.now());
  }

  /** 0–1: the crowd gets louder, more lights come on and they sway harder. */
  setCheer(v: number) {
    this.cheer = Math.max(0, Math.min(1, v));
    this.start();
  }

  /** The guest's own light: sets it in the crowd (it stays), with its topper shape. */
  addMine(color: string, topper: HTMLCanvasElement | null, xFrac = 0.5) {
    this.mine = { x: xFrac, y: 0, color, topper, at: performance.now() };
    this.start();
  }

  /** Match the canvas to its box and place everyone. */
  resize(w: number, h: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.lite ? 1.5 : 2);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.layout();
    this.draw(performance.now());
  }

  private layout() {
    const R = this.lite ? 7 : 10;
    const cap = this.lite ? 110 : 210;
    const base = this.w < 520 ? 52 : 62;
    // first pass: how many would there be?
    const rows: { s: number; y: number; sp: number; n: number }[] = [];
    let total = 0;
    for (let r = 0; r < R; r++) {
      const f = r / (R - 1);
      const s = 0.34 + (this.geo.smax - 0.34) * Math.pow(f, 1.3);
      const y = this.h * this.geo.horizon + (this.h * (this.geo.reach - this.geo.horizon)) * Math.pow(f, 1.45);
      const sp = base * s;
      const n = Math.ceil(this.w / sp) + 1;
      rows.push({ s, y, sp, n });
      total += n;
    }
    const k = Math.max(1, total / cap);
    const people: Person[] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    rows.forEach((row, r) => {
      const sp = row.sp * Math.sqrt(k);
      const n = Math.ceil(this.w / sp) + 1;
      for (let i = 0; i < n; i++) {
        const x = (i + (r % 2 ? 0.5 : 0) - 0.3) * sp + (rnd() - 0.5) * sp * 0.5;
        const wave = r / (R - 1); // back = 0, front = 1
        people.push({
          x,
          y: row.y + (rnd() - 0.5) * sp * 0.25,
          s: row.s * (0.92 + rnd() * 0.18),
          ph: rnd() * Math.PI * 2,
          color: Math.floor(rnd() * 5),
          stick: rnd() < 0.74,
          extra: false,
          thr: rnd(),
          row: r,
          // back to front, with a little sideways drift so it reads as a wave rather than a stripe
          delay: wave * 0.8 + (x / this.w) * 0.14 + rnd() * 0.06,
          side: rnd() < 0.5 ? -1 : 1,
        });
      }
    });
    this.people = people;
  }

  /** Start the wave of lights (back to front) over `ms`. */
  wave(ms: number) {
    this.waveMs = ms;
    this.waveAt = performance.now();
    this.start();
  }

  /** Everyone's light on, no wave. */
  lightAll(fadeMs = 600) {
    this.waveMs = fadeMs;
    this.waveAt = performance.now() - 5000;
    // a short fade-in even so
    this.people.forEach((p) => (p.delay = 0));
    this.start();
  }

  /** Let it rain paper. Falls once, then the pool is left alone. */
  rain() {
    if (this.still) return;
    const n = this.lite ? 46 : 84;
    const sc = Math.max(0.8, this.w / 420);
    this.paper = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * this.w,
      y: -20 - Math.random() * this.h * 0.45,
      vx: (Math.random() - 0.5) * 24,
      vy: (62 + Math.random() * 70) * sc,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 3.2,
      w: (6 + Math.random() * 6) * sc,
      h: (10 + Math.random() * 9) * sc,
      fl: Math.random() * 6.28,
      vfl: 2.4 + Math.random() * 2.4,
      color: i % 4,
      sw: 10 + Math.random() * 20,
      live: true,
    }));
    this.confetti = true;
    this.start();
  }

  setSway(on: boolean) {
    this.amp = on && !this.still ? 1 : 0;
  }

  start() {
    this.on = true;
    this.sync();
  }

  stop() {
    this.on = false;
    this.sync();
  }

  private sync() {
    const run = this.on && this.onScreen && !document.hidden;
    if (run && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    } else if (!run && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (!(this.on && this.onScreen && !document.hidden)) return;
    this.raf = requestAnimationFrame(this.tick);
    if (this.lite) {
      this.skipTick = !this.skipTick;
      if (this.skipTick) return;
    }
    this.draw(now);
  };

  private draw(now: number) {
    const { ctx, dpr } = this;
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const t = now / 1000;
    const sinceWave = now - this.waveAt;

    const amp = this.amp * (1 + this.cheer * 1.2);
    const art = !!this.stickImg;
    for (const p of this.people) {
      const wave = ease((sinceWave - p.delay * this.waveMs) / 700);
      const on = p.stick ? wave : wave * ease((this.cheer - p.thr * 0.85) / 0.15);
      const sway = Math.sin(t * 0.9 + p.ph) * 0.1 * amp;
      const sw = 72 * p.s * 0.9;
      const sh = 88 * p.s * 0.9;
      ctx.globalCompositeOperation = 'source-over';
      if (on > 0) {
        const spr = this.sticks[p.color];
        const ang = p.side * 0.2 + sway;
        const hx = p.x + p.side * 22 * p.s;
        const hy = p.y - 40 * p.s;
        const len = (art ? 92 : 58) * p.s;
        const wid = art ? (len * spr.width) / spr.height : 14 * 0.9 * Math.pow(p.s, 0.62);
        const pivot = art ? 0.78 : 1;
        const gAt = art ? 0.5 : 0.72;
        const tx = hx + Math.sin(ang) * len * gAt;
        const ty = hy - Math.cos(ang) * len * gAt;
        const breathe = 0.88 + 0.12 * Math.sin(t * 1.3 + p.ph) * this.amp;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(ang);
        ctx.globalAlpha = on;
        ctx.drawImage(spr, -wid / 2, -len * pivot, wid, len);
        ctx.restore();
        // glow (additive)
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = on * breathe * Math.max(0.3, 0.72 - p.s * 0.22) * (1 + this.cheer * 0.4);
        const g = 96 * Math.min(p.s, 0.9) * 1.1;
        ctx.drawImage(this.glows[p.color], tx - g / 2, ty - g / 2, g, g);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      // the person, in front of their own stick's base
      const bob = Math.sin(t * 1.1 + p.ph * 1.7) * 1.2 * p.s * amp;
      ctx.drawImage(this.sil, p.x - sw / 2, p.y - sh + bob, sw, sh);
    }

    // the guest's own light, front and centre, with its topper
    if (this.mine) {
      const m = this.mine;
      const k = ease((now - m.at) / 700);
      const x = m.x * this.w;
      const y = this.h * 0.9;
      const sway = Math.sin(t * 0.9) * 0.08 * this.amp;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sway);
      ctx.globalAlpha = k;
      ctx.globalCompositeOperation = 'lighter';
      const R = Math.min(this.w, this.h) * 0.2;
      const g = ctx.createRadialGradient(0, -R * 1.1, 2, 0, -R * 1.1, R * 1.4);
      g.addColorStop(0, m.color + 'cc');
      g.addColorStop(1, m.color + '00');
      ctx.fillStyle = g;
      ctx.fillRect(-R * 1.5, -R * 2.6, R * 3, R * 3);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#e9e4d8';
      ctx.fillRect(-R * 0.06, -R * 0.9, R * 0.12, R * 0.9);
      if (m.topper) ctx.drawImage(m.topper, -R * 0.55, -R * 1.65, R * 1.1, R * 1.1);
      ctx.restore();
    }

    if (this.confetti) {
      let alive = 0;
      const pal = [this.cols[1], this.cols[0], this.cols[3], '#F4EFE3'];
      for (const q of this.paper) {
        if (!q.live) continue;
        q.y += q.vy * dt;
        q.x += (q.vx + Math.sin(t * 1.4 + q.fl) * q.sw) * dt;
        q.rot += q.vr * dt;
        q.fl += q.vfl * dt;
        if (q.y > this.h + 24) {
          q.live = false;
          continue;
        }
        alive++;
        ctx.save();
        ctx.translate(q.x, q.y);
        ctx.rotate(q.rot);
        ctx.scale(1, Math.cos(q.fl));
        ctx.fillStyle = pal[q.color];
        ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
        ctx.restore();
      }
      if (!alive) {
        this.confetti = false;
        this.paper = [];
      }
    }
    // nothing left that moves (reduced motion): draw this last frame and stand down
    if (this.amp === 0 && !this.confetti && this.cheer === 0 && sinceWave > this.waveMs + 1000) this.on = false;
  }

  destroy() {
    this.stop();
    this.io?.disconnect();
    document.removeEventListener('visibilitychange', this.vis);
  }
}
