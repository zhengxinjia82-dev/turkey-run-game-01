// Keyboard and mouse, in one place. Arrows/WASD move, Shift or Space dashes,
// E hides, Enter starts/restarts, M mutes. A mouse click sets a move target so the
// game is playable with the mouse alone too.

export function createInput(canvas) {
  const keys = new Set(); // keys currently held down (for movement and dash)
  const hits = new Set(); // keys pressed since the last check (for taps)
  const state = {
    keys,
    click: null, // {x, y} in logical field coordinates, consumed by the world
    clickTarget: null, // persistent move target until reached or a key is pressed
  };

  const norm = (k) => (k.length === 1 ? k.toLowerCase() : k);
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(norm(e.key));
    hits.add(norm(e.key));
    state.clickTarget = null; // keys override a mouse target
  };
  const up = (e) => keys.delete(norm(e.key));
  const blur = () => keys.clear();

  const toField = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  };
  const click = (e) => {
    const p = toField(e.clientX, e.clientY);
    state.click = p;
    state.clickTarget = p;
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  canvas.addEventListener('pointerdown', click);

  state.pressed = (key) => {
    // A tap counts even when the key went up again before the next frame.
    if (!hits.has(key)) return false;
    hits.delete(key);
    return true;
  };
  state.axis = () => {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('d')) x += 1;
    if (keys.has('ArrowUp') || keys.has('w')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  };
  state.dash = () => keys.has('Shift') || keys.has(' ');
  state.hide = () => keys.has('e');
  return state;
}
