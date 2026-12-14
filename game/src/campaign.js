// The campaign run: 24 maps in order, the crew's wounds carried between them, salvage spent at
// camp on relics and healing, and a ledger that records every stamp and rank rung it earns.
// The run ends with the Tidelord on the 24th map.

import { MAPS } from './maps.js';
import { CAMP_EVENTS, RANKS, RELICS, STAMPS, rankFor } from './ledger.js';
import { STARTING_CREW } from './classes.js';

export function createCampaign(random) {
  return {
    random,
    mapIndex: 0,
    crew: STARTING_CREW.map((classId) => ({ classId, hp: null })),
    relics: [],
    salvage: 0,
    morale: 3,
    cleared: [],
    bossesFelled: [],
    ledger: [],
    stats: {
      kills: 0,
      bestCombo: 0,
      lethalHits: 0,
      salvageEarned: 0,
      lowMoraleWin: false,
      noLossWin: false,
      springClears: 0,
      mapWins: 0,
      mapLosses: 0,
    },
    campEvent: null,
    finished: false,
    lost: false,
  };
}

export function currentMap(campaign) {
  return MAPS[Math.min(campaign.mapIndex, MAPS.length - 1)];
}

/** The crew entries a battle needs, with relic bonuses folded in. */
export function battleCrew(campaign) {
  const bonuses = relicBonus(campaign);
  return campaign.crew.map((member) => ({ classId: member.classId, hp: member.hp, loadout: undefined, bonuses }));
}

export function relicBonus(campaign) {
  const total = {};
  for (const id of campaign.relics) {
    const relic = RELICS.find((entry) => entry.id === id);
    if (!relic) continue;
    total[relic.effect] = (total[relic.effect] ?? 0) + relic.amount;
  }
  return total;
}

/** Fold a battle's ending into the campaign and the ledger. */
export function recordBattle(campaign, state) {
  campaign.stats.kills += state.stats.kills;
  campaign.stats.bestCombo = Math.max(campaign.stats.bestCombo, state.bestCombo);
  campaign.stats.lethalHits += state.stats.lethalHits;
  if (state.status === 'won') {
    campaign.stats.mapWins += 1;
    const map = state.map;
    campaign.cleared.push(map.id);
    if (map.boss) campaign.bossesFelled.push(map.boss.id);
    const salvage = state.loot.reduce((sum, value) => sum + value, 0) + 2 + (campaign.salvageBonus ?? 0);
    campaign.salvage += salvage;
    campaign.stats.salvageEarned += salvage;
    if (state.morale.ally <= 1) campaign.stats.lowMoraleWin = true;
    if (state.units.every((unit) => unit.side !== 'ally' || unit.hp > 0)) campaign.stats.noLossWin = true;
    if (state.tide.card?.effect === 'spring') campaign.stats.springClears += 1;
    campaign.mapIndex += 1;
    if (campaign.mapIndex >= MAPS.length) campaign.finished = true;
    campaign.campEvent = CAMP_EVENTS[(campaign.mapIndex * 5 + (campaign.cleared.length % 3)) % CAMP_EVENTS.length];
    applyCampEvent(campaign, campaign.campEvent);
  } else {
    campaign.stats.mapLosses += 1;
    campaign.lost = true;
  }
  refreshLedger(campaign);
}

/** Fold the fitted relics into a fresh battle: HP, HIT, move, damage, heals, CP, morale. */
export function applyRelicsToBattle(campaign, state) {
  const bonus = relicBonus(campaign);
  for (const unit of state.units) {
    if (unit.side !== 'ally') continue;
    if (bonus.hp) {
      unit.maxHp += bonus.hp;
      unit.hp += bonus.hp;
    }
    if (bonus.hit) unit.hit += bonus.hit;
    if (bonus.move) unit.move += bonus.move;
    if (bonus.damage) unit.damage = unit.damage.map((value) => value + bonus.damage);
    if (bonus.heal) unit.heal = unit.heal ? unit.heal.map((value) => value + bonus.heal) : [bonus.heal, bonus.heal];
    if (bonus.speed) unit.speed += bonus.speed;
    if (bonus.combo) unit.comboBonus = bonus.combo;
  }
  if (bonus.cp) {
    state.cpMax += bonus.cp;
    state.cp += bonus.cp;
  }
  if (bonus.morale) {
    state.moraleMax += bonus.morale;
    state.morale.ally = Math.min(state.moraleMax, state.morale.ally + bonus.morale);
  }
  if (bonus.salvage) campaign.salvageBonus = (campaign.salvageBonus ?? 0) + bonus.salvage;
  return bonus;
}

export function applyCampEvent(campaign, event) {
  if (!event) return;
  switch (event.effect) {
    case 'heal':
      for (const member of campaign.crew) member.hp = null;
      break;
    case 'morale':
      campaign.morale = Math.min(5, campaign.morale + event.amount);
      break;
    case 'salvage':
      campaign.salvage += event.amount;
      campaign.stats.salvageEarned += event.amount;
      break;
    case 'both':
      campaign.morale = Math.min(5, campaign.morale + event.amount);
      campaign.salvage += event.amount;
      break;
    case 'mutiny':
      campaign.morale = Math.max(0, campaign.morale - 1);
      break;
    default:
      break;
  }
}

/** Buy a relic at camp when there is salvage for it and the run has not closed. */
export function buyRelic(campaign, relicId) {
  const relic = RELICS.find((entry) => entry.id === relicId);
  if (!relic || campaign.relics.includes(relicId) || campaign.salvage < relic.cost) return false;
  campaign.salvage -= relic.cost;
  campaign.relics.push(relicId);
  refreshLedger(campaign);
  return true;
}

/** Rest at camp: spend 2 salvage to bring the crew back to full. */
export function restCrew(campaign) {
  if (campaign.salvage < 2) return false;
  campaign.salvage -= 2;
  for (const member of campaign.crew) member.hp = null;
  return true;
}

/** Re-test every stamp: new ones are appended to the ledger in order. */
export function refreshLedger(campaign) {
  for (const stamp of STAMPS) {
    if (campaign.ledger.includes(stamp.id)) continue;
    if (stamp.test(campaign)) campaign.ledger.push(stamp.id);
  }
}

export function campaignScore(campaign) {
  return (
    campaign.cleared.length * 120 +
    campaign.bossesFelled.length * 60 +
    campaign.ledger.length * 25 +
    campaign.stats.kills * 3 +
    campaign.stats.bestCombo * 10
  );
}

export function campaignRank(campaign) {
  return rankFor(campaignScore(campaign));
}

export function stampById(id) {
  return STAMPS.find((stamp) => stamp.id === id);
}

export const LEDGER_TOTALS = {
  classes: 14,
  skills: 56,
  tideCards: 36,
  relics: RELICS.length,
  foes: 28,
  bosses: 10,
  maps: MAPS.length,
  campEvents: CAMP_EVENTS.length,
  stamps: STAMPS.length,
  ranks: RANKS.length,
};
