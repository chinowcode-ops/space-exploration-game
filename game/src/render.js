// Everything the player sees: the starfield, the eight worlds, the skiff, the
// HUD numbers, the chart list and the discovery log. Drawing only reads the
// mission; it never changes it.
import { COLOURS, SCAN, VIEW } from './config.js';
import { MAP, chartedCount, missionClock } from './worlds.js';
import { makeRng } from './rng.js';

const FONT_TITLE = '700 34px system-ui, sans-serif';
const FONT_HUD = '700 20px system-ui, sans-serif';
const FONT_PANEL = '600 13px system-ui, sans-serif';
const FONT_LOG = '13px system-ui, sans-serif';
const FONT_HINT = '12px system-ui, sans-serif';

function makeStars(seed) {
  const rng = makeRng(seed * 31 + 5);
  const stars = [];
  for (let i = 0; i < 240; i += 1) {
    stars.push({ x: rng() * VIEW.width, y: rng() * VIEW.height, r: 0.5 + rng() * 1.4, phase: rng() * Math.PI * 2, speed: 0.4 + rng() * 1.2 });
  }
  return stars;
}

function makeNebulae(seed) {
  const rng = makeRng(seed * 17 + 3);
  const blobs = [];
  const hues = [265, 210, 320, 190];
  for (let i = 0; i < 4; i += 1) {
    blobs.push({ x: 260 + rng() * 760, y: 90 + rng() * 540, r: 150 + rng() * 130, hue: hues[i] });
  }
  return blobs;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawBar(ctx, x, y, w, h, fraction, good, warn) {
  const f = Math.max(0, Math.min(1, fraction));
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.fillStyle = f < 0.25 ? COLOURS.hudDanger : f < 0.55 ? warn : good;
  if (f > 0) {
    roundRect(ctx, x, y, w * f, h, 3);
    ctx.fill();
  }
}

function drawWorld(ctx, world, time) {
  const pulse = 1 + 0.03 * Math.sin(time * 1.4 + world.x);
  const r = world.radius * pulse;
  const grad = ctx.createRadialGradient(world.x - r * 0.35, world.y - r * 0.35, r * 0.1, world.x, world.y, r);
  grad.addColorStop(0, world.accent);
  grad.addColorStop(0.45, world.base);
  grad.addColorStop(1, '#0a0e20');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(world.x, world.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Kind dressing: rings for the gas giant, a dock ring for the station.
  if (world.kind === 'gas') {
    ctx.strokeStyle = 'rgba(255, 243, 201, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(world.x, world.y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (world.kind === 'station') {
    ctx.strokeStyle = COLOURS.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(world.x, world.y, r + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLOURS.accent;
    for (let i = 0; i < 4; i += 1) {
      const a = time * 0.25 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(world.x + Math.cos(a) * (r + 9), world.y + Math.sin(a) * (r + 9), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (world.kind === 'derelict') {
    ctx.fillStyle = 'rgba(10, 14, 32, 0.85)';
    ctx.fillRect(world.x - 6, world.y - 14, 12, 28);
    ctx.fillStyle = world.accent;
    ctx.fillRect(world.x - 2, world.y - 4, 4, 8);
  }
  // Hazard halo.
  if (world.hazard) {
    ctx.strokeStyle = world.hazard === 'radiation' ? 'rgba(255, 214, 102, 0.5)' : 'rgba(255, 107, 107, 0.55)';
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(world.x, world.y, r + 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Name label under the world.
  ctx.font = FONT_PANEL;
  ctx.textAlign = 'center';
  ctx.fillStyle = world.charted ? COLOURS.hudGood : COLOURS.hudText;
  ctx.fillText(world.name, world.x, world.y + r + 18);
  // Scan progress ring.
  if (world.scan > 0 && !world.charted) {
    ctx.strokeStyle = COLOURS.scanRing;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(world.x, world.y, r + 12, -Math.PI / 2, -Math.PI / 2 + world.scan * Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.scanRing;
    ctx.fillText(`SCANNING ${Math.round(world.scan * 100)}%`, world.x, world.y + r + 34);
  }
  if (world.charted) {
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.hudGood;
    ctx.fillText('✓ CHARTED', world.x, world.y + r + 34);
  }
  ctx.textAlign = 'left';
}

function drawShip(ctx, mission, time) {
  const ship = mission.ship;
  const bob = Math.sin(time * 2.2) * 0.6;
  ctx.save();
  ctx.translate(ship.x, ship.y + bob);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 10 + Math.random() * 8;
    ctx.fillStyle = COLOURS.flame;
    ctx.beginPath();
    ctx.moveTo(-10, 5);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-10, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLOURS.ship;
  ctx.strokeStyle = COLOURS.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b2b52';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Nav target marker.
  if (mission.nav) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(mission.nav.x, mission.nav.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(mission.nav.x, mission.nav.y, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mission.nav.x - 13, mission.nav.y);
    ctx.lineTo(mission.nav.x + 13, mission.nav.y);
    ctx.moveTo(mission.nav.x, mission.nav.y - 13);
    ctx.lineTo(mission.nav.x, mission.nav.y + 13);
    ctx.stroke();
  }
}

function drawSignal(ctx, mission, time) {
  const signal = mission.signal;
  if (!signal) return;
  const pulse = 6 + 3 * Math.sin(time * 5);
  ctx.strokeStyle = '#ff9df3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(signal.x, signal.y, 12 + pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ff9df3';
  ctx.beginPath();
  ctx.moveTo(signal.x, signal.y - 8);
  ctx.lineTo(signal.x + 6, signal.y);
  ctx.lineTo(signal.x, signal.y + 8);
  ctx.lineTo(signal.x - 6, signal.y);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SIGNAL', signal.x, signal.y - 20);
  ctx.textAlign = 'left';
}

function drawHud(ctx, mission) {
  ctx.fillStyle = COLOURS.hudPanel;
  ctx.fillRect(0, 0, VIEW.width, 56);
  ctx.strokeStyle = COLOURS.hudLine;
  ctx.beginPath();
  ctx.moveTo(0, 56.5);
  ctx.lineTo(VIEW.width, 56.5);
  ctx.stroke();
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.accent;
  ctx.fillText('ASTRA SURVEYOR', 16, 35);
  ctx.font = FONT_PANEL;
  ctx.fillStyle = COLOURS.hudDim;
  ctx.fillText('EMBER REACH', 178, 35);

  const label = (x, text) => {
    ctx.font = FONT_PANEL;
    ctx.fillStyle = COLOURS.hudDim;
    ctx.fillText(text, x, 22);
  };
  const value = (x, text, color = COLOURS.hudText) => {
    ctx.font = FONT_HUD;
    ctx.fillStyle = color;
    ctx.fillText(text, x, 45);
  };
  label(330, 'FUEL');
  drawBar(ctx, 330, 28, 110, 10, mission.fuel / 100, COLOURS.hudGood, COLOURS.hudWarn);
  value(448, `${Math.ceil(mission.fuel)}`, mission.fuel < 25 ? COLOURS.hudDanger : COLOURS.hudText);
  label(520, 'HULL');
  drawBar(ctx, 520, 28, 110, 10, mission.hull / 100, COLOURS.hudGood, COLOURS.hudWarn);
  value(638, `${Math.ceil(mission.hull)}`, mission.hull < 30 ? COLOURS.hudDanger : COLOURS.hudText);
  label(700, 'DATA');
  value(700, `${mission.data}`, COLOURS.hudGood);
  label(800, 'CREDITS');
  value(800, `${Math.floor(mission.credits)} cr`, COLOURS.accent);
  label(920, 'CHARTED');
  value(920, `${chartedCount(mission)}/8`, chartedCount(mission) === 8 ? COLOURS.hudGood : COLOURS.hudText);
  label(1040, 'MISSION TIME');
  value(1040, missionClock(mission));
}

function drawChartPanel(ctx, mission) {
  ctx.fillStyle = COLOURS.hudPanel;
  ctx.fillRect(0, 64, 224, VIEW.height - 64);
  ctx.strokeStyle = COLOURS.hudLine;
  ctx.beginPath();
  ctx.moveTo(224.5, 64);
  ctx.lineTo(224.5, VIEW.height);
  ctx.stroke();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.accent;
  ctx.fillText('CHART  ·  8 WORLDS', 14, 88);
  let y = 112;
  for (const world of mission.worlds) {
    const selected = mission.selectedId === world.id;
    if (selected) {
      ctx.fillStyle = 'rgba(255, 209, 102, 0.12)';
      roundRect(ctx, 8, y - 16, 208, 52, 6);
      ctx.fill();
    }
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = world.charted ? COLOURS.hudGood : COLOURS.hudText;
    const mark = world.charted ? '●' : world.scan > 0 ? '◐' : '○';
    ctx.fillText(`${mark} ${world.name}`, 14, y);
    ctx.font = FONT_PANEL;
    ctx.fillStyle = COLOURS.hudDim;
    ctx.fillText(`${world.kind} · ${world.resource}`, 14, y + 16);
    const status = world.charted ? `charted · +${world.data} data` : world.scan > 0 ? `scanning ${Math.round(world.scan * 100)}%` : world.hazard ? `⚠ ${world.hazard}` : 'uncharted';
    ctx.fillStyle = world.charted ? COLOURS.hudGood : world.hazard ? COLOURS.hudWarn : COLOURS.hudDim;
    ctx.fillText(status, 14, y + 32);
    y += 60;
  }
  ctx.font = FONT_HINT;
  ctx.fillStyle = COLOURS.hudDim;
  ctx.fillText('Click a world to fly there.', 14, VIEW.height - 44);
  ctx.fillText('Hold still nearby to scan it.', 14, VIEW.height - 26);
}

function drawLogPanel(ctx, mission) {
  ctx.fillStyle = COLOURS.hudPanel;
  ctx.fillRect(1056, 64, 224, VIEW.height - 64);
  ctx.strokeStyle = COLOURS.hudLine;
  ctx.beginPath();
  ctx.moveTo(1056.5, 64);
  ctx.lineTo(1056.5, VIEW.height);
  ctx.stroke();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.accent;
  ctx.fillText('DISCOVERY LOG', 1070, 88);
  ctx.font = FONT_LOG;
  let y = 110;
  const entries = mission.log.slice(-9);
  for (const entry of entries) {
    const color = entry.kind === 'find' ? COLOURS.hudGood : entry.kind === 'warn' ? COLOURS.hudWarn : entry.kind === 'lose' ? COLOURS.hudDanger : entry.kind === 'signal' ? '#ff9df3' : COLOURS.logText;
    ctx.fillStyle = COLOURS.hudDim;
    ctx.fillText(entry.t, 1070, y);
    ctx.fillStyle = color;
    const lines = wrapText(ctx, entry.text, 196);
    for (const line of lines) {
      ctx.fillText(line, 1070, y + 14);
      y += 15;
    }
    y += 12;
    if (y > VIEW.height - 40) break;
  }
  ctx.font = FONT_HINT;
  ctx.fillStyle = COLOURS.hudDim;
  ctx.fillText('WASD / arrows: thrust', 1070, VIEW.height - 62);
  ctx.fillText('Space: brake · Click: fly to', 1070, VIEW.height - 44);
  ctx.fillText('R: restart · M: mute', 1070, VIEW.height - 26);
}

function drawOverlay(ctx, mission) {
  const cx = VIEW.width / 2;
  if (mission.status === 'title') {
    ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
    ctx.fillRect(MAP.x, MAP.y, MAP.width, MAP.height);
    ctx.textAlign = 'center';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.accent;
    ctx.fillText('ASTRA SURVEYOR', cx, 250);
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.hudText;
    ctx.fillText('Chart the Ember Reach', cx, 286);
    ctx.font = FONT_LOG;
    ctx.fillStyle = COLOURS.logText;
    ctx.fillText('Pilot the skiff Kestrel to all 8 worlds. Hold still near each one to scan it.', cx, 326);
    ctx.fillText('Fuel burns when you thrust — refuel at Lantern Station. Hazards bite the hull.', cx, 350);
    ctx.fillText('Signals drift in from the dark. Recover them for bonus data.', cx, 374);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.hudGood;
    const blink = 0.55 + 0.45 * Math.sin(Date.now() / 350);
    ctx.globalAlpha = blink;
    ctx.fillText('Press ENTER or click to launch', cx, 440);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    return;
  }
  if (mission.status === 'won' || mission.status === 'lost') {
    const won = mission.status === 'won';
    ctx.fillStyle = won ? 'rgba(6, 26, 16, 0.82)' : 'rgba(30, 6, 10, 0.82)';
    roundRect(ctx, cx - 300, 210, 600, 250, 12);
    ctx.fill();
    ctx.strokeStyle = won ? COLOURS.hudGood : COLOURS.hudDanger;
    ctx.lineWidth = 2;
    roundRect(ctx, cx - 300, 210, 600, 250, 12);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillStyle = won ? COLOURS.hudGood : COLOURS.hudDanger;
    ctx.fillText(won ? 'REACH CHARTED' : 'MISSION LOST', cx, 268);
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.hudText;
    if (won) {
      ctx.fillText(`All 8 worlds charted in ${missionClock(mission)} — the Ember Reach is mapped.`, cx, 306);
      ctx.fillText(`Data ${mission.data}  ·  Credits ${Math.floor(mission.credits)}  ·  Fuel ${Math.ceil(mission.fuel)} left`, cx, 334);
    } else {
      ctx.fillText(mission.lostReason === 'stranded' ? 'Out of fuel, drifting in the dark.' : 'Hull breached over the Reach.', cx, 306);
      ctx.fillText(`Charted ${chartedCount(mission)}/8 worlds  ·  Data ${mission.data}`, cx, 334);
    }
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.accent;
    ctx.fillText('Press R to fly again', cx, 410);
    ctx.textAlign = 'left';
  }
}

/** Create the renderer: pre-builds the starfield and nebulae for the seed. */
export function createRenderer(seed) {
  return { stars: makeStars(seed), nebulae: makeNebulae(seed) };
}

/** Draw one frame of the mission on the canvas. */
export function drawFrame(ctx, renderer, mission, time) {
  ctx.save();
  if (mission.shake > 0) {
    ctx.translate((Math.random() - 0.5) * mission.shake * 14, (Math.random() - 0.5) * mission.shake * 14);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLOURS.spaceTop);
  grad.addColorStop(1, COLOURS.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
  for (const nebula of renderer.nebulae) {
    const ng = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
    ng.addColorStop(0, `hsla(${nebula.hue}, 70%, 45%, 0.16)`);
    ng.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = ng;
    ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
  }
  for (const star of renderer.stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * star.speed + star.phase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Map frame.
  ctx.strokeStyle = 'rgba(140, 180, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(MAP.x + 0.5, MAP.y + 0.5, MAP.width, MAP.height);
  for (const world of mission.worlds) drawWorld(ctx, world, time);
  drawSignal(ctx, mission, time);
  drawShip(ctx, mission, time);
  ctx.restore();
  drawHud(ctx, mission);
  drawChartPanel(ctx, mission);
  drawLogPanel(ctx, mission);
  drawOverlay(ctx, mission);
}
