// Bootstrap and frame loop for THE EMBERLINE EXPEDITION. Wires input, the
// pure rules in logic.js, the sounds in audio.js and the canvas in render.js.
// URL params: ?shot=cover|belt|choir|hollow&seed=7 stages a screenshot frame
// (frozen, deterministic); ?demo=1 runs a headless autopilot for play-testing.
import { createGame, startPlaying, stepGame, fireBolt, jumpNext, sellAllCargo, buyUpgrade, buyService, stationNear, gradeRun, runSummary, objectiveSites } from './logic.js';
import { drawGame, tradeButtons, cameraFor, CANVAS_W, CANVAS_H, PLAY_W } from './render.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { applyShot } from './shots.js';
import { SECTORS } from './data.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shotName = params.get('shot');
const demoMode = params.get('demo') === '1';

window.__errors = [];
window.addEventListener('error', (e) => {
  window.__errors.push(String(e.message || e.error));
});

let state = createGame(seed);
let tradeOpen = false;
let endInfo = null;
const input = new Input(canvas);
const sfx = new SoundFX();

if (shotName) {
  applyShot(state, shotName, seed);
  state.time = 1.5; // mid-phase twinkle / pulse for the staged frame
} else if (demoMode) {
  startPlaying(state); // headless autopilot skips the title screen
}

function bestRun() {
  try {
    const raw = localStorage.getItem('emberline-best');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveBestRun(grade) {
  try {
    const prev = bestRun();
    if (!prev || grade.score > prev.score) localStorage.setItem('emberline-best', JSON.stringify(grade));
    return bestRun();
  } catch {
    return grade;
  }
}

function refreshEndInfo() {
  if (state.screen === 'victory') {
    const grade = gradeRun(state);
    const best = saveBestRun(grade);
    endInfo = { grade, summary: runSummary(state), best };
  } else if (state.screen === 'gameover') {
    endInfo = { grade: null, summary: runSummary(state), best: bestRun() };
  } else {
    endInfo = null;
  }
}

function restart() {
  const keepShot = shotName;
  state = createGame(seed);
  tradeOpen = false;
  endInfo = null;
  if (keepShot) {
    applyShot(state, keepShot, seed);
    state.time = 1.5;
  }
}

/** Autopilot for headless play-testing: fly to the next objective, scan it. */
function autopilotInput() {
  const target = objectiveSites(state).find((s) => !state.surveyed.has(s.id));
  const ship = state.ship;
  let thrustX = 0;
  let thrustY = 0;
  let aimX = ship.x + 100;
  let aimY = ship.y;
  let scanning = false;
  if (state.mites.length > 0) {
    const m = state.mites[0];
    aimX = m.x;
    aimY = m.y;
  }
  if (target) {
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > target.r + 60) {
      thrustX = dx / d;
      thrustY = dy / d;
    } else {
      scanning = true;
    }
    aimX = target.x;
    aimY = target.y;
  }
  return { thrustX, thrustY, aimX, aimY, scanning };
}

function handleTradeClick(mx, my) {
  for (const b of tradeButtons(state)) {
    if (b.disabled) continue;
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
      if (b.id === 'sell') {
        const r = sellAllCargo(state);
        if (r.sold > 0) sfx.play('sell');
      } else if (b.id === 'fuel' || b.id === 'oxygen' || b.id === 'repair') {
        const r = buyService(state, b.id);
        if (r.bought > 0) sfx.play('buy');
      } else if (b.id.startsWith('up:')) {
        if (buyUpgrade(state, b.id.slice(3))) sfx.play('buy');
      } else if (b.id === 'close') {
        tradeOpen = false;
      }
      return true;
    }
  }
  return false;
}

let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  // Global keys.
  if (input.wasPressed('m')) sfx.toggleMute();
  if (input.wasPressed('r') && state.screen !== 'title') restart();

  if (state.screen === 'title') {
    if (input.wasPressed('enter') || input.clicked) {
      sfx.ensure();
      startPlaying(state);
    }
  } else if (state.screen === 'playing') {
    if (input.wasPressed('p')) {
      state.screen = 'paused';
    } else if (input.wasPressed('f')) {
      if (tradeOpen) tradeOpen = false;
      else if (stationNear(state)) {
        tradeOpen = true;
        sfx.play('buy');
      }
    } else if (input.wasPressed('j')) {
      if (jumpNext(state)) sfx.play('jump');
    }

    if (tradeOpen) {
      if (input.clicked) handleTradeClick(input.mouseX, input.mouseY);
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8'];
      for (let i = 0; i < keys.length; i++) {
        if (input.wasPressed(keys[i])) {
          const b = tradeButtons(state)[i];
          if (b && !b.disabled) {
            if (b.id === 'sell') sellAllCargo(state);
            else if (b.id === 'fuel' || b.id === 'oxygen' || b.id === 'repair') buyService(state, b.id);
            else if (b.id.startsWith('up:')) buyUpgrade(state, b.id.slice(3));
            else if (b.id === 'close') tradeOpen = false;
            sfx.play('buy');
          }
        }
      }
    } else if (!shotName) {
      // Live play (not a frozen screenshot frame).
      const auto = demoMode ? autopilotInput() : null;
      const tv = auto ? { x: auto.thrustX, y: auto.thrustY } : input.thrustVector();
      const cam = cameraFor(state);
      const aimWorld = auto
        ? { x: auto.aimX, y: auto.aimY }
        : { x: Math.min(Math.max(input.mouseX, 0), PLAY_W) + cam.x, y: input.mouseY + cam.y };
      const scanning = auto ? auto.scanning : input.down('e');
      stepGame(state, { thrustX: tv.x, thrustY: tv.y, aimX: aimWorld.x, aimY: aimWorld.y, scanning }, dt);
      if (state.events.length > 0) {
        for (const ev of state.events) sfx.play(ev);
        state.events.length = 0;
      }
      if (input.clicked && input.mouseX < PLAY_W) {
        fireBolt(state, aimWorld.x, aimWorld.y);
      }
      if (demoMode && state.jumpReady) jumpNext(state);
      refreshEndInfo();
    }
  } else if (state.screen === 'paused') {
    if (input.wasPressed('p') || input.wasPressed('enter')) state.screen = 'playing';
  } else if (state.screen === 'gameover' || state.screen === 'victory') {
    refreshEndInfo();
  }

  drawGame(ctx, state, input, tradeOpen, endInfo);

  // Status line for screen readers and headless verification, every frame.
  const def = SECTORS[state.sectorIndex];
  statusEl.textContent =
    `screen=${state.screen} sector=${def.name} fuel=${Math.round(state.ship.fuel)} ` +
    `hull=${Math.round(state.ship.hull)} oxygen=${Math.round(state.ship.oxygen)} ` +
    `credits=${Math.floor(state.credits)} cargo=${JSON.stringify(state.cargo)} ` +
    `surveyed=${state.surveyed.size} log=${state.log.length} errors=${window.__errors.length}`;

  input.endFrame();
  requestAnimationFrame(frame);
}

window.__emberline = { get state() { return state; }, restart };
requestAnimationFrame(frame);
