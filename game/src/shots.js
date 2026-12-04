// The screenshot scenes behind ?shot=start|survey|charted. Each one plays the
// real rules forward from a fresh mission for a fixed number of steps, steered
// by the same autopilot a player gets when they click, so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { beginMission, stepMission } from './worlds.js';
import { pilotChart, pilotRefuel } from './pilot.js';

const STEP = 1 / 60;
const START_SECONDS = 4;
const SURVEY_SECONDS = 150;
const CHARTED_SECONDS = 600;

/**
 * Run the mission forward through a route of legs. A leg is a world id to
 * chart, or 'refuel' to dock at Lantern Station until the tanks are full.
 */
function flyRoute(mission, route, seconds) {
  let leg = 0;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (mission.status !== 'playing') break;
    if (leg >= route.length) break;
    const name = route[leg];
    const input = name === 'refuel' ? pilotRefuel(mission) : pilotChart(mission, name);
    if (input === true) {
      leg += 1;
      continue;
    }
    stepMission(mission, STEP, input);
  }
}

/**
 * Set `mission` to the named scene and return the screen the renderer should
 * show over it. Any unknown name is the start scene.
 */
export function stageShot(name, mission) {
  beginMission(mission);
  if (name === 'survey') {
    // Chart the station, then Threnody and Caldera-9: the log already holds
    // discoveries, the HUD shows real numbers, and the skiff is mid-flight
    // to Mire when the shutter falls.
    flyRoute(mission, ['lantern', 'threnody', 'caldera'], SURVEY_SECONDS);
    return 'playing';
  }
  if (name === 'charted') {
    flyRoute(mission, ['lantern', 'threnody', 'caldera', 'refuel', 'mire', 'rustfall', 'halcyon', 'vostok', 'refuel', 'choir'], CHARTED_SECONDS);
    return mission.status;
  }
  // Start: a few seconds of drift near the station, title overlay on top.
  for (let i = 0; i < START_SECONDS / STEP; i += 1) {
    stepMission(mission, STEP, { ax: 0, ay: 0, brake: false });
  }
  mission.status = 'title';
  return 'title';
}
