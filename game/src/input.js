// Ember Harvest — keyboard, mouse and touch input, read as one small
// state object the world consumes each frame. Controls answer the same
// frame they are pressed: the loop polls this, it never waits on events.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    dash: false,        // edge-triggered: consumed by the world each frame
    dashQueued: false,
    confirm: false,     // edge-triggered: start / restart
    pause: false,       // edge-triggered
    mute: false,        // edge-triggered
    pointerX: null,     // mouse/touch x in canvas pixels, null when idle
    pointerActive: false,
  };

  function press(code) {
    if (code === 'ArrowLeft' || code === 'KeyA') state.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') state.right = true;
    if (code === 'Space') { state.dashQueued = true; state.dash = true; }
    if (code === 'Enter') state.confirm = true;
    if (code === 'KeyR') state.confirm = true;
    if (code === 'KeyP') state.pause = true;
    if (code === 'KeyM') state.mute = true;
  }

  function release(code) {
    if (code === 'ArrowLeft' || code === 'KeyA') state.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') state.right = false;
    if (code === 'Space') state.dash = false;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) press(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    release(e.code);
    keys.delete(e.code);
  });

  function pointerMove(clientX) {
    const rect = canvas.getBoundingClientRect();
    state.pointerX = clientX - rect.left;
    state.pointerActive = true;
  }

  canvas.addEventListener('pointermove', (e) => pointerMove(e.clientX));
  canvas.addEventListener('pointerdown', (e) => {
    pointerMove(e.clientX);
    state.dashQueued = true;
    state.dash = true;
  });
  canvas.addEventListener('pointerup', () => {
    state.pointerActive = false;
    state.dash = false;
  });
  canvas.addEventListener('pointerleave', () => {
    state.pointerActive = false;
  });

  // The world calls this once per frame to clear edge-triggered flags.
  state.endFrame = () => {
    state.dashQueued = false;
    state.confirm = false;
    state.pause = false;
    state.mute = false;
  };

  // Steering axis in [-1, 1]: keyboard wins, pointer steers toward itself.
  state.axis = (shipX) => {
    if (state.left && !state.right) return -1;
    if (state.right && !state.left) return 1;
    if (state.pointerActive && state.pointerX !== null) {
      const dx = state.pointerX - shipX;
      if (Math.abs(dx) < 4) return 0;
      return Math.max(-1, Math.min(1, dx / 60));
    }
    return 0;
  };

  return state;
}
