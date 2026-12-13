// Ember Banner — input: mouse clicks and keyboard commands.
// Flow per unit: select -> click blue tile to move -> click a foe in
// range to attack (forecast shows on hover), or Space/click self to
// wait. E ends the player phase; the enemy then acts one by one.

import {
  byId, unitAt, select, attack, forecast, targetsFrom,
  enemyAct, startPlayerTurn, checkEnd, log,
} from "./engine.js";
import { BOARD } from "./render.js";
import { COLS, ROWS } from "./data.js";
import { sfx } from "./audio.js";

export function tileFromEvent(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  const px = (ev.clientX - r.left) * (canvas.width / r.width);
  const py = (ev.clientY - r.top) * (canvas.height / r.height);
  const x = Math.floor((px - BOARD.x) / BOARD.tile);
  const y = Math.floor((py - BOARD.y) / BOARD.tile);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y, px, py };
}

function finishUnit(G, unit) {
  unit.acted = true;
  select(G, null);
  checkEnd(G);
  if (G.screen === "battle" &&
      !G.units.some((u) => u.alive && u.side === "player" && !u.acted)) {
    endPlayerPhase(G);
  }
}

export function endPlayerPhase(G) {
  if (G.screen !== "battle" || G.phase !== "player") return;
  select(G, null);
  G.phase = "enemy";
  G.banner = { text: "Enemy Phase", sub: "The Ashen Court answers", t: 0 };
  G.enemyQueue = G.units
    .filter((u) => u.alive && u.side === "enemy")
    .sort((a, b) => b.spd - a.spd)
    .map((u) => u.id);
  G.enemyTimer = 0.9;
  sfx("turn");
}

// Called every frame from main; paces enemy actions so they read.
export function tickEnemy(G, dt) {
  if (G.phase !== "enemy" || G.screen !== "battle") return;
  G.enemyTimer -= dt;
  if (G.enemyTimer > 0) return;
  const nextId = (G.enemyQueue || []).find((id) => byId(G, id)?.alive);
  if (!nextId) {
    startPlayerTurn(G);
    sfx("turn");
    return;
  }
  G.enemyQueue = G.enemyQueue.filter((id) => id !== nextId);
  const unit = byId(G, nextId);
  G.cursor = { x: unit.x, y: unit.y };
  const events = enemyAct(G, unit);
  for (const e of events) sfx(e);
  if (G.screen === "victory") sfx("win");
  if (G.screen === "defeat") sfx("lose");
  G.enemyTimer = 0.75;
}

export function clickTile(G, tile) {
  if (G.screen === "title") {
    G.screen = "battle";
    G.banner = { text: "Turn 1", sub: "Your move, Captain", t: 0 };
    sfx("turn");
    return;
  }
  if (G.screen === "victory" || G.screen === "defeat") {
    G.restart = true;
    return;
  }
  if (!tile || G.phase !== "player") return;
  G.cursor = { x: tile.x, y: tile.y };
  const clicked = unitAt(G, tile.x, tile.y);
  const sel = byId(G, G.selectedId);

  if (sel && !sel.acted) {
    // Attack / heal a valid target from the selected unit's tile.
    const targets = targetsFrom(G, sel, sel.x, sel.y);
    if (clicked && targets.some((t) => t.id === clicked.id)) {
      for (const e of attack(G, sel, clicked)) sfx(e);
      finishUnit(G, sel);
      if (G.screen === "victory") sfx("win");
      return;
    }
    // Move onto a blue tile (then still may attack from there).
    if (G.moveTiles.some((t) => t.x === tile.x && t.y === tile.y) &&
        (!clicked || clicked.id === sel.id)) {
      const moved = sel.x !== tile.x || sel.y !== tile.y;
      sel.x = tile.x; sel.y = tile.y;
      if (moved) { sfx("move"); log(G, `${sel.name} moves to (${tile.x + 1}, ${tile.y + 1}).`); }
      // Refresh ranges from the new tile; movement is spent.
      G.moveTiles = [{ x: sel.x, y: sel.y, cost: 0 }];
      G.attackTiles = [];
      const now = targetsFrom(G, sel, sel.x, sel.y);
      if (!now.length) finishUnit(G, sel);
      else G.forecast = forecast(G, sel, now[0]);
      return;
    }
    if (clicked && clicked.id === sel.id) { finishUnit(G, sel); return; }
  }
  if (clicked && clicked.side === "player" && !clicked.acted) {
    select(G, clicked);
    sfx("select");
  } else if (clicked) {
    select(G, null);
    G.selectedId = clicked.id; // inspect foe in the panel
    G.moveTiles = []; G.attackTiles = [];
  } else {
    select(G, null);
  }
}

export function hoverTile(G, tile) {
  if (!tile || G.phase !== "player" || G.screen !== "battle") return;
  G.hover = tile;
  const sel = byId(G, G.selectedId);
  if (sel && sel.side === "player" && !sel.acted) {
    const targets = targetsFrom(G, sel, sel.x, sel.y);
    const t = targets.find((u) => u.x === tile.x && u.y === tile.y);
    G.forecast = t ? forecast(G, sel, t) : G.forecast;
  }
}

export function keyCommand(G, key) {
  if (G.screen === "title" && (key === "Enter" || key === " ")) {
    clickTile(G, { x: 0, y: 0 });
    return;
  }
  if ((G.screen === "victory" || G.screen === "defeat") && key === "Enter") {
    G.restart = true;
    return;
  }
  if (G.screen !== "battle" || G.phase !== "player") return;
  const moves = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
                  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };
  if (moves[key]) {
    G.cursor.x = Math.max(0, Math.min(COLS - 1, G.cursor.x + moves[key][0]));
    G.cursor.y = Math.max(0, Math.min(ROWS - 1, G.cursor.y + moves[key][1]));
    hoverTile(G, G.cursor);
  } else if (key === "Enter") {
    clickTile(G, { ...G.cursor });
  } else if (key === "Escape") {
    select(G, null);
  } else if (key === "e" || key === "E") {
    endPlayerPhase(G);
  } else if (key === " ") {
    const sel = byId(G, G.selectedId);
    if (sel && sel.side === "player" && !sel.acted) finishUnit(G, sel);
  } else if (key === "Tab") {
    const ready = G.units.filter((u) => u.alive && u.side === "player" && !u.acted);
    if (ready.length) {
      const idx = ready.findIndex((u) => u.id === G.selectedId);
      const next = ready[(idx + 1) % ready.length];
      select(G, next);
      sfx("select");
    }
  }
}
