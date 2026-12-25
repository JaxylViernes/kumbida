/**
 * Tiny synthesized sounds for the photobooth (no audio files): a beep per
 * countdown number, a shutter click and a printer that advances in steps.
 * Everything is silent unless the guest turns sound on.
 */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = ctx ?? new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(start: number, dur: number, vol: number, hp = 800) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + start;
  const buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export const sounds = {
  /** call from a tap so the browser lets audio start */
  unlock: () => void audio(),
  beep: (n: number) => tone(n === 1 ? 880 : 660, 0, 0.16, 'square', 0.05),
  shutter: () => {
    noise(0, 0.06, 0.25, 2500);
    noise(0.08, 0.1, 0.18, 1200);
  },
  /** four mechanical steps, like a thermal printer feeding paper */
  print: () => {
    for (let i = 0; i < 4; i++) {
      tone(140 + i * 8, i * 0.32, 0.2, 'sawtooth', 0.025);
      noise(i * 0.32, 0.2, 0.05, 1800);
    }
  },
};
