// map.js — the branching road of rooms. Eight floors of choices, then the
// Warden. Every path through the map reaches the boss; elites pay relics,
// rests heal or sharpen a card, shops sell cards and relics for gold.

export const NODE_KINDS = {
  battle: { art: '⚔️', label: 'BATTLE' },
  elite:  { art: '👹', label: 'ELITE' },
  rest:   { art: '🔥', label: 'REST' },
  shop:   { art: '🪙', label: 'SHOP' },
  boss:   { art: '🐉', label: 'WARDEN' },
  start:  { art: '🏕️', label: 'CAMP' },
};

// Rows of nodes, bottom (floor 0, the camp) to top (the boss). Each node
// links to 1–2 nodes on the floor above; the player picks one open node.
export function generateMap(rand) {
  const floors = 8;
  const rows = [];
  let id = 0;
  for (let f = 0; f <= floors; f++) {
    const count = f === 0 || f === floors ? 1 : 2 + Math.floor(rand() * 2); // 2–3
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: id++, floor: f, col: i, cols: count,
        kind: kindFor(f, floors, rand), next: [], done: false,
      });
    }
    rows.push(row);
  }
  for (let f = 0; f < floors; f++) {
    const here = rows[f], above = rows[f + 1];
    for (const node of here) {
      // Link to the nearest node(s) above so paths braid but never cross far.
      const centre = here.length === 1 ? 0.5 : node.col / (here.length - 1);
      const sorted = [...above].sort((a, b) =>
        Math.abs(pos(a) - centre) - Math.abs(pos(b) - centre));
      node.next.push(sorted[0].id);
      if (sorted[1] && rand() < 0.55) node.next.push(sorted[1].id);
    }
    // No orphan rooms: every node above is reachable from somewhere below.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = [...here].sort((a, b) =>
          Math.abs(pos(a) - pos(up)) - Math.abs(pos(b) - pos(up)))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return { rows, nodes: rows.flat(), floors };
}

function pos(node) { return node.cols === 1 ? 0.5 : node.col / (node.cols - 1); }

function kindFor(floor, floors, rand) {
  if (floor === 0) return 'start';
  if (floor === floors) return 'boss';
  if (floor === 1) return 'battle';
  if (floor === floors - 1) return rand() < 0.6 ? 'rest' : 'shop'; // breathe before the boss
  const roll = rand();
  if (roll < 0.52) return 'battle';
  if (roll < 0.68) return 'elite';
  if (roll < 0.84) return 'rest';
  return 'shop';
}

// Pixel position of a node on the 880×618 map board (boss at the top).
export function nodeXY(node, floors) {
  const x = node.cols === 1 ? 440 : 150 + (node.col / (node.cols - 1)) * 580;
  const y = 578 - (node.floor / floors) * 536;
  return { x, y };
}
