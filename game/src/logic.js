// Core rules of THE EMBERLINE EXPEDITION, pure functions over a plain state
// object — no DOM, no canvas — so Node can test them headlessly. main.js wires
// input and rendering around this module; render.js only reads the state.
import { SECTORS, PRICES, UPGRADES, DOCKING_FEE, FUEL_PRICE, OXYGEN_PRICE, REPAIR_PRICE, BARKS } from './data.js';
import { mulberry32, hashSeed, pick, range } from './random.js';

export const WORLD_W = 2600;
export const WORLD_H = 1800;
export const SHIP_RADIUS = 14;
export const THRUST = 320;
export const MAX_SPEED = 300;
export const BASE_SCAN_RADIUS = 150;
export const SCAN_RATE = 0.45; // fraction per second of holding E
export const BASE_CARGO_CAP = 18;

/** Which sites count toward each sector's objective (survey all of them to jump). */
export const OBJECTIVE_IDS = {
  kessara: ['ivo', 'halcyon', 'kessara-prime'],
  'tarnished-belt': ['rustmother', 'widows-tooth', 'anvil'],
  'choir-of-pell': ['cantor', 'alto', 'tenor', 'bass'],
  'pale-anchorage': ['sable', 'forward-hold', 'crew-deck', 'engine-vault'],
  'hollow-star': ['beacon-alpha', 'beacon-beta', 'beacon-gamma'],
};

export function cargoUsed(state) {
  return Object.values(state.cargo).reduce((n, v) => n + v, 0);
}

export function cargoCap(state) {
  return BASE_CARGO_CAP + (state.upgrades.racks ? 6 : 0);
}

export function scanRadius(state) {
  const base = state.upgrades.scanner ? 230 : BASE_SCAN_RADIUS;
  const sector = SECTORS[state.sectorIndex];
  return sector.fog ? base * 0.65 : base;
}

export function sectorDef(state) {
  return SECTORS[state.sectorIndex];
}

export function objectiveSites(state) {
  const def = sectorDef(state);
  const ids = OBJECTIVE_IDS[def.id];
  return def.sites.filter((s) => ids.includes(s.id));
}

export function objectiveDoneCount(state) {
  return objectiveSites(state).filter((s) => state.surveyed.has(s.id)).length;
}

export function objectiveComplete(state) {
  return objectiveDoneCount(state) === objectiveSites(state).length;
}

export function addLog(state, text) {
  state.log.unshift({ t: state.time, text });
  if (state.log.length > 30) state.log.length = 30;
}

export function addBark(state, group) {
  const list = BARKS[group];
  if (!list) return;
  const bark = pick(state.rng, list);
  state.bark = { who: bark.who, text: bark.text, t: 0 };
}

/** A fresh campaign. Screen starts on the title; startPlaying() launches it. */
export function createGame(seed = 7) {
  const state = {
    seed,
    rng: mulberry32(seed),
    time: 0,
    screen: 'title',
    sectorIndex: 0,
    ship: { x: 1300, y: 1150, vx: 0, vy: 0, angle: -Math.PI / 2, hull: 100, fuel: 100, oxygen: 100, invuln: 0 },
    credits: 60,
    cargo: { Ferrite: 0, Xenocrystal: 0, 'Water Ice': 0, Salvage: 0 },
    upgrades: { scanner: false, shield: false, racks: false, scoop: false },
    surveyed: new Set(),
    scanTarget: null,
    scanProgress: 0,
    log: [],
    bark: null,
    stats: { surveys: 0, mined: 0, earned: 0, shots: 0, kills: 0, damageTaken: 0, jumps: 0, timePlayed: 0 },
    asteroids: [],
    mites: [],
    bolts: [],
    particles: [],
    stars: [],
    nebulae: [],
    flare: { phase: 'calm', t: 0 },
    miteTimer: 12,
    gameOverReason: '',
    victory: false,
    jumpReady: false,
    events: [],
    lowFuelWarned: false,
  };
  buildSector(state, 0);
  addLog(state, 'Day 1 — Departed Halcyon Gate. The Veyl Expanse waits. — Capt. T. Vale');
  return state;
}

