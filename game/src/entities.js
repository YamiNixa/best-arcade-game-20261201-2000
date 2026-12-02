// Ember Harvest — the things that fall and sparkle: star-embers to catch,
// golden novas to chase, cinders to dodge, and the burst particles that
// sell every catch and every hit. No game rules here, only motion.
import { CONFIG } from './config.js';
import { chance, range } from './random.js';
// One falling object. kind: 'ember' | 'nova' | 'cinder'.
export function spawnFalling(rng, width, wave) {
  const cinderP = Math.min(
    CONFIG.cinderChanceMax,
    CONFIG.cinderChanceBase + (wave - 1) * CONFIG.cinderChanceStep,
  );
  const roll = rng();
  let kind = 'ember';
  if (roll < cinderP) kind = 'cinder';
  else if (roll < cinderP + CONFIG.novaChance) kind = 'nova';

  const fall = CONFIG.fallBase + (wave - 1) * CONFIG.fallStep;
  const speed = fall * range(rng, 0.85, 1.25) * (kind === 'nova' ? 1.35 : 1);
  return {
    kind,
    x: range(rng, 30, width - 30),
    y: -24,
    vx: range(rng, -28, 28) * (kind === 'cinder' ? 1.4 : 1),
    vy: speed,
    radius: kind === 'nova' ? 13 : kind === 'cinder' ? 17 : 12,
    spin: range(rng, -2.2, 2.2),
    angle: range(rng, 0, Math.PI * 2),
    wobble: range(rng, 0, Math.PI * 2),
    wobbleSpeed: range(rng, 1.2, 2.6),
    dead: false,
  };
}

export function updateFalling(f, dt, width) {
  f.wobble += f.wobbleSpeed * dt;
  f.x += (f.vx + Math.sin(f.wobble) * 22) * dt;
  f.y += f.vy * dt;
  f.angle += f.spin * dt;
  if (f.x < 14) { f.x = 14; f.vx = Math.abs(f.vx); }
  if (f.x > width - 14) { f.x = width - 14; f.vx = -Math.abs(f.vx); }
}

// A short-lived spark burst. color is a css color string.
export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.65);
    particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: 0.5 + Math.random() * 0.3,
      age: 0,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

export function updateParticles(particles, dt) {
  for (const p of particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.vx *= 0.98;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].age >= particles[i].life) particles.splice(i, 1);
  }
}

// Twinkling background stars, generated once per resize.
export function makeStars(rng, width, height, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height * 0.75,
      r: 0.6 + rng() * 1.7,
      phase: rng() * Math.PI * 2,
      speed: 0.6 + rng() * 1.8,
    });
  }
  return stars;
}

// A drifting ember mote for the title screen backdrop.
export function makeMotes(rng, width, count) {
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: rng() * width,
      y: rng() * 600,
      vy: 12 + rng() * 26,
      r: 2 + rng() * 3,
      phase: rng() * Math.PI * 2,
    });
  }
  return motes;
}
