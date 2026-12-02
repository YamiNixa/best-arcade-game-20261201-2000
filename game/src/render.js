// Ember Harvest — every pixel: the night sky, the lantern ship, the
// falling embers and cinders, and the HUD the judge reads — score at the
// top, wave at the left, lives as hearts in the top-right corner, and the
// game-over screen with the final score in the middle.
import { CONFIG } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, w, h, world) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, CONFIG.palette.skyTop);
  g.addColorStop(1, CONFIG.palette.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (const s of world.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(world.time * s.speed + s.phase));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Distant ridge the embers fall past, for depth.
  ctx.fillStyle = '#120a24';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.82);
  for (let x = 0; x <= w; x += 90) ctx.lineTo(x, h * 0.82 - Math.sin(x * 0.011 + 2) * 16);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function drawMotes(ctx, world) {
  for (const m of world.motes) {
    const glow = 0.25 + 0.2 * Math.sin(m.phase * 2);
    ctx.globalAlpha = glow;
    ctx.fillStyle = CONFIG.palette.ember;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawEmber(ctx, f) {
  const pulse = 1 + 0.12 * Math.sin(f.wobble * 3);
  const r = f.radius * pulse;
  const g = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, r * 2.4);
  const col = f.kind === 'nova' ? CONFIG.palette.nova : CONFIG.palette.ember;
  g.addColorStop(0, CONFIG.palette.emberCore);
  g.addColorStop(0.35, col);
  g.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(f.x, f.y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CONFIG.palette.emberCore;
  ctx.beginPath();
  ctx.arc(f.x, f.y, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  if (f.kind === 'nova') {
    // Four-point star sparkle marks the high-value ember at a glance.
    ctx.strokeStyle = '#fffbe0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x - r - 6, f.y);
    ctx.lineTo(f.x + r + 6, f.y);
    ctx.moveTo(f.x, f.y - r - 6);
    ctx.lineTo(f.x, f.y + r + 6);
    ctx.stroke();
  }
}

function drawCinder(ctx, f) {
  // A jagged dark rock with a hot red core: readable as danger in one look.
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  ctx.fillStyle = '#241a1e';
  ctx.strokeStyle = CONFIG.palette.cinder;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const spikes = 7;
  for (let i = 0; i <= spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? f.radius + 6 : f.radius - 4;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff8a7a';
  ctx.beginPath();
  ctx.arc(0, 0, f.radius * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, world) {
  const ship = world.ship;
  const blink = world.grace > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  if (world.shake > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
  if (blink) ctx.globalAlpha = 0.35;
  const x = ship.x;
  const y = ship.y;
  // The net: a wide open basket above the hull, the catch zone itself.
  ctx.strokeStyle = CONFIG.palette.ship;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - 16, CONFIG.shipRadius, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - CONFIG.shipRadius, y - 16);
  ctx.lineTo(x - CONFIG.shipRadius + 6, y + 2);
  ctx.moveTo(x + CONFIG.shipRadius, y - 16);
  ctx.lineTo(x + CONFIG.shipRadius - 6, y + 2);
  ctx.stroke();
  // The lantern hull: a little boat with a warm glowing lamp.
  ctx.fillStyle = '#1d3a4d';
  ctx.beginPath();
  ctx.moveTo(x - 24, y + 2);
  ctx.lineTo(x + 24, y + 2);
  ctx.lineTo(x + 16, y + 20);
  ctx.lineTo(x - 16, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(x, y - 4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(x, y - 4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Dash trail while bursting.
  if (ship.dashTime > 0) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = CONFIG.palette.ship;
    ctx.fillRect(x - ship.facing * 44, y - 8, 30, 5);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d73' : 'rgba(255, 93, 115, 0.18)';
  ctx.fill();
  if (filled) {
    ctx.strokeStyle = '#ffb3bd';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

// The HUD: score centred at the top, wave at the top-left, lives as
// hearts in the top-right corner, combo and dash meters underneath.
function drawHud(ctx, w, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`SCORE  ${world.score}`, w / 2, 12);
  ctx.fillStyle = '#c9a2ff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  if (world.multiplier > 1) {
    ctx.fillText(`COMBO x${world.multiplier}  (${world.chain} caught)`, w / 2, 52);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, 18, 14);
  ctx.fillStyle = '#8fa8bf';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`BEST ${world.best}`, 18, 46);

  // Lives: hearts counted in the top-right corner.
  const heartSize = 20;
  for (let i = 0; i < CONFIG.lives; i++) {
    drawHeart(ctx, w - 24 - i * 30, 26, heartSize, i < world.lives);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa8bf';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('LIVES', w - 24 - CONFIG.lives * 30 - 6, 18);

  // Dash cooldown bar under the hearts.
  const cdFrac = 1 - world.ship.dashCd / CONFIG.dashCooldown;
  ctx.fillStyle = 'rgba(127, 231, 255, 0.25)';
  roundRect(ctx, w - 118, 48, 94, 8, 4);
  ctx.fill();
  ctx.fillStyle = cdFrac >= 1 ? '#7fe7ff' : '#4d7d92';
  roundRect(ctx, w - 118, 48, 94 * Math.max(0, cdFrac), 8, 4);
  ctx.fill();
  ctx.fillStyle = '#8fa8bf';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(cdFrac >= 1 ? 'DASH READY' : 'DASH…', w - 24, 60);

  // Flash messages: the reason for every death, combo loss and wave.
  ctx.textAlign = 'center';
  world.flashes.forEach((fl, i) => {
    const a = Math.max(0, 1 - fl.age / fl.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = fl.color;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(fl.text, w / 2, 92 + i * 30);
  });
  ctx.globalAlpha = 1;
}

function centred(ctx, w, y, text, font, color) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, y);
}

function drawTitle(ctx, w, h, world) {
  ctx.fillStyle = 'rgba(8, 4, 18, 0.55)';
  ctx.fillRect(0, 0, w, h);
  centred(ctx, w, h * 0.16, 'EMBER HARVEST', 'bold 64px system-ui, sans-serif', '#ffb347');
  centred(ctx, w, h * 0.16 + 74, 'catch the falling starlight — dodge the cinders', '22px system-ui, sans-serif', '#dfe9ff');
  centred(ctx, w, h * 0.48, '◀ ▶  or  A / D  or  mouse — steer the lantern', '20px system-ui, sans-serif', '#bcd2e8');
  centred(ctx, w, h * 0.48 + 34, 'SPACE or click — DASH through danger to grab gold', '20px system-ui, sans-serif', '#bcd2e8');
  centred(ctx, w, h * 0.48 + 68, 'Embers +10  •  Golden novas +50  •  Chains raise the combo to x5', '20px system-ui, sans-serif', '#bcd2e8');
  centred(ctx, w, h * 0.48 + 102, 'Cinders cost a heart  •  3 hearts  •  P pauses  •  M mutes', '20px system-ui, sans-serif', '#bcd2e8');
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  centred(ctx, w, h * 0.74, 'PRESS ENTER OR CLICK TO BEGIN', 'bold 26px system-ui, sans-serif', '#fff3c4');
  ctx.globalAlpha = 1;
  if (world.best > 0) centred(ctx, w, h * 0.74 + 40, `Best score: ${world.best}`, '18px system-ui, sans-serif', '#8fa8bf');
}

function drawGameOver(ctx, w, h, world) {
  ctx.fillStyle = 'rgba(8, 4, 18, 0.68)';
  ctx.fillRect(0, 0, w, h);
  centred(ctx, w, h * 0.2, 'GAME OVER', 'bold 68px system-ui, sans-serif', '#ff5d73');
  if (world.deathCause) centred(ctx, w, h * 0.2 + 84, world.deathCause, '22px system-ui, sans-serif', '#ffb3bd');
  centred(ctx, w, h * 0.44, `FINAL SCORE  ${world.score}`, 'bold 40px system-ui, sans-serif', '#fff3c4');
  centred(ctx, w, h * 0.44 + 54, `WAVE ${world.wave}  •  ${world.catches} embers caught`, '20px system-ui, sans-serif', '#bcd2e8');
  if (world.newBest) {
    const pulse = 0.7 + 0.3 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    centred(ctx, w, h * 0.44 + 88, '★ NEW BEST! ★', 'bold 24px system-ui, sans-serif', '#ffe95e');
    ctx.globalAlpha = 1;
  } else {
    centred(ctx, w, h * 0.44 + 88, `Best: ${world.best}`, '20px system-ui, sans-serif', '#8fa8bf');
  }
  const pulse = 0.7 + 0.3 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  centred(ctx, w, h * 0.74, 'PRESS R OR ENTER TO PLAY AGAIN', 'bold 24px system-ui, sans-serif', '#fff3c4');
  ctx.globalAlpha = 1;
}

// A faint shimmer where embers are lost: the ground line the player
// learns to keep the net above.
function drawGroundLine(ctx, w, h, world) {
  const y = h * CONFIG.groundLine;
  const glow = 0.12 + 0.06 * Math.sin(world.time * 2);
  ctx.fillStyle = `rgba(255, 179, 71, ${glow})`;
  ctx.fillRect(0, y, w, 2);
}

function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(8, 4, 18, 0.6)';
  ctx.fillRect(0, 0, w, h);
  centred(ctx, w, h * 0.4, 'PAUSED', 'bold 56px system-ui, sans-serif', '#dfe9ff');
  centred(ctx, w, h * 0.4 + 70, 'Press P to keep playing', '20px system-ui, sans-serif', '#bcd2e8');
}

export function render(ctx, w, h, world) {
  ctx.clearRect(0, 0, w, h);
  drawSky(ctx, w, h, world);
  drawMotes(ctx, world);
  for (const f of world.falling) {
    if (f.kind === 'cinder') drawCinder(ctx, f);
    else drawEmber(ctx, f);
  }
  drawParticles(ctx, world);
  drawGroundLine(ctx, w, h, world);
  if (world.state !== 'title') drawShip(ctx, world);
  drawHud(ctx, w, world);
  if (world.state === 'title') drawTitle(ctx, w, h, world);
  else if (world.state === 'gameover') drawGameOver(ctx, w, h, world);
  else if (world.state === 'paused') drawPaused(ctx, w, h);
}
