// Ember Banner — entry point. Wires canvas, input and the frame
// loop; ?seed=N fixes the dice, ?shot=battle|cinders|title|victory
// loads a deterministic showcase state (used for screenshots).

import { newGame } from "./engine.js";
import { buildShowcase } from "./showcase.js";
import { drawGame, W, H } from "./render.js";
import { tileFromEvent, clickTile, hoverTile, keyCommand, tickEnemy } from "./input.js";

const canvas = document.getElementById("game");
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 7;
const shot = params.get("shot");

let G = shot ? buildShowcase(shot, seed) : newGame(seed);
let last = performance.now();

canvas.addEventListener("click", (ev) => {
  clickTile(G, tileFromEvent(canvas, ev));
  if (G.restart) G = newGame(seed);
});
canvas.addEventListener("mousemove", (ev) => hoverTile(G, tileFromEvent(canvas, ev)));
window.addEventListener("keydown", (ev) => {
  if (["Tab", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) {
    ev.preventDefault();
  }
  keyCommand(G, ev.key);
  if (G.restart) G = newGame(seed);
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  for (const f of G.floats) f.t += dt;
  G.floats = G.floats.filter((f) => f.t < 1.4);
  if (G.banner) {
    G.banner.t += dt;
    if (G.banner.t > 1.7) G.banner = null;
  }
  tickEnemy(G, dt);
  drawGame(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
