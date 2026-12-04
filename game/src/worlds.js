// The Ember Reach: the eight worlds, the survey skiff, and the rules that move
// them. Everything the game simulates lives here; rendering only draws it.
import { HAZARD, SCAN, SHIP, WORLD } from './config.js';
import { makeRng, pick } from './rng.js';

export const STATUS_TITLE = 'title';
export const STATUS_PLAYING = 'playing';
export const STATUS_WON = 'won';
export const STATUS_LOST = 'lost';

// The map the HUD leaves open: left chart panel ends at x=232, the log panel
// starts at x=1056, the top bar ends at y=64.
export const MAP = { x: 232, y: 64, width: 816, height: 648 };

const WORLD_DEFS = [
  { id: 'lantern', name: 'Lantern Station', kind: 'station', x: 306, y: 150, radius: 26, base: '#c9d6ea', accent: '#ffd166', hazard: null, resource: 'Refuel dock', data: 0, flavor: 'Home dock. Fuel here costs credits, 1 credit for 2 fuel.' },
  { id: 'threnody', name: 'Threnody', kind: 'ice', x: 540, y: 132, radius: 30, base: '#a8d8f0', accent: '#e8f6ff', hazard: null, resource: 'Exotic ice', data: 12, flavor: 'A frozen ocean under a cracked shell. The ice sings when the wind finds it.' },
  { id: 'caldera', name: 'Caldera-9', kind: 'lava', x: 770, y: 158, radius: 34, base: '#e2603c', accent: '#ffb454', hazard: 'storm', resource: 'Magma glass', data: 16, flavor: 'Ash storms scour the hull. Chart it fast, or chart it from farther out.' },
  { id: 'mire', name: 'Mire', kind: 'ocean', x: 962, y: 268, radius: 36, base: '#2e8f7a', accent: '#7dffb0', hazard: null, resource: 'Bloom algae', data: 14, flavor: 'Shallow seas full of drifting light. The algae bloom only at dusk.' },
  { id: 'rustfall', name: 'Rustfall', kind: 'desert', x: 884, y: 486, radius: 32, base: '#c98a4b', accent: '#f2d5a0', hazard: null, resource: 'Relic alloys', data: 14, flavor: 'Old machines half-buried in red dust. Something here was built to last.' },
  { id: 'halcyon', name: 'Halcyon', kind: 'garden', x: 622, y: 428, radius: 38, base: '#5da85f', accent: '#c9f2a8', hazard: null, resource: 'Seed vaults', data: 18, flavor: 'Meadows under a green sky. The survey drones call it the prettiest rock in the Reach.' },
  { id: 'vostok', name: 'Vostok Drift', kind: 'derelict', x: 372, y: 492, radius: 24, base: '#8d7fb8', accent: '#d9c8ff', hazard: 'debris', resource: 'Drift wreckage', data: 20, flavor: 'A dead freighter turning slowly in a debris field. Its log core is still warm.' },
  { id: 'choir', name: 'Pale Choir', kind: 'gas', x: 700, y: 630, radius: 46, base: '#d8c9a3', accent: '#fff3c9', hazard: 'radiation', resource: 'Choir gas', data: 18, flavor: 'A ringed giant humming in the dark. Its radiation belts bite the hull.' },
];

