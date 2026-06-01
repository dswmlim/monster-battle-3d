// DOM-driven HUD: start picker, HP cards, move menu, battle log, end screen.
// Pure view layer — it calls back into provided handlers.

import { CREATURE_LIST } from "../data/creatures.js";

export class Hud {
  constructor() {
    this.el = {
      start: document.getElementById("start-screen"),
      picker: document.getElementById("picker"),
      startBtn: document.getElementById("start-btn"),
      hud: document.getElementById("hud"),
      playerCard: document.getElementById("player-card"),
      enemyCard: document.getElementById("enemy-card"),
      menu: document.getElementById("menu"),
      log: document.getElementById("log"),
      end: document.getElementById("end-screen"),
      endTitle: document.getElementById("end-title"),
      restartBtn: document.getElementById("restart-btn")
    };
    this.selected = null;
  }

  // --- Start screen ---
  renderPicker(onPick) {
    this.el.picker.innerHTML = "";
    CREATURE_LIST.forEach((c) => {
      const card = document.createElement("div");
      card.className = "pick-card";
      card.innerHTML = `<h3>${c.name}</h3>
        <div class="stat">HP ${c.stats.hp} · ATK ${c.stats.atk}</div>
        <div class="stat">DEF ${c.stats.def} · SPD ${c.stats.spd}</div>`;
      card.onclick = () => {
        this.selected = c;
        [...this.el.picker.children].forEach((n) => n.classList.remove("selected"));
        card.classList.add("selected");
        this.el.startBtn.disabled = false;
        onPick(c);
      };
      this.el.picker.appendChild(card);
    });
  }

  showStart() {
    this.el.start.classList.remove("hidden");
    this.el.hud.classList.add("hidden");
    this.el.end.classList.add("hidden");
  }

  showBattle() {
    this.el.start.classList.add("hidden");
    this.el.hud.classList.remove("hidden");
    this.el.end.classList.add("hidden");
    this.el.log.innerHTML = "";
  }

  showEnd(win) {
    this.el.end.classList.remove("hidden");
    this.el.endTitle.textContent = win ? "Victory!" : "Defeat...";
  }

  // --- Battle UI ---
  renderCards(player, enemy) {
    this._card(this.el.playerCard, player);
    this._card(this.el.enemyCard, enemy);
  }

  _card(node, f) {
    const pct = Math.round((f.hp / f.maxHp) * 100);
    const statuses = [];
    if (f.poisoned) statuses.push("PSN");
    if (f.paralyzed) statuses.push("PAR");
    if (f.atkStage > 0) statuses.push("ATK\u2191");
    if (f.defStage > 0) statuses.push("DEF\u2191");
    if (f.defStage < 0) statuses.push("DEF\u2193");
    const col = pct > 50 ? "#00c9a7" : pct > 20 ? "#e0b020" : "#ee2238";
    node.innerHTML = `
      <div class="name"><span>${f.name}</span><span>${f.hp}/${f.maxHp}</span></div>
      <div class="hp-track"><div class="hp-fill" style="width:${pct}%;background:${col}"></div></div>
      <div class="status">${statuses.join(" ")}</div>`;
  }

  renderMenu(player, enabled, onMove) {
    this.el.menu.innerHTML = "";
    player.moves.forEach((m, i) => {
      const btn = document.createElement("button");
      btn.disabled = !enabled;
      const tag = m.power > 0 ? `PWR ${m.power}` : "STATUS";
      btn.innerHTML = `${m.name}<br><span class="move-pp">${tag} · ${Math.round(m.accuracy * 100)}%</span>`;
      btn.onclick = () => onMove(i);
      this.el.menu.appendChild(btn);
    });
  }

  setMenuEnabled(enabled) {
    [...this.el.menu.children].forEach((b) => (b.disabled = !enabled));
  }

  log(text) {
    const div = document.createElement("div");
    div.className = "entry fresh";
    div.textContent = text;
    [...this.el.log.querySelectorAll(".fresh")].forEach((n) => n.classList.remove("fresh"));
    this.el.log.appendChild(div);
    this.el.log.scrollTop = this.el.log.scrollHeight;
  }
}
