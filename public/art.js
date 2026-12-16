// BitPad's pixel art. A character is worked out from addresses alone, so the same wallet in the same coin always gets the
// same one, on any device, with nothing stored. The coin picks the species and backdrop, so its holders look like one
// tribe; the wallet picks everything else.
export const SIZE = 24;

function random(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {   // mulberry32
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

// Half the head's width on each row from row 6 down to row 17. Mirrored, so every face is symmetrical.
export const SPECIES = {
  Human: [3, 5, 6, 6, 6, 6, 6, 6, 6, 5, 4, 3],
  Bot: [6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6],
  Blob: [2, 4, 5, 6, 6, 7, 7, 8, 8, 8, 8, 7],
  Cat: [4, 6, 7, 7, 7, 7, 7, 8, 7, 6, 5, 3],
  Frog: [5, 7, 8, 8, 7, 7, 8, 8, 8, 7, 6, 4],
  Alien: [5, 7, 8, 8, 8, 7, 6, 5, 4, 4, 3, 2],
  Skull: [4, 6, 7, 7, 7, 7, 7, 6, 4, 4, 4, 3],
  Ape: [4, 6, 7, 7, 8, 8, 7, 7, 7, 6, 5, 4]
};
const SKINS = {
  Human: ['#f6cfa8', '#e0a374', '#b9784c', '#8a5534', '#5e3a25'],
  Bot: ['#aab6c8', '#d9b64c', '#c46b5c', '#6fa8c9', '#8c96a8'],
  Blob: ['#7cf29c', '#ff8fd0', '#6fd3ff', '#ffb35c', '#c49bff'],
  Cat: ['#f2a65a', '#8d8f9e', '#f4efe6', '#4a4550', '#d98e4a'],
  Frog: ['#6fcf5a', '#3faa7a', '#b4d94a', '#4fc0b0'],
  Alien: ['#9ef26a', '#b9a4ff', '#7ae6d0', '#d7dbe6'],
  Skull: ['#f2efe2', '#d6d2c4', '#c8f0d8'],
  Ape: ['#8a5a3b', '#6a4a39', '#4b4a55', '#a8743f']
};
const BACKS = ['#1b1f3b', '#12343b', '#3b1f3a', '#2b2d42', '#163a2a', '#3d2a14', '#14283f', '#331d52'];
const SHIRTS = ['#ff4d6d', '#38bdf8', '#facc15', '#a78bfa', '#34d399', '#fb923c', '#e2e8f0', '#475569'];
const HAIR = ['#2b1b12', '#6b3f22', '#d9a441', '#e8e8ee', '#ff5fa2', '#4fd1ff', '#7c4dff'];
export const GEAR = ['None', 'Cap', 'Mohawk', 'Horns', 'Antenna', 'Headphones', 'Halo', 'Beanie', 'Hair', 'Top hat'];
export const EYES = ['Dots', 'Wide', 'Shades', 'Visor', 'Wink', 'Laser', 'Sleepy', 'Cyclops'];
export const MOUTHS = ['Smile', 'Grin', 'Flat', 'Open', 'Fangs', 'Tongue'];
const INK = '#0b0b12', WHITE = '#ffffff', GOLD = '#ffd23f';

export function traits(coin, wallet) {
  const tribe = random('coin:' + coin), own = random(`holder:${coin}:${wallet || ''}`);
  const species = pick(tribe, Object.keys(SPECIES)), back = pick(tribe, BACKS);
  return {
    species, back, skin: pick(own, SKINS[species]), shirt: pick(own, SHIRTS), hair: pick(own, HAIR),
    gear: pick(own, GEAR), eyes: pick(own, EYES), mouth: pick(own, MOUTHS), stars: Math.floor(own() * 1e6)
  };
}

const shade = (hex, by) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by))).toString(16).padStart(2, '0')).join('');

