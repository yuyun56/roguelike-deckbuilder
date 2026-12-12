// cards.js — the card pool, the starter deck and the relics of Emberfall Deck.
// A card is plain data; combat.js reads these fields to resolve a play.
//   dmg      damage to the chosen enemy (times `hits`)
//   block    block gained this turn
//   draw     cards drawn        energy  energy gained
//   weak     Weak applied to the enemy (it deals 25% less damage)
//   vuln     Vulnerable applied (it takes 50% more damage)
//   strength permanent Strength for the rest of the fight
//   heal     HP restored        exhaust removed from the fight after playing
//   aoe      damage hits every enemy instead of the chosen one

export const CARDS = {
  strike:    { name: 'Ember Strike', cost: 1, type: 'attack', art: '🔥', dmg: 6,
               text: 'Deal 6 damage.' },
  guard:     { name: 'Cinder Guard', cost: 1, type: 'skill', art: '🛡️', block: 5,
               text: 'Gain 5 Block.' },
  jab:       { name: 'Spark Jab', cost: 0, type: 'attack', art: '✨', dmg: 3,
               text: 'Deal 3 damage.' },
  heavy:     { name: 'Anvil Fall', cost: 2, type: 'attack', art: '⚒️', dmg: 14,
               text: 'Deal 14 damage.' },
  flurry:    { name: 'Twin Fangs', cost: 1, type: 'attack', art: '🗡️', dmg: 4, hits: 2,
               text: 'Deal 4 damage twice.' },
  wall:      { name: 'Stonewall', cost: 2, type: 'skill', art: '🧱', block: 12,
               text: 'Gain 12 Block.' },
  insight:   { name: 'Kindle Mind', cost: 1, type: 'skill', art: '📖', draw: 2,
               text: 'Draw 2 cards.' },
  surge:     { name: 'Second Wind', cost: 0, type: 'skill', art: '🌬️', energy: 1, exhaust: true,
               text: 'Gain 1 Energy. Exhaust.' },
  hex:       { name: 'Ash Hex', cost: 1, type: 'skill', art: '🌑', weak: 2,
               text: 'Apply 2 Weak.' },
  crack:     { name: 'Crack Armour', cost: 1, type: 'attack', art: '💥', dmg: 5, vuln: 2,
               text: 'Deal 5 damage. Apply 2 Vulnerable.' },
  rage:      { name: 'Forge Rage', cost: 1, type: 'power', art: '💪', strength: 2, exhaust: true,
               text: 'Gain 2 Strength. Exhaust.' },
  sweep:     { name: 'Ember Sweep', cost: 2, type: 'attack', art: '🌋', dmg: 8, aoe: true,
               text: 'Deal 8 damage to ALL enemies.' },
  mend:      { name: 'Warmth', cost: 1, type: 'skill', art: '🕯️', heal: 6, exhaust: true,
               text: 'Heal 6 HP. Exhaust.' },
  riposte:   { name: 'Riposte', cost: 1, type: 'attack', art: '⚔️', dmg: 5, block: 5,
               text: 'Deal 5 damage. Gain 5 Block.' },
  execution: { name: 'Executioner', cost: 3, type: 'attack', art: '🪓', dmg: 24,
               text: 'Deal 24 damage.' },
  dance:     { name: 'Blade Dance', cost: 2, type: 'attack', art: '💃', dmg: 3, hits: 4,
               text: 'Deal 3 damage 4 times.' },
  aegis:     { name: 'Aegis Chant', cost: 1, type: 'skill', art: '🔔', block: 4, draw: 1,
               text: 'Gain 4 Block. Draw 1 card.' },
  bloodpact: { name: 'Blood Pact', cost: 0, type: 'skill', art: '🩸', draw: 2, selfDmg: 2,
               text: 'Lose 2 HP. Draw 2 cards.' },
};

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard',
  'jab', 'hex',
];

// Cards offered as battle rewards and sold in the shop (never the starters).
export const REWARD_POOL = [
  'heavy', 'flurry', 'wall', 'insight', 'surge', 'crack', 'rage', 'sweep',
  'mend', 'riposte', 'execution', 'dance', 'aegis', 'bloodpact',
];

export const RELICS = {
  emberheart: { name: 'Ember Heart', art: '❤️‍🔥', text: 'Heal 4 HP after every battle.' },
  whetstone:  { name: 'Whetstone', art: '🪨', text: 'Start each battle with 1 Strength.' },
  lantern:    { name: 'Gloam Lantern', art: '🏮', text: 'Draw 6 cards on your first turn.' },
  coinpurse:  { name: 'Coin Purse', art: '👛', text: 'Gain 25% more gold.' },
  ironbark:   { name: 'Ironbark Charm', art: '🌳', text: 'Start each battle with 6 Block.' },
  kettle:     { name: 'War Kettle', art: '🫖', text: 'Gain 1 extra Energy on your first turn.' },
};
export const RELIC_POOL = Object.keys(RELICS);
