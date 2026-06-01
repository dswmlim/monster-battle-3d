import { MOVES } from "../data/creatures.js";

const LEVEL = 50;
const CRIT_MULT = 1.5;
const STAGE_MULT = 1.5; // per applied buff/debuff (capped to one stage each way)

// Build a live fighter instance from a creature definition.
export function makeFighter(def) {
  return {
    id: def.id,
    name: def.name,
    maxHp: def.stats.hp,
    hp: def.stats.hp,
    base: { ...def.stats },
    moves: def.moves.map((k) => ({ key: k, ...MOVES[k] })),
    // status flags
    poisoned: false,
    paralyzed: false,
    atkStage: 0, // -1, 0, +1
    defStage: 0
  };
}

function effAtk(f) { return f.base.atk * (f.atkStage > 0 ? STAGE_MULT : f.atkStage < 0 ? 1 / STAGE_MULT : 1); }
function effDef(f) { return f.base.def * (f.defStage > 0 ? STAGE_MULT : f.defStage < 0 ? 1 / STAGE_MULT : 1); }
export function effSpd(f) { return f.base.spd * (f.paralyzed ? 0.75 : 1); }

// Deterministic damage calc. Returns { dmg, crit }.
function damage(attacker, defender, move, rng) {
  const crit = rng.chance(move.crit ?? 0.0625) ? CRIT_MULT : 1;
  const roll = rng.range(0.85, 1.0);
  const base =
    Math.floor(((2 * LEVEL) / 5 + 2) * move.power * (effAtk(attacker) / effDef(defender)) / 50) + 2;
  const dmg = Math.max(1, Math.floor(base * crit * roll));
  return { dmg, crit: crit > 1 };
}

// Apply a status effect. Returns a log string or null.
function applyEffect(user, target, effect) {
  switch (effect) {
    case "atk_up":   user.atkStage = Math.min(1, user.atkStage + 1);   return `${user.name}'s attack rose!`;
    case "def_up":   user.defStage = Math.min(1, user.defStage + 1);   return `${user.name}'s defense rose!`;
    case "def_down": target.defStage = Math.max(-1, target.defStage - 1); return `${target.name}'s defense fell!`;
    case "poison":   if (!target.poisoned) { target.poisoned = true; return `${target.name} was poisoned!`; } return `${target.name} is already poisoned.`;
    case "paralysis":if (!target.paralyzed){ target.paralyzed = true; return `${target.name} is paralyzed!`; } return `${target.name} is already paralyzed.`;
    default: return null;
  }
}

// Resolve one move. Mutates fighters. Returns an array of event objects
// the scene/UI can react to. Every path produces a result -> no stalls.
export function resolveMove(user, target, move, rng) {
  const events = [];

  // Paralysis full-skip (25%).
  if (user.paralyzed && rng.chance(0.25)) {
    events.push({ type: "log", text: `${user.name} is paralyzed and can't move!` });
    return events;
  }

  // Accuracy check.
  if (!rng.chance(move.accuracy)) {
    events.push({ type: "log", text: `${user.name} used ${move.name} — but it missed!` });
    return events;
  }

  events.push({ type: "log", text: `${user.name} used ${move.name}!` });

  // Damage portion.
  if (move.power > 0) {
    const { dmg, crit } = damage(user, target, move, rng);
    target.hp = Math.max(0, target.hp - dmg);
    events.push({ type: "hit", target: target.id, dmg, crit });
    if (crit) events.push({ type: "log", text: "A critical hit!" });
  }

  // Effect portion (only if target still alive for debuffs/DoT to matter).
  if (move.effect && target.hp > 0) {
    const msg = applyEffect(user, target, move.effect);
    if (msg) events.push({ type: "log", text: msg });
  }

  return events;
}

// End-of-turn damage-over-time (poison = 1/16 max HP). Returns events.
export function tickStatus(f) {
  const events = [];
  if (f.poisoned && f.hp > 0) {
    const dot = Math.max(1, Math.floor(f.maxHp / 16));
    f.hp = Math.max(0, f.hp - dot);
    events.push({ type: "hit", target: f.id, dmg: dot, crit: false });
    events.push({ type: "log", text: `${f.name} is hurt by poison! (-${dot})` });
  }
  return events;
}

// Greedy enemy AI: lethal > useful status > best expected damage.
export function chooseEnemyMove(enemy, player, rng) {
  const moves = enemy.moves;

  // 1) Lethal finisher (use mid-roll estimate).
  for (const m of moves) {
    if (m.power > 0) {
      const est = damage(enemy, player, m, { chance: () => false, range: () => 0.92 }).dmg;
      if (est >= player.hp) return m;
    }
  }
  // 2) Useful status not yet applied.
  for (const m of moves) {
    if (m.power === 0) {
      if (m.effect === "atk_up" && enemy.atkStage < 1) return m;
      if (m.effect === "def_up" && enemy.defStage < 1) return m;
      if (m.effect === "def_down" && player.defStage > -1) return m;
    }
  }
  // 3) Best expected damage.
  let best = null, bestDmg = -1;
  for (const m of moves) {
    if (m.power > 0) {
      const est = damage(enemy, player, m, { chance: () => false, range: () => 0.92 }).dmg;
      if (est > bestDmg) { bestDmg = est; best = m; }
    }
  }
  return best ?? moves[Math.floor(rng.float() * moves.length)];
}