// opts.crown puts the creator's crown on; opts.frame draws a border (gold for the biggest holders, and coin badges).
export function pixels(coin, wallet, opts = {}) {
  const t = traits(coin, wallet), grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(t.back));
  const body = new Map();   // the character's own pixels, outlined afterwards
  const set = (x, y, c) => { if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) body.set(y * SIZE + x, c); };
  const row = (y, half, c) => { for (let x = 12 - half; x < 12 + half; x++) set(x, y, c); };
  const both = (x, y, c) => { set(x, y, c); set(SIZE - 1 - x, y, c); };   // x on the left side, mirrored
  const box = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c); };

  const dust = random('dust:' + t.stars);
  for (let i = 0; i < 16; i++) grid[Math.floor(dust() * SIZE)][Math.floor(dust() * SIZE)] = shade(t.back, 1.7);

  // shoulders and neck
  row(19, 4, t.shirt); row(20, 7, t.shirt); row(21, 8, t.shirt); row(22, 9, t.shirt); row(23, 9, t.shirt);
  for (let y = 21; y < 24; y++) both(6, y, shade(t.shirt, 0.72));
  box(10, 17, 4, 3, shade(t.skin, 0.8));
  set(11, 21, shade(t.shirt, 1.3)); set(12, 21, shade(t.shirt, 1.3));

  // head
  const halves = SPECIES[t.species];
  halves.forEach((half, i) => {
    row(6 + i, half, t.skin);
    set(11 + half, 6 + i, shade(t.skin, 0.8));   // shaded right edge
  });
  if (t.species === 'Cat') for (const [x, y] of [[5, 3], [5, 4], [6, 4], [5, 5], [6, 5], [7, 5]]) both(x, y, t.skin);
  if (t.species === 'Ape') { both(3, 10, t.skin); both(3, 11, t.skin); both(3, 12, t.skin); box(8, 13, 8, 4, shade(t.skin, 1.45)); }
  if (t.species === 'Frog') for (const [x, y] of [[6, 4], [7, 4], [6, 5], [7, 5], [8, 5]]) both(x, y, t.skin);
  if (t.species === 'Human') both(5, 11, t.skin), both(5, 12, t.skin);
  if (t.species === 'Bot') { both(4, 10, '#6b7280'); both(4, 11, '#6b7280'); both(4, 12, '#6b7280'); row(17, 4, '#6b7280'); }

  // eyes, on row 11 and 12
  const eye = (x) => { set(x, 11, WHITE); set(x + 1, 11, WHITE); set(x, 12, WHITE); set(x + 1, 12, INK); };
  if (t.eyes === 'Dots') { box(8, 11, 2, 2, INK); box(14, 11, 2, 2, INK); set(8, 11, WHITE); set(14, 11, WHITE); }
  else if (t.eyes === 'Wide') { eye(8); eye(14); }
  else if (t.eyes === 'Shades') { box(7, 11, 4, 2, INK); box(13, 11, 4, 2, INK); box(11, 11, 2, 1, INK); set(8, 11, '#8ecbff'); set(14, 11, '#8ecbff'); }
  else if (t.eyes === 'Visor') { box(6, 10, 12, 3, INK); box(7, 11, 10, 1, '#22d3ee'); set(8, 11, WHITE); }
  else if (t.eyes === 'Wink') { eye(8); box(14, 12, 2, 1, INK); }
  else if (t.eyes === 'Laser') { box(8, 11, 2, 2, '#ff2d2d'); box(14, 11, 2, 2, '#ff2d2d'); box(16, 12, 8, 1, '#ff6b6b'); box(0, 12, 8, 1, '#ff6b6b'); }
  else if (t.eyes === 'Sleepy') { box(8, 11, 2, 1, shade(t.skin, 0.6)); box(14, 11, 2, 1, shade(t.skin, 0.6)); box(8, 12, 2, 1, INK); box(14, 12, 2, 1, INK); }
  else { box(10, 10, 4, 4, WHITE); box(11, 11, 2, 2, INK); set(11, 11, WHITE); }

  if (t.species === 'Skull') { set(11, 13, INK); set(12, 13, INK); }
  else if (t.species === 'Cat') { set(11, 13, '#e0607e'); set(12, 13, '#e0607e'); both(5, 14, WHITE); both(6, 14, WHITE); }

  // mouth, on row 14 and 15
  if (t.mouth === 'Smile') { set(9, 14, INK); box(10, 15, 4, 1, INK); set(14, 14, INK); }
  else if (t.mouth === 'Grin') { box(9, 14, 6, 2, INK); box(10, 14, 4, 1, WHITE); }
  else if (t.mouth === 'Flat') box(10, 15, 4, 1, INK);
  else if (t.mouth === 'Open') box(11, 14, 2, 2, INK);
  else if (t.mouth === 'Fangs') { box(9, 14, 6, 1, INK); set(10, 15, WHITE); set(13, 15, WHITE); }
  else { box(10, 14, 4, 1, INK); box(11, 15, 2, 2, '#ff6b81'); }

  // headgear. The creator always wears the crown instead.
  const gear = opts.crown ? 'Crown' : t.gear;
  if (gear === 'Crown') {
    box(7, 5, 10, 3, GOLD); for (const x of [7, 11, 12, 16]) { set(x, 4, GOLD); set(x, 3, GOLD); }
    set(9, 4, GOLD); set(14, 4, GOLD); set(11, 6, '#ff3b5c'); set(12, 6, '#ff3b5c'); set(8, 6, '#38bdf8'); set(15, 6, '#38bdf8');
  } else if (gear === 'Cap') { box(8, 4, 8, 1, t.shirt); box(7, 5, 10, 3, t.shirt); box(14, 7, 6, 1, shade(t.shirt, 0.7)); set(11, 5, WHITE); set(12, 5, WHITE); }
  else if (gear === 'Beanie') { box(10, 2, 4, 1, WHITE); box(8, 3, 8, 1, t.shirt); box(7, 4, 10, 3, t.shirt); box(6, 7, 12, 1, shade(t.shirt, 0.7)); }
  else if (gear === 'Mohawk') { box(11, 1, 2, 7, t.hair); box(10, 3, 4, 4, t.hair); }
  else if (gear === 'Horns') for (const [x, y] of [[5, 3], [5, 4], [5, 5], [6, 5], [6, 6], [7, 6], [7, 7]]) both(x, y, '#f4ead2');
  else if (gear === 'Antenna') { box(11, 3, 2, 3, '#9aa3b2'); box(10, 1, 4, 2, '#ff4d6d'); }
  else if (gear === 'Headphones') { box(8, 4, 8, 1, '#111827'); both(6, 5, '#111827'); both(7, 5, '#111827'); box(4, 9, 2, 5, t.shirt); box(18, 9, 2, 5, t.shirt); for (let y = 6; y < 9; y++) both(5, y, '#111827'); }
  else if (gear === 'Halo') { box(8, 1, 8, 1, GOLD); set(7, 2, GOLD); set(16, 2, GOLD); box(8, 3, 8, 1, GOLD); }
  else if (gear === 'Hair') { box(8, 4, 8, 1, t.hair); box(6, 5, 12, 3, t.hair); box(6, 8, 2, 3, t.hair); box(16, 8, 2, 2, t.hair); set(9, 8, t.hair); set(10, 8, t.hair); }
  else if (gear === 'Top hat') { box(8, 1, 8, 5, '#181820'); box(8, 5, 8, 1, t.shirt); box(5, 6, 14, 1, '#181820'); }

  // Outline: background next to the character turns to ink.
  for (const [at, c] of body) grid[Math.floor(at / SIZE)][at % SIZE] = c;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    if (body.has(y * SIZE + x)) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => x + dx >= 0 && x + dx < SIZE && body.has((y + dy) * SIZE + x + dx))) grid[y][x] = INK;
  }
  if (opts.frame) {
    const c = opts.frame === true ? GOLD : opts.frame;
    for (let i = 0; i < SIZE; i++) { grid[0][i] = grid[SIZE - 1][i] = grid[i][0] = grid[i][SIZE - 1] = c; }
  }
  return grid;
}

// Runs of one colour become one rectangle, which keeps the picture small.
export function svg(coin, wallet, opts) {
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" shape-rendering="crispEdges">`;
  pixels(coin, wallet, opts).forEach((line, y) => {
    for (let x = 0, end; x < SIZE; x = end) {
      for (end = x + 1; end < SIZE && line[end] === line[x]; end++);
      out += `<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${line[x]}"/>`;
    }
  });
  return out + '</svg>';
}
export const dataUrl = (coin, wallet, opts) => 'data:image/svg+xml,' + encodeURIComponent(svg(coin, wallet, opts));

// A square PNG as a data URL, for a coin's image and for downloads.
export function png(coin, wallet, opts, side = 480) {
  const canvas = document.createElement('canvas'), k = side / SIZE;
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext('2d');
  pixels(coin, wallet, opts).forEach((line, y) => line.forEach((c, x) => { ctx.fillStyle = c; ctx.fillRect(x * k, y * k, k, k); }));
  return canvas.toDataURL('image/png');
}
