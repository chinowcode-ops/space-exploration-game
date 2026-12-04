// Keyboard and mouse input: WASD / arrows thrust, Space brakes, mouse click
// sets a nav target (or selects a world when it lands on one), Enter starts,
// R restarts, M mutes. No input is read before the player starts the mission.
import { MAP } from './worlds.js';

const KEY_DIRECTIONS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput() {
  return {
    keys: new Set(),
    brake: false,
    nav: null, // { x, y } the autopilot flies toward, or null
    click: null, // the last click position, consumed by main.js
    muted: false,
  };
}

export function attachInput(input, canvas, callbacks) {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      input.brake = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter' && callbacks.onEnter) callbacks.onEnter();
    if (event.code === 'KeyR' && callbacks.onRestart) callbacks.onRestart();
    if (event.code === 'KeyM') input.muted = !input.muted;
    if (KEY_DIRECTIONS[event.code]) {
      input.keys.add(event.code);
      input.nav = null; // taking the stick cancels the autopilot
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') input.brake = false;
    input.keys.delete(event.code);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    input.click = { x, y };
    if (x >= MAP.x && x <= MAP.x + MAP.width && y >= MAP.y && y <= MAP.y + MAP.height) {
      input.nav = { x, y };
    }
  });
}

/** The thrust direction the held keys ask for, as a unit vector (0, 0 if none). */
export function keysThrust(input) {
  let ax = 0;
  let ay = 0;
  for (const code of input.keys) {
    const dir = KEY_DIRECTIONS[code];
    if (!dir) continue;
    ax += dir[0];
    ay += dir[1];
  }
  const len = Math.hypot(ax, ay);
  if (len === 0) return { ax: 0, ay: 0 };
  return { ax: ax / len, ay: ay / len };
}
