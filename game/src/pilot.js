// The autopilot: steers the skiff toward a point and brakes to a stop there.
// The player uses it by clicking (a nav target), and the screenshot scenes use
// it to play the real rules forward without a human at the keys.
import { MAP, worldById } from './worlds.js';

const ARRIVE = 26; // px: close enough to call a nav target reached

/**
 * Thrust direction for this step, from the ship's position and velocity toward
 * `target`. Returns { ax, ay, brake }: a unit thrust vector, or a brake when
 * the ship is moving fast toward a near target.
 */
export function steerTo(ship, target) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < ARRIVE) {
    const speed = Math.hypot(ship.vx, ship.vy);
    return speed > 12 ? { ax: 0, ay: 0, brake: true } : { ax: 0, ay: 0, brake: false };
  }
  // Desired velocity: fast far away, gentle up close — slow enough that the
  // hold zone can stop the ship before it reaches the world's surface.
  const want = Math.min(300, 40 + dist * 0.55);
  const wx = (dx / dist) * want;
  const wy = (dy / dist) * want;
  let ax = wx - ship.vx;
  let ay = wy - ship.vy;
  const len = Math.hypot(ax, ay);
  if (len < 1) return { ax: 0, ay: 0, brake: false };
  return { ax: ax / len, ay: ay / len, brake: false };
}

/** The point to hover at while scanning a world: just outside its edge, on the side facing the ship. */
export function hoverPoint(mission, world) {
  const ship = mission.ship;
  const dx = ship.x - world.x;
  const dy = ship.y - world.y;
  const dist = Math.hypot(dx, dy) || 1;
  const gap = world.radius + 16;
  return { x: world.x + (dx / dist) * gap, y: world.y + (dy / dist) * gap };
}

/**
 * Fly to a point and hold there: steer fast from far away, then kill velocity
 * and sit still inside the hold zone, nudging gently back when drift carries
 * the ship out. Scanning and docking both need the ship slow and still.
 */
function flyToHold(ship, point) {
  const dx = point.x - ship.x;
  const dy = point.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (dist < 46) {
    if (speed > 22) return { ax: 0, ay: 0, brake: true };
    if (dist > 6) {
      const want = 26;
      const wx = (dx / dist) * want;
      const wy = (dy / dist) * want;
      const ax = wx - ship.vx;
      const ay = wy - ship.vy;
      const len = Math.hypot(ax, ay);
      if (len < 1) return { ax: 0, ay: 0, brake: false };
      return { ax: ax / len, ay: ay / len, brake: false };
    }
    return { ax: 0, ay: 0, brake: true };
  }
  return steerTo(ship, point);
}

/**
 * Drive the mission toward charting `worldId`: fly to its hover point, then
 * hold still while the scan runs. Returns true once the world is charted.
 */
export function pilotChart(mission, worldId) {
  const world = worldById(mission, worldId);
  if (!world) return true;
  if (world.charted) return true;
  return flyToHold(mission.ship, hoverPoint(mission, world));
}

/** Keep the ship inside the map when a target would carry it out. */
export function clampTarget(point) {
  return {
    x: Math.min(MAP.x + MAP.width - 20, Math.max(MAP.x + 20, point.x)),
    y: Math.min(MAP.y + MAP.height - 20, Math.max(MAP.y + 20, point.y)),
  };
}

/**
 * Fly to Lantern Station and sit docked until the tanks are full (or the
 * credits run out). Returns true once refuelling is done.
 */
export function pilotRefuel(mission) {
  const station = worldById(mission, 'lantern');
  if (!station) return true;
  if (mission.fuel >= 99 || mission.credits <= 0) return true;
  return flyToHold(mission.ship, hoverPoint(mission, station));
}
