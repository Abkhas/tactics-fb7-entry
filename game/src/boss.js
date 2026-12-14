// The 10 bosses of the campaign, one per boss map. Every boss telegraphs its next order in the
// footer a round ahead: the panel names the order, the tile it will land on and the damage band,
// so a careful crew can read the water before it breaks.

export const BOSSES = [
  {
    id: 'brineherald', name: 'The Brine Herald', title: 'Keeper of the Salt Gate', faction: 'court', shape: 'boss',
    hp: 78, move: 3, speed: 10, hit: 78, damage: [9, 12], abilities: ['skewer', 'brace', 'lure'],
    telegraph: 'skewer', phase: ['READING THE TIDE', 'SALT GATE OPEN'], enrageAt: 0.5, enrageHit: 8, enrageDamage: 2,
  },
  {
    id: 'drownedprior', name: 'The Drowned Prior', title: 'Voice of the Shallows', faction: 'court', shape: 'boss',
    hp: 92, move: 3, speed: 9, hit: 78, damage: [9, 12], heal: [8, 10], abilities: ['springtide', 'mend', 'hex'],
    telegraph: 'hex', phase: ['SERMON', 'DROWNED CHOIR'], enrageAt: 0.5, enrageHit: 8, enrageDamage: 2,
  },
  {
    id: 'reefbaron', name: 'The Reef Baron', title: 'Holder of the Flats', faction: 'court', shape: 'boss',
    hp: 96, move: 3, speed: 9, hit: 80, damage: [10, 13], abilities: ['charge', 'breach', 'brace'],
    telegraph: 'breach', phase: ['WEIGHING ANCHORS', 'REEF BREAKING'], enrageAt: 0.5, enrageHit: 8, enrageDamage: 3,
  },
  {
    id: 'sumpqueen', name: 'The Sump Queen', title: 'Mother of the Mud', faction: 'court', shape: 'boss',
    hp: 108, move: 4, speed: 10, hit: 78, damage: [9, 12], heal: [7, 9], abilities: ['root', 'silt', 'springtide'],
    telegraph: 'root', phase: ['SILT SLEEPING', 'QUEEN AWAKENED'], enrageAt: 0.5, enrageHit: 9, enrageDamage: 2,
  },
  {
    id: 'kelpcolossus', name: 'The Kelp Colossus', title: 'The Green Wall', faction: 'court', shape: 'boss',
    hp: 120, move: 3, speed: 8, hit: 78, damage: [11, 14], abilities: ['flourish', 'drag', 'brace'],
    telegraph: 'flourish', phase: ['ROOTED', 'BRAMBLE STORM'], enrageAt: 0.45, enrageHit: 9, enrageDamage: 3,
  },
  {
    id: 'wakewidow', name: 'The Wake Widow', title: 'She Who Follows', faction: 'deep', shape: 'boss',
    hp: 112, move: 4, speed: 13, hit: 82, damage: [9, 12], abilities: ['ambush', 'flankstep', 'drown'],
    telegraph: 'drown', phase: ['STALKING', 'WIDOW WAKE'], enrageAt: 0.5, enrageHit: 10, enrageDamage: 3,
  },
  {
    id: 'barnacletyrant', name: 'The Barnacle Tyrant', title: 'Lord of Shells', faction: 'deep', shape: 'boss',
    hp: 126, move: 3, speed: 8, hit: 80, damage: [12, 15], abilities: ['shatter', 'taunt', 'brace'],
    telegraph: 'shatter', phase: ['SHELLED', 'TYRANT CRACKED'], enrageAt: 0.5, enrageHit: 9, enrageDamage: 3,
  },
  {
    id: 'mistsovereign', name: 'The Mist Sovereign', title: 'Eyes in the Fog', faction: 'deep', shape: 'boss',
    hp: 118, move: 3, speed: 11, hit: 82, damage: [10, 13], abilities: ['fog', 'hex', 'crossfire'],
    telegraph: 'crossfire', phase: ['VEILED', 'FOG SOVEREIGN'], enrageAt: 0.5, enrageHit: 10, enrageDamage: 3,
  },
  {
    id: 'undertowprince', name: 'The Undertow Prince', title: 'Heir of the Pull', faction: 'deep', shape: 'boss',
    hp: 132, move: 4, speed: 12, hit: 84, damage: [11, 14], abilities: ['gather', 'drown', 'flankstep'],
    telegraph: 'gather', phase: ['PULLING', 'PRINCE RISEN'], enrageAt: 0.5, enrageHit: 10, enrageDamage: 4,
  },
  {
    id: 'tidelord', name: 'The Tidelord', title: 'Keeper of the Ledger', faction: 'deep', shape: 'boss',
    hp: 168, move: 4, speed: 11, hit: 86, damage: [12, 16], abilities: ['surge', 'detonate', 'tidewell'],
    telegraph: 'surge', phase: ['THE LEDGER OPEN', 'THE LAST TIDE'], enrageAt: 0.4, enrageHit: 12, enrageDamage: 4,
  },
];

export const BOSS = Object.fromEntries(BOSSES.map((entry) => [entry.id, entry]));

/** How the boss footer labels its current phase. */
export function bossPhase(boss) {
  if (boss.hp <= 0) return 'FELLED';
  const spec = BOSS[boss.type] ?? BOSSES[0];
  return boss.hp / boss.maxHp <= spec.enrageAt ? spec.phase[1] : spec.phase[0];
}
