// Ember Banner — battle engine: movement, combat, enemy AI, turns.
// Pure state transitions (no DOM), so the same code drives the
// browser game, the showcase screenshots and the Node test bot.

import { COLS, ROWS, PLAYER_UNITS, ENEMY_UNITS, terrainAt } from "./data.js";

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed = 7) {
  const mk = (u, side) => ({ ...u, side, maxHp: u.hp, acted: false, alive: true });
  return {
    screen: "title", // title | battle | victory | defeat
    turn: 1,
    phase: "player", // player | enemy
    units: [...PLAYER_UNITS.map((u) => mk(u, "player")),
            ...ENEMY_UNITS.map((u) => mk(u, "enemy"))],
    selectedId: null,
    cursor: { x: 1, y: 4 },
    hover: null,
    moveTiles: [],   // [{x,y,cost}] for the selected unit
    attackTiles: [], // [{x,y}] tiles the selected unit can strike
    forecast: null,  // {attackerId, defenderId, dmg, hit, counter, heal}
    log: ["Dawn. The Ember Shrine is held by the Ashen Court.",
          "Defeat Vharok, the Ember Warden, to take it back."],
    floats: [],      // {x,y,text,color,t} damage numbers
    banner: null,    // {text, sub, t} phase banner
    kills: 0,
    rng: mulberry(seed),
    seed,
    time: 0,
  };
}

export const unitAt = (G, x, y) =>
  G.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const byId = (G, id) => G.units.find((u) => u.id === id) || null;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function log(G, line) {
  G.log.push(line);
  if (G.log.length > 6) G.log.shift();
}

// Dijkstra over terrain costs; foes block, allies can be passed.
export function reachable(G, unit) {
  const key = (x, y) => y * COLS + x;
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  const out = [];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y))) continue;
    const occupant = unitAt(G, cur.x, cur.y);
    if (!occupant || occupant.id === unit.id) out.push(cur);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const t = terrainAt(nx, ny);
      if (!t || t.cost > 50) continue;
      const occ = unitAt(G, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > unit.mov) continue;
      if (cost < (best.get(key(nx, ny)) ?? 99)) {
        best.set(key(nx, ny), cost);
        queue.push({ x: nx, y: ny, cost });
      }
    }
  }
  return out;
}

// Tiles a unit could strike from any reachable tile (attack range
// shown in red), honouring the hill range bonus for ranged weapons.
export function strikeTiles(G, unit, fromTiles) {
  const seen = new Set();
  const out = [];
  for (const tile of fromTiles) {
    const bonus = unit.maxR > 1 ? (terrainAt(tile.x, tile.y)?.rangeBonus ?? 0) : 0;
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const d = Math.abs(x - tile.x) + Math.abs(y - tile.y);
      if (d >= unit.minR && d <= unit.maxR + bonus && !seen.has(y * COLS + x)) {
        seen.add(y * COLS + x);
        out.push({ x, y });
      }
    }
  }
  return out;
}

export function maxRangeFrom(unit, x, y) {
  const bonus = unit.maxR > 1 ? (terrainAt(x, y)?.rangeBonus ?? 0) : 0;
  return unit.maxR + bonus;
}

export function targetsFrom(G, unit, x, y) {
  const maxR = maxRangeFrom(unit, x, y);
  return G.units.filter((u) => {
    if (!u.alive || u.id === unit.id) return false;
    const d = Math.abs(u.x - x) + Math.abs(u.y - y);
    if (d < unit.minR || d > maxR) return false;
    return unit.healer ? u.side === unit.side && u.hp < u.maxHp
                       : u.side !== unit.side;
  });
}

export function forecast(G, attacker, defender) {
  if (attacker.healer) {
    return { attackerId: attacker.id, defenderId: defender.id,
             heal: Math.min(12, defender.maxHp - defender.hp),
             dmg: 0, hit: 100, counter: 0, counterHit: 0 };
  }
  const t = terrainAt(defender.x, defender.y);
  const dmg = Math.max(1, attacker.atk - defender.def - (t?.def ?? 0));
  const hit = Math.max(35, Math.min(100, 88 + (attacker.spd - defender.spd) * 3 - (t?.avoid ?? 0)));
  const d = dist(attacker, defender);
  let counter = 0, counterHit = 0;
  if (!defender.healer && d >= defender.minR && d <= maxRangeFrom(defender, defender.x, defender.y)) {
    const at = terrainAt(attacker.x, attacker.y);
    counter = Math.max(1, defender.atk - attacker.def - (at?.def ?? 0));
    counterHit = Math.max(35, Math.min(100, 88 + (defender.spd - attacker.spd) * 3 - (at?.avoid ?? 0)));
  }
  return { attackerId: attacker.id, defenderId: defender.id, dmg, hit, counter, counterHit, heal: 0 };
}

function float(G, unit, text, color) {
  G.floats.push({ x: unit.x, y: unit.y, text, color, t: 0 });
}

