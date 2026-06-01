// App bootstrap: wires Arena (3D) + Hud (DOM) + Battle (logic) together.

import { Arena } from "./scene/arena.js";
import { Hud } from "./ui/hud.js";
import { Battle } from "./core/battle.js";
import { sfx } from "./ui/sfx.js";
import { CREATURES, CREATURE_LIST } from "./data/creatures.js";

const canvas = document.getElementById("scene");
const arena = new Arena(canvas);
const hud = new Hud();

let battle = null;
let chosen = null;

// Render loop (always running; battle just drives feedback).
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  arena.update(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function startBattle(playerDef) {
  // Enemy = a different creature (deterministic pick: first of the others).
  const others = CREATURE_LIST.filter((c) => c.id !== playerDef.id);
  const enemyDef = others[0];

  // Seed: deterministic unless overridden via ?seed= (used by recorder).
  const params = new URLSearchParams(location.search);
  const seed = params.has("seed") ? parseInt(params.get("seed"), 10) : (Date.now() & 0xffffffff);

  battle = new Battle(playerDef, enemyDef, seed);
  arena.spawn(playerDef, enemyDef);
  hud.showBattle();
  hud.renderCards(battle.player, battle.enemy);
  hud.renderMenu(battle.player, true, (i) => battle.playerMove(i));
  sfx.resume();

  battle.on("event", (ev) => {
    if (ev.type === "log") hud.log(ev.text);
    if (ev.type === "hit") {
      arena.onEvent(ev, battle.player.id);
      ev.crit ? sfx.crit() : sfx.hit();
    }
    hud.renderCards(battle.player, battle.enemy);
  });

  battle.on("state", (s) => {
    if (s === "PLAYER_INPUT") hud.setMenuEnabled(true);
    else hud.setMenuEnabled(false);
    if (s === "WIN") { sfx.win(); hud.showEnd(true); }
    if (s === "LOSE") { sfx.lose(); hud.showEnd(false); }
  });
}

// --- Wire up screens ---
hud.renderPicker((c) => (chosen = c));
document.getElementById("start-btn").onclick = () => chosen && startBattle(chosen);
document.getElementById("restart-btn").onclick = () => {
  hud.showStart(); chosen = null; hud.el.startBtn.disabled = true;
};

// Global restart.
window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "r") { hud.showStart(); chosen = null; hud.el.startBtn.disabled = true; }
});

// Show start screen on load.
hud.showStart();

// --- Recorder hook: lets the GIF script auto-run a scripted demo battle. ---
// Activated only when ?auto=1 is present.
window.__demo = {
  start(creatureId = "pyrokit") {
    startBattle(CREATURES[creatureId]);
  },
  async autoPlay(stepMs = 900) {
    // Repeatedly pick move 0 until battle ends. Deterministic via seed.
    while (battle && battle.state !== "WIN" && battle.state !== "LOSE") {
      if (battle.state === "PLAYER_INPUT") await battle.playerMove(0);
      await new Promise((r) => setTimeout(r, stepMs));
    }
    return battle ? battle.state : "NONE";
  }
};

if (new URLSearchParams(location.search).get("auto") === "1") {
  window.__demo.start("pyrokit");
}
