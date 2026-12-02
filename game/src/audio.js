// Ember Harvest — all sound is synthesized with WebAudio oscillators;
// the game ships no audio files and stays silent until the player first
// interacts, because browsers block audio before a gesture.
let ctx = null;
let muted = false;

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

// Unlock audio on the first gesture; safe to call before any sound.
export function unlockAudio() {
  const ac = audioCtx();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Headless or blocked audio must never break the game loop.
  }
}

// Catch blip: pitch climbs with the combo rung, so a hot streak sounds hot.
export function playCatch(rung) {
  const base = 520 + rung * 90;
  tone(base, 0.12, 'sine', 0.16, base * 1.6);
}

// Golden nova: a bright two-note chime.
export function playNova() {
  tone(880, 0.14, 'triangle', 0.18, 1320);
  setTimeout(() => tone(1320, 0.18, 'triangle', 0.14, 1760), 70);
}

// Cinder hit: a low thud that says exactly why a heart vanished.
export function playHit() {
  tone(160, 0.28, 'sawtooth', 0.22, 55);
}

// Dash: a short airy sweep.
export function playDash() {
  tone(300, 0.16, 'sine', 0.1, 900);
}

// Wave clear: a rising three-note fanfare.
export function playWave() {
  [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.15), i * 90));
}

// Game over: three descending notes.
export function playGameOver() {
  [392, 311, 233].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.16), i * 170));
}

// Missed ember: a soft falling sigh — the combo is gone, the player hears it.
export function playMiss() {
  tone(420, 0.2, 'sine', 0.07, 180);
}
