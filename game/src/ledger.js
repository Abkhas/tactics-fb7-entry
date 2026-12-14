// The campaign ledger's furniture: 28 relics the camp can fit, 18 camp events, 24 ledger stamps
// and the 20 rank rungs. Together with classes (14), skills (56), tide cards (36), foes (28),
// bosses (10) and maps (24) they are the ten figures on the ledger seal:
//   14/56/36/28/28/10/24/18/24/20

export const RELICS = [
  { id: 'brass-lantern', name: 'Brass Lantern', cost: 2, effect: 'hit', amount: 4, text: '+4 HIT on every order.' },
  { id: 'salted-rope', name: 'Salted Rope', cost: 2, effect: 'move', amount: 1, text: '+1 move for the carrier.' },
  { id: 'deep-plate', name: 'Deep Plate', cost: 3, effect: 'hp', amount: 8, text: '+8 max HP for the carrier.' },
  { id: 'tide-glass', name: 'Tide Glass', cost: 2, effect: 'cp', amount: 1, text: '+1 CP each round.' },
  { id: 'shell-charm', name: 'Shell Charm', cost: 3, effect: 'morale', amount: 2, text: '+2 crew morale at the start.' },
  { id: 'hook-coin', name: 'Hook Coin', cost: 1, effect: 'salvage', amount: 1, text: '+1 salvage per clear.' },
  { id: 'wake-ribbon', name: 'Wake Ribbon', cost: 2, effect: 'combo', amount: 1, text: 'Combos last one hit longer.' },
  { id: 'brine-tooth', name: 'Brine Tooth', cost: 2, effect: 'damage', amount: 2, text: '+2 damage on every hit.' },
  { id: 'kelp-cord', name: 'Kelp Cord', cost: 1, effect: 'heal', amount: 3, text: 'Heals give +3.' },
  { id: 'gull-feather', name: 'Gull Feather', cost: 1, effect: 'speed', amount: 2, text: '+2 speed in the order.' },
  { id: 'sump-lens', name: 'Sump Lens', cost: 2, effect: 'hit', amount: 6, text: '+6 HIT, but -1 move.' },
  { id: 'reef-bell', name: 'Reef Bell', cost: 3, effect: 'morale', amount: 3, text: '+3 crew morale at the start.' },
  { id: 'drowned-map', name: 'Drowned Map', cost: 2, effect: 'salvage', amount: 2, text: '+2 salvage per clear.' },
  { id: 'pearl-nail', name: 'Pearl Nail', cost: 2, effect: 'damage', amount: 1, text: '+1 damage, +2 HIT.' },
  { id: 'anchor-irons', name: 'Anchor Irons', cost: 3, effect: 'hp', amount: 12, text: '+12 max HP for the carrier.' },
  { id: 'ebb-charm', name: 'Ebb Charm', cost: 2, effect: 'cp', amount: 2, text: '+2 CP each round, -1 morale.' },
  { id: 'salt-crown', name: 'Salt Crown', cost: 4, effect: 'hit', amount: 8, text: '+8 HIT on every order.' },
  { id: 'undertow-knot', name: 'Undertow Knot', cost: 2, effect: 'combo', amount: 2, text: 'Combos last two hits longer.' },
  { id: 'moon-shell', name: 'Moon Shell', cost: 3, effect: 'heal', amount: 5, text: 'Heals give +5.' },
  { id: 'harbor-seal', name: 'Harbor Seal', cost: 3, effect: 'morale', amount: 2, text: '+2 morale and +1 CP.' },
  { id: 'wrack-iron', name: 'Wrack Iron', cost: 2, effect: 'damage', amount: 2, text: '+2 damage on every hit.' },
  { id: 'glimmer-net', name: 'Glimmer Net', cost: 1, effect: 'hit', amount: 3, text: '+3 HIT on every order.' },
  { id: 'leviathan-scale', name: 'Leviathan Scale', cost: 4, effect: 'hp', amount: 16, text: '+16 max HP for the carrier.' },
  { id: 'first-ledger', name: 'First Ledger', cost: 4, effect: 'cp', amount: 2, text: '+2 CP and +1 salvage per clear.' },
  { id: 'widow-thread', name: 'Widow Thread', cost: 2, effect: 'speed', amount: 3, text: '+3 speed in the order.' },
  { id: 'abyss-ink', name: 'Abyss Ink', cost: 3, effect: 'damage', amount: 3, text: '+3 damage on every hit.' },
  { id: 'tide-oath', name: 'Tide Oath', cost: 3, effect: 'morale', amount: 2, text: '+2 morale and +2 HIT.' },
  { id: 'last-page', name: 'Last Page', cost: 5, effect: 'hit', amount: 10, text: '+10 HIT and +1 CP.' },
];

