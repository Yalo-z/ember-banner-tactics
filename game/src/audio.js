// Tiny synthesized sound cues (WebAudio, no assets). Every call is
// guarded so headless/Node runs and muted browsers stay silent.

let ctx = null;
function ac() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  const a = ac();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + dur);
}

export function sfx(kind) {
  if (kind === "select") tone(660, 0.07, "triangle", 0.05);
  else if (kind === "move") tone(330, 0.12, "triangle", 0.05, 120);
  else if (kind === "hit") { tone(180, 0.16, "square", 0.07, -90); tone(920, 0.08, "triangle", 0.05, -300); }
  else if (kind === "counter") tone(240, 0.14, "square", 0.06, -70);
  else if (kind === "miss") tone(520, 0.14, "sine", 0.04, -260);
  else if (kind === "heal") { tone(523, 0.18, "sine", 0.06); setTimeout(() => tone(784, 0.22, "sine", 0.06), 90); }
  else if (kind === "turn") { tone(392, 0.16, "triangle", 0.07); setTimeout(() => tone(587, 0.2, "triangle", 0.07), 110); }
  else if (kind === "win") [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.08), i * 140));
  else if (kind === "lose") [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.34, "triangle", 0.08), i * 180));
}
