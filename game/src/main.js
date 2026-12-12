// main.js — Emberfall Deck: a complete roguelike deckbuilder run.
// Climb 8 floors of branching rooms (battle / elite / rest / shop), build a
// deck from card rewards, collect relics, and face the Emberfall Warden.
// Mouse: click cards and rooms. Keys: 1–9 play a card, Enter ends the turn,
// D views the deck, Esc closes it. ?seed=N makes a run reproducible, and
// ?shot=combat|map|reward|boss stages a scene for screenshots.

import { CARDS, STARTER_DECK, REWARD_POOL, RELICS, RELIC_POOL } from './cards.js';
import { encounterFor } from './enemies.js';
import { generateMap } from './map.js';
import { makeRng, shuffle, startCombat, playCard, endTurn } from './combat.js';
import { el, topBar, cardEl, combatScreen, mapScreen, choiceScreen } from './render.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const rand = makeRng(seed);
const app = document.getElementById('app');
const status = document.getElementById('status');

let run, map, currentId, fight, screen, ui;
let shopStock = [];

function newRun() {
  run = {
    hp: 70, maxHp: 70, gold: 60, floor: 0,
    deck: [...STARTER_DECK], relics: [], kills: 0, cardsTaken: 0,
  };
  map = generateMap(rand);
  currentId = map.rows[0][0].id;
  map.nodes[currentId].done = true;
  fight = null;
  screen = 'title';
  ui = { selected: null, busy: false, hitHero: false, hitFoe: -1, showDeck: false };
}

function openIds() {
  return map.nodes[currentId].next.filter((id) => !map.nodes[id].done);
}

function draw() {
  app.innerHTML = '';
  if (screen !== 'title') app.append(topBar(run, () => { ui.showDeck = !ui.showDeck; draw(); }));
  if (ui.showDeck) return drawDeck();
  if (screen === 'title') return drawTitle();
  if (screen === 'map') {
    app.append(mapScreen(run, map, currentId, openIds(), enterNode));
  } else if (screen === 'combat') {
    app.append(combatScreen(run, fight, ui, { onCard, onEnemy, onEndTurn }));
  } else if (screen === 'reward') return drawReward();
  else if (screen === 'rest') return drawRest();
  else if (screen === 'shop') return drawShop();
  else if (screen === 'end') return drawEnd();
  status.textContent = fight ? fight.log : screen;
}

function drawTitle() {
  const s = el('div', 'screen');
  s.append(el('h1', 'title', 'EMBER<b>FALL</b> DECK'));
  s.append(el('p', 'subtitle',
    'A roguelike deckbuilder. Climb the burning road room by room, draft cards ' +
    'into your deck, steal relics from elites — and read every enemy intent ' +
    'before it lands. The Warden waits at the top.'));
  const start = el('button', 'bigbtn', '▶  Begin the Run');
  start.onclick = () => { screen = 'map'; draw(); };
  s.append(start);
  const how = el('div', 'howto');
  how.innerHTML =
    '<div><b>🃏 Your hand</b>Draw 5 cards a turn, spend <b style="display:inline">3 Energy</b>. ' +
    'Click a card (or press <kbd>1</kbd>–<kbd>9</kbd>), then click its target.</div>' +
    '<div><b>⚔️ Enemy intents</b>The banner over each foe says exactly what it will do. ' +
    'Block the big hit, Weak the rest, finish the wounded.</div>' +
    '<div><b>🗺️ The road</b>Eight floors of battles, elites, rests and shops. ' +
    'Every choice is permanent; death ends the run.</div>';
  s.append(how);
  app.append(s);
}

function drawDeck() {
  const counts = {};
  for (const id of run.deck) counts[id] = (counts[id] || 0) + 1;
  const items = Object.keys(counts)
    .sort((a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name))
    .map((id) => {
      const wrap = el('div', 'shopitem');
      wrap.append(cardEl(id));
      wrap.append(el('div', 'price', `× ${counts[id]}`));
      return wrap;
    });
  const s = choiceScreen(`🂠 Your Deck — ${run.deck.length} cards`,
    'This is the deck you draw from every battle. Rewards and the shop grow it.',
    items, 'Close (Esc)', () => { ui.showDeck = false; draw(); });
  s.querySelector('.choices').className = 'deckgrid';
  app.append(s);
}

// ---------- rooms ----------
function enterNode(node) {
  currentId = node.id;
  node.done = true;
  run.floor = node.floor;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    fight = startCombat(run, encounterFor(node.kind, node.floor, rand), rand);
    ui.selected = null;
    screen = 'combat';
  } else if (node.kind === 'rest') screen = 'rest';
  else if (node.kind === 'shop') { stockShop(); screen = 'shop'; }
  draw();
}

function backToMap() {
  fight = null;
  screen = run.hp <= 0 ? 'end' : 'map';
  draw();
}

