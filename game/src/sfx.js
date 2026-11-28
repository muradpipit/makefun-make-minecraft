// All sound is synthesized here with WebAudio: pick taps, stone thuds, the gem
// chime, the dawn swell and the two endings. No audio files.

export class Sfx {
  constructor() {
    this.ac = null;
    this.muted = false;
    this.master = null;
    this.noise = null;
  }

  wake() {
    if (this.ac) {
      if (this.ac.state === 'suspended') this.ac.resume();
      return true;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    this.ac = new Ctor();
    this.master = this.ac.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.ac.destination);
    const length = Math.floor(this.ac.sampleRate * 0.4);
    this.noise = this.ac.createBuffer(1, length, this.ac.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return true;
  }

  toggle() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', volume = 0.5, slide = 0) {
    if (!this.wake() || this.muted) return;
    const t = this.ac.currentTime;
    const osc = this.ac.createOscillator();
    const gain = this.ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  hiss(dur = 0.08, volume = 0.3, cutoff = 1400) {
    if (!this.wake() || this.muted) return;
    const t = this.ac.currentTime;
    const src = this.ac.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoff, t);
    filter.Q.value = 0.8;
    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  pick() {
    this.hiss(0.055, 0.22, 2100 + Math.random() * 900);
  }

  place() {
    this.hiss(0.1, 0.4, 420);
    this.tone(150, 0.1, 'triangle', 0.2, -40);
  }

  chime(pitch) {
    this.tone(pitch, 0.42, 'sine', 0.3);
    this.tone(pitch * 1.5, 0.5, 'sine', 0.18);
    this.tone(pitch * 2, 0.62, 'triangle', 0.1);
  }

  hurt() {
    this.tone(210, 0.22, 'sawtooth', 0.22, -120);
    this.hiss(0.2, 0.3, 260);
  }

  dawn() {
    [392, 494, 587, 784].forEach((freq, i) => {
      window.setTimeout(() => this.tone(freq, 0.9, 'sine', 0.16), i * 110);
    });
  }

  win() {
    [523, 659, 784, 1046, 1318].forEach((freq, i) => {
      window.setTimeout(() => this.chime(freq), i * 130);
    });
  }

  lose() {
    [330, 262, 208, 155].forEach((freq, i) => {
      window.setTimeout(() => this.tone(freq, 0.5, 'triangle', 0.2, -20), i * 150);
    });
  }
}