export const CAMP_EVENTS = [
  { id: 'driftwood', name: 'Driftwood Fire', text: 'A dry fire on the shingle. The crew rests: +6 HP each.', effect: 'heal', amount: 6 },
  { id: 'old-salt', name: 'Old Salt', text: 'A beachcomber trades stories for a coin: +1 morale.', effect: 'morale', amount: 1 },
  { id: 'gull-raid', name: 'Gull Raid', text: 'Gulls scatter the rations. The crew salvages what floats: +1 salvage.', effect: 'salvage', amount: 1 },
  { id: 'wreck-cache', name: 'Wreck Cache', text: 'A locked sea-chest opens: +2 salvage.', effect: 'salvage', amount: 2 },
  { id: 'night-tide', name: 'Night Tide', text: 'The water rises in the dark. The crew keeps watch: +1 CP next battle.', effect: 'cp', amount: 1 },
  { id: 'ghost-lantern', name: 'Ghost Lantern', text: 'A lantern bobs offshore. Those who follow it gain +3 HIT next battle.', effect: 'hit', amount: 3 },
  { id: 'barnacle-cut', name: 'Barnacle Cut', text: 'A careless step. One sailor loses 4 HP, but learns: +1 damage next battle.', effect: 'damage', amount: 1 },
  { id: 'children', name: 'The Children of the Flats', text: 'They trade shells for songs: +1 morale, +1 salvage.', effect: 'both', amount: 1 },
  { id: 'drowned-bell', name: 'The Drowned Bell', text: 'A bell rings under the water. The crew hears its note: +2 morale.', effect: 'morale', amount: 2 },
  { id: 'salt-rain', name: 'Salt Rain', text: 'The rain stings. The crew patches up: +4 HP each.', effect: 'heal', amount: 4 },
  { id: 'debt', name: 'An Old Debt', text: 'A creditor forgives a ledger line: +2 salvage.', effect: 'salvage', amount: 2 },
  { id: 'moon-chart', name: 'Moon Chart', text: 'A chart in a bottle shows the tide tables: +1 CP next battle.', effect: 'cp', amount: 1 },
  { id: 'eel-stew', name: 'Eel Stew', text: 'Something hot and salty. +8 HP each.', effect: 'heal', amount: 8 },
  { id: 'keeper', name: 'The Lighthouse Keeper', text: 'She marks the safe channel: +4 HIT next battle.', effect: 'hit', amount: 4 },
  { id: 'sacrifice', name: 'A Quiet Sacrifice', text: 'Someone leaves a token at the tide line: +2 morale.', effect: 'morale', amount: 2 },
  { id: 'black-sand', name: 'Black Sand', text: 'Iron in the sand: the smith sharpens every blade. +2 damage next battle.', effect: 'damage', amount: 2 },
  { id: 'mutiny', name: 'Almost a Mutiny', text: 'Hard words by the fire. The crew settles it: -1 morale, +2 CP.', effect: 'mutiny', amount: 0 },
  { id: 'low-water', name: 'Low Water', text: 'The flats open. The crew walks far and finds a cache: +3 salvage.', effect: 'salvage', amount: 3 },
];

