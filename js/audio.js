/* NSYSU Open World - Procedural Web Audio Soundscape */
window.NSYSU = window.NSYSU || {};

window.NSYSU.audio = (function () {
  let ctx = null;
  let muted = false;
  let surfGain = null;
  let motorOsc = null, motorGain = null;
  let windGain = null;
  let initialized = false;
  let chirpTimer = 0;
  let revBeepTimer = 0;

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();

      // Shared pink-ish noise buffer
      const bufSize = ctx.sampleRate * 3;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        out[i] = (b0 + b1 + b2 + white * 0.02) * 0.9;
      }

      // Ocean surf loop
      const surfSrc = ctx.createBufferSource();
      surfSrc.buffer = noiseBuf;
      surfSrc.loop = true;
      const surfFilter = ctx.createBiquadFilter();
      surfFilter.type = 'lowpass';
      surfFilter.frequency.value = 340;
      surfGain = ctx.createGain();
      surfGain.gain.value = 0.0;
      const waveLfo = ctx.createOscillator();
      waveLfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      waveLfo.connect(lfoGain);
      lfoGain.connect(surfFilter.frequency);
      surfSrc.connect(surfFilter);
      surfFilter.connect(surfGain);
      surfGain.connect(ctx.destination);
      surfSrc.start();
      waveLfo.start();

      // Wind loop (for paraglider & high ridge)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 520;
      windFilter.Q.value = 1.2;
      windGain = ctx.createGain();
      windGain.gain.value = 0.0;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSrc.start();

      // Scooter hum
      motorOsc = ctx.createOscillator();
      motorOsc.type = 'sawtooth';
      motorOsc.frequency.value = 62;
      const motorFilter = ctx.createBiquadFilter();
      motorFilter.type = 'lowpass';
      motorFilter.frequency.value = 210;
      motorGain = ctx.createGain();
      motorGain.gain.value = 0.0;
      motorOsc.connect(motorFilter);
      motorFilter.connect(motorGain);
      motorGain.connect(ctx.destination);
      motorOsc.start();

      initialized = true;
    } catch (e) {
      // Ignore audio errors cleanly
    }
  }

  function update(dt, state) {
    if (!initialized || !ctx || muted) {
      if (surfGain) surfGain.gain.value = 0;
      if (motorGain) motorGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
      return;
    }
    const t = ctx.currentTime;
    // Ocean surf proximity
    const distCoast = state.distCoast || 200;
    const surfTarget = state.inWater ? 0.14 : Math.max(0, Math.min(0.11, (1 - distCoast / 260) * 0.11));
    surfGain.gain.setTargetAtTime(surfTarget, t, 0.25);

    // Wind rush (paraglider or high speed)
    const speed = state.speed || 0;
    const windTarget = state.mode === 'glider'
      ? Math.min(0.14, 0.04 + speed * 0.004)
      : (state.y > 45 ? 0.025 : 0);
    windGain.gain.setTargetAtTime(windTarget, t, 0.18);

    // Vehicle engine / RPM-driven Automatic Transmission / Gogoro EV whine
    if (state.mode === 'scooter' || state.mode === 'car') {
      if (state.mode === 'car') {
        const rpm = Math.max(700, Math.min(7200, state.rpm || 850));
        const rpmNorm = rpm / 7000;
        const baseHz = state.vehModel === 'audi_a6' ? 56 : (state.vehModel === 'pickup' ? 46 : 50);
        motorOsc.type = 'sawtooth';
        motorOsc.frequency.setTargetAtTime(baseHz + rpmNorm * 175, t, 0.06);
        motorGain.gain.setTargetAtTime(0.016 + rpmNorm * 0.048, t, 0.08);
        // Subtle Taiwanese reverse warning chime when shifted into R
        if (state.gear === 'R') {
          revBeepTimer -= dt;
          if (revBeepTimer <= 0) {
            revBeepTimer = 0.95;
            playTone(880, 0.14, 0.04, 'sine');
          }
        } else {
          revBeepTimer = 0.15;
        }
      } else if (state.vehModel === 'gogoro') {
        motorOsc.type = 'triangle';
        motorOsc.frequency.setTargetAtTime(180 + speed * 14.0, t, 0.07);
        motorGain.gain.setTargetAtTime(0.012 + Math.min(0.032, speed * 0.0014), t, 0.1);
      } else {
        motorOsc.type = 'sawtooth';
        motorOsc.frequency.setTargetAtTime(60 + speed * 4.2, t, 0.08);
        motorGain.gain.setTargetAtTime(0.02 + Math.min(0.055, speed * 0.0022), t, 0.1);
      }
    } else {
      motorGain.gain.setTargetAtTime(0, t, 0.15);
      revBeepTimer = 0.15;
    }

    // Occasional bird/cicada chirp on Shoushan during daytime
    if (state.y > 18 && !state.isNight) {
      chirpTimer -= dt;
      if (chirpTimer <= 0) {
        chirpTimer = 3.5 + Math.random() * 5.0;
        playChirp();
      }
    }
  }

  function playTone(freq, dur, vol = 0.08, type = 'sine', slideTo = null) {
    if (!initialized || !ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function playChirp() {
    playTone(2100 + Math.random() * 500, 0.09, 0.014, 'sine', 2900);
  }
  function playBell() {
    playTone(1320, 0.35, 0.09, 'sine');
    setTimeout(() => playTone(1320, 0.42, 0.07, 'sine'), 120);
  }
  function playHorn(kind = 'scooter') {
    if (kind === 'bike') { playBell(); return; }
    if (kind === 'audi_a6') {
      playTone(415, 0.32, 0.08, 'sawtooth');
      playTone(523, 0.32, 0.07, 'sawtooth');
    } else if (kind === 'car') {
      playTone(392, 0.28, 0.07, 'sawtooth');
      playTone(494, 0.28, 0.06, 'sawtooth');
    } else {
      playTone(740, 0.10, 0.06, 'square');
      setTimeout(() => playTone(740, 0.12, 0.06, 'square'), 140);
    }
  }
  function playDiscovery() {
    playTone(523, 0.25, 0.09, 'triangle');
    setTimeout(() => playTone(659, 0.25, 0.09, 'triangle'), 120);
    setTimeout(() => playTone(784, 0.42, 0.1, 'triangle'), 240);
  }
  function playMonkey() {
    playTone(680, 0.12, 0.06, 'sawtooth', 1050);
    setTimeout(() => playTone(820, 0.1, 0.05, 'sawtooth', 580), 110);
  }
  function playShutter() {
    playTone(900, 0.05, 0.08, 'square', 220);
  }
  function playCoin() {
    playTone(880, 0.1, 0.08, 'sine');
    setTimeout(() => playTone(1175, 0.22, 0.09, 'sine'), 80);
  }
  function playGearShift(isSport = false) {
    playTone(190, 0.06, 0.06, 'triangle', 90);
    if (isSport) {
      setTimeout(() => playTone(125, 0.08, 0.07, 'sawtooth', 62), 45);
    }
  }
  function playCrash(intensity = 0.7) {
    if (!initialized || !ctx || muted) return;
    const clamped = Math.max(0.2, Math.min(1.0, intensity));
    playTone(115, 0.26, 0.16 * clamped, 'sawtooth', 34);
    try {
      const len = Math.floor(ctx.sampleRate * 0.24);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.065));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1100;
      flt.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.value = 0.18 * clamped;
      src.connect(flt); flt.connect(g); g.connect(ctx.destination);
      src.start();
    } catch (e) {}
  }
  function playCash() {
    playTone(1318.5, 0.11, 0.09, 'triangle');
    setTimeout(() => playTone(1975.5, 0.22, 0.09, 'triangle'), 75);
  }
  function playSirenChirp() {
    playTone(680, 0.19, 0.06, 'sine', 1120);
    setTimeout(() => playTone(1120, 0.19, 0.055, 'sine', 680), 190);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return {
    init,
    update,
    playBell,
    playHorn,
    playDiscovery,
    playMonkey,
    playShutter,
    playCoin,
    playGearShift,
    playCrash,
    playCash,
    playSirenChirp,
    toggleMute,
    isMuted: () => muted
  };
})();
