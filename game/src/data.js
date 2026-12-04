// Static data for THE EMBERLINE EXPEDITION: the five sectors of the Veyl Expanse,
// the crew of the SS Nightingale, the Guild price list and the upgrade catalogue.
// Nothing here moves; logic.js turns it into a running game.

export const GAME_TITLE = 'THE EMBERLINE EXPEDITION';
export const GAME_PITCH = 'Chart five unmapped systems. Sell what you find. Bring the Nightingale home.';

export const CREW = [
  { name: 'Tamsin Vale', role: 'Captain · Pilot', quip: 'Steady on the stick.' },
  { name: 'Bram Okafor', role: 'Engineer', quip: "Hull's holding, Captain — barely." },
  { name: 'Dr. Senna Marlowe', role: 'Xenobiologist', quip: 'That crystal formation is singing. Literally.' },
  { name: 'Joss Aren', role: 'Navigator', quip: 'Flare in thirty seconds. Pick a shadow.' },
];

export const PRICES = {
  Ferrite: 40,
  Xenocrystal: 180,
  'Water Ice': 55,
  Salvage: 120,
};

export const UPGRADES = [
  { id: 'scanner', name: 'Scanner Mk II', cost: 120, desc: 'Scan radius 150 → 230. Finds seams faster.' },
  { id: 'shield', name: 'Shield Plating', cost: 150, desc: 'Flare and mite damage halved.' },
  { id: 'racks', name: 'Cargo Racks +6', cost: 90, desc: 'Cargo capacity 18 → 24.' },
  { id: 'scoop', name: 'Fuel Scoop', cost: 110, desc: 'Refills fuel slowly near a star.' },
];

export const DOCKING_FEE = 5;
export const FUEL_PRICE = 0.5; // credits per unit
export const OXYGEN_PRICE = 0.4; // credits per unit
export const REPAIR_PRICE = 1.2; // credits per hull point

