// Ember Banner — canvas rendering. Solid colours only, no assets:
// every tile, sprite and panel is drawn from code, deterministically
// from state + G.time (no Math.random in render).

import { COLS, ROWS, tileKind, terrainAt } from "./data.js";
import { byId, turnOrder, unitAt } from "./engine.js";

export const W = 1280, H = 800;
export const BOARD = { x: 24, y: 72, tile: 72 };
export const PANEL = { x: 912, w: 344 };

const INK = "#f3ead8", DIM = "#b9c4c9", GOLD = "#ffd166";
const TEAL = "#2ec4b6", RED = "#e4572e";

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function panel(ctx, x, y, w, h, fill = "#16232b") {
  rect(ctx, x, y, w, h, fill);
  ctx.strokeStyle = "#3d5a66";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}
function text(ctx, str, x, y, size = 16, color = INK, align = "left", bold = false) {
  ctx.font = `${bold ? "bold " : ""}${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}
function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function poly(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, w = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

const TILE_COLORS = {
  ".": ["#7fae5a", "#74a352"], R: ["#c2a878", "#b89e6e"],
  F: ["#5d9150", "#548549"], H: ["#a8a06b", "#9d955f"],
  W: ["#3a7ca5", "#35749c"], B: ["#9a6b45", "#8f633f"],
  V: ["#8fae62", "#84a258"], T: ["#8d9299", "#82888f"],
  S: ["#6e5a7e", "#645374"],
};

function drawTile(ctx, G, x, y) {
  const kind = tileKind(x, y);
  const px = BOARD.x + x * BOARD.tile, py = BOARD.y + y * BOARD.tile;
  const s = BOARD.tile;
  rect(ctx, px, py, s, s, TILE_COLORS[kind][(x + y) % 2]);
  const cx = px + s / 2, cy = py + s / 2;
  // deterministic speckle so plains do not look flat
  const h1 = ((x * 37 + y * 91) % 40) - 20, h2 = ((x * 53 + y * 29) % 36) - 18;
  if (kind === "." || kind === "V") {
    line(ctx, cx + h1, cy + h2, cx + h1 + 3, cy + h2 - 8, "#5d8a44", 2);
    line(ctx, cx - h2, cy - h1, cx - h2 + 3, cy - h1 - 7, "#67984c", 2);
  }
  if (kind === "F") {
    for (const [ox, oy, r] of [[-16, 6, 17], [14, 10, 15], [0, -14, 19]]) {
      poly(ctx, [[cx + ox, cy + oy - r * 1.5], [cx + ox - r, cy + oy + r * 0.7],
                 [cx + ox + r, cy + oy + r * 0.7]], "#2f6b3a");
      poly(ctx, [[cx + ox, cy + oy - r * 1.5], [cx + ox - r * 0.55, cy + oy + r * 0.1],
                 [cx + ox + r * 0.55, cy + oy + r * 0.1]], "#3c7f49");
      rect(ctx, cx + ox - 3, cy + oy + r * 0.6, 6, 9, "#6b4a2f");
    }
  }
  if (kind === "H") {
    poly(ctx, [[px + 8, py + s - 12], [cx, py + 16], [px + s - 8, py + s - 12]], "#8a8258");
    poly(ctx, [[cx, py + 16], [cx - 11, py + 34], [cx + 11, py + 34]], "#e8e2cc");
  }
  if (kind === "W") {
    const wave = Math.sin(G.time * 2 + x + y * 1.7) * 3;
    line(ctx, px + 10, cy - 12 + wave, px + 34, cy - 12 - wave, "#7fc4e8", 3);
    line(ctx, px + 36, cy + 10 - wave, px + 62, cy + 10 + wave, "#7fc4e8", 3);
  }
  if (kind === "B") {
    for (let i = 0; i < 4; i++) rect(ctx, px + 4, py + 8 + i * 16, s - 8, 9, "#7d5535");
    rect(ctx, px + 2, py + 4, s - 4, 5, "#5f4028");
    rect(ctx, px + 2, py + s - 9, s - 4, 5, "#5f4028");
  }
  if (kind === "V") {
    rect(ctx, cx - 18, cy - 2, 36, 24, "#e6d3ae");
    poly(ctx, [[cx - 23, cy - 2], [cx, cy - 24], [cx + 23, cy - 2]], "#a34a32");
    rect(ctx, cx - 5, cy + 8, 10, 14, "#6b4a2f");
    rect(ctx, cx + 8, cy + 4, 8, 8, "#ffd166");
  }
  if (kind === "T") {
    rect(ctx, px + 10, py + 18, s - 20, s - 26, "#6f767e");
    for (let i = 0; i < 4; i++) rect(ctx, px + 12 + i * 14, py + 8, 9, 14, "#7d848c");
    rect(ctx, cx - 6, py + 38, 12, 22, "#3c4249");
  }
  if (kind === "S") {
    circle(ctx, cx, cy + 8, 24, "#57456b");
    circle(ctx, cx, cy + 8, 17, "#7a5c8f");
    const fl = 1 + Math.sin(G.time * 6) * 0.12;
    poly(ctx, [[cx, cy - 30 * fl], [cx - 11, cy + 6], [cx + 11, cy + 6]], "#ff9f43");
    poly(ctx, [[cx, cy - 18 * fl], [cx - 6, cy + 6], [cx + 6, cy + 6]], "#ffd166");
    line(ctx, cx - 22, cy + 24, cx + 22, cy + 24, GOLD, 3);
  }
  ctx.strokeStyle = "rgba(20,40,30,0.25)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
}

// One unit sprite, drawn per class. Player = teal/gold, enemy = ember red.
function drawUnit(ctx, G, u) {
  const px = BOARD.x + u.x * BOARD.tile, py = BOARD.y + u.y * BOARD.tile;
  const cx = px + 36, base = py + 62;
  const bob = u.acted ? 0 : Math.sin(G.time * 3 + u.x * 1.3 + u.y) * 1.6;
  const cy = base - 26 + bob;
  const main = u.side === "player" ? "#1d7a8c" : "#8c2f39";
  const trim = u.side === "player" ? GOLD : "#ff9f43";
  const dark = u.side === "player" ? "#14505e" : "#5e1f27";
  // shadow + side ring
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#10231a";
  ctx.beginPath();
  ctx.ellipse(cx, base + 3, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = u.side === "player" ? TEAL : RED;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, base + 3, 25, 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (u.cls === "rider" || u.cls === "warg") {
    // mount body, head, legs, tail
    poly(ctx, [[cx - 26, cy + 12], [cx + 20, cy + 8], [cx + 26, cy + 20], [cx - 20, cy + 24]],
         u.cls === "rider" ? "#8a5a3b" : "#4a4a55");
    poly(ctx, [[cx + 18, cy + 10], [cx + 34, cy - 4], [cx + 36, cy + 6], [cx + 24, cy + 16]],
         u.cls === "rider" ? "#9c6a45" : "#5a5a66");
    circle(ctx, cx + 31, cy + 1, 2.4, "#14181d");
    for (const lx of [-18, -8, 12, 20]) line(ctx, cx + lx, cy + 22, cx + lx - 2, base, "#3a2c20", 4);
    line(ctx, cx - 25, cy + 12, cx - 33, cy + 26, "#2c2118", 5);
  }
  // cloak / body
  poly(ctx, [[cx - 15, base - 2], [cx - 10, cy - 6], [cx + 10, cy - 6], [cx + 15, base - 2]], main);
  poly(ctx, [[cx - 15, base - 2], [cx - 10, cy - 6], [cx - 2, cy - 6], [cx - 4, base - 2]], dark);
  rect(ctx, cx - 10, cy + 8, 20, 4, trim);
  // head + hair/helm
  circle(ctx, cx, cy - 14, 10, "#f0c8a0");
  if (u.cls === "knight" || u.cls === "warden" || u.cls === "brute") {
    poly(ctx, [[cx - 11, cy - 16], [cx, cy - 30], [cx + 11, cy - 16], [cx + 8, cy - 10], [cx - 8, cy - 10]],
         u.cls === "knight" ? "#c8d2d9" : "#4a4a55");
    line(ctx, cx, cy - 30, cx, cy - 38, trim, 4);
    rect(ctx, cx - 8, cy - 15, 16, 3, "#2c343b");
  } else if (u.cls === "mage" || u.cls === "hexer") {
    poly(ctx, [[cx - 13, cy - 16], [cx + 2, cy - 38], [cx + 13, cy - 16]], dark);
    rect(ctx, cx - 14, cy - 18, 28, 4, trim);
  } else {
    ctx.fillStyle = u.side === "player" ? "#5a3a22" : "#241d22";
    ctx.beginPath();
    ctx.arc(cx, cy - 16, 10, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // weapon by class
  if (u.cls === "knight" || u.cls === "warden") {
    line(ctx, cx + 14, cy + 8, cx + 27, cy - 18, "#e8eef2", 4);
    line(ctx, cx + 10, cy + 2, cx + 19, cy + 6, GOLD, 4);
    poly(ctx, [[cx - 24, cy - 6], [cx - 11, cy - 6], [cx - 12, cy + 16], [cx - 18, cy + 22], [cx - 23, cy + 16]],
         u.cls === "knight" ? "#b8433a" : "#3c2a3a");
    circle(ctx, cx - 17, cy + 5, 4, trim);
  } else if (u.cls === "archer" || u.cls === "stinger") {
    ctx.strokeStyle = "#7a4a28";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + 16, cy, 19, -1.25, 1.25);
    ctx.stroke();
    line(ctx, cx + 22, cy - 17, cx + 22, cy + 17, "#e8e2cc", 1.6);
    line(ctx, cx + 4, cy, cx + 30, cy, "#c8a878", 2.4);
    poly(ctx, [[cx + 30, cy], [cx + 23, cy - 3.4], [cx + 23, cy + 3.4]], "#e8eef2");
  } else if (u.cls === "mage" || u.cls === "hexer" || u.cls === "cleric") {
    line(ctx, cx + 15, base - 4, cx + 19, cy - 26, "#6b4a2f", 4);
    circle(ctx, cx + 19, cy - 30, 7, u.cls === "cleric" ? "#8ef0b3" : "#ff9f43");
    circle(ctx, cx + 19, cy - 30, 3.4, "#fff3d6");
  } else if (u.cls === "brute") {
    line(ctx, cx + 13, cy + 10, cx + 26, cy - 16, "#6b4a2f", 5);
    rect(ctx, cx + 19, cy - 28, 15, 15, "#7d848c");
  } else { // rider / warg lance
    line(ctx, cx + 6, cy + 12, cx + 34, cy - 22, "#c8a878", 4);
    poly(ctx, [[cx + 34, cy - 22], [cx + 25, cy - 20], [cx + 30, cy - 13]], "#e8eef2");
  }
  if (u.boss) {
    poly(ctx, [[cx - 16, cy - 34], [cx - 10, cy - 46], [cx - 4, cy - 36]], GOLD);
    poly(ctx, [[cx + 4, cy - 36], [cx + 10, cy - 46], [cx + 16, cy - 34]], GOLD);
  }
  if (u.acted && G.screen === "battle") {
    ctx.globalAlpha = 0.45;
    rect(ctx, px + 4, py + 4, BOARD.tile - 8, BOARD.tile - 8, "#10181d");
    ctx.globalAlpha = 1;
  }
  // HP bar + number
  const w = 46, frac = Math.max(0, u.hp / u.maxHp);
  rect(ctx, cx - w / 2, py + 5, w, 7, "#1c262c");
  rect(ctx, cx - w / 2 + 1, py + 6, (w - 2) * frac, 5,
       frac > 0.5 ? "#7ed957" : frac > 0.25 ? "#ffd166" : "#ff6b5e");
  text(ctx, String(u.hp), cx + w / 2 + 9, py + 9, 13, INK, "left", true);
}

function drawHighlights(ctx, G) {
  const s = BOARD.tile;
  for (const t of G.attackTiles) {
    ctx.globalAlpha = 0.3;
    rect(ctx, BOARD.x + t.x * s + 2, BOARD.y + t.y * s + 2, s - 4, s - 4, "#e4572e");
    ctx.globalAlpha = 1;
  }
  for (const t of G.moveTiles) {
    ctx.globalAlpha = 0.42;
    rect(ctx, BOARD.x + t.x * s + 2, BOARD.y + t.y * s + 2, s - 4, s - 4, "#2ec4b6");
    ctx.globalAlpha = 1;
    circle(ctx, BOARD.x + t.x * s + s / 2, BOARD.y + t.y * s + s / 2, 4, "#d8fff8");
  }
  const sel = byId(G, G.selectedId);
  if (sel && sel.alive) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    ctx.strokeRect(BOARD.x + sel.x * s + 3, BOARD.y + sel.y * s + 3, s - 6, s - 6);
  }
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.strokeRect(BOARD.x + G.cursor.x * s + 6, BOARD.y + G.cursor.y * s + 6, s - 12, s - 12);
}

function drawPanel(ctx, G) {
  const x = PANEL.x, w = PANEL.w;
  panel(ctx, x, 72, w, 648);
  text(ctx, "TURN ORDER", x + 18, 94, 15, GOLD, "left", true);
  const order = turnOrder(G);
  order.forEach((u, i) => {
    const y = 116 + i * 26;
    const active = (G.phase === "player") === (u.side === "player") && !u.acted;
    if (u.id === G.selectedId) rect(ctx, x + 10, y - 13, w - 20, 26, "#24404d");
    circle(ctx, x + 26, y, 8, u.side === "player" ? TEAL : RED);
    text(ctx, u.name, x + 42, y, 16, active ? INK : DIM, "left", u.id === G.selectedId);
    text(ctx, u.title, x + 118, y, 13, DIM);
    text(ctx, `${u.hp}/${u.maxHp}`, x + w - 18, y, 14, INK, "right", true);
    if (u.acted) text(ctx, "done", x + w - 78, y, 12, DIM, "right");
  });
  const sel = byId(G, G.selectedId) || unitAt(G, G.cursor.x, G.cursor.y);
  const cy = 116 + order.length * 26 + 14;
  line(ctx, x + 16, cy - 8, x + w - 16, cy - 8, "#3d5a66", 2);
  if (sel) {
    text(ctx, `${sel.name} — ${sel.title}`, x + 18, cy + 12, 19, INK, "left", true);
    const t = terrainAt(sel.x, sel.y);
    text(ctx, `${sel.weapon}   range ${sel.minR}-${sel.maxR}${sel.splash ? " · splash" : ""}${sel.healer ? " · heals" : ""}`,
         x + 18, cy + 38, 14, GOLD);
    text(ctx, `HP ${sel.hp}/${sel.maxHp}  ATK ${sel.atk}  DEF ${sel.def}  SPD ${sel.spd}  MOV ${sel.mov}`,
         x + 18, cy + 60, 15, INK);
    text(ctx, `On ${t.name}: DEF +${t.def}, avoid +${t.avoid}${t.heal ? `, heals ${t.heal}/turn` : ""}`,
         x + 18, cy + 82, 14, DIM);
  } else {
    const t = terrainAt(G.cursor.x, G.cursor.y);
    text(ctx, t.name, x + 18, cy + 12, 19, INK, "left", true);
    text(ctx, `Move cost ${t.cost > 50 ? "—" : t.cost}   DEF +${t.def}   avoid +${t.avoid}`,
         x + 18, cy + 38, 14, DIM);
  }
  // forecast box
  const fy = cy + 100;
  if (G.forecast) {
    const a = byId(G, G.forecast.attackerId), d = byId(G, G.forecast.defenderId);
    panel(ctx, x + 14, fy, w - 28, 84, "#2b2118");
    text(ctx, "FORECAST", x + 28, fy + 18, 13, GOLD, "left", true);
    if (G.forecast.heal) {
      text(ctx, `${a.name} mends ${d.name}: +${G.forecast.heal} HP`, x + 28, fy + 46, 16, "#8ef0b3", "left", true);
    } else {
      text(ctx, `${a.name} → ${d.name}: ${G.forecast.dmg} dmg · ${G.forecast.hit}% hit`,
           x + 28, fy + 44, 16, INK, "left", true);
      text(ctx, G.forecast.counter
        ? `Counter: ${G.forecast.counter} dmg · ${G.forecast.counterHit}% hit`
        : "No counterattack", x + 28, fy + 70, 14, DIM);
    }
  }
  // log
  const ly = 656;
  line(ctx, x + 16, ly - 14, x + w - 16, ly - 14, "#3d5a66", 2);
  G.log.slice(-3).forEach((entry, i) => {
    const s = entry.length > 46 ? entry.slice(0, 45) + "…" : entry;
    text(ctx, s, x + 18, ly + 8 + i * 22, 13.5, i === 2 ? INK : DIM);
  });
}

function drawTopBar(ctx, G) {
  rect(ctx, 0, 0, W, 60, "#101c23");
  line(ctx, 0, 60, W, 60, "#3d5a66", 2);
  text(ctx, "EMBER BANNER", 24, 31, 27, GOLD, "left", true);
  text(ctx, "Turn-based tactics · retake the shrine", 318, 32, 15, DIM);
  const phase = G.phase === "player" ? "PLAYER PHASE" : "ENEMY PHASE";
  text(ctx, `Turn ${G.turn}`, 760, 31, 19, INK, "right", true);
  rect(ctx, 782, 14, 168, 34, G.phase === "player" ? "#14505e" : "#5e1f27");
  text(ctx, phase, 866, 32, 15, INK, "center", true);
  text(ctx, "Objective: defeat Vharok", 1256, 31, 15, GOLD, "right", true);
}

function drawBottomBar(ctx, G) {
  rect(ctx, 0, 732, W, 68, "#101c23");
  line(ctx, 0, 732, W, 732, "#3d5a66", 2);
  const help = G.screen === "title"
    ? "Click or press Enter to begin"
    : "Click a unit · blue = move · red = strike · click foe to attack · E end turn · Tab next";
  text(ctx, help, 24, 758, 15, DIM);
  const foes = G.units.filter((u) => u.alive && u.side === "enemy").length;
  const ours = G.units.filter((u) => u.alive && u.side === "player").length;
  text(ctx, `Banner-guard ${ours}  ·  Ashen Court ${foes}  ·  defeated ${G.kills}`,
       1256, 758, 15, INK, "right", true);
}

function drawTitle(ctx, G) {
  ctx.globalAlpha = 0.62;
  rect(ctx, 0, 60, W, 672, "#0b141b");
  ctx.globalAlpha = 1;
  panel(ctx, 290, 150, 700, 470, "#14242e");
  text(ctx, "EMBER BANNER", 640, 228, 64, GOLD, "center", true);
  text(ctx, "A turn-based tactics raid at dawn", 640, 278, 22, INK, "center");
  const lines = [
    "Five banner-guards. One stolen shrine. Seven of the Ashen Court.",
    "Move on blue tiles, strike into the red, mind the river and the bridge.",
    "Forests and forts blunt blows; hills stretch a bowman's reach;",
    "Soren's cinders splash, Lina mends, and Kael must not fall.",
    "Defeat Vharok, the Ember Warden, before the banner breaks.",
  ];
  lines.forEach((s, i) => text(ctx, s, 640, 336 + i * 34, 17, DIM, "center"));
  rect(ctx, 490, 528, 300, 56, "#b8433a");
  text(ctx, "BEGIN THE RAID", 640, 557, 22, "#fff6e8", "center", true);
  text(ctx, "Keyboard + mouse · Enter to start", 640, 612, 14, DIM, "center");
}

function drawEnd(ctx, G) {
  ctx.globalAlpha = 0.66;
  rect(ctx, 0, 60, W, 672, "#0b141b");
  ctx.globalAlpha = 1;
  const win = G.screen === "victory";
  panel(ctx, 340, 210, 600, 360, "#14242e");
  text(ctx, win ? "VICTORY" : "DEFEAT", 640, 300, 62, win ? GOLD : "#ff8a7a", "center", true);
  text(ctx, win ? "The shrine flame rises over the river again."
                : "The banner falls, and the court keeps the shrine.",
       640, 362, 19, INK, "center");
  const ours = G.units.filter((u) => u.alive && u.side === "player").length;
  text(ctx, `Turns ${G.turn}   ·   Foes defeated ${G.kills}   ·   Guards standing ${ours}/5`,
       640, 414, 18, DIM, "center");
  rect(ctx, 490, 462, 300, 54, "#b8433a");
  text(ctx, "PLAY AGAIN", 640, 490, 21, "#fff6e8", "center", true);
}

export function drawGame(ctx, G) {
  rect(ctx, 0, 0, W, H, "#0e1a21");
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, G, x, y);
  if (G.screen === "battle") drawHighlights(ctx, G);
  const units = G.units.filter((u) => u.alive).slice().sort((a, b) => a.y - b.y);
  for (const u of units) drawUnit(ctx, G, u);
  for (const f of G.floats) {
    const px = BOARD.x + f.x * BOARD.tile + 36;
    const py = BOARD.y + f.y * BOARD.tile - 6 - f.t * 34;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(ctx, f.text, px, py, 24, f.color, "center", true);
    ctx.globalAlpha = 1;
  }
  drawPanel(ctx, G);
  drawTopBar(ctx, G);
  drawBottomBar(ctx, G);
  if (G.banner && G.screen === "battle") {
    ctx.globalAlpha = Math.min(1, G.banner.t * 3) * Math.max(0, 1.6 - G.banner.t);
    rect(ctx, 300, 330, 680, 110, "#101c23");
    text(ctx, G.banner.text, 640, 368, 44, GOLD, "center", true);
    text(ctx, G.banner.sub, 640, 410, 18, INK, "center");
    ctx.globalAlpha = 1;
  }
  if (G.screen === "title") drawTitle(ctx, G);
  if (G.screen === "victory" || G.screen === "defeat") drawEnd(ctx, G);
}