/** Lay out one sector: seeded stars, nebulae, drifting asteroids, mites. */
export function buildSector(state, index) {
  const def = SECTORS[index];
  const rng = mulberry32(hashSeed(def.id) + state.seed * 7919);
  state.asteroids = [];
  state.mites = [];
  state.bolts = [];
  state.particles = [];
  state.stars = [];
  state.nebulae = [];
  state.flare = { phase: 'calm', t: 0 };
  state.miteTimer = 14;
  state.scanTarget = null;
  state.scanProgress = 0;
  state.jumpReady = false;
  for (let i = 0; i < 170; i++) {
    state.stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: range(rng, 0.6, 2.1), tw: range(rng, 0, 6.28), bright: range(rng, 0.35, 1) });
  }
  for (let i = 0; i < 9; i++) {
    state.nebulae.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: range(rng, 220, 520), hue: pick(rng, [def.palette.nebula, '#2a1a4d', '#3d1f2e']) });
  }
  const farFromSites = (x, y, min) => def.sites.every((s) => Math.hypot(s.x - x, s.y - y) > min + s.r);
  let placed = 0;
  let guard = 0;
  while (placed < def.asteroidCount && guard < 600) {
    guard++;
    const x = range(rng, 80, WORLD_W - 80);
    const y = range(rng, 80, WORLD_H - 80);
    if (!farFromSites(x, y, 90)) continue;
    if (Math.hypot(x - state.ship.x, y - state.ship.y) < 260) continue;
    const verts = [];
    const n = 7 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) verts.push(range(rng, 0.7, 1.15));
    state.asteroids.push({
      x, y, r: range(rng, 16, 42), vx: range(rng, -14, 14), vy: range(rng, -14, 14),
      rot: range(rng, 0, 6.28), vr: range(rng, -0.4, 0.4), verts, shade: range(rng, 0.5, 0.9),
    });
    placed++;
  }
  // Spawn the ship clear of hazards, near the sector's first objective site.
  const first = def.sites.find((s) => OBJECTIVE_IDS[def.id].includes(s.id)) ?? def.sites[0];
  state.ship.x = Math.max(120, first.x - 260);
  state.ship.y = Math.max(120, first.y + 200);
  state.ship.vx = 0;
  state.ship.vy = 0;
}

/** Begin the campaign from the title screen. */
export function startPlaying(state) {
  state.screen = 'playing';
  addLog(state, `Entered ${sectorDef(state).name}. ${sectorDef(state).briefing}`);
}

/** Nearest unsurveyed site inside the scan ring, or null. */
export function scanTargetAt(state) {
  const radius = scanRadius(state);
  let best = null;
  let bestD = Infinity;
  for (const site of sectorDef(state).sites) {
    if (state.surveyed.has(site.id)) continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y) - site.r;
    if (d < radius && d < bestD) {
      best = site;
      bestD = d;
    }
  }
  return best;
}

/** Nearest station within docking range, or null. */
export function stationNear(state) {
  for (const site of sectorDef(state).sites) {
    if (site.kind !== 'station') continue;
    if (Math.hypot(site.x - state.ship.x, site.y - state.ship.y) < site.r + 90) return site;
  }
  return null;
}

/** Is the ship in a planet or moon's shadow (safe from a flare)? */
export function inShadow(state) {
  for (const site of sectorDef(state).sites) {
    if (site.kind !== 'planet' && site.kind !== 'moon') continue;
    if (Math.hypot(site.x - state.ship.x, site.y - state.ship.y) < site.r * 1.9) return site;
  }
  return null;
}

function damageHull(state, amount, cause) {
  const final = state.upgrades.shield ? amount / 2 : amount;
  state.ship.hull = Math.max(0, state.ship.hull - final);
  state.stats.damageTaken += final;
  state.events.push('damage');
  if (state.ship.hull <= 0) {
    state.screen = 'gameover';
    state.gameOverReason = cause;
    state.events.push('lose');
  }
}

/** Complete a survey: log it with names and numbers, pay the yield, count it. */
export function surveySite(state, site) {
  state.surveyed.add(site.id);
  state.stats.surveys++;
  const y = site.yield;
  let gained = '';
  if (y.resource) {
    const room = cargoCap(state) - cargoUsed(state);
    const amount = Math.max(0, Math.min(y.amount, room));
    if (amount > 0) {
      state.cargo[y.resource] += amount;
      state.stats.mined += amount;
      const est = amount * PRICES[y.resource];
      gained = ` — ${y.resource} ${amount} units, ${est.toLocaleString('en-US')} credits est.`;
      if (amount < y.amount) gained += ` (hold full, ${y.amount - amount} left behind)`;
    } else {
      gained = ` — hold full, ${y.amount} ${y.resource} left behind`;
    }
  } else if (site.kind === 'planet' || site.kind === 'anomaly') {
    state.credits += 25;
    state.stats.earned += 25;
    gained = ' — charting bonus +25 cr';
  }
  addLog(state, `Surveyed ${site.name}${gained}`);
  addBark(state, 'survey');
  state.events.push('survey');
  if (objectiveComplete(state) && !state.jumpReady) {
    state.jumpReady = true;
    const last = sectorDef(state).id === 'hollow-star';
    addLog(state, last
      ? 'All beacons surveyed. The Quiet Signal is mapped — fly home to Halcyon Gate. Press J.'
      : `${sectorDef(state).name} charted. Jump drive ready — press J for the next system.`);
  }
}