// A site is a place worth reaching: survey it (hold E inside its scan ring) and
// it enters the Captain's Log, pays its yield, and counts toward the objective.
export const SECTORS = [
  {
    id: 'kessara',
    name: 'Kessara',
    subtitle: 'Home system · calm green belt',
    star: { name: 'Kessara', x: 1300, y: 900, r: 90, color: '#ffb347' },
    palette: { sky: '#0b1030', nebula: '#1d3a5f', accent: '#ffb347' },
    asteroidCount: 7,
    mites: 0,
    flare: false,
    fog: false,
    objective: 'Survey 3 sites — Kessara',
    briefing: 'Guild shakedown cruise. Survey Ivo, Halcyon Gate and Kessara Prime.',
    sites: [
      { id: 'ivo', name: 'Ivo', kind: 'moon', x: 520, y: 420, r: 46, color: '#c9b8a3', yield: { resource: 'Water Ice', amount: 3 }, blurb: 'A quiet grey moon. Ice seams under the dust.' },
      { id: 'halcyon', name: 'Halcyon Gate', kind: 'station', x: 1300, y: 900, r: 60, color: '#e8b64c', yield: { resource: null, amount: 0 }, blurb: 'Guild station. Trade, refuel, repair — and home, later.' },
      { id: 'kessara-prime', name: 'Kessara Prime', kind: 'planet', x: 2050, y: 480, r: 110, color: '#4fae7d', yield: { resource: 'Water Ice', amount: 2 }, blurb: 'Green world, first charted. The Guild wants it mapped properly.' },
    ],
  },
  {
    id: 'tarnished-belt',
    name: 'The Tarnished Belt',
    subtitle: 'Dense asteroid field · ferrite lodes',
    star: { name: 'Tarn', x: 1300, y: 900, r: 80, color: '#ff8c42' },
    palette: { sky: '#160d12', nebula: '#4a2c1e', accent: '#ff8c42' },
    asteroidCount: 26,
    mites: 0,
    flare: false,
    fog: false,
    objective: 'Mine 3 lodes — The Tarnished Belt',
    briefing: 'Ferrite pays the Guild. Mine Rustmother, Widow\'s Tooth and The Anvil.',
    sites: [
      { id: 'rustmother', name: 'Rustmother', kind: 'lode', x: 700, y: 600, r: 52, color: '#b0562f', yield: { resource: 'Ferrite', amount: 6 }, blurb: 'Oldest rock in the belt. Ferrite veins run red.' },
      { id: 'widows-tooth', name: "Widow's Tooth", kind: 'lode', x: 1560, y: 420, r: 44, color: '#8f7a5a', yield: { resource: 'Ferrite', amount: 5 }, blurb: 'A shard that took three ships. Mind the spin.' },
      { id: 'anvil', name: 'The Anvil', kind: 'lode', x: 2080, y: 1180, r: 56, color: '#a34d28', yield: { resource: 'Ferrite', amount: 7 }, blurb: 'Flat-topped, dense, humming with ore.' },
      { id: 'tarnished-depot', name: 'Tarnished Depot', kind: 'station', x: 1300, y: 900, r: 58, color: '#e8b64c', yield: { resource: null, amount: 0 }, blurb: 'Guild depot bolted to a dead rock. Sells and buys.' },
    ],
  },
  {
    id: 'choir-of-pell',
    name: 'Choir of Pell',
    subtitle: 'Ringed gas giant · xenocrystal geysers',
    star: { name: 'Pell Sun', x: 1300, y: 900, r: 85, color: '#ffd27d' },
    palette: { sky: '#120b2e', nebula: '#3b2a6e', accent: '#b48cff' },
    asteroidCount: 10,
    mites: 1,
    flare: true,
    fog: false,
    objective: 'Survey 4 moons — Choir of Pell',
    briefing: 'Pell sings. Its moons vent xenocrystal — harvest the geysers, mind the ion storm.',
    sites: [
      { id: 'pell', name: 'Pell', kind: 'planet', x: 1300, y: 900, r: 150, color: '#c9a0ff', ring: true, yield: { resource: null, amount: 0 }, blurb: 'A ringed giant. The choir hums from its magnetosphere.' },
      { id: 'cantor', name: 'Cantor', kind: 'moon', x: 980, y: 560, r: 42, color: '#d8c8ff', yield: { resource: 'Xenocrystal', amount: 4 }, blurb: 'Geyser fields. The crystals ring like struck glass.' },
      { id: 'alto', name: 'Alto', kind: 'moon', x: 1640, y: 620, r: 40, color: '#b9a7e8', yield: { resource: 'Xenocrystal', amount: 3 }, blurb: 'Thin air, loud stone. Xenocrystal seams glow violet.' },
      { id: 'tenor', name: 'Tenor', kind: 'moon', x: 1020, y: 1260, r: 44, color: '#e6d9ff', yield: { resource: 'Xenocrystal', amount: 4 }, blurb: 'The deep voice of the choir. Rich seams.' },
      { id: 'bass', name: 'Bass', kind: 'moon', x: 1720, y: 1300, r: 46, color: '#9d86d6', yield: { resource: 'Xenocrystal', amount: 3 }, blurb: 'Slow, low, heavy. The biggest crystals grow here.' },
    ],
  },
  {
    id: 'pale-anchorage',
    name: 'Pale Anchorage',
    subtitle: 'Ice world · wreck of the SS Meridian',
    star: { name: 'Sable Sun', x: 1300, y: 900, r: 70, color: '#a8d8ff' },
    palette: { sky: '#08131f', nebula: '#1e3a4d', accent: '#8fd8ff' },
    asteroidCount: 14,
    mites: 1,
    flare: false,
    fog: true,
    objective: 'Survey Sable + salvage 3 holds — Pale Anchorage',
    briefing: 'Ice fog eats the scanner. Find Sable, then strip the wreck of the SS Meridian\'s Rest.',
    sites: [
      { id: 'sable', name: 'Sable', kind: 'planet', x: 1300, y: 900, r: 120, color: '#cfe8f5', yield: { resource: 'Water Ice', amount: 4 }, blurb: 'A white world under thin cloud. Ice for the Guild tanks.' },
      { id: 'forward-hold', name: 'Forward Hold', kind: 'ruin', x: 860, y: 560, r: 46, color: '#7d94a6', yield: { resource: 'Salvage', amount: 3 }, blurb: 'Wreck compartment one. Still sealed. Still valuable.' },
      { id: 'crew-deck', name: 'Crew Deck', kind: 'ruin', x: 1740, y: 620, r: 46, color: '#7d94a6', yield: { resource: 'Salvage', amount: 3 }, blurb: 'Bunks and lockers, frozen mid-sentence.' },
      { id: 'engine-vault', name: 'Engine Vault', kind: 'ruin', x: 1300, y: 1380, r: 50, color: '#7d94a6', yield: { resource: 'Salvage', amount: 4 }, blurb: 'The Meridian\'s heart. Her drive coils are intact.' },
      { id: 'sable-depot', name: 'Sable Depot', kind: 'station', x: 420, y: 1350, r: 56, color: '#e8b64c', yield: { resource: null, amount: 0 }, blurb: 'A heated hut on a floe. The Guild keeps the kettle on.' },
    ],
  },
  {
    id: 'hollow-star',
    name: 'The Hollow Star',
    subtitle: 'Black hole rim · the Quiet Signal',
    star: { name: "Maelstrom's Eye", x: 1300, y: 900, r: 110, color: '#0a0a12' },
    palette: { sky: '#05030d', nebula: '#2a0e3f', accent: '#ff5a5a' },
    asteroidCount: 12,
    mites: 3,
    flare: true,
    fog: false,
    objective: 'Survey 3 beacons, then fly home — The Hollow Star',
    briefing: 'Something out here is broadcasting. Survey the beacons, dodge the flares and the mites, then bring the log home to Halcyon Gate.',
    sites: [
      { id: 'maelstrom', name: "Maelstrom's Eye", kind: 'anomaly', x: 1300, y: 900, r: 110, color: '#000000', yield: { resource: null, amount: 0 }, blurb: 'A black hole, patient as a held breath.' },
      { id: 'beacon-alpha', name: 'Beacon Alpha', kind: 'beacon', x: 700, y: 480, r: 40, color: '#ff6b6b', yield: { resource: 'Salvage', amount: 2 }, blurb: 'First pulse of the Quiet Signal. It repeats every 11 seconds.' },
      { id: 'beacon-beta', name: 'Beacon Beta', kind: 'beacon', x: 1960, y: 520, r: 40, color: '#ff6b6b', yield: { resource: 'Xenocrystal', amount: 2 }, blurb: 'Second pulse. Same voice, different words.' },
      { id: 'beacon-gamma', name: 'Beacon Gamma', kind: 'beacon', x: 1300, y: 1480, r: 40, color: '#ff6b6b', yield: { resource: 'Salvage', amount: 2 }, blurb: 'Third pulse. The signal is counting down to something.' },
      { id: 'hollow-relay', name: 'Hollow Relay', kind: 'station', x: 480, y: 1300, r: 56, color: '#e8b64c', yield: { resource: null, amount: 0 }, blurb: 'Last Guild post before the dark. Fuel costs double here — worth it.' },
    ],
  },
];

