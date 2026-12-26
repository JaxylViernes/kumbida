/**
 * Soft forest sounds, made in the browser (no audio files, so nothing to license): a bed of crickets, a trickle of
 * water and a little wind. Off by default; the guest turns it on, and it fades in and out.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let on = false;
let nodes: { stop: () => void }[] = [];

function noise(c: AudioContext) {
  const len = c.sampleRate * 3;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02; // brown noise
    d[i] = last * 3.5;
  }
  const s = c.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  return s;
}

function build(c: AudioContext, out: AudioNode) {
  // water: brown noise through a soft band, drifting slowly
  const water = noise(c);
  const wf = c.createBiquadFilter();
  wf.type = 'bandpass';
  wf.frequency.value = 700;
  wf.Q.value = 0.6;
  const wg = c.createGain();
  wg.gain.value = 0.22;
  const wl = c.createOscillator();
  wl.frequency.value = 0.07;
  const wlg = c.createGain();
  wlg.gain.value = 200;
  wl.connect(wlg).connect(wf.frequency);
  water.connect(wf).connect(wg).connect(out);
  // wind: lower, slower
  const wind = noise(c);
  const nf = c.createBiquadFilter();
  nf.type = 'lowpass';
  nf.frequency.value = 260;
  const ng = c.createGain();
  ng.gain.value = 0.18;
  const nl = c.createOscillator();
  nl.frequency.value = 0.05;
  const nlg = c.createGain();
  nlg.gain.value = 0.08;
  nl.connect(nlg).connect(ng.gain);
  wind.connect(nf).connect(ng).connect(out);
  // crickets: a few high tones, each pulsed gently
  const crick: OscillatorNode[] = [];
  [4300, 4520, 5050].forEach((hz, i) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = hz;
    const g = c.createGain();
    g.gain.value = 0;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.55 + i * 0.17;
    const lg = c.createGain();
    lg.gain.value = 0.006;
    const base = c.createConstantSource();
    base.offset.value = 0.006;
    lfo.connect(lg).connect(g.gain);
    base.connect(g.gain);
    o.connect(g).connect(out);
    o.start();
    lfo.start();
    base.start();
    crick.push(o, lfo as unknown as OscillatorNode, base as unknown as OscillatorNode);
  });
  [water, wind, wl, nl].forEach((n) => (n as AudioScheduledSourceNode).start());
  return { stop: () => [water, wind, wl, nl, ...crick].forEach((n) => { try { (n as AudioScheduledSourceNode).stop(); } catch { /* already stopped */ } }) };
}

export const forestSound = {
  get on() {
    return on;
  },
  async toggle(): Promise<boolean> {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') await ctx.resume();
    on = !on;
    const t = ctx.currentTime;
    master!.gain.cancelScheduledValues(t);
    if (on) {
      nodes.push(build(ctx, master!));
      master!.gain.setValueAtTime(master!.gain.value, t);
      master!.gain.linearRampToValueAtTime(0.5, t + 1.6);
    } else {
      master!.gain.setValueAtTime(master!.gain.value, t);
      master!.gain.linearRampToValueAtTime(0, t + 0.9);
      const old = nodes;
      nodes = [];
      setTimeout(() => old.forEach((n) => n.stop()), 1000);
    }
    return on;
  },
};