function hurt(G, unit, dmg, source) {
  unit.hp -= dmg;
  float(G, unit, `-${dmg}`, unit.side === "player" ? "#ff8a7a" : "#ffd166");
  if (unit.hp <= 0) {
    unit.hp = 0;
    unit.alive = false;
    log(G, `${unit.name} falls${source ? ` to ${source.name}` : ""}.`);
    if (unit.side === "enemy") G.kills++;
  }
}

// Resolve one attack (and counter). Returns events for sound cues.
export function attack(G, attacker, defender) {
  const events = [];
  const f = forecast(G, attacker, defender);
  if (attacker.healer) {
    defender.hp += f.heal;
    float(G, defender, `+${f.heal}`, "#8ef0b3");
    log(G, `${attacker.name} mends ${defender.name} for ${f.heal}.`);
    events.push("heal");
    return events;
  }
  if (G.rng() * 100 < f.hit) {
    hurt(G, defender, f.dmg, attacker);
    log(G, `${attacker.name} hits ${defender.name} for ${f.dmg} with ${attacker.weapon}.`);
    events.push("hit");
    if (attacker.splash) {
      for (const u of G.units) {
        if (u.alive && u.side !== attacker.side && u.id !== defender.id &&
            Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) === 1) {
          hurt(G, u, Math.max(1, Math.floor(f.dmg / 2)), attacker);
          log(G, `Cinders splash onto ${u.name}.`);
        }
      }
    }
  } else {
    float(G, defender, "MISS", "#cfd8e3");
    log(G, `${attacker.name} misses ${defender.name}.`);
    events.push("miss");
  }
  if (defender.alive && f.counter > 0) {
    if (G.rng() * 100 < f.counterHit) {
      hurt(G, attacker, f.counter, defender);
      log(G, `${defender.name} counters for ${f.counter}.`);
      events.push("counter");
    } else {
      float(G, attacker, "MISS", "#cfd8e3");
      log(G, `${defender.name}'s counter misses.`);
    }
  }
  return events;
}

export function select(G, unit) {
  G.selectedId = unit ? unit.id : null;
  G.forecast = null;
  if (unit) {
    G.moveTiles = reachable(G, unit);
    G.attackTiles = unit.acted ? [] : strikeTiles(G, unit, G.moveTiles);
    G.cursor = { x: unit.x, y: unit.y };
  } else {
    G.moveTiles = [];
    G.attackTiles = [];
  }
}

export function checkEnd(G) {
  const boss = byId(G, "warden");
  const lord = byId(G, "kael");
  const foes = G.units.filter((u) => u.alive && u.side === "enemy");
  if (G.screen !== "battle") return;
  if (!boss.alive || foes.length === 0) {
    G.screen = "victory";
    log(G, "The shrine flame rises again. Victory!");
  } else if (!lord.alive || !G.units.some((u) => u.alive && u.side === "player")) {
    G.screen = "defeat";
    log(G, "The banner falls. The court keeps the shrine.");
  }
}

// One enemy unit's whole action: pick the best reachable tile +
// target by expected damage, else advance toward the nearest foe.
export function enemyAct(G, unit) {
  if (!unit.alive || G.screen !== "battle") return [];
  const tiles = reachable(G, unit);
  let best = null;
  for (const tile of tiles) {
    for (const target of targetsFrom(G, unit, tile.x, tile.y)) {
      const probe = { ...unit, x: tile.x, y: tile.y };
      const f = forecast(G, probe, target);
      const kill = f.dmg >= target.hp ? 100 : 0;
      const lordBonus = target.lord ? 25 : 0;
      const score = kill + lordBonus + f.dmg * f.hit / 100 - f.counter * 0.6 - tile.cost * 0.1;
      if (!best || score > best.score) best = { tile, target, score };
    }
  }
  if (best) {
    unit.x = best.tile.x; unit.y = best.tile.y;
    const events = attack(G, unit, best.target);
    unit.acted = true;
    checkEnd(G);
    return events;
  }
  const foes = G.units.filter((u) => u.alive && u.side === "player");
  if (foes.length) {
    let bestTile = tiles[0], bestScore = Infinity;
    for (const tile of tiles) {
      const d = Math.min(...foes.map((f) => Math.abs(f.x - tile.x) + Math.abs(f.y - tile.y)));
      const def = terrainAt(tile.x, tile.y)?.def ?? 0;
      const score = d - def * 0.4;
      if (score < bestScore) { bestScore = score; bestTile = tile; }
    }
    unit.x = bestTile.x; unit.y = bestTile.y;
  }
  unit.acted = true;
  return [];
}

export function startPlayerTurn(G) {
  G.turn++;
  G.phase = "player";
  for (const u of G.units) {
    u.acted = false;
    if (u.alive) {
      const heal = terrainAt(u.x, u.y)?.heal ?? 0;
      if (heal && u.hp < u.maxHp) {
        u.hp = Math.min(u.maxHp, u.hp + heal);
        float(G, u, `+${heal}`, "#8ef0b3");
      }
    }
  }
  G.banner = { text: `Turn ${G.turn}`, sub: "Your move, Captain", t: 0 };
  select(G, null);
}

export function turnOrder(G) {
  return G.units.filter((u) => u.alive)
    .slice().sort((a, b) => b.spd - a.spd || a.name.localeCompare(b.name));
}