/** Fire one bolt toward a world point. */
export function fireBolt(state, wx, wy) {
  if (state.screen !== 'playing') return;
  if (state.bolts.length >= 12) return;
  const dx = wx - state.ship.x;
  const dy = wy - state.ship.y;
  const len = Math.hypot(dx, dy) || 1;
  state.bolts.push({ x: state.ship.x + (dx / len) * 22, y: state.ship.y + (dy / len) * 22, vx: (dx / len) * 560, vy: (dy / len) * 560, life: 1.1 });
  state.stats.shots++;
  state.events.push('shoot');
}

function spawnMite(state) {
  const a = state.rng() * Math.PI * 2;
  const d = 520;
  state.mites.push({
    x: Math.max(60, Math.min(WORLD_W - 60, state.ship.x + Math.cos(a) * d)),
    y: Math.max(60, Math.min(WORLD_H - 60, state.ship.y + Math.sin(a) * d)),
    vx: 0, vy: 0, hp: 1, hitCooldown: 0, wobble: state.rng() * 6.28,
  });
  addBark(state, 'mite');
  state.events.push('mite');
}

/** One simulation step. input: {thrustX, thrustY, aimX, aimY, scanning, dt}. */
export function stepGame(state, input, dt) {
  if (state.screen !== 'playing') return;
  dt = Math.min(dt, 0.05);
  state.time += dt;
  state.stats.timePlayed += dt;
  const ship = state.ship;
  const def = sectorDef(state);

  // Thrust: WASD / arrows in world directions, fuel-burning.
  const mag = Math.hypot(input.thrustX, input.thrustY);
  if (mag > 0.01 && ship.fuel > 0) {
    const nx = input.thrustX / (mag || 1);
    const ny = input.thrustY / (mag || 1);
    ship.vx += nx * THRUST * dt;
    ship.vy += ny * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - 1.7 * dt);
    if (state.rng() < 0.6) {
      state.particles.push({ x: ship.x - nx * 18, y: ship.y - ny * 18, vx: -nx * 90 + (state.rng() - 0.5) * 40, vy: -ny * 90 + (state.rng() - 0.5) * 40, life: 0.45, max: 0.45, kind: 'flame' });
    }
  }
  // Drag and speed cap.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.vx *= Math.pow(0.55, dt);
  ship.vy *= Math.pow(0.55, dt);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
  ship.angle = Math.atan2(input.aimY - ship.y, input.aimX - ship.x);
  if (ship.invuln > 0) ship.invuln -= dt;

  // Life support: oxygen always drains; fuel scoop refills near the star.
  ship.oxygen = Math.max(0, ship.oxygen - 0.12 * dt);
  if (ship.oxygen <= 0) damageHull(state, 2 * dt, 'Life support failed — the Nightingale went quiet in the dark.');
  if (ship.fuel <= 0 && !state.lowFuelWarned) {
    state.lowFuelWarned = true;
    addBark(state, 'lowFuel');
    addLog(state, 'Fuel empty. Drifting — a station or a star is the only way home.');
  } else if (ship.fuel > 25) {
    state.lowFuelWarned = false;
  }
  if (state.upgrades.scoop) {
    const dStar = Math.hypot(def.star.x - ship.x, def.star.y - ship.y);
    if (dStar < def.star.r + 320 && ship.fuel < 100) ship.fuel = Math.min(100, ship.fuel + 2.2 * dt);
  }

  // Black hole pull at the Hollow Star.
  if (def.id === 'hollow-star') {
    const dx = def.star.x - ship.x;
    const dy = def.star.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 620 && d > 10) {
      const pull = 90 * (1 - d / 620);
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
    }
    if (d < def.star.r + SHIP_RADIUS) damageHull(state, 10 * dt, "Maelstrom's Eye took the Nightingale.");
  }

  // Solar flare / ion storm cycle.
  if (def.flare) {
    state.flare.t += dt;
    const cycle = state.flare.t % 29;
    const prev = state.flare.phase;
    state.flare.phase = cycle < 22 ? 'calm' : cycle < 26 ? 'warn' : 'flare';
    if (state.flare.phase === 'warn' && prev !== 'warn') {
      addBark(state, 'flare');
      state.events.push('flare');
    }
    if (state.flare.phase === 'flare' && !inShadow(state)) {
      damageHull(state, 6 * dt, 'Caught in the open by a solar flare.');
    }
  }

  // Scanning: hold E inside the ring.
  const target = scanTargetAt(state);
  if (input.scanning && target) {
    state.scanTarget = target;
    state.scanProgress += SCAN_RATE * dt;
    if (state.rng() < 0.25) {
      state.particles.push({ x: target.x + (state.rng() - 0.5) * target.r, y: target.y + (state.rng() - 0.5) * target.r, vx: 0, vy: -14, life: 0.7, max: 0.7, kind: 'scan' });
    }
    if (state.scanProgress >= 1) {
      state.scanProgress = 0;
      state.scanTarget = null;
      surveySite(state, target);
    }
  } else {
    state.scanTarget = null;
    state.scanProgress = Math.max(0, state.scanProgress - 0.3 * dt);
  }

  // Asteroids drift, spin, and hurt.
  for (const a of state.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.vr * dt;
    if (a.x < 30 || a.x > WORLD_W - 30) a.vx *= -1;
    if (a.y < 30 || a.y > WORLD_H - 30) a.vy *= -1;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + SHIP_RADIUS && ship.invuln <= 0) {
      ship.invuln = 0.9;
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx += nx * 220;
      ship.vy += ny * 220;
      damageHull(state, 6, 'Hull breach — an asteroid found the Nightingale.');
      addLog(state, `Asteroid strike — hull ${Math.round(ship.hull)}%. Bram is already swearing.`);
    }
  }

  // Void mites chase and chew.
  state.miteTimer -= dt;
  const maxMites = def.mites + (state.time > 240 ? 1 : 0);
  if (state.miteTimer <= 0 && state.mites.length < maxMites && def.mites > 0) {
    spawnMite(state);
    state.miteTimer = 18;
  }
  for (const m of state.mites) {
    m.wobble += dt * 3;
    const dx = ship.x - m.x;
    const dy = ship.y - m.y;
    const d = Math.hypot(dx, dy) || 1;
    m.vx += (dx / d) * 150 * dt + Math.cos(m.wobble) * 24 * dt;
    m.vy += (dy / d) * 150 * dt + Math.sin(m.wobble) * 24 * dt;
    const ms = Math.hypot(m.vx, m.vy);
    if (ms > 170) { m.vx = (m.vx / ms) * 170; m.vy = (m.vy / ms) * 170; }
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.hitCooldown > 0) m.hitCooldown -= dt;
    if (d < 26 && m.hitCooldown <= 0 && ship.invuln <= 0) {
      m.hitCooldown = 1.2;
      ship.invuln = 0.6;
      damageHull(state, 8, 'Void mites stripped the Nightingale to the frame.');
    }
  }

  // Bolts fly and kill mites.
  for (const b of state.bolts) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    for (const m of state.mites) {
      if (m.hp > 0 && Math.hypot(m.x - b.x, m.y - b.y) < 22) {
        m.hp = 0;
        b.life = 0;
        state.stats.kills++;
        state.events.push('kill');
        addLog(state, 'Void mite down. Senna is taking notes; Bram is taking the credit.');
        for (let i = 0; i < 10; i++) {
          state.particles.push({ x: m.x, y: m.y, vx: (state.rng() - 0.5) * 220, vy: (state.rng() - 0.5) * 220, life: 0.5, max: 0.5, kind: 'spark' });
        }
      }
    }
  }
  state.bolts = state.bolts.filter((b) => b.life > 0 && b.x > 0 && b.x < WORLD_W && b.y > 0 && b.y < WORLD_H);
  state.mites = state.mites.filter((m) => m.hp > 0);

  // Particles fade.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.bark) {
    state.bark.t += dt;
    if (state.bark.t > 5) state.bark = null;
  }
  // Events stay on the state for main.js to consume (sounds) after this step.
}

