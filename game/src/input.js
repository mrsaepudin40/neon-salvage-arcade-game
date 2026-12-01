// NEON SALVAGE — input.js
// One job: keyboard + mouse state, and the edge-triggered "just pressed"
// actions the game loop consumes once per frame. No game logic lives here.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false };

  function keyName(e) {
    // Lowercase everything, so 'Escape', 'Enter', 'Shift' and 'ArrowUp'
    // compare the same as the letters the game checks for.
    return e.key.toLowerCase();
  }

  function onKeyDown(e) {
    const k = keyName(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  }

  function onKeyUp(e) {
    keys.delete(keyName(e));
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(e) {
    onMouseMove(e);
    mouse.clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    // Held keys: 'arrowleft'/'a', 'arrowright'/'d', 'arrowup'/'w', 'arrowdown'/'s'.
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('arrowleft') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    // Edge-triggered: true only on the frame the key went down.
    wasPressed(...names) {
      return names.some((n) => pressed.has(n));
    },
    dashPressed() {
      return pressed.has(' ') || pressed.has('shift');
    },
    mouseClicked() {
      return mouse.clicked;
    },
    mousePos() {
      return mouse;
    },
    // Call at the end of every frame so presses do not leak into the next.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