export const BARKS = {
  survey: [
    { who: 'Senna', text: 'Logged. The Guild will love this one.' },
    { who: 'Joss', text: 'Chart updated. One less blank on the map.' },
    { who: 'Bram', text: 'Hold\'s a little heavier. Good heavy.' },
  ],
  lowFuel: [
    { who: 'Bram', text: 'Fuel under a quarter, Captain. Find a star or a station.' },
    { who: 'Joss', text: 'We are burning daylight and diesel. Station, soon.' },
  ],
  flare: [
    { who: 'Joss', text: 'Flare in thirty seconds. Pick a shadow.' },
    { who: 'Bram', text: 'Ion storm rising — shield your eyes and your hull.' },
  ],
  mite: [
    { who: 'Senna', text: 'Void mites. They chew hull like it is sugar.' },
    { who: 'Tamsin', text: 'Guns free. Click to fire.' },
  ],
  dock: [
    { who: 'Bram', text: 'Docked. Coffee is on. The Guild is buying.' },
    { who: 'Joss', text: 'Tied up safe. Let us see what the cargo is worth.' },
  ],
  jump: [
    { who: 'Tamsin', text: 'Next system. Helm, take us out.' },
    { who: 'Joss', text: 'Course laid in. The map gets bigger.' },
  ],
};
