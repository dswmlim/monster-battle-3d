import { makeFighter, effSpd, resolveMove, tickStatus, chooseEnemyMove } from "./combat.js";
import { makeRng } from "./rng.js";

// Battle finite state machine. UI/scene subscribe via on("event") / on("state").
// States: PLAYER_INPUT -> RESOLVE -> (check) -> ... -> WIN/LOSE.

const MAX_TURNS = 200; // hard anti-deadlock cap.

export class Battle {
  constructor(playerDef, enemyDef, seed = Date.now() & 0xffffffff) {
    this.player = makeFighter(playerDef);
    this.enemy = makeFighter(enemyDef);
    this.rng = makeRng(seed);
    this.state = "PLAYER_INPUT";
    this.turn = 0;
    this.listeners = { event: [], state: [] };
  }

  on(kind, fn) { this.listeners[kind].push(fn); return this; }
  emit(kind, payload) { this.listeners[kind].forEach((fn) => fn(payload)); }
  setState(s) { this.state = s; this.emit("state", s); }

  // Called by UI when player picks a move index.
  async playerMove(moveIndex) {
    if (this.state !== "PLAYER_INPUT") return;
    this.setState("RESOLVE");
    this.turn++;

    const pMove = this.player.moves[moveIndex];
    const eMove = chooseEnemyMove(this.enemy, this.player, this.rng);

    // Determine order by effective speed; RNG breaks ties.
    const playerFirst =
      effSpd(this.player) > effSpd(this.enemy) ||
      (effSpd(this.player) === effSpd(this.enemy) && this.rng.chance(0.5));

    const seq = playerFirst
      ? [[this.player, this.enemy, pMove], [this.enemy, this.player, eMove]]
      : [[this.enemy, this.player, eMove], [this.player, this.enemy, pMove]];

    for (const [user, target, move] of seq) {
      if (user.hp <= 0) continue;               // fainted mid-turn: skip
      const events = resolveMove(user, target, move, this.rng);
      for (const ev of events) await this.flush(ev);
      if (this.checkEnd()) return;
    }

    // End-of-turn status ticks (player then enemy).
    for (const ev of tickStatus(this.player)) await this.flush(ev);
    if (this.checkEnd()) return;
    for (const ev of tickStatus(this.enemy)) await this.flush(ev);
    if (this.checkEnd()) return;

    // Hard cap -> decide by HP% to guarantee termination.
    if (this.turn >= MAX_TURNS) {
      const winner = (this.player.hp / this.player.maxHp) >= (this.enemy.hp / this.enemy.maxHp)
        ? "player" : "enemy";
      this.setState(winner === "player" ? "WIN" : "LOSE");
      return;
    }

    this.setState("PLAYER_INPUT");
  }

  // Emit one event, then pause so animations can play (await-able).
  async flush(ev) {
    this.emit("event", ev);
    await new Promise((r) => setTimeout(r, ev.type === "hit" ? 450 : 350));
  }

  checkEnd() {
    if (this.enemy.hp <= 0) { this.setState("WIN"); return true; }
    if (this.player.hp <= 0) { this.setState("LOSE"); return true; }
    return false;
  }
}
