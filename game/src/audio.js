// A tiny WebAudio synth: no sample files, every sound is built from oscillators
// and filtered noise. The context starts on the first click so browsers allow it.

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ctx.destination);
    this.noiseBuffer = this.makeNoise();
    return this.ctx;
  }

  makeNoise() {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.6 + white * 0.4;
      data[i] = last;
    }
    return buffer;
  }

  tone(freq, duration, opts = {}) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const { type = 'sine', gain = 0.25, slide = 0, delay = 0 } = opts;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), now + duration);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  noise(duration, opts = {}) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const { gain = 0.2, cutoff = 1200, delay = 0 } = opts;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter).connect(env).connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  dig(kind = 'stone') {
    if (kind === 'loam' || kind === 'sand') {
      this.noise(0.08, { gain: 0.12, cutoff: 700 });
      this.tone(120, 0.07, { type: 'triangle', gain: 0.08, slide: -40 });
    } else if (kind === 'gloam') {
      this.noise(0.14, { gain: 0.14, cutoff: 500 });
      this.tone(90, 0.16, { type: 'square', gain: 0.05, slide: -30 });
    } else {
      this.noise(0.1, { gain: 0.16, cutoff: 1600 });
      this.tone(180, 0.09, { type: 'triangle', gain: 0.09, slide: -60 });
    }
  }

  place() {
    this.tone(220, 0.08, { type: 'square', gain: 0.07, slide: -60 });
    this.noise(0.07, { gain: 0.1, cutoff: 900 });
  }

  gem(pitch, rare = false) {
    this.tone(pitch, 0.18, { type: 'triangle', gain: 0.22 });
    this.tone(pitch * 1.5, 0.22, { type: 'sine', gain: 0.14, delay: 0.04 });
    if (rare) {
      for (let i = 0; i < 4; i += 1) {
        this.tone(pitch * (1.2 + i * 0.25), 0.3, { type: 'sine', gain: 0.12, delay: 0.08 + i * 0.07 });
      }
    }
  }

  hurt() {
    this.tone(140, 0.2, { type: 'sawtooth', gain: 0.18, slide: -80 });
    this.noise(0.16, { gain: 0.18, cutoff: 500 });
  }

  day() {
    this.tone(392, 0.5, { type: 'sine', gain: 0.15 });
    this.tone(523, 0.6, { type: 'sine', gain: 0.13, delay: 0.12 });
    this.tone(659, 0.8, { type: 'sine', gain: 0.1, delay: 0.26 });
  }

  win() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((freq, i) => {
      this.tone(freq, 0.7, { type: 'triangle', gain: 0.2, delay: i * 0.11 });
    });
  }

  death() {
    this.tone(220, 0.8, { type: 'sawtooth', gain: 0.14, slide: -160 });
    this.tone(110, 1.2, { type: 'sine', gain: 0.16, slide: -60, delay: 0.1 });
  }

  click() {
    this.tone(660, 0.05, { type: 'square', gain: 0.05 });
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
