/**
 * The light of the forest: one canvas, pooled particles, no blur filters.
 *  - ambient fireflies: slow curved drift, each glowing and dimming at its own rhythm (never faster than ~3 s)
 *  - the guide: one firefly the page moves, leaving a short fading trail of light
 *  - lamps: soft pools of light on leaves, orchids and vines that wake when the guide passes and then stay
 *    faintly lit
 * Everything draws additively from one pre-rendered glow sprite.
 */
export interface Lamp {
  /** position as a fraction of the stage */
  x: number;
  y: number;
  /** radius as a fraction of the shorter side */
  r: number;
  /** 0..1 how awake it is now */
  lit: number;
  /** has the guide ever passed */
  seen: boolean;
  /** things that glow with it: their `--lit` follows this lamp */
  els?: HTMLElement[];
  shown?: number;
}

interface Fly {
  bx: number;
  by: number;
  ax: number;
  ay: number;
  wx: number;
  wy: number;
  px: number;
  py: number;
  /** glow rhythm, radians per second */
  rate: number;
  phase: number;
  size: number;
  /** 0..1: when in the ramp this one switches on */
  order: number;
}

const TAU = Math.PI * 2;
/** a small deterministic random, so the forest is the same every visit */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class Forest {
  readonly guide = { x: 0, y: 0, glow: 0, trail: false, size: 1 };
  readonly lamps: Lamp[] = [];
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private flies: Fly[] = [];
  private ramp = { from: 0, to: 0, t0: 0, ms: 1 };
  private sprite: HTMLCanvasElement;
  private raf = 0;
  private last = 0;
  private running = false;
  private trail: { x: number; y: number; t: number }[] = [];
  private lx = -1;
  private ly = -1;
  private frameGap: number;
  private swirlState: { cx: number; cy: number; r: number; t0: number; ms: number } | null = null;

  constructor(private canvas: HTMLCanvasElement, private opt: { lite: boolean; still: boolean; tint?: [number, number, number] }) {
    this.ctx = canvas.getContext('2d')!;
    this.frameGap = opt.lite ? 33 : 0;
    this.sprite = this.makeSprite(opt.tint ?? [230, 242, 122]);
    const r = rng(11);
    const n = opt.lite ? 80 : 230;
    for (let i = 0; i < n; i++) {
      const depth = Math.pow(r(), 1.8) * 0.8 + 0.2; // most are far and tiny; a few are close
      this.flies.push({
        bx: r(),
        by: 0.3 + Math.pow(r(), 0.8) * 0.66,
        ax: 0.012 + r() * 0.035,
        ay: 0.01 + r() * 0.03,
        wx: 0.08 + r() * 0.16,
        wy: 0.06 + r() * 0.14,
        px: r() * TAU,
        py: r() * TAU,
        rate: TAU / (3.2 + r() * 4.8),
        phase: r() * TAU,
        size: depth,
        order: r(),
      });
    }
    // pools of light on leaves: spread around the edges and the middle ground, same every time
    const l = rng(5);
    const spots: [number, number, number][] = [
      [0.08, 0.3, 0.13], [0.17, 0.52, 0.1], [0.06, 0.72, 0.16], [0.22, 0.82, 0.12], [0.34, 0.9, 0.1],
      [0.92, 0.28, 0.14], [0.83, 0.5, 0.1], [0.95, 0.7, 0.16], [0.78, 0.84, 0.12], [0.62, 0.92, 0.1],
      [0.3, 0.38, 0.08], [0.7, 0.4, 0.08], [0.5, 0.64, 0.09], [0.14, 0.12, 0.09], [0.86, 0.1, 0.09],
    ];
    spots.forEach(([x, y, rr]) => this.lamps.push({ x: x + (l() - 0.5) * 0.02, y: y + (l() - 0.5) * 0.02, r: rr, lit: 0, seen: false }));
  }

  private makeSprite([r, g, b]: [number, number, number]) {
    const s = document.createElement('canvas');
    s.width = s.height = 96;
    const c = s.getContext('2d')!;
    const grd = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    grd.addColorStop(0, `rgba(255,255,235,1)`);
    grd.addColorStop(0.12, `rgba(${r},${g},${b},.95)`);
    grd.addColorStop(0.35, `rgba(${r},${g},${b},.38)`);
    grd.addColorStop(0.7, `rgba(${r},${g},${b},.08)`);
    grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
    c.fillStyle = grd;
    c.fillRect(0, 0, 96, 96);
    return s;
  }

  resize(w: number, h: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.opt.lite ? 1.25 : 2);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.max(1, Math.round(w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(h * this.dpr));
    if (!this.running) this.draw(performance.now());
  }

  /** How many ambient fireflies are awake: ramps up (or down) over `ms`. */
  setAmbient(count: number, ms = 0) {
    const now = performance.now();
    this.ramp = { from: this.ambientNow(now), to: Math.min(count, this.flies.length), t0: now, ms: Math.max(1, ms) };
    if (!this.running) this.draw(now);
  }
  private ambientNow(now: number) {
    const k = Math.min(1, (now - this.ramp.t0) / this.ramp.ms);
    const e = k * k * (3 - 2 * k);
    return this.ramp.from + (this.ramp.to - this.ramp.from) * e;
  }
  /** Fireflies that can be awake at most. */
  get capacity() {
    return this.flies.length;
  }

  /** Fireflies gather and circle where the guest drew a circle with a finger. */
  swirl(cx: number, cy: number, r: number, ms = 4500) {
    this.swirlState = { cx, cy, r, t0: performance.now(), ms };
  }

  /** A lamp tied to real elements (an orchid): their CSS variable --lit follows its glow. */
  bind(x: number, y: number, r: number, els: HTMLElement[]) {
    this.lamps.push({ x, y, r, lit: 0, seen: false, els, shown: -1 });
  }

  /** Every lamp awake and softly lit (a returning guest, or Skip). */
  lightAll() {
    this.lamps.forEach((l) => ((l.seen = true), (l.lit = 1)));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = 0;
    const loop = (t: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      if (this.frameGap && t - this.last < this.frameGap) return;
      this.last = t;
      this.draw(t);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
  destroy() {
    this.stop();
  }

  private draw(now: number) {
    const { ctx, w, h, dpr } = this;
    if (!w || !h) return;
    const t = now / 1000;
    const still = this.opt.still;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const m = Math.min(w, h);

    // 1. lamps: a leaf wakes as the guide passes, then keeps a soft glow
    const g = this.guide;
    for (const l of this.lamps) {
      const cx = l.x * w;
      const cy = l.y * h;
      const rad = l.r * m;
      if (g.glow > 0.05 && Math.hypot(g.x - cx, g.y - cy) < rad * 1.25) {
        l.seen = true;
        l.lit += (1 - l.lit) * 0.12;
      } else {
        const floor = l.seen ? 0.42 : 0;
        l.lit += (floor - l.lit) * 0.012;
      }
      if (l.els && Math.abs(l.lit - (l.shown ?? -1)) > 0.02) {
        l.shown = l.lit;
        l.els.forEach((e) => e.style.setProperty('--lit', l.lit.toFixed(2)));
      }
      if (l.lit < 0.01) continue;
      const breathe = still ? 1 : 0.9 + 0.1 * Math.sin(t * 0.7 + cx);
      ctx.globalAlpha = Math.min(1, l.lit * 0.42 * breathe);
      ctx.drawImage(this.sprite, cx - rad, cy - rad, rad * 2, rad * 2);
    }

    // 2. ambient fireflies
    const awake = this.ambientNow(now);
    const n = Math.min(this.flies.length, Math.ceil(awake));
    for (let i = 0; i < n; i++) {
      const f = this.flies[i];
      // each switches on at its own moment of the ramp
      const on = Math.min(1, Math.max(0, (awake - i) * 1));
      if (on <= 0) continue;
      let x = (f.bx + (still ? 0 : f.ax * Math.sin(t * f.wx * 6 + f.px))) * w;
      let y = (f.by + (still ? 0 : f.ay * Math.sin(t * f.wy * 6 + f.py))) * h;
      const sw = this.swirlState;
      if (sw && i < 70) {
        // follow the drawn circle: ease in, orbit slowly, ease out
        const k = Math.min(1, (now - sw.t0) / 900) * Math.min(1, Math.max(0, (sw.t0 + sw.ms - now) / 900));
        if (k <= 0 && now > sw.t0 + sw.ms) this.swirlState = null;
        const a = t * 0.55 + (i / 70) * TAU;
        const rr = sw.r * (0.8 + 0.35 * ((i * 7) % 10) / 10);
        x += (sw.cx + Math.cos(a) * rr - x) * k;
        y += (sw.cy + Math.sin(a) * rr - y) * k;
      }
      // slow glow and dim: never a blink
      const k = still ? 0.7 : 0.5 + 0.5 * Math.sin(t * f.rate + f.phase);
      const a = (0.06 + 0.94 * k * k) * (0.4 + 0.6 * f.size) * on;
      const s = (4.2 + 11 * f.size * f.size) * (0.75 + 0.25 * k);
      ctx.globalAlpha = a;
      ctx.drawImage(this.sprite, x - s, y - s, s * 2, s * 2);
    }

    // 3. the guide and its trail of light
    if (g.glow > 0.01) {
      if (g.trail) {
        if (Math.hypot(g.x - this.lx, g.y - this.ly) > 2.2) {
          this.trail.push({ x: g.x, y: g.y, t: now });
          this.lx = g.x;
          this.ly = g.y;
          if (this.trail.length > 160) this.trail.shift();
        }
      }
    }
    const life = 1700;
    while (this.trail.length && now - this.trail[0].t > life) this.trail.shift();
    for (const p of this.trail) {
      const k = 1 - (now - p.t) / life;
      ctx.globalAlpha = k * k * 0.55 * Math.max(0.3, g.glow);
      const s = 5 + 9 * k;
      ctx.drawImage(this.sprite, p.x - s, p.y - s, s * 2, s * 2);
    }
    if (g.glow > 0.01) {
      const pulse = still ? 1 : 0.88 + 0.12 * Math.sin(t * 2.1);
      const s = 30 * g.size * pulse;
      ctx.globalAlpha = Math.min(1, g.glow);
      ctx.drawImage(this.sprite, g.x - s, g.y - s, s * 2, s * 2);
      ctx.globalAlpha = Math.min(1, g.glow * 0.9);
      const c = 8 * g.size;
      ctx.drawImage(this.sprite, g.x - c, g.y - c, c * 2, c * 2);
    }
    ctx.globalAlpha = 1;
  }
}
