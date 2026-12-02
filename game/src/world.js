// Ember Harvest — the game itself: states, scoring, combos, waves, lives,
// dashing and collisions. The renderer only draws what this exposes; the
// input only feeds it. One rule to learn: catch the glowing embers, dodge
// the dark cinders. Risk pays: golden novas are worth five times an ember
// and fall fast beside the cinders; a dash through danger grabs them safe.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';
import { burst, makeMotes, makeStars, spawnFalling, updateFalling, updateParticles } from './entities.js';
import { playCatch, playDash, playGameOver, playHit, playMiss, playNova, playWave } from './audio.js';

export function loadBest() {
  try {
    return Number(window.localStorage.getItem(CONFIG.bestKey)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(CONFIG.bestKey, String(score));
  } catch {
    // Storage blocked: the run still counts, it just is not remembered.
  }
}

export function createWorld(width, height) {
  const rng = mulberry32((Math.random() * 0xffffffff) >>> 0);
  const world = {
    width,
    height,
    state: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
    score: 0,
    best: loadBest(),
    wave: 1,
    lives: CONFIG.lives,
    chain: 0,
    catches: 0,
    multiplier: 1,
    ship: { x: width / 2, y: height * CONFIG.shipY, facing: 1, dashTime: 0, dashCd: 0 },
    falling: [],
    particles: [],
    stars: makeStars(mulberry32(1337), width, height, 110),
    motes: makeMotes(mulberry32(777), width, 26),
    spawnTimer: 0.6,
    grace: 0,
    shake: 0,
    time: 0,
    flashes: [], // { text, age, life, color }
    deathCause: '',
    newBest: false,
  };

  function flash(text, color, life = 1.4) {
    world.flashes.push({ text, age: 0, life, color });
    if (world.flashes.length > 4) world.flashes.shift();
  }

  function rung() {
    return Math.min(Math.floor(world.chain / CONFIG.chainPerRung), CONFIG.comboSteps.length - 1);
  }

  function startRun() {
    world.state = 'playing';
    world.score = 0;
    world.wave = 1;
    world.lives = CONFIG.lives;
    world.chain = 0;
    world.catches = 0;
    world.multiplier = 1;
    world.falling = [];
    world.particles = [];
    world.spawnTimer = 0.5;
    world.grace = 0;
    world.shake = 0;
    world.flashes = [];
    world.deathCause = '';
    world.newBest = false;
    world.ship.x = world.width / 2;
    world.ship.dashTime = 0;
    world.ship.dashCd = 0;
  }

  function endRun(cause) {
    world.state = 'gameover';
    world.deathCause = cause;
    playGameOver();
    if (world.score > world.best) {
      world.best = world.score;
      world.newBest = true;
      saveBest(world.score);
    }
  }

  function catchFalling(f) {
    f.dead = true;
    world.chain += 1;
    world.catches += 1;
    world.multiplier = CONFIG.comboSteps[rung()];
    const base = f.kind === 'nova' ? CONFIG.novaValue : CONFIG.emberValue;
    const gained = base * world.multiplier;
    world.score += gained;
    if (f.kind === 'nova') {
      playNova();
      burst(world.particles, f.x, f.y, CONFIG.palette.nova, 22, 260);
      flash(`NOVA +${gained}`, '#ffe95e');
    } else {
      playCatch(rung());
      burst(world.particles, f.x, f.y, CONFIG.palette.ember, 12, 180);
    }
    if (world.catches % CONFIG.catchesPerWave === 0) {
      world.wave += 1;
      playWave();
      flash(`WAVE ${world.wave} — faster!`, '#7fe7ff', 1.8);
    }
  }

  function hitByCinder(f) {
    f.dead = true;
    world.lives -= 1;
    world.chain = 0;
    world.multiplier = 1;
    world.grace = CONFIG.hurtGrace;
    world.shake = 0.45;
    burst(world.particles, f.x, f.y, CONFIG.palette.cinder, 26, 320);
    playHit();
    if (world.lives <= 0) {
      endRun('A CINDER struck your lantern!');
    } else {
      flash(`CINDER HIT!  −1 ♥  (${world.lives} left)`, '#ff4d5e', 1.6);
    }
  }

  function updatePlaying(dt, input) {
    const ship = world.ship;
    const axis = input.axis(ship.x);
    if (axis !== 0) ship.facing = axis > 0 ? 1 : -1;

    // Dash: a short burst with brief invulnerability and an ember magnet.
    if (input.dashQueued && ship.dashCd <= 0 && ship.dashTime <= 0) {
      ship.dashTime = CONFIG.dashTime;
      ship.dashCd = CONFIG.dashCooldown;
      playDash();
      burst(world.particles, ship.x, ship.y, CONFIG.palette.ship, 10, 140);
    }
    ship.dashCd = Math.max(0, ship.dashCd - dt);
    const dashing = ship.dashTime > 0;
    if (dashing) ship.dashTime -= dt;
    const speed = dashing ? CONFIG.dashSpeed : CONFIG.shipSpeed;
    const dir = dashing ? ship.facing : axis;
    ship.x += dir * speed * dt;
    ship.x = Math.max(30, Math.min(world.width - 30, ship.x));

    // Spawn the next falling thing on the wave's clock.
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.falling.push(spawnFalling(rng, world.width, world.wave));
      const interval = Math.max(
        CONFIG.spawnMin,
        CONFIG.spawnBase - (world.wave - 1) * CONFIG.spawnStep,
      );
      world.spawnTimer = interval * range(rng, 0.8, 1.25);
    }

    // Dash magnet: nearby embers drift toward the net while dashing.
    const netY = ship.y - 18;
    for (const f of world.falling) {
      if (dashing && f.kind !== 'cinder') {
        const dx = ship.x - f.x;
        const dy = netY - f.y;
        const d = Math.hypot(dx, dy);
        if (d < CONFIG.dashMagnet && d > 1) {
          f.x += (dx / d) * 340 * dt;
          f.y += (dy / d) * 340 * dt;
        }
      }
      updateFalling(f, dt, world.width);
    }

    // Catch, hit, or drop each falling thing. A cinder that whistles past
    // the net without touching it pays a small near-miss bonus: flying
    // close to danger is worth points, once per cinder.
    for (const f of world.falling) {
      const d = Math.hypot(f.x - ship.x, f.y - netY);
      if (f.kind === 'cinder' && !f.nearMissed && !f.dead && d < 78 && d >= CONFIG.shipRadius + f.radius) {
        f.nearMissed = true;
        world.score += 5;
        flash('CLOSE! +5', '#9fb4c8', 0.9);
      }
      if (d < CONFIG.shipRadius + f.radius) {
        if (f.kind === 'cinder') {
          if (world.grace <= 0 && !dashing) hitByCinder(f);
          else if (dashing) { f.dead = true; burst(world.particles, f.x, f.y, '#9fb4c8', 8, 120); }
        } else {
          catchFalling(f);
        }
      } else if (f.y > world.height * CONFIG.groundLine) {
        f.dead = true;
        if (f.kind !== 'cinder') {
          if (world.chain >= CONFIG.chainPerRung) flash('Dropped! Combo lost', '#c9a2ff');
          world.chain = 0;
          world.multiplier = 1;
          playMiss();
        }
      }
    }
    world.falling = world.falling.filter((f) => !f.dead);
    world.grace = Math.max(0, world.grace - dt);
  }

  function update(dt, input) {
    world.time += dt;
    world.shake = Math.max(0, world.shake - dt);
    for (const fl of world.flashes) fl.age += dt;
    world.flashes = world.flashes.filter((fl) => fl.age < fl.life);
    updateParticles(world.particles, dt);
    for (const m of world.motes) {
      m.y -= m.vy * dt;
      m.phase += dt;
      if (m.y < -10) { m.y = world.height + 10; m.x = Math.random() * world.width; }
    }

    if (input.mute) {
      // Mute is handled by main.js (it owns the audio module); flag cleared there.
    }
    if (input.pause && world.state === 'playing') world.state = 'paused';
    else if (input.pause && world.state === 'paused') world.state = 'playing';

    if (world.state === 'title' && input.confirm) startRun();
    else if (world.state === 'gameover' && input.confirm) startRun();
    else if (world.state === 'playing') updatePlaying(dt, input);
  }

  function resize(width, height) {
    world.width = width;
    world.height = height;
    world.ship.y = height * CONFIG.shipY;
    world.ship.x = Math.max(30, Math.min(width - 30, world.ship.x));
    world.stars = makeStars(mulberry32(1337), width, height, 110);
  }

  return { world, update, resize, startRun, flash };
}
