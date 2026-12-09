const BEDS = {
  rain: { brown: false, type: "bandpass", frequency: 1500, q: 0.5 },
  wind: { brown: true, type: "bandpass", frequency: 420, q: 0.9, lfo: 0.07, depth: 180 },
  room: { brown: true, type: "lowpass", frequency: 260, q: 0.3 },
};

export function createAmbientAudio({ getState, getScene }) {
  const audio = { ctx: null, master: null, beds: {}, birdTimer: 0, suspendTimer: 0 };
  const noise = {};

  function ensureAudio() {
    if (!audio.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0;
      audio.master.connect(audio.ctx.destination);
    }
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return audio.ctx;
  }

  function noiseBuffer(brown) {
    const key = brown ? "brown" : "white";
    if (noise[key]) return noise[key];
    const ctx = audio.ctx;
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = brown ? last * 3.2 : white * 0.6;
    }
    noise[key] = buffer;
    return buffer;
  }

  function makeBed(name) {
    const ctx = audio.ctx;
    const spec = BEDS[name];
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(spec.brown);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = spec.type;
    filter.frequency.value = spec.frequency;
    filter.Q.value = spec.q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start();
    if (spec.lfo) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = spec.lfo;
      const depth = ctx.createGain();
      depth.gain.value = spec.depth;
      lfo.connect(depth);
      depth.connect(filter.frequency);
      lfo.start();
    }
    return { src, gain };
  }

  function bedLevel(name) {
    const { kind, phase } = getScene();
    if (name === "rain") {
      if (kind === "rain") return 0.06;
      if (kind === "thunder") return 0.08;
      if (kind === "snow") return 0.01;
      return 0;
    }
    if (name === "wind") {
      if (kind === "rain" || kind === "thunder") return 0.03;
      if (kind === "snow") return 0.05;
      if (kind === "fog") return 0.025;
      return phase === "night" ? 0.02 : 0.035;
    }
    return phase === "night" || phase === "dusk" ? 0.035 : 0.01;
  }

  function chirp() {
    const ctx = audio.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 3);
    const base = 2300 + Math.random() * 1300;
    const out = ctx.createGain();
    out.gain.value = 0.02;
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.4 - 0.7;
      out.connect(pan);
      pan.connect(audio.master);
    } else {
      out.connect(audio.master);
    }
    for (let i = 0; i < notes; i += 1) {
      const start = now + i * (0.11 + Math.random() * 0.05);
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base * (1 + i * 0.04), start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.32, start + 0.06);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(1, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
      osc.connect(env);
      env.connect(out);
      osc.start(start);
      osc.stop(start + 0.1);
    }
  }

  function scheduleBirds() {
    window.clearTimeout(audio.birdTimer);
    if (!getState().sound || !audio.ctx) return;
    const { kind, phase } = getScene();
    const active = (phase === "dawn" || phase === "day") && (kind === "clear" || kind === "partly");
    if (!active) return;
    audio.birdTimer = window.setTimeout(() => {
      if (document.visibilityState === "visible") chirp();
      scheduleBirds();
    }, 2600 + Math.random() * 6500);
  }

  function sync(fromGesture) {
    window.clearTimeout(audio.birdTimer);
    window.clearTimeout(audio.suspendTimer);
    const state = getState();
    if (!state.sound) {
      if (audio.ctx) {
        audio.master.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.35);
        audio.suspendTimer = window.setTimeout(() => {
          if (!getState().sound && audio.ctx && audio.ctx.state === "running") audio.ctx.suspend();
        }, 1400);
      }
      return;
    }
    if (!audio.ctx && !fromGesture) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const masterGain = Math.max(0, Math.min(1, state.volume / 100)) * 1.4;
    audio.master.gain.setTargetAtTime(masterGain, now, 0.4);
    for (const name of Object.keys(BEDS)) {
      const level = bedLevel(name);
      let bed = audio.beds[name];
      if (!bed && level > 0) bed = audio.beds[name] = makeBed(name);
      if (bed) bed.gain.gain.setTargetAtTime(level, now, 0.8);
    }
    scheduleBirds();
  }

  function rumble() {
    const ctx = audio.ctx;
    if (!ctx || !getState().sound) return;
    const start = ctx.currentTime + 0.3;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(true);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 150;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.28, start + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 3.6);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start(start, Math.random() * 2);
    src.stop(start + 3.8);
  }

  function purr() {
    if (!getState().sound) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const low = ctx.createOscillator();
    const mid = ctx.createOscillator();
    const amp = ctx.createGain();
    low.type = "sine";
    mid.type = "triangle";
    low.frequency.setValueAtTime(42, now);
    low.frequency.linearRampToValueAtTime(68, now + 0.08);
    low.frequency.linearRampToValueAtTime(36, now + 0.18);
    low.frequency.linearRampToValueAtTime(62, now + 0.32);
    mid.frequency.value = 24;
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    low.connect(amp);
    mid.connect(amp);
    amp.connect(audio.master || ctx.destination);
    low.start(now);
    mid.start(now);
    low.stop(now + 0.45);
    mid.stop(now + 0.45);
  }

  function playWaterDrop() {
    if (!getState().sound) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i += 1) {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const base = 520 + i * 110 + Math.random() * 60;
      osc.type = "sine";
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.65, t + 0.08);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(0.045, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(env);
      env.connect(audio.master || ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  function playPaperWhoosh() {
    if (!getState().sound) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(false);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.55);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.055, now + 0.14);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
    src.connect(filter);
    filter.connect(env);
    env.connect(audio.master || ctx.destination);
    src.start(now, Math.random());
    src.stop(now + 0.6);
  }

  function pauseBackground() {
    window.clearTimeout(audio.birdTimer);
  }

  return {
    sync,
    scheduleBirds,
    pauseBackground,
    rumble,
    purr,
    playWaterDrop,
    playPaperWhoosh,
    hasContext: () => Boolean(audio.ctx),
  };
}
