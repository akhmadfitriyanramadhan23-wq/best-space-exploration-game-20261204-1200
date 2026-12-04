// Staged screenshot states for THE EMBERLINE EXPEDITION: each shot jumps the
// game deterministically into a mid-action moment — never a menu, never an empty
// room — so the cover and the three following frames show the game at its best.
// Called from main.js when the URL carries ?shot=<name>&seed=<n>.
import { createGame, startPlaying, buildSector, addLog } from './logic.js';
import { mulberry32 } from './random.js';

function baseShot(state, sectorIndex, seed) {
  state.rng = mulberry32(seed);
  state.sectorIndex = sectorIndex;
  buildSector(state, sectorIndex);
  startPlaying(state);
  state.upgrades.scanner = true;
}

function placeShipNear(state, x, y) {
  state.ship.x = x;
  state.ship.y = y;
  state.ship.vx = 24;
  state.ship.vy = -8;
  state.ship.angle = -0.5;
}

function addMiteNear(state, dx, dy) {
  state.mites.push({ x: state.ship.x + dx, y: state.ship.y + dy, vx: -30, vy: 12, hp: 1, hitCooldown: 0, wobble: 1.2 });
}

export function applyShot(state, name, seed = 7) {
  if (name === 'cover') {
    // Choir of Pell: the Nightingale skims Pell's ring, two moons charted,
    // Xenocrystal in the hold, a mite closing in, flare warning up.
    baseShot(state, 2, seed);
    placeShipNear(state, 1560, 700);
    state.ship.fuel = 62;
    state.ship.hull = 81;
    state.ship.oxygen = 88;
    state.credits = 1240;
    state.cargo = { Ferrite: 5, Xenocrystal: 6, 'Water Ice': 0, Salvage: 0 };
    state.surveyed.add('cantor');
    state.surveyed.add('tenor');
    state.scanTarget = state.sectorIndex === 2 ? { id: 'alto', name: 'Alto', kind: 'moon', x: 1640, y: 620, r: 40, color: '#b9a7e8', yield: { resource: 'Xenocrystal', amount: 3 } } : null;
    state.scanProgress = 0.45;
    state.flare = { phase: 'warn', t: 24 };
    addMiteNear(state, 260, -140);
    addLog(state, 'Surveyed Tenor — Xenocrystal seam, 4 units, 720 credits est.');
    addLog(state, 'Surveyed Cantor — Xenocrystal seam, 4 units, 720 credits est.');
    addLog(state, 'Entered Choir of Pell. Pell sings — the moons answer in kind.');
    state.bark = { who: 'Senna', text: 'That crystal formation is singing. Literally.', t: 0 };
  } else if (name === 'belt') {
    // The Tarnished Belt: mining Rustmother, Ferrite piling up, rocks everywhere.
    baseShot(state, 1, seed);
    placeShipNear(state, 830, 700);
    state.ship.fuel = 74;
    state.ship.hull = 92;
    state.ship.oxygen = 91;
    state.credits = 640;
    state.cargo = { Ferrite: 9, Xenocrystal: 0, 'Water Ice': 0, Salvage: 0 };
    state.scanTarget = { id: 'rustmother', name: 'Rustmother', kind: 'lode', x: 700, y: 600, r: 52, color: '#b0562f', yield: { resource: 'Ferrite', amount: 6 } };
    state.scanProgress = 0.62;
    addLog(state, 'Entered The Tarnished Belt. Ferrite pays the Guild — mind the spin.');
    addLog(state, 'Day 4 — Hold at 9 Ferrite. Rustmother is giving up her red veins.');
    addLog(state, 'Bram: "The Anvil next. She is flat-topped and humming with ore."');
    state.bark = { who: 'Bram', text: "Hull's holding, Captain — barely.", t: 0 };
  } else if (name === 'choir') {
    // Choir of Pell, second angle: scanning Alto's geyser field up close.
    baseShot(state, 2, seed);
    placeShipNear(state, 1740, 700);
    state.ship.fuel = 70;
    state.ship.hull = 88;
    state.ship.oxygen = 90;
    state.credits = 980;
    state.cargo = { Ferrite: 2, Xenocrystal: 4, 'Water Ice': 0, Salvage: 0 };
    state.surveyed.add('cantor');
    state.scanTarget = { id: 'alto', name: 'Alto', kind: 'moon', x: 1640, y: 620, r: 40, color: '#b9a7e8', yield: { resource: 'Xenocrystal', amount: 3 } };
    state.scanProgress = 0.55;
    state.flare = { phase: 'calm', t: 4 };
    addLog(state, 'Surveyed Cantor — Xenocrystal seam, 4 units, 720 credits est.');
    addLog(state, "Alto's geysers vent violet. Senna has stopped blinking.");
    addLog(state, 'Entered Choir of Pell. Pell sings — the moons answer in kind.');
    state.bark = { who: 'Joss', text: 'Flare in thirty seconds. Pick a shadow.', t: 0 };
  } else if (name === 'hollow') {
    // The Hollow Star: two beacons charted, the third ahead, mites inbound,
    // flare warning up, Maelstrom's Eye burning at the centre of the map.
    baseShot(state, 4, seed);
    placeShipNear(state, 1250, 1200);
    state.ship.angle = 1.35; // nose down toward Beacon Gamma
    state.ship.fuel = 58;
    state.ship.hull = 74;
    state.ship.oxygen = 82;
    state.credits = 1560;
    state.cargo = { Ferrite: 0, Xenocrystal: 2, 'Water Ice': 0, Salvage: 4 };
    state.surveyed.add('beacon-alpha');
    state.surveyed.add('beacon-beta');
    state.scanTarget = { id: 'beacon-gamma', name: 'Beacon Gamma', kind: 'beacon', x: 1300, y: 1480, r: 40, color: '#ff6b6b', yield: { resource: 'Salvage', amount: 2 } };
    state.scanProgress = 0.3;
    state.flare = { phase: 'warn', t: 23 };
    addMiteNear(state, 300, -180);
    addMiteNear(state, -260, -220);
    addLog(state, 'Surveyed Beacon Beta — the signal repeats every 11 seconds.');
    addLog(state, 'Surveyed Beacon Alpha — first pulse of the Quiet Signal.');
    addLog(state, "Entered The Hollow Star. Something out here is broadcasting.");
    state.bark = { who: 'Tamsin', text: 'Guns free. Click to fire.', t: 0 };
  }
  return state;
}

/** A fresh game already staged for a shot (used by main.js). */
export function createShotGame(name, seed = 7) {
  const state = createGame(seed);
  return applyShot(state, name, seed);
}
