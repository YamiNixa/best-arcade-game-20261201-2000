# Ember Harvest

An original arcade game for the make.fun "best arcade game" bounty.

Steer a little lantern ship through a falling night sky. **Catch the
glowing star-embers, dodge the dark cinders.** Embers are +10, golden
novas are +50 and fall fast beside the cinders. Catches chain into a
combo multiplier up to x5; dropping an ember breaks it. A cinder costs
one of three hearts. **SPACE (or click) dashes** — a short burst with
brief invulnerability and an ember magnet, so you can dive through
danger to grab gold. Cinders that whistle past the net pay a +5
near-miss bonus. Every 15 catches the wave rises: faster falls, more
cinders. Game over shows the final score, the wave reached and the
best score; R restarts instantly.

- Controls: ← → / A D / mouse to steer, SPACE or click to dash, P pause, M mute, R restart.
- Sound: synthesized with WebAudio — no audio files.
- Play: open `game/index.html` in a desktop browser (no network, no build step), or run `node serve.ts` and open http://localhost:8080.
- Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json`.

Built fresh for this bounty. All art, sound and code are original.