/** Jump to the next sector, or home to Halcyon Gate for the campaign win. */
export function jumpNext(state) {
  if (!state.jumpReady || state.screen !== 'playing') return false;
  if (state.sectorIndex >= SECTORS.length - 1) {
    state.screen = 'victory';
    state.victory = true;
    state.events.push('win');
    addLog(state, 'Docked at Halcyon Gate. Five systems charted — the log is complete. The Guild pays in full.');
    return true;
  }
  state.sectorIndex++;
  state.stats.jumps++;
  state.ship.fuel = Math.min(100, state.ship.fuel + 40);
  state.ship.oxygen = 100;
  buildSector(state, state.sectorIndex);
  addBark(state, 'jump');
  addLog(state, `Entered ${sectorDef(state).name}. ${sectorDef(state).briefing}`);
  return true;
}

// ---- the Guild economy: sell, service, upgrade. All prices in data.js. ----

/** Sell everything in the hold. Returns {gross, fee, net, sold}. */
export function sellAllCargo(state) {
  let gross = 0;
  let sold = 0;
  for (const [name, amount] of Object.entries(state.cargo)) {
    gross += amount * PRICES[name];
    sold += amount;
  }
  if (sold === 0) return { gross: 0, fee: 0, net: 0, sold: 0 };
  const fee = Math.min(DOCKING_FEE, gross);
  const net = gross - fee;
  state.credits += net;
  state.stats.earned += net;
  for (const k of Object.keys(state.cargo)) state.cargo[k] = 0;
  addLog(state, `Sold ${sold} units at the Guild — gross ${gross.toLocaleString('en-US')} cr, fee ${fee} cr, net +${net.toLocaleString('en-US')} cr.`);
  state.events.push('sell');
  return { gross, fee, net, sold };
}

