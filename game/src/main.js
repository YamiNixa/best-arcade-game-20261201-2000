// Ember Harvest — boot and frame loop. Wires the canvas, input, world and
// renderer together; keeps the clock clamped so a tab switch never jumps
// the physics; reports errors and self-test results into the DOM where a
// headless run can read them as text.
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { isMuted, toggleMute, unlockAudio } from './audio.js';
import { applyShot, runSelfTest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const errEl = document.getElementById('errlog');
const testEl = document.getElementById('testlog');

// Every uncaught error lands here (and in the hidden #errlog node) so a
// headless play-test can prove a clean run from the dumped DOM.
window.__gameErrors = [];
window.addEventListener('error', (e) => {
  const msg = `${e.message} @ ${e.filename}:${e.lineno}`;
  window.__gameErrors.push(msg);
  if (errEl) errEl.textContent = window.__gameErrors.join(' | ');
});
window.addEventListener('unhandledrejection', (e) => {
  const msg = `unhandled rejection: ${e.reason}`;
  window.__gameErrors.push(msg);
  if (errEl) errEl.textContent = window.__gameErrors.join(' | ');
});

const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
const selfTest = params.get('selftest') === '1';
const testSecs = Number(params.get('testsecs') || 20);

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: window.innerWidth, h: window.innerHeight };
}

let size = fitCanvas();
const input = createInput(canvas);
const api = createWorld(size.w, size.h);
const world = api.world;
// Debug handle for headless play-tests: lets a test drive the world
// (force a game over, then restart) without touching the game itself.
window.__emberWorld = world;

window.addEventListener('resize', () => {
  size = fitCanvas();
  api.resize(size.w, size.h);
});
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

let shotStaged = false;
let testStart = null;
let testDone = false;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;

  if (shotKind && !shotStaged) {
    shotStaged = true;
    applyShot(world, api, shotKind);
  }

  if (!window.__emberFrozen) {
    if (input.mute) {
      const m = toggleMute();
      statusEl.textContent = m ? 'Sound off' : 'Sound on';
    }
    if (selfTest && !testDone) {
      if (testStart === null) testStart = now;
      const elapsed = (now - testStart) / 1000;
      const result = runSelfTest(world, input, dt, elapsed, testSecs);
      if (result) {
        testDone = true;
        const json = JSON.stringify(result);
        testEl.textContent = json;
        document.title = `SELFTEST ${json}`;
      }
    }
    api.update(dt, input);
    input.endFrame();
  }

  render(ctx, size.w, size.h, world);
  if (world.state === 'playing') {
    statusEl.textContent = `Score ${world.score}, wave ${world.wave}, ${world.lives} lives, combo x${world.multiplier}`;
  }
}

requestAnimationFrame(frame);
