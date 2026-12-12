// render.js — draws every screen as DOM from plain state. Cards, enemies,
// intents, the energy orb and the room map are all CSS art, so a screenshot
// of the page is a screenshot of the game itself.

import { CARDS, RELICS } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_KINDS, nodeXY } from './map.js';

export function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html != null) node.innerHTML = html;
  return node;
}

export function topBar(run, onDeck) {
  const bar = el('div', 'topbar');
  bar.append(el('div', 'logo', 'EMBER<b>FALL</b> DECK'));
  bar.append(el('div', 'pill hp', `❤️ ${run.hp} / ${run.maxHp}`));
  bar.append(el('div', 'pill gold', `🪙 ${run.gold} gold`));
  bar.append(el('div', 'pill floor', `🗺️ Floor ${run.floor} / 8`));
  const deck = el('div', 'pill deckbtn', `🂠 Deck: ${run.deck.length} cards`);
  deck.title = 'View your deck (D)';
  deck.onclick = onDeck;
  bar.append(deck);
  const relics = el('div', 'relics');
  for (const id of run.relics) {
    const r = el('div', 'relic', RELICS[id].art);
    r.title = `${RELICS[id].name} — ${RELICS[id].text}`;
    relics.append(r);
  }
  bar.append(relics);
  return bar;
}

export function cardEl(cardId, { big = false, key = null, playable = true, selected = false } = {}) {
  const card = CARDS[cardId];
  const node = el('div', `card ${card.type}${big ? ' big' : ''}` +
    (playable ? '' : ' unplayable') + (selected ? ' selected' : ''));
  node.append(el('div', 'cost', String(card.cost)));
  node.append(el('div', 'cname', card.name));
  node.append(el('div', 'art', card.art));
  node.append(el('div', 'ctype', card.type));
  node.append(el('div', 'ctext', card.text));
  if (key != null) node.append(el('div', 'key', String(key)));
  return node;
}

function hpBar(hp, maxHp) {
  const bar = el('div', 'hpbar');
  const fill = el('i');
  fill.style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
  bar.append(fill, el('span', '', `${Math.max(0, hp)} / ${maxHp}`));
  return bar;
}

function badges(fighter) {
  const row = el('div', 'badges');
  if (fighter.block > 0) row.append(el('div', 'badge block', `🛡️ Block ${fighter.block}`));
  if (fighter.strength > 0) row.append(el('div', 'badge str', `💪 Strength ${fighter.strength}`));
  if (fighter.weak > 0) row.append(el('div', 'badge weak', `🌑 Weak ${fighter.weak}`));
  if (fighter.vuln > 0) row.append(el('div', 'badge weak', `💥 Vulnerable ${fighter.vuln}`));
  return row;
}

// Floating damage / heal numbers from the last combat events.
function damageNumbers(fighter, events) {
  const frag = document.createDocumentFragment();
  let shown = 0;
  for (const ev of events) {
    if (ev.who !== fighter) continue;
    const total = ev.amount + ev.blocked;
    const label = ev.amount < 0 ? `+${-ev.amount}` : total === 0 ? 'BLOCKED' : `-${total}`;
    const num = el('div', 'dmgnum' + (ev.amount < 0 ? ' heal' : fighter.isPlayer ? ' hurt' : ''), label);
    num.style.left = `${38 + shown * 18}%`;
    frag.append(num);
    shown++;
  }
  return frag;
}

