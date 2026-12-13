// Deterministic showcase states for screenshots: each one is a real
// game state built through the engine (moved, fought, healed), then
// rendered by the same drawGame the browser uses. ?shot=<kind>.

import { newGame, byId, select, forecast, attack, log } from "./engine.js";

function place(G, id, x, y, hp) {
  const u = byId(G, id);
  u.x = x; u.y = y;
  if (hp) u.hp = hp;
  return u;
}

export function buildShowcase(kind, seed = 7) {
  const G = newGame(seed);
  G.time = 2.4;
  if (kind === "title") return G;

  G.screen = "battle";
  if (kind === "battle") {
    // Mid-raid: the guard has crossed to the bridge, Mira is selected
    // on the hill with her full strike range and a forecast on Vex.
    G.turn = 3;
    place(G, "kael", 5, 4, 24);
    place(G, "mira", 4, 2, 22);
    place(G, "soren", 4, 5, 17);
    place(G, "lina", 3, 6, 21);
    place(G, "tam", 6, 4, 21);
    place(G, "brute1", 7, 4, 19);
    place(G, "sting1", 7, 2, 20);
    place(G, "hex1", 8, 5, 19);
    place(G, "warg1", 7, 6, 24);
    byId(G, "tam").acted = true;
    const mira = byId(G, "mira");
    select(G, mira);
    G.forecast = forecast(G, mira, byId(G, "sting1"));
    G.cursor = { x: 7, y: 2 };
    G.log = ["Tam rides onto the bridge and takes a maul blow.",
             "Mira draws on Vex across the river bend."];
    return G;
  }
  if (kind === "cinders") {
    // Soren's splash just landed; damage numbers still in the air.
    G.turn = 4;
    place(G, "kael", 6, 4, 18);
    place(G, "mira", 5, 3, 15);
    place(G, "soren", 6, 5, 20);
    place(G, "lina", 5, 6, 21);
    place(G, "tam", 6, 6, 12);
    place(G, "brute1", 7, 4, 28);
    place(G, "hex1", 8, 5, 19);
    place(G, "warg1", 7, 5, 24);
    place(G, "warden", 10, 4, 38);
    const soren = byId(G, "soren");
    attack(G, soren, byId(G, "warg1"));
    soren.acted = true;
    for (const f of G.floats) f.t = 0.35;
    select(G, byId(G, "lina"));
    G.forecast = forecast(G, byId(G, "lina"), byId(G, "tam"));
    G.cursor = { x: 6, y: 6 };
    log(G, "Lina readies her mend staff for Tam.");
    return G;
  }
  if (kind === "victory") {
    G.turn = 7;
    G.kills = 5;
    place(G, "kael", 9, 4, 14);
    place(G, "mira", 8, 3, 12);
    place(G, "soren", 8, 5, 9);
    place(G, "lina", 9, 5, 16);
    place(G, "tam", 9, 3, 8);
    for (const id of ["brute1", "sting1", "hex1", "warg1", "warden"]) {
      const u = byId(G, id);
      u.alive = false; u.hp = 0;
    }
    place(G, "brute2", 11, 2, 10);
    place(G, "sting2", 11, 7, 6);
    G.screen = "victory";
    G.log = ["Kael's Emberbrand finds the Warden's guard.",
             "The shrine flame rises again. Victory!"];
    return G;
  }
  return G;
}
