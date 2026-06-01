// Tiny WebAudio bleeps — no asset files needed. Optional and safe:
// if AudioContext is unavailable, calls become no-ops.

let ctx = null;
function ensure() {
  if (ctx) return ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  return ctx;
}

function beep(freq, dur, type = "square", gain = 0.06) {
  const c = ensure();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.value = gain;
  osc.connect(g).connect(c.destination);
  const now = c.currentTime;
  osc.start(now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.stop(now + dur);
}

export const sfx = {
  hit:  () => beep(180, 0.18, "sawtooth", 0.08),
  crit: () => beep(90, 0.28, "square", 0.1),
  win:  () => { beep(523, 0.15); setTimeout(() => beep(784, 0.25), 150); },
  lose: () => { beep(220, 0.2); setTimeout(() => beep(140, 0.35), 180); },
  resume: () => ensure()?.resume?.()
};
