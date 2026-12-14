// The 56 skills of TIDELEDGER: four per class, fourteen classes. Every order is priced in
// command points (cost), and each one is a line in the orders panel: name, price, and what it
// does. This file is data only; battle.js and combat.js hold the rules for each kind/shape.
//
// kinds:  attack  heal  guard  support  tide  morale
// shapes: single  line  blast  sweep  self  ally  tile  aura

export const ABILITY = {
  // ---- 1. Tidewarden (hold) ----
  hold: { name: 'Hold', cost: 1, kind: 'guard', reach: 0, shape: 'self', summary: 'Halve damage until next turn.' },
  reefbreak: { name: 'Reefbreak', cost: 2, kind: 'attack', reach: 2, shape: 'line', power: 2, summary: 'Hit a line of foes, 2 away.' },
  undertow: { name: 'Undertow', cost: 1, kind: 'attack', reach: 2, shape: 'single', power: 0, pull: true, summary: 'Hit and drag a foe 1 closer.' },
  ebbcall: { name: 'Ebbcall', cost: 2, kind: 'tide', reach: 3, shape: 'tile', lift: -1, summary: 'Drain a pool: tide down 1 tile.' },

  // ---- 2. Brinelancer ----
  skewer: { name: 'Skewer', cost: 1, kind: 'attack', reach: 2, shape: 'line', power: 1, summary: 'Pierce a line, 2 away.' },
  saltpierce: { name: 'Saltpierce', cost: 2, kind: 'attack', reach: 2, shape: 'single', power: 4, summary: 'Heavy salt wound, +4 DMG.' },
  riposte: { name: 'Riposte', cost: 1, kind: 'guard', reach: 0, shape: 'self', summary: 'Guard and sharpen: +10 HIT.' },
  tidelunge: { name: 'Tidelunge', cost: 3, kind: 'attack', reach: 3, shape: 'line', power: 3, summary: 'Long line strike, 3 away.' },

  // ---- 3. Reefscout ----
  dart: { name: 'Dart', cost: 1, kind: 'attack', reach: 3, shape: 'single', power: 0, summary: 'Quick shot, 3 away.' },
  mark: { name: 'Mark', cost: 1, kind: 'support', reach: 4, shape: 'enemy', effect: 'mark', summary: 'Mark: allies get +15 HIT.' },
  skirmish: { name: 'Skirmish', cost: 2, kind: 'attack', reach: 2, shape: 'single', power: 2, summary: 'Strike, then step back 1.' },
  slipstream: { name: 'Slipstream', cost: 2, kind: 'support', reach: 0, shape: 'self', effect: 'extra', summary: 'Gain one extra action.' },

  // ---- 4. Saltmender ----
  mend: { name: 'Mend', cost: 1, kind: 'heal', reach: 2, shape: 'ally', heal: 10, summary: 'Heal a nearby crewmate.' },
  springtide: { name: 'Springtide', cost: 2, kind: 'heal', reach: 0, shape: 'aura', heal: 7, summary: 'Heal every crewmate near you.' },
  cleanse: { name: 'Cleanse', cost: 1, kind: 'support', reach: 2, shape: 'ally', effect: 'cleanse', summary: 'Clear pinned and marks.' },
  tidewell: { name: 'Tidewell', cost: 3, kind: 'heal', reach: 2, shape: 'ally', heal: 16, morale: 1, summary: 'Big heal, +1 morale.' },

  // ---- 5. DeltaGunner ----
  snapfire: { name: 'Snapfire', cost: 1, kind: 'attack', reach: 4, shape: 'single', power: 0, summary: 'One shot, 4 away.' },
  crossfire: { name: 'Crossfire', cost: 2, kind: 'attack', reach: 4, shape: 'line', power: 1, summary: 'Line of fire, 4 away.' },
  harpoon: { name: 'Harpoon', cost: 2, kind: 'attack', reach: 3, shape: 'single', power: 1, pull: true, summary: 'Hit and reel a foe in.' },
  fusillade: { name: 'Fusillade', cost: 3, kind: 'attack', reach: 5, shape: 'blast', power: 2, summary: 'Blast a tile and its edges.' },

  // ---- 6. SumpSapper ----
  charge: { name: 'Charge', cost: 1, kind: 'attack', reach: 1, shape: 'single', power: 2, push: true, summary: 'Hit and shove a foe back.' },
  breach: { name: 'Breach', cost: 2, kind: 'attack', reach: 2, shape: 'blast', power: 1, summary: 'Blast a 3x3 at range 2.' },
  silt: { name: 'Silt', cost: 1, kind: 'tide', reach: 2, shape: 'tile', cover: true, summary: 'Silt up: a tile gains cover.' },
  detonate: { name: 'Detonate', cost: 3, kind: 'attack', reach: 3, shape: 'blast', power: 4, summary: 'Big blast, 3 away.' },

  // ---- 7. Undertow ----
  cut: { name: 'Cut', cost: 1, kind: 'attack', reach: 1, shape: 'single', power: 1, summary: 'A quick close cut.' },
  ambush: { name: 'Ambush', cost: 2, kind: 'attack', reach: 1, shape: 'single', power: 2, flank: 10, summary: 'Extra hit when flanking.' },
  flankstep: { name: 'Flankstep', cost: 2, kind: 'support', reach: 2, shape: 'enemy', effect: 'flank', summary: 'Slip behind a foe: flank it.' },
  drown: { name: 'Drown', cost: 3, kind: 'attack', reach: 1, shape: 'single', power: 3, execute: true, summary: 'Finish a foe under 35% HP.' },

  // ---- 8. KelpBinder ----
  snare: { name: 'Snare', cost: 1, kind: 'attack', reach: 2, shape: 'single', power: 0, pin: true, summary: 'Hit and pin a foe.' },
  root: { name: 'Root', cost: 2, kind: 'attack', reach: 2, shape: 'blast', power: 0, pin: true, summary: 'Pin every foe in a 3x3.' },
  drag: { name: 'Drag', cost: 2, kind: 'attack', reach: 3, shape: 'single', power: 1, pull: true, summary: 'Hit and drag a foe in.' },
  choke: { name: 'Choke', cost: 3, kind: 'attack', reach: 2, shape: 'single', power: 3, pin: true, summary: 'Heavy hit that pins.' },

  // ---- 9. ShellBulwark ----
  brace: { name: 'Brace', cost: 1, kind: 'guard', reach: 0, shape: 'self', summary: 'Halve damage until next turn.' },
  shell: { name: 'Shell', cost: 2, kind: 'guard', reach: 0, shape: 'self', heal: 8, summary: 'Guard and patch yourself.' },
  taunt: { name: 'Taunt', cost: 1, kind: 'support', reach: 2, shape: 'enemy', effect: 'taunt', summary: 'Foe hits only you next turn.' },
  anchor: { name: 'Anchor', cost: 3, kind: 'guard', reach: 0, shape: 'aura', summary: 'Guard every crewmate near.' },

  // ---- 10. MistSeer ----
  fog: { name: 'Fog', cost: 1, kind: 'support', reach: 3, shape: 'enemy', effect: 'blind', summary: 'Foe loses 20 HIT.' },
  foresight: { name: 'Foresight', cost: 1, kind: 'support', reach: 3, shape: 'ally', effect: 'focus', summary: 'Ally gains +20 HIT.' },
  hex: { name: 'Hex', cost: 2, kind: 'attack', reach: 3, shape: 'single', power: 1, pin: true, summary: 'Hex: damage and pin.' },
  reveal: { name: 'Reveal', cost: 2, kind: 'morale', reach: 0, shape: 'self', morale: 2, summary: 'Read the tide: +2 morale.' },

  // ---- 11. DriftHerder ----
  lure: { name: 'Lure', cost: 1, kind: 'attack', reach: 2, shape: 'single', power: 0, pull: true, summary: 'Hook a foe 1 closer.' },
  shoal: { name: 'Shoal', cost: 1, kind: 'tide', reach: 2, shape: 'tile', raise: true, summary: 'Raise a sandbar on a pool.' },
  scatter: { name: 'Scatter', cost: 2, kind: 'attack', reach: 0, shape: 'sweep', power: 0, push: true, summary: 'Shove every foe near you.' },
  gather: { name: 'Gather', cost: 3, kind: 'attack', reach: 2, shape: 'sweep', power: 1, pull: true, summary: 'Pull every foe near you in.' },

  // ---- 12. WakeDuelist ----
  parry: { name: 'Parry', cost: 1, kind: 'guard', reach: 0, shape: 'self', summary: 'Guard and counter-ready.' },
  lunge: { name: 'Lunge', cost: 1, kind: 'attack', reach: 2, shape: 'line', power: 1, summary: 'Pierce a line, 2 away.' },
  feint: { name: 'Feint', cost: 2, kind: 'attack', reach: 1, shape: 'single', power: 1, hitBonus: 15, summary: 'Feint: +15 HIT on the cut.' },
  flourish: { name: 'Flourish', cost: 3, kind: 'attack', reach: 0, shape: 'sweep', power: 3, summary: 'Cut every foe around you.' },

  // ---- 13. BarnacleSmith ----
  rivet: { name: 'Rivet', cost: 1, kind: 'attack', reach: 1, shape: 'single', power: 1, summary: 'A solid close hit.' },
  plate: { name: 'Plate', cost: 1, kind: 'support', reach: 2, shape: 'ally', effect: 'guard', summary: 'Fit an ally with guard.' },
  forge: { name: 'Forge', cost: 2, kind: 'support', reach: 2, shape: 'ally', effect: 'forge', summary: 'Ally gains +3 DMG.' },
  shatter: { name: 'Shatter', cost: 3, kind: 'attack', reach: 2, shape: 'blast', power: 3, summary: 'Shatter a 3x3 at range 2.' },

  // ---- 14. LeviathanRider ----
  trample: { name: 'Trample', cost: 2, kind: 'attack', reach: 2, shape: 'line', power: 2, push: true, summary: 'Charge a line and shove.' },
  roar: { name: 'Roar', cost: 2, kind: 'morale', reach: 0, shape: 'self', morale: 3, summary: 'Rally: +3 morale.' },
  gore: { name: 'Gore', cost: 1, kind: 'attack', reach: 1, shape: 'single', power: 3, summary: 'A horn at close range.' },
  surge: { name: 'Surge', cost: 3, kind: 'attack', reach: 0, shape: 'sweep', power: 2, summary: 'Crash every foe around you.' },
};

export const ABILITY_ORDER = Object.keys(ABILITY);
