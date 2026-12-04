export function createAudioEngine() {
  let ctx = null;
  let thrustGain = null;
  let thrustFilter = null;
  let droneGain = null;
  let lastWarningTime = 0;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      setupEngineLoop();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setupEngineLoop() {
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, sampleRate, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 3.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    thrustFilter = ctx.createBiquadFilter();
    thrustFilter.type = 'lowpass';
    thrustFilter.frequency.value = 180;

    thrustGain = ctx.createGain();
    thrustGain.gain.value = 0.0001;

    noise.connect(thrustFilter);
    thrustFilter.connect(thrustGain);
    thrustGain.connect(ctx.destination);
    noise.start();

    const droneOsc = ctx.createOscillator();
    const droneFilter = ctx.createBiquadFilter();
    droneGain = ctx.createGain();
    droneOsc.type = 'triangle';
    droneOsc.frequency.value = 54;
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 140;
    droneGain.gain.value = 0.018;
    droneOsc.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(ctx.destination);
    droneOsc.start();
  }

  function setThrustSound(isThrusting, isBraking) {
    if (!ctx || !thrustGain || !thrustFilter || muted) return;
    const now = ctx.currentTime;
    const targetGain = isThrusting ? 0.11 : isBraking ? 0.05 : 0.0001;
    const targetFreq = isThrusting ? 260 : isBraking ? 520 : 120;
    thrustGain.gain.setTargetAtTime(targetGain, now, 0.06);
    thrustFilter.frequency.setTargetAtTime(targetFreq, now, 0.06);
  }

  function playScanPulse() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  function playDiscoveryChord(isMajor) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const notes = isMajor ? [440, 554.37, 659.25, 880] : [392, 493.88, 587.33];
    const now = audioCtx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  function playSamplePing(kind) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const base = kind === 'fuel' ? 330 : kind === 'data' ? 660 : 480;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.16);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  function playDockChime() {
    playDiscoveryChord(false);
  }

  function playJumpSweep() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.48);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  function playLowFuelWarning() {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    if (now - lastWarningTime < 2.2) return;
    lastWarningTime = now;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.setValueAtTime(190, now + 0.12);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  function setMuted(flag) {
    muted = flag;
    if (muted && ctx) {
      if (thrustGain) thrustGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
      if (droneGain) droneGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
    }
  }

  return {
    unlock: ensureContext,
    setThrustSound,
    playScanPulse,
    playDiscoveryChord,
    playSamplePing,
    playDockChime,
    playJumpSweep,
    playLowFuelWarning,
    setMuted,
  };
}
