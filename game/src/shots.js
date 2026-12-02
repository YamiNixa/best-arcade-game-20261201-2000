// Ember Harvest — screenshot staging and the headless self-test.
// ?shot=cover|action|wave|gameover builds one fixed, good-looking frame
// from the game's own code and then freezes it for the screenshot.
// ?selftest=1 plays the game with a simple autopilot and reports the
// result as JSON, so a headless browser can verify the game end to end.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';

const FAKE_INPUT = {
  axis: () => 0,
  dashQueued: false,
  confirm: false,
  pause: false,
  mute: false,
};

function place(world, rng, kind, xFrac, yFrac) {
  const w = world.width;
  const h = world.height;
  world.falling.push({
    kind,
    x: xFrac * w,
    y: yFrac * h,
    vx: range(rng, -18, 18),
    vy: (CONFIG.fallBase + (world.wave - 1) * CONFIG.fallStep) * range(rng, 0.9, 1.1),
    radius: kind === 'nova' ? 13 : kind === 'cinder' ? 17 : 12,
    spin: range(rng, -1.5, 1.5),
    angle: range(rng, 0, Math.PI * 2),
    wobble: range(rng, 0, Math.PI * 2),
    wobbleSpeed: range(rng, 1.2, 2.2),
    dead: false,
  });
}

function preRoll(world, update, seconds) {
  // Let the staged frame settle for a few frames, with no new spawns.
  world.spawnTimer = 99;
  const step = 1 / 60;
  for (let t = 0; t < seconds; t += step) update(step, FAKE_INPUT);
  world.spawnTimer = 99;
}

// Build one staged frame, then freeze the loop so the screenshot is stable.
export function applyShot(world, api, kind) {
  const { update } = api;
  const rng = mulberry32(CONFIG.shotSeed + kind.length * 97);
  const w = world.width;
  api.startRun();
  world.falling = [];
  world.particles = [];
  world.ship.x = w * 0.5;

  if (kind === 'cover') {
    world.score = 1240;
    world.wave = 3;
    world.chain = 8;
    world.multiplier = 3;
    world.catches = 32;
    world.lives = 3;
    place(world, rng, 'ember', 0.3, 0.2);
    place(world, rng, 'ember', 0.44, 0.34);
    place(world, rng, 'ember', 0.58, 0.16);
    place(world, rng, 'ember', 0.66, 0.42);
    place(world, rng, 'ember', 0.24, 0.48);
    place(world, rng, 'nova', 0.72, 0.28);
    place(world, rng, 'ember', 0.82, 0.5);
    place(world, rng, 'cinder', 0.14, 0.3);
    place(world, rng, 'cinder', 0.88, 0.22);
    api.flash('COMBO x3', '#c9a2ff');
  } else if (kind === 'action') {
    world.score = 2310;
    world.wave = 5;
    world.chain = 12;
    world.multiplier = 5;
    world.catches = 61;
    world.lives = 3;
    world.ship.x = w * 0.42;
    world.ship.facing = 1;
    world.ship.dashTime = 0.16;
    world.ship.dashCd = 0.4;
    place(world, rng, 'nova', 0.56, 0.62);
    place(world, rng, 'ember', 0.5, 0.3);
    place(world, rng, 'ember', 0.64, 0.18);
    place(world, rng, 'ember', 0.36, 0.44);
    place(world, rng, 'cinder', 0.5, 0.52);
    place(world, rng, 'cinder', 0.7, 0.36);
    place(world, rng, 'ember', 0.8, 0.55);
    api.flash('DASH!', '#7fe7ff');
  } else if (kind === 'wave') {
    world.score = 4860;
    world.wave = 8;
    world.chain = 16;
    world.multiplier = 5;
    world.catches = 118;
    world.lives = 2;
    world.ship.x = w * 0.55;
    const spots = [
      ['ember', 0.2, 0.14], ['ember', 0.32, 0.3], ['nova', 0.44, 0.2],
      ['ember', 0.56, 0.38], ['cinder', 0.62, 0.16], ['ember', 0.7, 0.3],
      ['cinder', 0.78, 0.44], ['ember', 0.86, 0.18], ['ember', 0.12, 0.46],
      ['cinder', 0.28, 0.55], ['ember', 0.94, 0.52], ['nova', 0.68, 0.58],
    ];
    for (const [k, x, y] of spots) place(world, rng, k, x, y);
    api.flash('WAVE 8 — faster!', '#7fe7ff');
  } else if (kind === 'gameover') {
    world.score = 3420;
    world.wave = 6;
    world.catches = 87;
    world.chain = 0;
    world.multiplier = 1;
    world.lives = 0;
    world.best = 3420;
    world.newBest = true;
    world.state = 'gameover';
    world.deathCause = 'A CINDER struck your lantern!';
    world.falling = [];
  } else {
    return false;
  }

  if (kind !== 'gameover') preRoll(world, update, 0.35);
  window.__emberFrozen = true;
  return true;
}

// Autopilot for the self-test: steer toward the nearest catchable ember,
// dash when a nova is close and a cinder is in the way. Returns a result
// object once the test seconds have elapsed, else null.
export function runSelfTest(world, input, dt, elapsed, testSecs) {
  if (world.state === 'title' || world.state === 'gameover') {
    input.confirm = true;
  }
  if (world.state !== 'playing') return null;

  let target = null;
  let bestD = Infinity;
  for (const f of world.falling) {
    if (f.kind === 'cinder') continue;
    const d = Math.abs(f.x - world.ship.x) + Math.max(0, world.ship.y - f.y) * 0.4;
    if (d < bestD) { bestD = d; target = f; }
  }
  if (target) {
    input.pointerActive = true;
    input.pointerX = target.x;
  }
  const nearNova = world.falling.some(
    (f) => f.kind === 'nova' && Math.abs(f.x - world.ship.x) < 130 && f.y > world.ship.y - 260,
  );
  const cinderNear = world.falling.some(
    (f) => f.kind === 'cinder' && Math.abs(f.x - world.ship.x) < 90 && f.y > world.ship.y - 200,
  );
  if (nearNova && cinderNear && world.ship.dashCd <= 0) input.dashQueued = true;

  if (elapsed >= testSecs) {
    window.__emberFrozen = true;
    return {
      selftest: 'ember-harvest',
      seconds: testSecs,
      score: world.score,
      catches: world.catches,
      wave: world.wave,
      lives: world.lives,
      state: world.state,
      errors: (window.__gameErrors || []).length,
    };
  }
  return null;
}