function drawRest() {
  const heal = Math.floor(run.maxHp * 0.3);
  const rest = el('button', 'bigbtn', `🔥 Rest — heal ${heal} HP`);
  rest.onclick = () => { run.hp = Math.min(run.maxHp, run.hp + heal); backToMap(); };
  const forge = el('button', 'bigbtn', '⚒️ Forge — remove a weak card');
  forge.onclick = () => {
    const weak = run.deck.findIndex((id) => id === 'jab' || id === 'guard' || id === 'strike');
    if (weak >= 0) run.deck.splice(weak, 1);
    backToMap();
  };
  const items = [rest, forge].map((b) => { const w = el('div', 'shopitem'); w.append(b); return w; });
  app.append(choiceScreen('🔥 A Quiet Campfire',
    `The embers are warm and nothing is trying to kill you. HP ${run.hp} / ${run.maxHp}. ` +
    'Rest, or forge: burn your weakest card out of the deck forever.',
    items, null, null));
}

function stockShop() {
  const cards = shuffle(REWARD_POOL, rand).slice(0, 3);
  const relic = RELIC_POOL.find((r) => !run.relics.includes(r));
  shopStock = cards.map((id) => ({ kind: 'card', id, price: 45 + CARDS[id].cost * 20, sold: false }));
  if (relic) shopStock.push({ kind: 'relic', id: relic, price: 120, sold: false });
}

function drawShop() {
  const items = shopStock.map((item) => {
    const wrap = el('div', 'shopitem' + (item.sold ? ' sold' : ''));
    if (item.kind === 'card') wrap.append(cardEl(item.id, { big: true }));
    else {
      const r = RELICS[item.id];
      const box = el('div', 'panel');
      box.append(el('div', '', `<span style="font-size:64px">${r.art}</span>`));
      box.append(el('h2', '', r.name));
      box.append(el('p', '', r.text));
      wrap.append(box);
    }
    const buy = el('button', 'ghostbtn', item.sold ? 'Sold' : `Buy · 🪙 ${item.price}`);
    buy.disabled = item.sold || run.gold < item.price;
    buy.onclick = () => {
      run.gold -= item.price;
      item.sold = true;
      if (item.kind === 'card') { run.deck.push(item.id); run.cardsTaken++; }
      else run.relics.push(item.id);
      draw();
    };
    wrap.append(el('div', 'price', `🪙 ${item.price} gold`), buy);
    return wrap;
  });
  app.append(choiceScreen('🪙 The Ash Pedlar',
    `“Cards for the climb, relics for the brave.” You carry 🪙 ${run.gold} gold.`,
    items, 'Leave the shop →', backToMap));
}

// ---------- combat input ----------
function onCard(i) {
  if (ui.busy || !fight || fight.over) return;
  const card = CARDS[fight.hand[i]];
  if (!card || card.cost > fight.energy) return;
  const needsTarget = card.dmg && !card.aoe && fight.enemies.filter((e) => e.hp > 0).length > 1;
  if (needsTarget && ui.selected !== i) { ui.selected = i; draw(); return; }
  const target = fight.enemies.findIndex((e) => e.hp > 0);
  resolvePlay(i, target);
}

function onEnemy(i) {
  if (ui.selected == null || ui.busy) return;
  resolvePlay(ui.selected, i);
}

function resolvePlay(handIndex, targetIndex) {
  ui.selected = null;
  if (playCard(fight, handIndex, targetIndex, rand)) {
    ui.hitFoe = targetIndex;
    run.hp = fight.player.hp;
    draw();
    setTimeout(() => { ui.hitFoe = -1; fight.events = []; if (!fight.over) draw(); }, 650);
    if (fight.over) setTimeout(fightWon, 900);
  }
}

function onEndTurn() {
  if (ui.busy || !fight || fight.over) return;
  ui.selected = null;
  ui.busy = true;
  endTurn(fight, rand);
  run.hp = fight.player.hp;
  ui.hitHero = fight.events.some((e) => e.who === fight.player && e.amount > 0);
  draw();
  setTimeout(() => {
    ui.busy = false; ui.hitHero = false; fight.events = [];
    if (fight.over === 'lost') { screen = 'end'; }
    draw();
  }, 800);
}

let rewardChoices = [];
function fightWon() {
  run.hp = fight.player.hp;
  run.kills += fight.enemies.length;
  const node = map.nodes[currentId];
  if (node.kind === 'boss') { screen = 'end'; draw(); return; }
  if (run.relics.includes('emberheart')) run.hp = Math.min(run.maxHp, run.hp + 4);
  const base = node.kind === 'elite' ? 55 : 22 + Math.floor(rand() * 14);
  run.gold += run.relics.includes('coinpurse') ? Math.floor(base * 1.25) : base;
  if (node.kind === 'elite') {
    const relic = RELIC_POOL.find((r) => !run.relics.includes(r));
    if (relic) run.relics.push(relic);
  }
  rewardChoices = shuffle(REWARD_POOL, rand).slice(0, 3);
  screen = 'reward';
  draw();
}

