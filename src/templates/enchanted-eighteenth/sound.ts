/**
 * Tiny synthesized sound effects (no files to download). They only play when
 * the guest has turned music on and the organizer allows sounds.
 */
let enabled = false;
let ctx: AudioContext | null = null;

export const setSoundEnabled = (on: boolean) => {
  enabled = on;
};

type Kind = 'open' | 'light' | 'toast' | 'rise' | 'done';

const NOTES: Record<Kind, number[]> = {
  open: [784, 988, 1319],
  light: [1175],
  toast: [2093, 2637],
  rise: [659, 880],
  done: [523, 659, 784, 1047],
};

export function chime(kind: Kind) {
  if (!enabled) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new Ctx();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    NOTES[kind].forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = t0 + i * (kind === 'toast' ? 0.03 : 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kind === 'toast' ? 0.05 : 0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'toast' ? 1.4 : 1.1));
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 1.5);
    });
  } catch {
    /* sound is decorative */
  }
}
