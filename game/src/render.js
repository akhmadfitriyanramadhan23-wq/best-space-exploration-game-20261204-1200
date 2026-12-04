// All canvas drawing for THE EMBERLINE EXPEDITION: the sector view, the dense
// side HUD, the trade overlay and the title / end screens. Reads state only;
// it never mutates the game. Logical canvas is 1280x720, HUD panel is x 960..1280.
import { SECTORS, PRICES, UPGRADES, CREW, GAME_TITLE, GAME_PITCH } from './data.js';
import { WORLD_W, WORLD_H, SHIP_RADIUS, cargoUsed, cargoCap, objectiveSites, objectiveDoneCount, scanRadius, stationNear, inShadow } from './logic.js';

export const PLAY_W = 960;
export const HUD_X = 960;
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

const GOLD = '#e8b64c';
const EMBER = '#ff8c42';
const PALE = '#e8e0c8';
const MUTED = '#9aa3c0';
const PANEL = '#10152e';
const PANEL_LINE = '#2a3358';

/** Word-wrap a string to lines that fit maxWidth. */
export function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line === '' ? w : `${line} ${w}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function bar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = '#1a2040';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALE;
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 4, y + h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 4, y + h - 4);
  ctx.textAlign = 'left';
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  for (let i = 0; i < a.verts.length; i++) {
    const ang = (i / a.verts.length) * Math.PI * 2;
    const r = a.r * a.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fillStyle = `rgb(${Math.round(96 * a.shade)}, ${Math.round(84 * a.shade)}, ${Math.round(74 * a.shade)})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 224, 200, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(-a.r * 0.25, -a.r * 0.2, a.r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlanet(ctx, site, t) {
  const { x, y, r } = site;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  if (site.kind === 'planet' && site.ring) {
    g.addColorStop(0, '#e8d4ff');
    g.addColorStop(0.55, '#b48cff');
    g.addColorStop(1, '#5a3d99');
  } else if (site.color === '#cfe8f5') {
    g.addColorStop(0, '#f4fbff');
    g.addColorStop(0.6, '#cfe8f5');
    g.addColorStop(1, '#6d93ad');
  } else if (site.color === '#4fae7d') {
    g.addColorStop(0, '#bfe8cf');
    g.addColorStop(0.6, '#4fae7d');
    g.addColorStop(1, '#1d5c3a');
  } else {
    g.addColorStop(0, '#f0e8d8');
    g.addColorStop(0.6, site.color);
    g.addColorStop(1, '#4a4038');
  }
  if (site.ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(232, 200, 255, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 200, 255, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 224, 200, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Surface detail: bands on the giant, craters on moons, caps on the ice world.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (site.ring) {
    ctx.fillStyle = 'rgba(90, 61, 153, 0.5)';
    for (let i = -2; i <= 2; i++) ctx.fillRect(x - r, y + i * r * 0.32, r * 2, r * 0.12);
  } else if (site.color === '#cfe8f5') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.82, r * 0.7, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 170, 205, 0.4)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.5, r * 0.16, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'moon' || site.kind === 'lode' || site.kind === 'ruin') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    const craters = [[-0.3, -0.2, 0.18], [0.25, 0.3, 0.14], [0.4, -0.35, 0.11], [-0.45, 0.35, 0.12]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Gentle shimmer on the anomaly's rim.
  if (site.kind === 'anomaly') {
    ctx.strokeStyle = `rgba(255, 90, 90, ${0.4 + 0.25 * Math.sin(t * 2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSite(ctx, site, state, t, cam) {
  const surveyed = state.surveyed.has(site.id);
  if (site.kind === 'anomaly') {
    // Maelstrom's Eye: black disc + accretion glow.
    const g = ctx.createRadialGradient(site.x, site.y, site.r * 0.2, site.x, site.y, site.r * 2.1);
    g.addColorStop(0, 'rgba(255, 120, 60, 0.5)');
    g.addColorStop(0.35, 'rgba(255, 90, 90, 0.22)');
    g.addColorStop(1, 'rgba(255, 90, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.r * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.r + 2, 0, Math.PI * 2);
    ctx.stroke();
  } else if (site.kind === 'station') {
    // Guild station: ring hub + spokes + docking lights.
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.rotate(t * 0.05);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, site.r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -site.r * 0.62);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#2a2f45';
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = EMBER;
    ctx.beginPath();
    ctx.arc(site.x, site.y, 5, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.05;
      ctx.fillStyle = i % 2 === 0 ? '#ffd27d' : '#ff8c42';
      ctx.beginPath();
      ctx.arc(site.x + Math.cos(a) * site.r * 0.62, site.y + Math.sin(a) * site.r * 0.62, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'beacon') {
    const pulse = 0.6 + 0.4 * Math.sin(t * 2.4 + site.x);
    ctx.strokeStyle = `rgba(255, 107, 107, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.r * (1.1 + 0.25 * pulse), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.arc(site.x, site.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(site.x, site.y, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'ruin') {
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.rotate(0.4);
    ctx.fillStyle = '#5d7285';
    ctx.fillRect(-26, -12, 52, 24);
    ctx.fillStyle = '#7d94a6';
    ctx.fillRect(-18, -20, 20, 10);
    ctx.fillRect(4, -16, 14, 8);
    ctx.strokeStyle = 'rgba(232, 224, 200, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-26, -12, 52, 24);
    ctx.restore();
    ctx.fillStyle = '#ffd27d';
    ctx.beginPath();
    ctx.arc(site.x - 30, site.y - 18, 2.5, 0, Math.PI * 2);
    ctx.arc(site.x + 28, site.y + 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'lode') {
    drawPlanet(ctx, site, t);
    ctx.fillStyle = '#ffd27d';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.6;
      ctx.beginPath();
      ctx.arc(site.x + Math.cos(a) * site.r * 0.55, site.y + Math.sin(a) * site.r * 0.55, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawPlanet(ctx, site, t);
  }

  // Scan ring + label for every unsurveyed site; surveyed sites get a check.
  const radius = scanRadius(state);
  if (!surveyed) {
    const isTarget = state.scanTarget && state.scanTarget.id === site.id;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = isTarget ? 'rgba(232, 182, 76, 0.65)' : 'rgba(232, 182, 76, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.r + radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  const labelY = site.y - site.r - 26;
  ctx.fillStyle = 'rgba(5, 8, 20, 0.75)';
  const w = ctx.measureText(site.name).width + 12;
  // Keep the label inside the play area when a site sits near the HUD edge.
  const labelX = Math.max(cam.x + w / 2 + 4, Math.min(cam.x + PLAY_W - w / 2 - 4, site.x));
  ctx.fillRect(labelX - w / 2, labelY - 13, w, 17);
  ctx.fillStyle = surveyed ? '#7fd08a' : PALE;
  ctx.fillText(`${surveyed ? '✓ ' : ''}${site.name}`, labelX, labelY);
  ctx.textAlign = 'left';
  if (site.kind !== 'station' && !surveyed) {
    ctx.font = '10px "Courier New", monospace';
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    const subW = ctx.measureText(site.yield.resource ? `${site.yield.resource} · hold E to scan` : 'hold E to scan').width;
    const subX = Math.max(cam.x + subW / 2 + 4, Math.min(cam.x + PLAY_W - subW / 2 - 4, site.x));
    ctx.fillText(site.yield.resource ? `${site.yield.resource} · hold E to scan` : 'hold E to scan', subX, site.y + site.r + 16);
    ctx.textAlign = 'left';
  }
}

function drawShip(ctx, state, thrusting) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  if (ship.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  if (thrusting) {
    const flame = 16 + Math.sin(state.time * 30) * 5;
    const g = ctx.createLinearGradient(0, 0, -flame - 14, 0);
    g.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-flame - 14, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  // SS Nightingale: a long skiff silhouette with ember trim.
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(6, -7);
  ctx.lineTo(-14, -11);
  ctx.lineTo(-18, -5);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-18, 5);
  ctx.lineTo(-14, 11);
  ctx.lineTo(6, 7);
  ctx.closePath();
  ctx.fillStyle = '#dfe6f2';
  ctx.fill();
  ctx.strokeStyle = EMBER;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1d3a5f';
  ctx.beginPath();
  ctx.ellipse(8, 0, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fd8ff';
  ctx.beginPath();
  ctx.ellipse(9, 0, 3.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = EMBER;
  ctx.fillRect(-16, -2, 4, 4);
  ctx.restore();
}

function drawMite(ctx, m, t) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(Math.atan2(m.vy, m.vx) + Math.sin(t * 6 + m.wobble) * 0.2);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ff6b6b';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#ffd27d';
  ctx.beginPath();
  ctx.arc(4, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the sector view -------------------------------------------------------

/** Camera: keep the ship centred in the 960-wide play area, clamped to the world. */
export function cameraFor(state) {
  return {
    x: Math.max(0, Math.min(WORLD_W - PLAY_W, state.ship.x - PLAY_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - CANVAS_H, state.ship.y - CANVAS_H / 2)),
  };
}

function drawWorld(ctx, state, cam, thrusting) {
  const def = SECTORS[state.sectorIndex];
  const t = state.time;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PLAY_W, CANVAS_H);
  ctx.clip();
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, def.palette.sky);
  sky.addColorStop(1, '#05030d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PLAY_W, CANVAS_H);
  // Nebulae (screen-space, parallax 0.25).
  for (const n of state.nebulae) {
    const sx = n.x - cam.x * 0.25;
    const sy = n.y - cam.y * 0.25;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.hue + '55');
    g.addColorStop(1, n.hue + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stars (parallax 0.5).
  for (const s of state.stars) {
    const sx = s.x - cam.x * 0.5;
    const sy = s.y - cam.y * 0.5;
    if (sx < -4 || sx > PLAY_W + 4 || sy < -4 || sy > CANVAS_H + 4) continue;
    ctx.globalAlpha = s.bright * (0.7 + 0.3 * Math.sin(t * 1.5 + s.tw));
    ctx.fillStyle = '#fff';
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  ctx.translate(-cam.x, -cam.y);
  // The sector star (or black hole glow handled by the anomaly site).
  if (def.star) {
    const st = def.star;
    const g = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, st.r * 3.2);
    g.addColorStop(0, 'rgba(255, 200, 100, 0.85)');
    g.addColorStop(0.25, 'rgba(255, 160, 60, 0.35)');
    g.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (def.id !== 'hollow-star') {
      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(st.x - st.r * 0.3, st.y - st.r * 0.3, st.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Sites, asteroids, mites, bolts, particles, ship.
  for (const site of def.sites) drawSite(ctx, site, state, t, cam);
  for (const a of state.asteroids) drawAsteroid(ctx, a);
  for (const m of state.mites) drawMite(ctx, m, t);
  for (const b of state.bolts) {
    ctx.strokeStyle = '#ffd27d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.kind === 'flame' ? '#ffb347' : p.kind === 'scan' ? '#8fd8ff' : '#ffd27d';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.kind === 'flame' ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Scan progress arc around the target.
  if (state.scanTarget) {
    const s = state.scanTarget;
    ctx.strokeStyle = '#8fd8ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + 18, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fd8ff';
    ctx.fillText(`SCANNING ${Math.floor(state.scanProgress * 100)}%`, s.x, s.y + s.r + 38);
    ctx.textAlign = 'left';
  }
  drawShip(ctx, state, thrusting);
  ctx.restore();

  // Ice fog: a dark veil with a clear circle around the ship (Pale Anchorage).
  if (def.fog && state.screen === 'playing') {
    const sx = state.ship.x - cam.x;
    const sy = state.ship.y - cam.y;
    const g = ctx.createRadialGradient(sx, sy, 90, sx, sy, 420);
    g.addColorStop(0, 'rgba(8, 19, 31, 0)');
    g.addColorStop(1, 'rgba(8, 19, 31, 0.82)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, PLAY_W, CANVAS_H);
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillStyle = '#8fd8ff';
    ctx.fillText('ICE FOG — SCANNER RANGE HALVED', 16, CANVAS_H - 16);
  }

  // Flare warning / flare wash.
  if (def.flare && state.screen === 'playing') {
    if (state.flare.phase === 'warn') {
      const left = Math.ceil(26 - (state.flare.t % 29));
      ctx.fillStyle = 'rgba(60, 20, 0, 0.85)';
      ctx.fillRect(0, 0, PLAY_W, 34);
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`⚠ SOLAR FLARE IN ${left}s — HIDE IN A PLANET'S SHADOW ⚠`, PLAY_W / 2, 23);
      ctx.textAlign = 'left';
    } else if (state.flare.phase === 'flare') {
      ctx.fillStyle = 'rgba(255, 90, 40, 0.10)';
      ctx.fillRect(0, 0, PLAY_W, CANVAS_H);
      ctx.fillStyle = '#ff8c42';
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(inShadow(state) ? 'FLARE — SHELTERED IN SHADOW' : '⚠ SOLAR FLARE — TAKE COVER ⚠', PLAY_W / 2, 23);
      ctx.textAlign = 'left';
    }
  }
}

// ---- the side HUD ----------------------------------------------------------

function drawMinimap(ctx, state, x, y, w, h) {
  ctx.fillStyle = '#0a0e22';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_LINE;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  for (const site of SECTORS[state.sectorIndex].sites) {
    ctx.fillStyle = state.surveyed.has(site.id) ? '#7fd08a' : site.kind === 'station' ? GOLD : '#c9b8a3';
    ctx.beginPath();
    ctx.arc(x + site.x * sx, y + site.y * sy, site.kind === 'planet' || site.kind === 'anomaly' ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = EMBER;
  ctx.beginPath();
  ctx.moveTo(x + state.ship.x * sx, y + state.ship.y * sy - 5);
  ctx.lineTo(x + state.ship.x * sx + 4, y + state.ship.y * sy + 4);
  ctx.lineTo(x + state.ship.x * sx - 4, y + state.ship.y * sy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 182, 76, 0.5)';
  const cam = cameraFor(state);
  ctx.strokeRect(x + cam.x * sx, y + cam.y * sy, PLAY_W * sx, CANVAS_H * sy);
}

export function drawHud(ctx, state) {
  const def = SECTORS[state.sectorIndex];
  const x0 = HUD_X;
  const w = CANVAS_W - HUD_X;
  ctx.fillStyle = PANEL;
  ctx.fillRect(x0, 0, w, CANVAS_H);
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0 + 0.5, 0);
  ctx.lineTo(x0 + 0.5, CANVAS_H);
  ctx.stroke();
  const pad = 12;
  let y = 12;

  // Header: ship + sector.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('SS NIGHTINGALE', x0 + pad, y + 12);
  y += 20;
  ctx.fillStyle = PALE;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(def.name, x0 + pad, y + 15);
  y += 22;
  ctx.fillStyle = MUTED;
  ctx.font = '11px Georgia, serif';
  ctx.fillText(def.subtitle, x0 + pad, y + 8);
  y += 18;
  ctx.fillStyle = '#8fd8ff';
  ctx.font = 'bold 11px "Courier New", monospace';
  for (const line of wrapText(ctx, `OBJECTIVE — ${def.objective}`, w - pad * 2)) {
    ctx.fillText(line, x0 + pad, y + 10);
    y += 13;
  }
  const done = objectiveDoneCount(state);
  const total = objectiveSites(state).length;
  ctx.fillStyle = done === total ? '#7fd08a' : PALE;
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText(`SURVEYED ${done}/${total}${state.jumpReady ? '  — JUMP READY [J]' : ''}`, x0 + pad, y + 14);
  y += 26;

  // Crew roster with live status.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText('— CREW —', x0 + pad, y + 8);
  y += 16;
  const statuses = [
    'On the stick. Steady.',
    `Hull ${Math.round(state.ship.hull)}% — ${state.ship.hull > 60 ? 'holding' : state.ship.hull > 25 ? 'patched and praying' : 'critical'}.`,
    `Xenocrystal aboard: ${state.cargo.Xenocrystal}. The choir sings.`,
    `Next: ${(objectiveSites(state).find((s) => !state.surveyed.has(s.id)) || {}).name || 'home'}.`,
  ];
  CREW.forEach((member, i) => {
    ctx.fillStyle = ['#ff8c42', '#7fd08a', '#b48cff', '#8fd8ff'][i];
    ctx.beginPath();
    ctx.arc(x0 + pad + 4, y + 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALE;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(member.name, x0 + pad + 12, y + 8);
    ctx.fillStyle = MUTED;
    ctx.font = '11px Georgia, serif';
    ctx.fillText(`· ${member.role}`, x0 + pad + 12 + ctx.measureText(member.name).width + 6, y + 8);
    y += 15;
    ctx.fillStyle = MUTED;
    ctx.font = 'italic 11px Georgia, serif';
    for (const line of wrapText(ctx, statuses[i], w - pad * 2 - 12)) {
      ctx.fillText(line, x0 + pad + 12, y + 8);
      y += 12;
    }
    y += 3;
  });
  y += 6;

  // Meters.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText('— SHIP —', x0 + pad, y + 8);
  y += 16;
  bar(ctx, x0 + pad, y, w - pad * 2, 16, state.ship.fuel / 100, '#ffb347', 'FUEL', `${Math.round(state.ship.fuel)}%`);
  y += 21;
  bar(ctx, x0 + pad, y, w - pad * 2, 16, state.ship.hull / 100, state.ship.hull > 40 ? '#7fd08a' : '#ff5a5a', 'HULL', `${Math.round(state.ship.hull)}%`);
  y += 21;
  bar(ctx, x0 + pad, y, w - pad * 2, 16, state.ship.oxygen / 100, '#8fd8ff', 'OXYGEN', `${Math.round(state.ship.oxygen)}%`);
  y += 26;

  // Cargo + credits.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText('— CARGO & CREDITS —', x0 + pad, y + 8);
  y += 14;
  ctx.fillStyle = PALE;
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText(`${Math.floor(state.credits).toLocaleString('en-US')} cr`, x0 + pad, y + 18);
  ctx.font = '11px "Courier New", monospace';
  ctx.fillStyle = MUTED;
  ctx.fillText(`hold ${cargoUsed(state)}/${cargoCap(state)}`, x0 + pad + 150, y + 18);
  y += 30;
  for (const [name, amount] of Object.entries(state.cargo)) {
    ctx.fillStyle = PALE;
    ctx.font = '12px "Courier New", monospace';
    ctx.fillText(name, x0 + pad, y + 8);
    ctx.textAlign = 'right';
    ctx.fillText(`${amount} × ${PRICES[name]} = ${(amount * PRICES[name]).toLocaleString('en-US')} cr`, x0 + w - pad, y + 8);
    ctx.textAlign = 'left';
    y += 16;
  }
  y += 4;

  // Minimap.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText('— SECTOR MAP —', x0 + pad, y + 8);
  y += 14;
  drawMinimap(ctx, state, x0 + pad, y, w - pad * 2, 96);
  y += 104;

  // Captain's log: last three entries.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText("— CAPTAIN'S LOG —", x0 + pad, y + 8);
  y += 16;
  ctx.font = '11px Georgia, serif';
  const entries = state.log.slice(0, 3);
  for (const entry of entries) {
    ctx.fillStyle = MUTED;
    const lines = wrapText(ctx, entry.text, w - pad * 2);
    for (const line of lines.slice(0, 2)) {
      ctx.fillText(line, x0 + pad, y + 9);
      y += 12;
    }
    y += 2;
  }

  // Footer: controls.
  ctx.fillStyle = MUTED;
  ctx.font = '10px "Courier New", monospace';
  ctx.fillText('WASD thrust · mouse aim · click fire', x0 + pad, CANVAS_H - 26);
  ctx.fillText('E scan · F dock · J jump · P pause · M mute', x0 + pad, CANVAS_H - 12);
}

// ---- screens -----------------------------------------------------------------

function drawTitle(ctx, state) {
  const def = SECTORS[0];
  ctx.fillStyle = def.palette.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const s of state.stars) {
    ctx.globalAlpha = s.bright * (0.7 + 0.3 * Math.sin(state.time * 1.5 + s.tw));
    ctx.fillStyle = '#fff';
    ctx.fillRect((s.x % CANVAS_W), (s.y % CANVAS_H), s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Ringed giant on the title.
  ctx.save();
  ctx.translate(1020, 190);
  ctx.rotate(-0.3);
  ctx.strokeStyle = 'rgba(232, 200, 255, 0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 150, 34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const g = ctx.createRadialGradient(990, 160, 10, 1020, 190, 90);
  g.addColorStop(0, '#e8d4ff');
  g.addColorStop(0.6, '#b48cff');
  g.addColorStop(1, '#5a3d99');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(1020, 190, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText('MERIDIAN CARTOGRAPHIC GUILD · SURVEY SKIFF SS NIGHTINGALE', CANVAS_W / 2, 108);
  ctx.fillStyle = PALE;
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE EMBERLINE', CANVAS_W / 2, 172);
  ctx.fillText('EXPEDITION', CANVAS_W / 2, 232);
  ctx.fillStyle = EMBER;
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(GAME_PITCH, CANVAS_W / 2, 272);
  ctx.fillStyle = PALE;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('You are Captain Tamsin Vale. Five unmapped systems. One small ship.', CANVAS_W / 2, 312);
  ctx.fillText('Survey them, sell what you find, and bring the Nightingale home.', CANVAS_W / 2, 336);
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillStyle = GOLD;
  ctx.fillText('1 KESSARA  ·  2 THE TARNISHED BELT  ·  3 CHOIR OF PELL  ·  4 PALE ANCHORAGE  ·  5 THE HOLLOW STAR', CANVAS_W / 2, 386);
  ctx.fillStyle = MUTED;
  ctx.font = '13px "Courier New", monospace';
  ctx.fillText('WASD / arrows — thrust    ·    mouse — aim    ·    click — fire    ·    E — scan (hold)', CANVAS_W / 2, 424);
  ctx.fillText('F — dock & trade    ·    J — jump    ·    P — pause    ·    M — mute    ·    R — restart', CANVAS_W / 2, 446);
  ctx.fillStyle = '#7fd08a';
  ctx.font = 'bold 17px "Courier New", monospace';
  const blink = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('— CLICK OR PRESS ENTER TO LAUNCH —', CANVAS_W / 2, 500);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

/** Trade panel buttons, shared with main.js hit-testing. */
export function tradeButtons(state) {
  const x = 250;
  const w = 460;
  const buttons = [];
  let y = 262;
  buttons.push({ id: 'sell', label: 'SELL ALL CARGO', x, y, w, h: 34 });
  y += 44;
  buttons.push({ id: 'fuel', label: 'REFUEL', x, y, w, h: 34 });
  y += 44;
  buttons.push({ id: 'oxygen', label: 'REFILL OXYGEN', x, y, w, h: 34 });
  y += 44;
  buttons.push({ id: 'repair', label: 'REPAIR HULL', x, y, w, h: 34 });
  y += 48;
  for (const up of UPGRADES) {
    buttons.push({ id: `up:${up.id}`, label: `BUY — ${up.name} (${up.cost} cr)`, x, y, w, h: 34, disabled: state.upgrades[up.id] || state.credits < up.cost });
    y += 40;
  }
  buttons.push({ id: 'close', label: 'CLOSE [F]', x, y: 606, w, h: 34 });
  return buttons;
}

export function drawTrade(ctx, state) {
  const station = stationNear(state);
  ctx.fillStyle = 'rgba(3, 5, 14, 0.72)';
  ctx.fillRect(0, 0, PLAY_W, CANVAS_H);
  const x = 230;
  const w = 500;
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, 60, w, 620);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, 61, w - 2, 618);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(station ? station.name.toUpperCase() : 'GUILD STATION', x + 20, 96);
  ctx.fillStyle = MUTED;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Guild trade post — the Guild buys everything, and sells what keeps you alive.', x + 20, 118);
  ctx.fillStyle = PALE;
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText(`CREDITS  ${Math.floor(state.credits).toLocaleString('en-US')} cr`, x + 20, 146);
  ctx.font = '12px "Courier New", monospace';
  ctx.fillStyle = MUTED;
  let y = 168;
  let gross = 0;
  for (const [name, amount] of Object.entries(state.cargo)) {
    const value = amount * PRICES[name];
    gross += value;
    ctx.fillStyle = PALE;
    ctx.fillText(`${name} — ${amount} units × ${PRICES[name]} cr`, x + 20, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${value.toLocaleString('en-US')} cr`, x + w - 20, y);
    ctx.textAlign = 'left';
    y += 17;
  }
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText(`GROSS ${gross.toLocaleString('en-US')} cr  −  FEE 5 cr  =  NET +${Math.max(0, gross - 5).toLocaleString('en-US')} cr`, x + 20, y + 6);
  for (const b of tradeButtons(state)) {
    const hover = b.disabled;
    ctx.fillStyle = hover ? '#1a2040' : '#2a3358';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = hover ? PANEL_LINE : GOLD;
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w, b.h);
    ctx.fillStyle = hover ? MUTED : PALE;
    ctx.font = 'bold 13px "Courier New", monospace';
    let label = b.label;
    if (b.id === 'fuel') label += `  —  ${Math.ceil(100 - state.ship.fuel)}u × 0.5 cr`;
    if (b.id === 'oxygen') label += `  —  ${Math.ceil(100 - state.ship.oxygen)}u × 0.4 cr`;
    if (b.id === 'repair') label += `  —  ${Math.ceil(100 - state.ship.hull)}hp × 1.2 cr`;
    if (b.id.startsWith('up:') && state.upgrades[b.id.slice(3)]) label += '  — OWNED';
    ctx.fillText(label, b.x + 12, b.y + 22);
  }
  ctx.fillStyle = MUTED;
  ctx.font = '11px Georgia, serif';
  ctx.fillText('Upgrades: Scanner Mk II · Shield Plating · Cargo Racks +6 · Fuel Scoop.', x + 20, 652);
  ctx.fillText('Click a button or press 1–6. Selling pays the Guild fee of 5 cr.', x + 20, 670);
}

function drawEndPanel(ctx, state, victory, grade, summary, best) {
  ctx.fillStyle = 'rgba(3, 5, 14, 0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const x = 340;
  const w = 600;
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, 90, w, 520);
  ctx.strokeStyle = victory ? GOLD : '#ff5a5a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, 91, w - 2, 518);
  ctx.textAlign = 'center';
  ctx.fillStyle = victory ? GOLD : '#ff5a5a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(victory ? 'THE LOG IS COMPLETE' : 'THE NIGHTINGALE IS LOST', CANVAS_W / 2, 150);
  ctx.fillStyle = PALE;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(
    victory
      ? 'Five systems charted. The Guild pays in full — and Tamsin Vale comes home.'
      : state.gameOverReason,
    CANVAS_W / 2, 182,
    w - 60,
  );
  if (victory) {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(`GRADE ${grade.grade}`, CANVAS_W / 2, 268);
    ctx.fillStyle = MUTED;
    ctx.font = '13px "Courier New", monospace';
    ctx.fillText(`run score ${grade.score.toLocaleString('en-US')}`, CANVAS_W / 2, 292);
  }
  ctx.fillStyle = PALE;
  ctx.font = 'bold 15px "Courier New", monospace';
  const rows = [
    `TIME  ${summary.time}`,
    `SITES SURVEYED  ${summary.surveys} / 17`,
    `CREDITS EARNED  ${summary.earned.toLocaleString('en-US')} cr`,
    `VOID MITES DOWN  ${summary.kills}`,
    `HULL REMAINING  ${summary.hull}%`,
  ];
  let y = victory ? 330 : 240;
  for (const row of rows) {
    ctx.fillText(row, CANVAS_W / 2, y);
    y += 26;
  }
  if (best) {
    ctx.fillStyle = MUTED;
    ctx.font = '13px "Courier New", monospace';
    ctx.fillText(`BEST RUN — GRADE ${best.grade} · SCORE ${best.score.toLocaleString('en-US')}`, CANVAS_W / 2, y + 6);
    y += 22;
  }
  ctx.fillStyle = '#7fd08a';
  ctx.font = 'bold 16px "Courier New", monospace';
  const blink = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('— PRESS R TO FLY AGAIN —', CANVAS_W / 2, y + 30);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawBanner(ctx, text, sub) {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.85)';
  ctx.fillRect(60, 250, PLAY_W - 120, 110);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(61, 251, PLAY_W - 122, 108);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(text, PLAY_W / 2, 292);
  ctx.fillStyle = PALE;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(sub, PLAY_W / 2, 322);
  ctx.textAlign = 'left';
}

/** The one draw call per frame. `trade` selects the trade overlay. */
export function drawGame(ctx, state, input, trade, endInfo) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  const cam = cameraFor(state);
  const def = SECTORS[state.sectorIndex];
  const thrust = input ? (input.thrustVector().x !== 0 || input.thrustVector().y !== 0) : false;
  drawWorld(ctx, state, cam, thrust && state.screen === 'playing');
  drawHud(ctx, state);

  // Context hints over the play area.
  if (state.screen === 'playing') {
    const station = stationNear(state);
    const flareUp = def.flare && state.flare.phase !== 'calm';
    const hintY = flareUp ? 52 : 30;
    ctx.font = 'bold 13px "Courier New", monospace';
    if (station) {
      ctx.fillStyle = GOLD;
      ctx.fillText(`DOCKED RANGE — ${station.name}  ·  PRESS F TO TRADE`, 16, hintY);
    } else if (state.jumpReady) {
      ctx.fillStyle = '#7fd08a';
      ctx.fillText(state.sectorIndex >= SECTORS.length - 1 ? 'LOG COMPLETE — PRESS J TO FLY HOME' : 'SECTOR CHARTED — PRESS J TO JUMP', 16, hintY);
    } else if (state.scanTarget) {
      ctx.fillStyle = '#8fd8ff';
      ctx.fillText(`SCANNING ${state.scanTarget.name} — HOLD E`, 16, hintY);
    }
    if (state.bark) {
      ctx.fillStyle = 'rgba(5, 8, 20, 0.8)';
      ctx.fillRect(12, CANVAS_H - 58, 560, 34);
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 12px Georgia, serif';
      ctx.fillText(`${state.bark.who}:`, 22, CANVAS_H - 36);
      ctx.fillStyle = PALE;
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillText(`"${state.bark.text}"`, 22 + ctx.measureText(`${state.bark.who}: `).width + 8, CANVAS_H - 36);
    }
  }
  if (state.screen === 'paused') {
    drawBanner(ctx, 'PAUSED', 'Press P to resume · R to restart · M to mute');
  }
  if (trade) drawTrade(ctx, state);
  if (state.screen === 'gameover' && endInfo) drawEndPanel(ctx, state, false, null, endInfo.summary, endInfo.best);
  if (state.screen === 'victory' && endInfo) drawEndPanel(ctx, state, true, endInfo.grade, endInfo.summary, endInfo.best);
}
