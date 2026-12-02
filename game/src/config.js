// Ember Harvest — tuning constants. One place for every number the
// designers argue about, so balance tweaks never touch game logic.
export const CONFIG = {
  // Canvas is laid out relative to the window; these are the playfield
  // fractions the world and renderer both read.
  shipY: 0.86,            // ship height as a fraction of screen height
  shipSpeed: 620,         // pixels per second at full stick
  shipRadius: 26,         // catch-net radius around the ship
  dashSpeed: 1150,        // burst speed while dashing
  dashTime: 0.22,         // seconds a dash lasts
  dashCooldown: 2.4,      // seconds between dashes
  dashMagnet: 150,        // ember attraction radius while dashing

  emberValue: 10,         // base points per ember
  novaValue: 50,          // base points per golden nova ember
  novaChance: 0.07,       // share of spawns that are golden novas
  cinderChanceBase: 0.16, // share of spawns that are cinders at wave 1
  cinderChanceStep: 0.03, // extra cinder share per wave (capped)
  cinderChanceMax: 0.42,

  fallBase: 165,          // ember fall speed at wave 1 (px/s)
  fallStep: 22,           // extra fall speed per wave
  spawnBase: 0.85,        // seconds between spawns at wave 1
  spawnStep: 0.055,       // spawn interval shrink per wave
  spawnMin: 0.34,

  comboSteps: [1, 2, 3, 5], // multiplier ladder, one rung per 4-chain
  chainPerRung: 4,        // catches needed to climb one rung
  catchesPerWave: 15,     // ember catches that advance the wave

  lives: 3,               // hearts at the start of a run
  hurtGrace: 1.6,         // invulnerable seconds after a cinder hit
  groundLine: 0.985,      // embers lost below this fraction of height

  // Screenshot staging: fixed seeds so ?shot= renders are reproducible.
  shotSeed: 20261201,
  // Best-score persistence: localStorage key, guarded wherever it is used
  // because the game also runs from file:// and on hosts that block it.
  bestKey: 'ember-harvest-best',
  // Palette anchors the renderer reads so the whole game shares one look.
  palette: {
    skyTop: '#160b2e',
    skyBottom: '#0b0714',
    ember: '#ffb347',
    emberCore: '#fff3c4',
    nova: '#ffe95e',
    cinder: '#ff4d5e',
    ship: '#7fe7ff',
  },
};