function drawReward() {
  const node = map.nodes[currentId];
  const items = rewardChoices.map((id) => {
    const node2 = cardEl(id, { big: true });
    node2.onclick = () => { run.deck.push(id); run.cardsTaken++; backToMap(); };
    return node2;
  });
  const blurb = node.kind === 'elite'
    ? `The elite falls and its relic is yours. Gold 🪙 ${run.gold}. Draft one card into your deck (${run.deck.length} cards):`
    : `Victory! Gold 🪙 ${run.gold}. Draft one card into your deck (${run.deck.length} cards):`;
  app.append(choiceScreen('🏆 Spoils of Battle', blurb, items,
    'Skip — keep the deck lean', backToMap));
}

function drawEnd() {
  const won = run.hp > 0;
  const s = el('div', 'screen');
  s.append(el('h1', 'title', won ? '👑 THE WARDEN FALLS' : '💀 THE EMBERS DIE'));
  s.append(el('p', 'subtitle', won
    ? 'The dragon of the Emberfall is ash on the wind. Your deck, built card by card up the burning road, did this.'
    : `The road claims another knight on floor ${run.floor}. The deck you built dies with you — draft differently next run.`));
  const stats = el('div', 'endstats');
  stats.innerHTML =
    `<div><b>${run.floor} / 8</b><span>FLOORS CLIMBED</span></div>` +
    `<div><b>${run.kills}</b><span>FOES SLAIN</span></div>` +
    `<div><b>${run.deck.length}</b><span>DECK SIZE</span></div>` +
    `<div><b>${run.relics.length}</b><span>RELICS</span></div>` +
    `<div><b>${run.gold}</b><span>GOLD LEFT</span></div>`;
  s.append(stats);
  const again = el('button', 'bigbtn', '↻  New Run');
  again.onclick = () => { location.search = `?seed=${Math.floor(Math.random() * 1e9)}`; };
  s.append(again);
  app.append(s);
}

// ---------- keyboard ----------
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.showDeck) { ui.showDeck = false; draw(); return; }
  if (e.key.toLowerCase() === 'd' && screen !== 'title') { ui.showDeck = !ui.showDeck; draw(); return; }
  if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { screen = 'map'; draw(); return; }
  if (screen !== 'combat' || ui.showDeck) return;
  if (e.key === 'Enter') onEndTurn();
  const n = Number(e.key);
  if (n >= 1 && n <= 9 && fight.hand[n - 1]) onCard(n - 1);
});

// ---------- screenshot staging (?shot=…) ----------
function stageShot(name) {
  if (name === 'map') {
    // Mid-run: three floors climbed, relics in hand, road ahead branching.
    run.hp = 52; run.gold = 118; run.floor = 3;
    run.deck.push('heavy', 'crack', 'insight', 'riposte');
    run.relics = ['emberheart', 'whetstone', 'lantern'];
    let node = map.nodes[currentId];
    for (let step = 0; step < 3; step++) {
      currentId = node.next[0];
      node = map.nodes[currentId];
      node.done = true;
    }
    screen = 'map';
  } else if (name === 'combat' || name === 'boss') {
    run.hp = name === 'boss' ? 41 : 58; run.gold = 96; run.floor = name === 'boss' ? 8 : 4;
    run.deck.push('heavy', 'flurry', 'crack', 'wall', 'rage', 'insight');
    run.relics = ['emberheart', 'whetstone', 'ironbark'];
    const foes = name === 'boss' ? ['boss'] : ['cultist', 'bat'];
    fight = startCombat(run, foes, rand);
    // A hand worth looking at, one card already played, intent overhead.
    fight.hand = ['heavy', 'flurry', 'guard', 'crack', 'insight'];
    fight.energy = 2;
    fight.player.block = 5;
    fight.player.strength = 1;
    fight.enemies[0].hp = Math.floor(fight.enemies[0].maxHp * 0.62);
    fight.enemies[0].vuln = 2;
    fight.log = name === 'boss'
      ? 'The Warden rears back — 16 damage is coming. Block, or end it first.'
      : 'Turn 2 — the Cultist winds up for 8. Your move, knight.';
    ui.selected = 0;
    screen = 'combat';
  } else if (name === 'reward') {
    run.hp = 47; run.gold = 143; run.floor = 5;
    run.deck.push('heavy', 'crack', 'insight');
    run.relics = ['emberheart', 'lantern'];
    rewardChoices = ['execution', 'dance', 'aegis'];
    screen = 'reward';
  }
}

newRun();
const shot = params.get('shot');
if (shot) stageShot(shot);
draw();