/** A fresh mission state. `seed` fixes the starfield, the signal spawns and the small position jitter. */
export function createMission(seed = 7) {
  const rng = makeRng(seed);
  const worlds = WORLD_DEFS.map((def) => ({
    ...def,
    x: def.x + (rng() - 0.5) * 14,
    y: def.y + (rng() - 0.5) * 14,
    charted: false,
    scan: 0,
    revealed: def.id === 'lantern',
  }));
  const station = worlds[0];
  return {
    seed,
    rng,
    worlds,
    ship: { x: station.x, y: station.y + station.radius + 30, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: WORLD.fuelStart,
    hull: WORLD.hullStart,
    data: 0,
    credits: 30,
    time: 0,
    status: STATUS_TITLE,
    lostReason: '',
    log: [],
    selectedId: 'lantern',
    nav: null,
    scanningId: null,
    scanTick: 0,
    signal: null,
    signalTimer: 18,
    warnedLowFuel: false,
    hazardInside: {},
    docked: false,
    shake: 0,
  };
}

export function chartedCount(mission) {
  return mission.worlds.filter((w) => w.charted).length;
}

export function worldById(mission, id) {
  return mission.worlds.find((w) => w.id === id) ?? null;
}

export function missionClock(mission) {
  const total = Math.floor(mission.time);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function logLine(mission, text, kind = 'info') {
  mission.log.push({ t: missionClock(mission), text, kind });
  if (mission.log.length > 14) mission.log.shift();
}

/** Distance between the ship and a world's centre, minus the world's radius. */
function clearance(mission, world) {
  const dx = mission.ship.x - world.x;
  const dy = mission.ship.y - world.y;
  return Math.hypot(dx, dy) - world.radius;
}

function nearestWorldInRange(mission, range) {
  let best = null;
  let bestGap = Infinity;
  for (const world of mission.worlds) {
    const gap = clearance(mission, world);
    if (gap <= range && gap < bestGap) {
      best = world;
      bestGap = gap;
    }
  }
  return best;
}

function spawnSignal(mission) {
  const rng = mission.rng;
  const x = MAP.x + 60 + rng() * (MAP.width - 120);
  const y = MAP.y + 60 + rng() * (MAP.height - 120);
  mission.signal = { x, y, ttl: 30 };
  logLine(mission, `Faint signal picked up at ${Math.round(x)}, ${Math.round(y)} — fly to it.`, 'signal');
}

function chartWorld(mission, world) {
  world.charted = true;
  world.scan = 1;
  mission.data += world.data;
  mission.credits += WORLD.creditsPerChart;
  logLine(mission, `Charted ${world.name}: ${world.resource} (+${world.data} data, +${WORLD.creditsPerChart} cr).`, 'find');
  logLine(mission, world.flavor, 'info');
  if (chartedCount(mission) === mission.worlds.length) {
    mission.status = STATUS_WON;
    logLine(mission, `All ${mission.worlds.length} worlds charted. The Ember Reach is mapped — mission complete.`, 'win');
  }
}

function lose(mission, reason) {
  mission.status = STATUS_LOST;
  mission.lostReason = reason;
  logLine(mission, reason === 'stranded'
    ? 'Fuel empty and drifting. The skiff sends its last ping — mission lost.'
    : 'Hull breached. The skiff breaks apart over the Reach — mission lost.', 'lose');
}

/**
 * One fixed step of the simulation. `input` is { ax, ay, brake } where ax/ay
 * is a unit thrust direction (0, 0 when no thruster is held). Returns a list
 * of sound events for the frame: 'thrust', 'scan', 'chart', 'warn', 'signal'.
 */
export function stepMission(mission, dt, input) {
  const sounds = [];
  if (mission.status === STATUS_WON || mission.status === STATUS_LOST) return sounds;
  if (mission.status === STATUS_TITLE) return sounds;
  mission.time += dt;
  const ship = mission.ship;

  // --- thrust and drift ---
  const thrusting = (input.ax !== 0 || input.ay !== 0) && mission.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    ship.vx += input.ax * SHIP.thrust * dt;
    ship.vy += input.ay * SHIP.thrust * dt;
    mission.fuel = Math.max(0, mission.fuel - SHIP.fuelPerSecond * dt);
    sounds.push('thrust');
  } else {
    mission.fuel = Math.max(0, mission.fuel - SHIP.idleFuelPerSecond * dt);
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const cut = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
  }
  const damp = Math.exp(-SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  if (speed > 20) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.min(MAP.x + MAP.width - SHIP.radius, Math.max(MAP.x + SHIP.radius, ship.x));
  ship.y = Math.min(MAP.y + MAP.height - SHIP.radius, Math.max(MAP.y + SHIP.radius, ship.y));

  // --- landings: bounce off a world, hard ones cost hull ---
  for (const world of mission.worlds) {
    const dx = ship.x - world.x;
    const dy = ship.y - world.y;
    const dist = Math.hypot(dx, dy);
    const minDist = world.radius + SHIP.radius;
    if (dist < minDist && dist > 0.01) {
      const nx = dx / dist;
      const ny = dy / dist;
      const into = ship.vx * nx + ship.vy * ny;
      ship.x = world.x + nx * minDist;
      ship.y = world.y + ny * minDist;
      if (into < 0) {
        ship.vx -= 1.6 * into * nx;
        ship.vy -= 1.6 * into * ny;
        if (-into > SHIP.bumpSpeed) {
          const hurt = Math.round(SHIP.bumpDamage * (-into / SHIP.bumpSpeed));
          mission.hull = Math.max(0, mission.hull - hurt);
          mission.shake = 0.35;
          logLine(mission, `Hard landing on ${world.name} — hull -${hurt}.`, 'warn');
          sounds.push('warn');
        }
      }
    }
  }

  // --- hazards bite near dangerous worlds ---
  for (const world of mission.worlds) {
    if (!world.hazard) continue;
    const gap = clearance(mission, world);
    const inside = gap <= HAZARD.hazardRange;
    if (inside && !mission.hazardInside[world.id]) {
      const label = world.hazard === 'storm' ? 'Ash storm' : world.hazard === 'radiation' ? 'Radiation belt' : 'Debris field';
      logLine(mission, `${label} around ${world.name} — hull is taking damage.`, 'warn');
      sounds.push('warn');
    }
    mission.hazardInside[world.id] = inside;
    if (inside) {
      const rate = world.hazard === 'storm' ? HAZARD.stormHullPerSecond
        : world.hazard === 'radiation' ? HAZARD.radiationHullPerSecond
        : HAZARD.debrisHullPerSecond;
      mission.hull = Math.max(0, mission.hull - rate * dt);
      mission.shake = Math.max(mission.shake, 0.12);
    }
  }
  mission.shake = Math.max(0, mission.shake - dt);

  // --- docking at Lantern Station refuels, paid in credits ---
  const station = mission.worlds[0];
  const dockGap = clearance(mission, station);
  const slow = Math.hypot(ship.vx, ship.vy) < 40;
  mission.docked = dockGap <= 26 && slow;
  if (mission.docked && mission.fuel < WORLD.fuelStart && mission.credits > 0) {
    const take = Math.min(12 * dt, WORLD.fuelStart - mission.fuel, mission.credits * 2);
    mission.fuel += take;
    mission.credits = Math.max(0, mission.credits - take / 2);
  }

  // --- scanning: hold still near a world to chart it ---
  const target = nearestWorldInRange(mission, SCAN.range);
  const scanSpeed = Math.hypot(ship.vx, ship.vy);
  if (target && !target.charted && scanSpeed < SCAN.maxSpeed) {
    if (mission.scanningId !== target.id) {
      mission.scanningId = target.id;
      mission.scanTick = 0;
      logLine(mission, `Scanning ${target.name}… hold position.`, 'info');
    }
    target.scan += dt / SCAN.seconds;
    mission.scanTick += dt;
    if (mission.scanTick >= SCAN.tickEvery) {
      mission.scanTick = 0;
      sounds.push('scan');
    }
    if (target.scan >= 1) {
      mission.scanningId = null;
      sounds.push('chart');
      chartWorld(mission, target);
    }
  } else if (mission.scanningId !== null) {
    const lost = worldById(mission, mission.scanningId);
    if (lost) lost.scan = Math.max(0, lost.scan - dt / (SCAN.seconds * 2));
    mission.scanningId = null;
  }

  // --- stray signals drift in and pay whoever reaches them ---
  mission.signalTimer -= dt;
  if (!mission.signal && mission.signalTimer <= 0) {
    spawnSignal(mission);
    sounds.push('signal');
    mission.signalTimer = 26;
  }
  if (mission.signal) {
    mission.signal.ttl -= dt;
    const dx = ship.x - mission.signal.x;
    const dy = ship.y - mission.signal.y;
    if (Math.hypot(dx, dy) < 30) {
      mission.data += WORLD.anomalyBonus;
      mission.credits += 10;
      logLine(mission, `Signal recovered: an old probe cache (+${WORLD.anomalyBonus} data, +10 cr).`, 'find');
      sounds.push('chart');
      mission.signal = null;
      mission.signalTimer = 24;
    } else if (mission.signal.ttl <= 0) {
      logLine(mission, 'The faint signal faded before anyone reached it.', 'info');
      mission.signal = null;
      mission.signalTimer = 20;
    }
  }

  // --- fuel warnings and losing ---
  if (!mission.warnedLowFuel && mission.fuel < 25) {
    mission.warnedLowFuel = true;
    logLine(mission, 'Fuel low — head back to Lantern Station to refuel.', 'warn');
    sounds.push('warn');
  }
  if (mission.hull <= 0) {
    lose(mission, 'hull');
    return sounds;
  }
  if (mission.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 5 && !mission.docked) {
    lose(mission, 'stranded');
    return sounds;
  }
  return sounds;
}

/** Start the mission from the title screen. */
export function beginMission(mission) {
  if (mission.status !== STATUS_TITLE) return;
  mission.status = STATUS_PLAYING;
  if (mission.log.length === 0) {
    logLine(mission, 'Skiff Kestrel away from Lantern Station. Chart all 8 worlds of the Ember Reach.', 'info');
    logLine(mission, 'Tip: click a world to fly there, or steer with WASD / arrows. Hold still near a world to scan it.', 'info');
  }
}

/** Reset the mission to a fresh one with the same seed. */
export function resetMission(mission) {
  const fresh = createMission(mission.seed);
  for (const key of Object.keys(fresh)) mission[key] = fresh[key];
}
