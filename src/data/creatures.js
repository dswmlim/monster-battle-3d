// Static creature + move definitions. Stats follow Pokemon-style fields:
// hp/atk/def/spd. Each creature has exactly 4 moves; at least one is a
// non-damaging status/buff/debuff. `power: 0` => status move.

export const MOVES = {
  ember:      { name: "Ember",       power: 55, accuracy: 0.95, type: "fire",  crit: 0.0625 },
  flareUp:    { name: "Flare Up",    power: 0,  accuracy: 1.0,  type: "fire",  effect: "atk_up" },
  burnHit:    { name: "Burn Hit",    power: 40, accuracy: 0.95, type: "fire",  effect: "poison" }, // "burn" modeled as poison DoT
  tackle:     { name: "Tackle",      power: 45, accuracy: 1.0,  type: "norm",  crit: 0.0625 },

  splash:     { name: "Splash Shot", power: 55, accuracy: 0.95, type: "water", crit: 0.0625 },
  soak:       { name: "Soak",        power: 0,  accuracy: 1.0,  type: "water", effect: "def_down" },
  bubble:     { name: "Bubble Beam", power: 40, accuracy: 0.9,  type: "water", effect: "paralysis" },
  bite:       { name: "Bite",        power: 50, accuracy: 0.95, type: "norm",  crit: 0.0625 },

  vineWhip:   { name: "Vine Whip",   power: 50, accuracy: 0.95, type: "grass", crit: 0.0625 },
  harden:     { name: "Harden",      power: 0,  accuracy: 1.0,  type: "grass", effect: "def_up" },
  spore:      { name: "Sleep Spore", power: 0,  accuracy: 0.85, type: "grass", effect: "paralysis" },
  leech:      { name: "Leech Seed",  power: 35, accuracy: 1.0,  type: "grass", effect: "poison" }
};

export const CREATURES = {
  pyrokit: {
    id: "pyrokit",
    name: "Pyrokit",
    color: 0xee5533,
    stats: { hp: 120, atk: 70, def: 50, spd: 70 },
    moves: ["ember", "burnHit", "flareUp", "tackle"]
  },
  aquafin: {
    id: "aquafin",
    name: "Aquafin",
    color: 0x3399ee,
    stats: { hp: 135, atk: 60, def: 60, spd: 55 },
    moves: ["splash", "bubble", "soak", "bite"]
  },
  florabud: {
    id: "florabud",
    name: "Florabud",
    color: 0x55cc66,
    stats: { hp: 150, atk: 55, def: 70, spd: 45 },
    moves: ["vineWhip", "leech", "harden", "spore"]
  }
};

export const CREATURE_LIST = Object.values(CREATURES);
