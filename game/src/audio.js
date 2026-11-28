// Every sound in DEEPDELVE is synthesised here, on the fly, with the Web Audio API: no files, no
// samples. Noise bursts are picks and thuds, short tones are chimes and hurt, and low swells are the
// deep turning over at the start of a new day. The context starts on the first gesture (the click on
// the title screen), so a browser never blocks it.
export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;
  const lastAt = new Map();

  function ensure() {
    if (ctx) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    const length = Math.floor(ctx.sampleRate * 0.6);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function awake() {
    if (muted) return null;
    const c = ensure();
    if (c && c.state === 'suspended') c.resume();
    return c;
  }

  /** Drop a sound that repeats every frame unless enough time has passed. */
  function once(key, gap, run) {
    const now = performance.now();
    if (now - (lastAt.get(key) ?? -1e9) < gap * 1000) return;
    lastAt.set(key, now);
    run();
  }

  function tone(freq, duration, type, volume, slideTo, delay = 0) {
    const c = awake();
    if (!c) return;
    const at = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  function noise(duration, volume, filterFreq, delay = 0, type = 'lowpass') {
    const c = awake();
    if (!c) return;
    const at = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.connect(filter).connect(gain).connect(master);
    src.start(at);
    src.stop(at + duration + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    /** A pick biting rock, every so often while a block is mined. */
    pick() {
      once('pick', 0.13, () => noise(0.07, 0.16, 1400));
    },
    /** The block gives way: a thud, softer on loose ground. */
    breakBlock(soft) {
      noise(soft ? 0.16 : 0.11, soft ? 0.3 : 0.24, soft ? 700 : 1800);
      tone(soft ? 90 : 130, 0.09, 'sine', 0.1, soft ? 60 : 90);
    },
    place() {
      noise(0.06, 0.14, 2400, 0, 'bandpass');
      tone(320, 0.05, 'square', 0.03, 260);
    },
    /** A found gem: a chime that climbs with the tier. */
    gem(tier) {
      const base = 392 * Math.pow(1.18, tier - 1);
      tone(base, 0.35, 'triangle', 0.16, base * 1.005);
      tone(base * 1.5, 0.5, 'triangle', 0.11, base * 1.505, 0.07);
      tone(base * 2, 0.7, 'sine', 0.09, base * 2.01, 0.14);
      if (tier >= 5) tone(base * 0.5, 1.2, 'sine', 0.12, base * 0.5, 0.1);
    },
    jump() {
      once('jump', 0.2, () => tone(300, 0.1, 'sine', 0.05, 440));
    },
    land() {
      once('land', 0.25, () => noise(0.08, 0.1, 500));
    },
    hurt() {
      tone(180, 0.24, 'sawtooth', 0.11, 70);
      noise(0.16, 0.16, 700);
    },
    /** The deep turning over: a low swell under a rumble. */
    day() {
      tone(52, 1.1, 'sine', 0.16, 38);
      tone(78, 0.8, 'triangle', 0.05, 60, 0.15);
      noise(0.9, 0.1, 220);
    },
    bloom() {
      tone(720, 0.16, 'sine', 0.05, 1040, 0.02);
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.55, 'triangle', 0.13, f, i * 0.11));
      tone(261, 1.6, 'sine', 0.1, 261, 0.2);
    },
    lose() {
      [330, 262, 208, 156].forEach((f, i) => tone(f, 0.5, 'sawtooth', 0.07, f * 0.98, i * 0.13));
      noise(0.7, 0.12, 320);
    },
  };
}