/** Buy one upgrade. Returns true when the purchase lands. */
export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || state.upgrades[id] || state.credits < up.cost) return false;
  state.credits -= up.cost;
  state.upgrades[id] = true;
  addLog(state, `Bought ${up.name} for ${up.cost} cr.`);
  state.events.push('buy');
  return true;
}

/** Refuel / repair / refill oxygen at a station. Returns {bought, cost}. */
export function buyService(state, kind) {
  const ship = state.ship;
  if (kind === 'fuel') {
    const need = Math.ceil(100 - ship.fuel);
    const afford = Math.floor(state.credits / FUEL_PRICE);
    const amount = Math.min(need, afford);
    if (amount <= 0) return { bought: 0, cost: 0 };
    const cost = Math.round(amount * FUEL_PRICE * 100) / 100;
    state.credits -= cost;
    ship.fuel += amount;
    return { bought: amount, cost };
  }
  if (kind === 'oxygen') {
    const need = Math.ceil(100 - ship.oxygen);
    const afford = Math.floor(state.credits / OXYGEN_PRICE);
    const amount = Math.min(need, afford);
    if (amount <= 0) return { bought: 0, cost: 0 };
    const cost = Math.round(amount * OXYGEN_PRICE * 100) / 100;
    state.credits -= cost;
    ship.oxygen += amount;
    return { bought: amount, cost };
  }
  if (kind === 'repair') {
    const need = Math.ceil(100 - ship.hull);
    const afford = Math.floor(state.credits / REPAIR_PRICE);
    const amount = Math.min(need, afford);
    if (amount <= 0) return { bought: 0, cost: 0 };
    const cost = Math.round(amount * REPAIR_PRICE * 100) / 100;
    state.credits -= cost;
    ship.hull += amount;
    return { bought: amount, cost };
  }
  return { bought: 0, cost: 0 };
}

/** Campaign grade from the run's numbers: S / A / B. */
export function gradeRun(state) {
  const score = state.credits + state.stats.surveys * 120 + state.stats.earned * 0.5 - state.stats.damageTaken * 2;
  if (score >= 3200) return { grade: 'S', score: Math.round(score) };
  if (score >= 2200) return { grade: 'A', score: Math.round(score) };
  return { grade: 'B', score: Math.round(score) };
}

/** One-line run summary for the victory / game-over screen. */
export function runSummary(state) {
  const mins = Math.floor(state.stats.timePlayed / 60);
  const secs = Math.floor(state.stats.timePlayed % 60);
  return {
    time: `${mins}:${String(secs).padStart(2, '0')}`,
    surveys: state.stats.surveys,
    earned: Math.round(state.stats.earned),
    kills: state.stats.kills,
    hull: Math.round(state.ship.hull),
  };
}
