/** Tiny hospital sound effects made with the Web Audio API (no files). Starts on the first tap; can be muted. */
let ctx: AudioContext | null = null;
let muted = false;
let whineNodes: { o: OscillatorNode; g: GainNode } | null = null;

const ac = () => {
  if (muted) return null;
  try {
    ctx = ctx || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
};

export const setMuted = (m: boolean) => {
  muted = m;
  if (m) stopWhine();
};
export const isMuted = () => muted;

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, at = 0, slideTo?: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** the heart-monitor beep */
export const beep = () => tone(880, 0.11, 'sine', 0.07);
/** the pager */
export const page = () => [0, 0.22, 0.44].forEach((at) => tone(1900, 0.13, 'square', 0.04, at));
/** the lightbox buzz and click */
export const buzz = () => {
  tone(120, 0.5, 'sawtooth', 0.03);
  tone(60, 0.5, 'square', 0.02);
};
export const click = () => tone(300, 0.04, 'square', 0.05);
/** the shock */
export const thump = () => {
  tone(90, 0.35, 'sine', 0.25, 0, 30);
  tone(55, 0.5, 'triangle', 0.2, 0.02, 25);
};
export const flatline = () => tone(880, 1.2, 'sine', 0.05);

export function startWhine() {
  const c = ac();
  if (!c || whineNodes) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(300, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(2400, c.currentTime + 2.4);
  g.gain.value = 0.025;
  o.connect(g).connect(c.destination);
  o.start();
  whineNodes = { o, g };
}
export function stopWhine() {
  if (!whineNodes) return;
  try {
    whineNodes.g.gain.value = 0;
    whineNodes.o.stop();
  } catch {
    /* already stopped */
  }
  whineNodes = null;
}