/** The 24 ledger stamps: each is a milestone the ledger records, tested against a campaign. */
export const STAMPS = [
  { id: 'first-blood', name: 'First Foe', text: 'Fell your first foe.', test: (c) => c.stats.kills >= 1 },
  { id: 'first-clear', name: 'First Water', text: 'Clear your first map.', test: (c) => c.cleared.length >= 1 },
  { id: 'first-boss', name: 'First Crown', text: 'Fell your first boss.', test: (c) => c.bossesFelled.length >= 1 },
  { id: 'combo-3', name: 'Chain of Three', text: 'Land a combo of 3.', test: (c) => c.stats.bestCombo >= 3 },
  { id: 'combo-5', name: 'Chain of Five', text: 'Land a combo of 5.', test: (c) => c.stats.bestCombo >= 5 },
  { id: 'combo-8', name: 'Chain of Eight', text: 'Land a combo of 8.', test: (c) => c.stats.bestCombo >= 8 },
  { id: 'clear-5', name: 'Five Flats', text: 'Clear five maps.', test: (c) => c.cleared.length >= 5 },
  { id: 'clear-10', name: 'Ten Flats', text: 'Clear ten maps.', test: (c) => c.cleared.length >= 10 },
  { id: 'clear-15', name: 'Fifteen Flats', text: 'Clear fifteen maps.', test: (c) => c.cleared.length >= 15 },
  { id: 'clear-20', name: 'Twenty Flats', text: 'Clear twenty maps.', test: (c) => c.cleared.length >= 20 },
  { id: 'boss-3', name: 'Three Crowns', text: 'Fell three bosses.', test: (c) => c.bossesFelled.length >= 3 },
  { id: 'boss-5', name: 'Five Crowns', text: 'Fell five bosses.', test: (c) => c.bossesFelled.length >= 5 },
  { id: 'boss-10', name: 'Every Crown', text: 'Fell all ten bosses.', test: (c) => c.bossesFelled.length >= 10 },
  { id: 'relic-3', name: 'Three Relics', text: 'Fit three relics.', test: (c) => c.relics.length >= 3 },
  { id: 'relic-8', name: 'Eight Relics', text: 'Fit eight relics.', test: (c) => c.relics.length >= 8 },
  { id: 'kill-25', name: 'Twenty-Five Foes', text: 'Fell 25 foes.', test: (c) => c.stats.kills >= 25 },
  { id: 'kill-75', name: 'Seventy-Five Foes', text: 'Fell 75 foes.', test: (c) => c.stats.kills >= 75 },
  { id: 'morale-low', name: 'Held at the Edge', text: 'Win a map with 1 morale left.', test: (c) => c.stats.lowMoraleWin },
  { id: 'flawless', name: 'No Loss', text: 'Clear a map without losing a crewmate.', test: (c) => c.stats.noLossWin },
  { id: 'lethal', name: 'Lethal Line', text: 'Land an 85% or better shot.', test: (c) => c.stats.lethalHits >= 1 },
  { id: 'lethal-10', name: 'Ten Lethal Lines', text: 'Land ten 85% or better shots.', test: (c) => c.stats.lethalHits >= 10 },
  { id: 'tide-reader', name: 'Tide Reader', text: 'Clear a map after a Spring Tide.', test: (c) => c.stats.springClears >= 1 },
  { id: 'salvager', name: 'Salvager', text: 'Bank 20 salvage over the run.', test: (c) => c.stats.salvageEarned >= 20 },
  { id: 'ledger-end', name: 'The Ledger Closes', text: 'Fell the Tidelord.', test: (c) => c.bossesFelled.includes('tidelord') },
];

/** The 20 rank rungs, by campaign score (low to high). */
export const RANKS = [
  { name: 'Sand', at: 0 },
  { name: 'Wet Sand', at: 120 },
  { name: 'Shingle', at: 260 },
  { name: 'Salt Rim', at: 420 },
  { name: 'Tide Line', at: 600 },
  { name: 'Kelp Wick', at: 800 },
  { name: 'Drift Hand', at: 1020 },
  { name: 'Reef Walker', at: 1260 },
  { name: 'Shoal Hand', at: 1520 },
  { name: 'Wake Reader', at: 1800 },
  { name: 'Deep Marker', at: 2100 },
  { name: 'Trench Hand', at: 2420 },
  { name: 'Marrow Pilot', at: 2760 },
  { name: 'Cold Lantern', at: 3120 },
  { name: 'Sump Keeper', at: 3500 },
  { name: 'Shell Warden', at: 3900 },
  { name: 'Ledger Keeper', at: 4320 },
  { name: 'Tide Sovereign', at: 4760 },
  { name: 'The Last Page', at: 5220 },
  { name: 'Tidelord', at: 5700 },
];

export function rankFor(score) {
  let rank = RANKS[0];
  for (const rung of RANKS) if (score >= rung.at) rank = rung;
  return rank;
}

export function nextRank(score) {
  return RANKS.find((rung) => rung.at > score) ?? null;
}
