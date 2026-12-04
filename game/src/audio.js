// All sound is synthesized with WebAudio: no audio files ship with the game.
// A soft thruster hum, scan ticks, a discovery chime and a warning buzz.
export function createAudio() {
  return { ctx: null, master: null, hum: null, humGain: null, enabled: true };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  const Ctx = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctx) return null;
  audio.ctx = new Ctx();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = 0.35;
  audio.master.connect(audio.ctx.destination);
  return audio.ctx;
}

function blip(audio, freq, seconds, type = 'sine', volume = 0.2, slideTo = null) {
  if (!audio.enabled) return;
  const ctx = ensureContext(audio);
  if (!ctx || ctx.state === 'suspended') return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

/** Start the thruster hum while the ship burns fuel; safe to call every frame. */
export function setThrustHum(audio, on) {
  if (!audio.enabled) on = false;
  if (!on) {
    if (audio.hum) {
      try { audio.hum.stop(); } catch { /* already stopped */ }
      audio.hum.disconnect();
      audio.hum = null;
      audio.humGain = null;
    }
    return;
  }
  const ctx = ensureContext(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  if (!audio.hum) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 52;
    gain.gain.value = 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    osc.start();
    audio.hum = osc;
    audio.humGain = gain;
  }
}

/** Play one of the named sound events the simulation returns. */
export function playSound(audio, name) {
  if (!audio.enabled) return;
  if (name === 'scan') blip(audio, 880, 0.08, 'sine', 0.12);
  if (name === 'chart') {
    blip(audio, 523, 0.14, 'sine', 0.2);
    setTimeout(() => blip(audio, 784, 0.2, 'sine', 0.2), 110);
    setTimeout(() => blip(audio, 1046, 0.28, 'sine', 0.18), 220);
  }
  if (name === 'warn') blip(audio, 196, 0.25, 'square', 0.12, 130);
  if (name === 'signal') {
    blip(audio, 1174, 0.1, 'sine', 0.14);
    setTimeout(() => blip(audio, 1568, 0.14, 'sine', 0.12), 100);
  }
  if (name === 'thrust') { /* the hum covers thrust; nothing per frame */ }
}
