// The game loop: fixed-step simulation, click-to-fly, keyboard thrust, and the
// screenshot scenes (?shot=start|survey|charted&seed=) that stage themselves
// on load so a screenshot is one page load away.
import { VIEW } from './config.js';
import { attachInput, createInput, keysThrust } from './input.js';
import { beginMission, createMission, resetMission, stepMission, STATUS_PLAYING, STATUS_TITLE } from './worlds.js';
import { createRenderer, drawFrame } from './render.js';
import { clampTarget, steerTo } from './pilot.js';
import { createAudio, playSound, setThrustHum } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

const mission = createMission(seed);
const renderer = createRenderer(seed);
const input = createInput();
const audio = createAudio();
let lastTime = 0;
let accumulator = 0;

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function nearestWorldAt(point) {
  let best = null;
  let bestDist = 52;
  for (const world of mission.worlds) {
    const dist = Math.hypot(point.x - world.x, point.y - world.y);
    if (dist < world.radius + 14 && dist < bestDist) {
      best = world;
      bestDist = dist;
    }
  }
  return best;
}

attachInput(input, canvas, {
  onEnter: () => {
    if (mission.status === STATUS_TITLE) {
      beginMission(mission);
      setThrustHum(audio, false);
    }
  },
  onRestart: () => {
    resetMission(mission);
    input.nav = null;
  },
});

function frame(time) {
  requestAnimationFrame(frame);
  if (!lastTime) lastTime = time;
  let elapsed = (time - lastTime) / 1000;
  lastTime = time;
  if (elapsed > 0.25) elapsed = 0.25;
  accumulator += elapsed;

  // A click on a world selects it and flies the autopilot there; a click on
  // empty map just sets a nav point. Clicking also launches from the title.
  if (input.click) {
    const point = input.click;
    input.click = null;
    if (mission.status === STATUS_TITLE) {
      beginMission(mission);
    } else if (mission.status === STATUS_PLAYING) {
      const world = nearestWorldAt(point);
      if (world) {
        mission.selectedId = world.id;
        input.nav = clampTarget({ x: world.x, y: world.y });
      }
    }
  }
  audio.enabled = !input.muted;

  while (accumulator >= STEP) {
    accumulator -= STEP;
    let thrust = { ax: 0, ay: 0 };
    let brake = input.brake;
    if (mission.status === STATUS_PLAYING) {
      const keys = keysThrust(input);
      if (keys.ax !== 0 || keys.ay !== 0) {
        thrust = keys;
      } else if (input.nav) {
        const steer = steerTo(mission.ship, input.nav);
        thrust = { ax: steer.ax, ay: steer.ay };
        brake = brake || steer.brake;
        if (Math.hypot(input.nav.x - mission.ship.x, input.nav.y - mission.ship.y) < 26) input.nav = null;
      }
    }
    const sounds = stepMission(mission, STEP, { ax: thrust.ax, ay: thrust.ay, brake });
    setThrustHum(audio, mission.status === STATUS_PLAYING && (thrust.ax !== 0 || thrust.ay !== 0));
    for (const sound of sounds) playSound(audio, sound);
  }
  drawFrame(ctx, renderer, mission, time / 1000);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `Fuel ${Math.ceil(mission.fuel)}, hull ${Math.ceil(mission.hull)}, data ${mission.data}, charted ${mission.worlds.filter((w) => w.charted).length} of 8.`;
  }
}

if (shot) {
  // Screenshot mode: stage the scene, draw one frame, and stop the loop from
  // drifting it further (the frame is deterministic for the seed).
  stageShot(shot, mission);
  drawFrame(ctx, renderer, mission, 0.6);
} else {
  requestAnimationFrame(frame);
}
