// Ember Banner — map, terrain and unit data.
// A dawn raid on an ember shrine: five banner-guards against the
// Ashen Court. Terrain is a 12x9 grid; letters encode the tile kind.

export const COLS = 12;
export const ROWS = 9;

// . plain  F forest  H hill  W water  B bridge  V village
// T fort   S ember shrine (objective tile)  R road
export const MAP = [
  "..FF....HH..",
  ".F...RR...H.",
  "..V..R..FF..",
  ".FF..R.WW.F.",
  "....RRBBW.S.",
  ".H..R..WW.T.",
  "..FFR...F...",
  ".V..RR..HHF.",
  "..F....FF...",
];

export const TERRAIN = {
  ".": { name: "Plain", cost: 1, def: 0, avoid: 0 },
  R: { name: "Road", cost: 1, def: 0, avoid: 0 },
  F: { name: "Forest", cost: 2, def: 1, avoid: 20 },
  H: { name: "Hill", cost: 2, def: 1, avoid: 10, rangeBonus: 1 },
  W: { name: "River", cost: 99, def: 0, avoid: 0 },
  B: { name: "Bridge", cost: 1, def: 0, avoid: 0 },
  V: { name: "Village", cost: 1, def: 1, avoid: 10, heal: 3 },
  T: { name: "Fort", cost: 1, def: 2, avoid: 15, heal: 4 },
  S: { name: "Ember Shrine", cost: 1, def: 2, avoid: 10, heal: 2 },
};

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[MAP[y][x]];
}
export function tileKind(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return MAP[y][x];
}

// cls drives the sprite; weapon drives range band and damage type.
export const PLAYER_UNITS = [
  { id: "kael", name: "Kael", cls: "knight", title: "Banner Captain", x: 1, y: 4,
    hp: 30, atk: 11, def: 6, spd: 7, mov: 5, weapon: "Emberbrand", minR: 1, maxR: 1, lord: true },
  { id: "mira", name: "Mira", cls: "archer", title: "Thorn Archer", x: 0, y: 3,
    hp: 22, atk: 10, def: 3, spd: 10, mov: 5, weapon: "Yew Longbow", minR: 2, maxR: 3 },
  { id: "soren", name: "Soren", cls: "mage", title: "Cinder Mage", x: 0, y: 5,
    hp: 20, atk: 12, def: 2, spd: 8, mov: 5, weapon: "Cinder Tome", minR: 1, maxR: 2, splash: true },
  { id: "lina", name: "Lina", cls: "cleric", title: "Dawn Cleric", x: 1, y: 6,
    hp: 21, atk: 7, def: 3, spd: 9, mov: 5, weapon: "Mend Staff", minR: 1, maxR: 2, healer: true },
  { id: "tam", name: "Tam", cls: "rider", title: "Road Rider", x: 2, y: 7,
    hp: 26, atk: 10, def: 4, spd: 11, mov: 7, weapon: "Ash Lance", minR: 1, maxR: 1 },
];

export const ENEMY_UNITS = [
  { id: "brute1", name: "Ghor", cls: "brute", title: "Ash Brute", x: 7, y: 3,
    hp: 28, atk: 10, def: 4, spd: 5, mov: 4, weapon: "Maul", minR: 1, maxR: 1 },
  { id: "sting1", name: "Vex", cls: "stinger", title: "Thorn Stinger", x: 8, y: 2,
    hp: 20, atk: 9, def: 2, spd: 11, mov: 5, weapon: "Needle Bow", minR: 2, maxR: 3 },
  { id: "hex1", name: "Morra", cls: "hexer", title: "Hexer", x: 9, y: 5,
    hp: 19, atk: 11, def: 2, spd: 7, mov: 5, weapon: "Hex Tome", minR: 1, maxR: 2, splash: true },
  { id: "warg1", name: "Skarn", cls: "warg", title: "Warg Rider", x: 8, y: 6,
    hp: 24, atk: 10, def: 3, spd: 10, mov: 7, weapon: "Fang Lance", minR: 1, maxR: 1 },
  { id: "brute2", name: "Ulda", cls: "brute", title: "Ash Brute", x: 10, y: 3,
    hp: 28, atk: 10, def: 4, spd: 5, mov: 4, weapon: "Maul", minR: 1, maxR: 1 },
  { id: "sting2", name: "Pell", cls: "stinger", title: "Thorn Stinger", x: 10, y: 6,
    hp: 20, atk: 9, def: 2, spd: 11, mov: 5, weapon: "Needle Bow", minR: 2, maxR: 3 },
  { id: "warden", name: "Vharok", cls: "warden", title: "Ember Warden", x: 10, y: 4,
    hp: 38, atk: 13, def: 7, spd: 6, mov: 4, weapon: "Warden Axe", minR: 1, maxR: 1, boss: true },
];
