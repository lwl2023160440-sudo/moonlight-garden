// input.js — keyboard and mouse input: move the gardener, click to plant /
// water / harvest / shoo, keys 1-3 pick a seed, Space waters, M mutes,
// P pauses, R restarts. One job: turn browser events into game actions.

export function createInput(canvas, hooks) {
  const input = {
    keys: new Set(),
    mouseX: 640,
    mouseY: 560,
    mouseDown: false,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    hooks.onMove(p.x, p.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    hooks.onClick(p.x, p.y);
  });

  window.addEventListener('pointerup', () => { input.mouseDown = false; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    input.keys.add(key);
    if (key === ' ') event.preventDefault();
    hooks.onKey(key);
  });

  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });

  // Held movement keys, read once per frame by main.js.
  input.moveVector = function moveVector() {
    let x = 0;
    let y = 0;
    if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
    if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
    if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
    if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x, y };
  };

  return input;
}
