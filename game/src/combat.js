// combat.js — the turn engine. Pure state transitions, no DOM: render.js
// draws the state, main.js feeds it clicks and keys, and the same functions
// run headless in the logic test. A fight is: draw 5, spend 3 energy on
// cards, end the turn, enemies act on the intents they telegraphed.

import { CARDS } from './cards.js';
import { spawnEnemy, rollIntent } from './enemies.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { // mulberry32: tiny, seedable, good enough for a deck shuffle
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// run: { hp, maxHp, deck:[cardId], relics:[relicId], gold }
export function startCombat(run, enemyIds, rand) {
  const has = (r) => run.relics.includes(r);
  const state = {
    turn: 0, energy: 0, maxEnergy: 3,
    player: {
      hp: run.hp, maxHp: run.maxHp, block: has('ironbark') ? 6 : 0,
      strength: has('whetstone') ? 1 : 0, weak: 0,
    },
    enemies: enemyIds.map((id) => spawnEnemy(id, rand)),
    drawPile: shuffle(run.deck, rand), hand: [], discardPile: [], exhaustPile: [],
    log: 'The fight begins. Read their intents, then play your hand.',
    events: [], over: null, // 'won' | 'lost'
  };
  beginTurn(state, rand, has('lantern') ? 6 : 5, has('kettle') ? 1 : 0);
  return state;
}

export function beginTurn(state, rand, drawCount = 5, bonusEnergy = 0) {
  state.turn += 1;
  state.energy = state.maxEnergy + bonusEnergy;
  state.player.block = state.turn === 1 ? state.player.block : 0;
  drawCards(state, rand, drawCount);
}

export function drawCards(state, rand, count) {
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) return;
      state.drawPile = shuffle(state.discardPile, rand); // reshuffle the discard
      state.discardPile = [];
      state.log = 'Discard pile shuffled back into the deck.';
    }
    if (state.hand.length < 10) state.hand.push(state.drawPile.pop());
  }
}

export function canPlay(state, handIndex) {
  const id = state.hand[handIndex];
  return !!id && !state.over && CARDS[id].cost <= state.energy;
}

// Damage after Strength, Weak (attacker) and Vulnerable (defender).
export function modifiedDamage(base, attacker, defender) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defender.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function dealDamage(state, target, amount, events) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const through = amount - blocked;
  target.hp -= through;
  events.push({ who: target, amount: through, blocked });
  return through;
}

// Play hand[handIndex] at enemies[targetIndex]. Returns false if illegal.
export function playCard(state, handIndex, targetIndex, rand) {
  if (!canPlay(state, handIndex)) return false;
  const id = state.hand[handIndex];
  const card = CARDS[id];
  const target = state.enemies[targetIndex] && state.enemies[targetIndex].hp > 0
    ? state.enemies[targetIndex] : state.enemies.find((e) => e.hp > 0);
  if (card.dmg && !card.aoe && !target) return false;
  state.energy -= card.cost;
  state.hand.splice(handIndex, 1);
  const events = [];
  if (card.selfDmg) state.player.hp -= card.selfDmg;
  if (card.dmg) {
    const targets = card.aoe ? state.enemies.filter((e) => e.hp > 0) : [target];
    for (const t of targets) {
      for (let h = 0; h < (card.hits || 1); h++) {
        dealDamage(state, t, modifiedDamage(card.dmg, state.player, t), events);
      }
      if (card.weak) t.weak += card.weak;
      if (card.vuln) t.vuln += card.vuln;
    }
  } else {
    if (card.weak && target) target.weak += card.weak;
    if (card.vuln && target) target.vuln += card.vuln;
  }
  if (card.block) state.player.block += card.block;
  if (card.strength) state.player.strength += card.strength;
  if (card.energy) state.energy += card.energy;
  if (card.heal) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + card.heal);
    events.push({ who: state.player, amount: -card.heal, blocked: 0 });
  }
  if (card.draw) drawCards(state, rand, card.draw);
  (card.exhaust ? state.exhaustPile : state.discardPile).push(id);
  state.events = events;
  state.log = `${card.name} played.` + (card.dmg && target && target.hp <= 0
    ? ` ${target.name} falls!` : '');
  checkOver(state);
  return true;
}

// Discard the hand, let every living enemy act on its telegraphed intent,
// tick status effects down, roll fresh intents, draw a new hand.
export function endTurn(state, rand) {
  if (state.over) return;
  state.discardPile.push(...state.hand);
  state.hand = [];
  const events = [];
  const notes = [];
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    const move = enemy.intent;
    if (move.kind === 'attack') {
      for (let h = 0; h < (move.hits || 1); h++) {
        dealDamage(state, state.player, modifiedDamage(move.dmg, enemy, state.player), events);
      }
      notes.push(`${enemy.name} attacks!`);
    } else if (move.kind === 'block') {
      enemy.block += move.amount;
      notes.push(`${enemy.name} braces behind ${move.amount} Block.`);
    } else if (move.kind === 'buff') {
      enemy.strength += move.strength;
      notes.push(`${enemy.name} powers up (+${move.strength} Strength).`);
    } else if (move.kind === 'debuff') {
      state.player.weak += move.weak;
      notes.push(`${enemy.name} curses you with Weak.`);
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    enemy.intent = rollIntent(enemy, rand);
    if (state.player.hp <= 0) break;
  }
  if (state.player.weak > 0) state.player.weak -= 1;
  state.events = events;
  state.log = notes.join(' ') || 'The enemies hesitate…';
  checkOver(state);
  if (!state.over) beginTurn(state, rand);
}

export function checkOver(state) {
  if (state.player.hp <= 0) { state.player.hp = 0; state.over = 'lost'; }
  else if (state.enemies.every((e) => e.hp <= 0)) state.over = 'won';
  return state.over;
}
