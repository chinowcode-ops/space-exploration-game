// Astra Surveyor: tuning constants for the whole game.
// One place holds every number that shapes how the skiff flies, how a scan
// pays off and how a mission is won or lost, so balancing is a single edit.
export const VIEW = { width: 1280, height: 720 };

export const SHIP = {
  radius: 11,
  thrust: 260, // px/s^2 while a thruster is held
  turn: 3.4, // rad/s, only used by the keyboard turn keys
  drag: 0.35, // 1/s velocity damping, keeps drift readable
  brake: 320, // px/s^2 against the velocity while braking
  maxSpeed: 340,
  fuelPerSecond: 1.6, // fuel burned while thrusting
  idleFuelPerSecond: 0.05,
  bumpDamage: 14, // hull lost on a hard landing, scaled by impact speed
  bumpSpeed: 140, // impact speed above which a landing hurts
};

export const SCAN = {
  range: 64, // px beyond a world's edge where a scan holds
  maxSpeed: 55, // ship must be slower than this to hold a scan
  seconds: 6, // scan time for a full chart
  tickEvery: 0.5, // seconds between scan tick sounds
};

export const WORLD = {
  count: 8,
  fuelStart: 100,
  hullStart: 100,
  dataToWin: 0, // win is charting every world, not a data quota
  creditsPerChart: 40,
  anomalyBonus: 25,
};

export const HAZARD = {
  stormHullPerSecond: 2.2,
  radiationHullPerSecond: 1.4,
  debrisHullPerSecond: 2.8,
  hazardRange: 110, // px beyond a world's edge where its hazard bites
};

export const COLOURS = {
  spaceTop: '#070b1e',
  spaceBottom: '#120a2a',
  hudPanel: 'rgba(8, 14, 34, 0.82)',
  hudLine: 'rgba(140, 180, 255, 0.35)',
  hudText: '#cfe3ff',
  hudDim: '#7e93bd',
  hudWarn: '#ffb454',
  hudDanger: '#ff6b6b',
  hudGood: '#7dffb0',
  accent: '#ffd166',
  ship: '#e8f1ff',
  flame: '#ffb454',
  scanRing: '#7dffb0',
  logText: '#b9c8e8',
};
