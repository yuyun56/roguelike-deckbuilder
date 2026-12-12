// enemies.js — who lives in the Emberfall. Every enemy telegraphs its next
// move as an intent, so the player plans the turn around it.
// moves: weighted list the enemy picks its next intent from.
//   { kind:'attack', dmg, hits }  { kind:'block', amount }
//   { kind:'buff', strength }     { kind:'debuff', weak }  (Weak on the player)

export const ENEMIES = {
  slime: { name: 'Cinder Slime', art: '🟠', hp: [24, 30], moves: [
    { kind: 'attack', dmg: 6, w: 3 }, { kind: 'attack', dmg: 4, hits: 2, w: 1 },
    { kind: 'block', amount: 6, w: 1 } ] },
  imp: { name: 'Soot Imp', art: '👺', hp: [20, 26], moves: [
    { kind: 'attack', dmg: 7, w: 3 }, { kind: 'debuff', weak: 1, w: 1 },
    { kind: 'attack', dmg: 5, w: 2 } ] },
  bat: { name: 'Gloam Bat', art: '🦇', hp: [18, 24], moves: [
    { kind: 'attack', dmg: 3, hits: 3, w: 2 }, { kind: 'attack', dmg: 8, w: 2 } ] },
  skeleton: { name: 'Ash Skeleton', art: '💀', hp: [30, 38], moves: [
    { kind: 'attack', dmg: 9, w: 3 }, { kind: 'block', amount: 8, w: 1 },
    { kind: 'buff', strength: 2, w: 1 } ] },
  cultist: { name: 'Ember Cultist', art: '🧙', hp: [28, 34], moves: [
    { kind: 'buff', strength: 3, w: 1 }, { kind: 'attack', dmg: 8, w: 3 },
    { kind: 'attack', dmg: 6, hits: 2, w: 1 } ] },
  golem: { name: 'Kiln Golem', art: '🗿', hp: [46, 56], moves: [
    { kind: 'attack', dmg: 12, w: 2 }, { kind: 'block', amount: 12, w: 1 },
    { kind: 'attack', dmg: 7, hits: 2, w: 1 } ] },
  wraith: { name: 'Smoke Wraith', art: '👻', hp: [34, 42], moves: [
    { kind: 'attack', dmg: 10, w: 2 }, { kind: 'debuff', weak: 2, w: 1 },
    { kind: 'attack', dmg: 6, hits: 2, w: 2 } ] },
  // Elites guard the relics; the boss ends the run, one way or the other.
  knight: { name: 'Cinder Knight', art: '♞', hp: [72, 84], elite: true, moves: [
    { kind: 'attack', dmg: 13, w: 3 }, { kind: 'block', amount: 14, w: 1 },
    { kind: 'buff', strength: 2, w: 1 }, { kind: 'attack', dmg: 8, hits: 2, w: 1 } ] },
  witch: { name: 'Ash Witch', art: '🧹', hp: [64, 76], elite: true, moves: [
    { kind: 'debuff', weak: 2, w: 1 }, { kind: 'attack', dmg: 11, hits: 2, w: 2 },
    { kind: 'buff', strength: 3, w: 1 } ] },
  boss: { name: 'The Emberfall Warden', art: '🐉', hp: [130, 140], boss: true, moves: [
    { kind: 'attack', dmg: 16, w: 3 }, { kind: 'attack', dmg: 9, hits: 2, w: 2 },
    { kind: 'buff', strength: 3, w: 1 }, { kind: 'block', amount: 16, w: 1 } ] },
};

const EARLY = ['slime', 'imp', 'bat'];
const LATE = ['skeleton', 'cultist', 'golem', 'wraith'];
const ELITES = ['knight', 'witch'];

// Which enemies wait in a room, by room kind and how deep the run is.
export function encounterFor(kind, floor, rand) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  if (kind === 'boss') return ['boss'];
  if (kind === 'elite') return [pick(ELITES)];
  if (floor <= 2) return [pick(EARLY)];
  if (floor <= 4) return rand() < 0.45 ? [pick(EARLY), pick(EARLY)] : [pick(LATE)];
  return rand() < 0.5 ? [pick(LATE), pick(EARLY)] : [pick(LATE)];
}

// Roll one enemy instance: HP in range, first intent already telegraphed.
export function spawnEnemy(id, rand) {
  const def = ENEMIES[id];
  const hp = def.hp[0] + Math.floor(rand() * (def.hp[1] - def.hp[0] + 1));
  const enemy = {
    id, name: def.name, art: def.art, hp, maxHp: hp,
    block: 0, strength: 0, weak: 0, vuln: 0, boss: !!def.boss, elite: !!def.elite,
    intent: null,
  };
  enemy.intent = rollIntent(enemy, rand);
  return enemy;
}

// Weighted pick of the next move; never the same buff twice in a row.
export function rollIntent(enemy, rand) {
  const moves = ENEMIES[enemy.id].moves;
  let total = 0;
  for (const m of moves) total += m.w;
  let roll = rand() * total;
  for (const m of moves) { roll -= m.w; if (roll <= 0) return { ...m }; }
  return { ...moves[0] };
}

// The words over an enemy's head: what it will do when you end the turn.
export function intentLabel(enemy) {
  const m = enemy.intent;
  if (!m) return { big: '—', small: 'INTENT' };
  if (m.kind === 'attack') {
    const per = Math.max(0, Math.floor((m.dmg + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1)));
    return { big: `⚔ ${per}${m.hits > 1 ? ' × ' + m.hits : ''}`, small: 'WILL ATTACK', cls: '' };
  }
  if (m.kind === 'block') return { big: `🛡 ${m.amount}`, small: 'WILL BLOCK', cls: 'buff' };
  if (m.kind === 'buff') return { big: `⬆ +${m.strength} STR`, small: 'WILL POWER UP', cls: 'buff' };
  return { big: `🌑 Weak ${m.weak}`, small: 'WILL CURSE YOU', cls: 'buff' };
}