export function combatScreen(run, fight, ui, handlers) {
  const wrap = el('div', 'arena');
  const stage = el('div', 'stage');
  stage.append(el('div', 'log', fight.log));

  const hero = el('div', 'fighter' + (ui.hitHero ? ' hit' : ''));
  fight.player.isPlayer = true;
  hero.append(damageNumbers(fight.player, fight.events));
  hero.append(el('div', 'sprite', '🧝'));
  hero.append(el('div', 'fname', 'You, the Ember Knight'));
  hero.append(hpBar(fight.player.hp, fight.player.maxHp));
  hero.append(badges(fight.player));
  stage.append(hero);

  const foes = el('div', 'foes');
  fight.enemies.forEach((enemy, i) => {
    if (enemy.hp <= 0) return;
    const box = el('div', 'fighter' + (ui.hitFoe === i ? ' hit' : ''));
    const intent = intentLabel(enemy);
    box.append(el('div', `intent ${intent.cls}`, `<small>${intent.small}</small>${intent.big}`));
    box.append(damageNumbers(enemy, fight.events));
    box.append(el('div', 'sprite enemy' + (enemy.boss ? ' boss' : ''), enemy.art));
    box.append(el('div', 'fname', enemy.name));
    box.append(hpBar(enemy.hp, enemy.maxHp));
    box.append(badges(enemy));
    box.style.cursor = ui.selected != null ? 'crosshair' : 'default';
    box.title = ui.selected != null ? `Play the selected card on ${enemy.name}` : enemy.name;
    box.onclick = () => handlers.onEnemy(i);
    foes.append(box);
  });
  stage.append(foes);
  wrap.append(stage);

  const handbar = el('div', 'handbar');
  const drawPile = el('div', 'pile');
  drawPile.append(el('div', 'stack', '🂠'), el('span', '', `Draw pile · ${fight.drawPile.length}`));
  handbar.append(drawPile);

  const energy = el('div', 'energy', `<b>${fight.energy} / ${fight.maxEnergy}</b><small>ENERGY</small>`);
  handbar.append(energy);

  const hand = el('div', 'hand');
  fight.hand.forEach((cardId, i) => {
    const node = cardEl(cardId, {
      key: i + 1,
      playable: CARDS[cardId].cost <= fight.energy && !ui.busy,
      selected: ui.selected === i,
    });
    node.onclick = () => handlers.onCard(i);
    hand.append(node);
  });
  if (fight.hand.length === 0) hand.append(el('div', 'subtitle', 'Hand empty — end the turn.'));
  handbar.append(hand);

  const end = el('button', 'endturn', 'End Turn ⏎');
  end.disabled = ui.busy || !!fight.over;
  end.onclick = handlers.onEndTurn;
  handbar.append(end);

  const discard = el('div', 'pile discard');
  discard.append(el('div', 'stack', '🗑️'), el('span', '', `Discard · ${fight.discardPile.length}`));
  handbar.append(discard);
  wrap.append(handbar);
  return wrap;
}

export function mapScreen(run, map, currentId, openIds, onNode) {
  const wrap = el('div', 'mapwrap');
  wrap.append(el('div', 'maphead', '🗺️ THE ROAD TO THE WARDEN'));
  wrap.append(el('div', 'mapsub',
    'Pick a glowing room. Elites guard relics, rests heal, shops sell cards — the dragon ends the run.'));
  const board = el('div', 'mapboard');
  let lines = '';
  for (const node of map.nodes) {
    const a = nodeXY(node, map.floors);
    for (const nextId of node.next) {
      const b = nodeXY(map.nodes[nextId], map.floors);
      const hot = node.id === currentId && openIds.includes(nextId);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" ` +
        `stroke="${hot ? '#ffd76b' : '#5a3f7d'}" stroke-width="${hot ? 4 : 2.5}" ` +
        `stroke-dasharray="${hot ? '0' : '7 6'}"/>`;
    }
  }
  board.innerHTML = `<svg width="880" height="618">${lines}</svg>`;
  for (const node of map.nodes) {
    const { x, y } = nodeXY(node, map.floors);
    const kind = NODE_KINDS[node.kind];
    const cls = 'node' + (node.kind === 'boss' ? ' boss' : node.kind === 'elite' ? ' elite' : '') +
      (node.done ? ' done' : '') + (node.id === currentId ? ' here' : '') +
      (openIds.includes(node.id) ? ' open' : '');
    const box = el('div', cls, `${kind.art}<small>${kind.label}</small>`);
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    if (openIds.includes(node.id)) box.onclick = () => onNode(node);
    board.append(box);
  }
  wrap.append(board);
  return wrap;
}

export function choiceScreen(title, blurb, items, skipLabel, onSkip) {
  const screen = el('div', 'screen');
  const panel = el('div', 'panel');
  panel.append(el('h2', '', title));
  if (blurb) panel.append(el('p', '', blurb));
  const choices = el('div', 'choices');
  for (const item of items) choices.append(item);
  panel.append(choices);
  if (skipLabel) {
    const skip = el('button', 'ghostbtn', skipLabel);
    skip.onclick = onSkip;
    panel.append(skip);
  }
  screen.append(panel);
  return screen;
}
