// RunePad's rune stones. A stone is worked out from addresses alone, so the same wallet in the same coin always gets the
// same one, on any device, with nothing stored. The coin picks the kind of rune, the glow and the sky, so its holders look
// like one clan; the wallet picks the runes and the stone.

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

// Elder Futhark runes, drawn on a 10 x 16 grid as strokes of "x,y" points. Four of the 24 (Othala, Sowilo, Tiwaz and
// Algiz) are left out on purpose: hate groups have taken them up, and a coin should not wear them by chance.
export const RUNES = [
  ['Fehu', 'wealth', '2,0 2,16|2,6 8,0|2,11 8,5'], ['Uruz', 'strength', '2,16 2,0 8,6 8,16'], ['Thurisaz', 'the giant', '3,0 3,16|3,4 8,8 3,12'],
  ['Ansuz', 'the gods', '3,0 3,16|3,0 8,5|3,5 8,10'], ['Raidho', 'the journey', '2,16 2,0 8,4 2,8 8,16'], ['Kenaz', 'the torch', '8,2 2,8 8,14'],
  ['Gebo', 'the gift', '1,2 9,14|9,2 1,14'], ['Wunjo', 'joy', '3,16 3,0 8,4 3,8'], ['Hagalaz', 'hail', '2,0 2,16|8,0 8,16|2,5 8,11'],
  ['Nauthiz', 'need', '5,0 5,16|2,5 8,11'], ['Isa', 'ice', '5,0 5,16'], ['Jera', 'harvest', '5,1 1,5 5,9|5,7 9,11 5,15'],
  ['Eihwaz', 'the yew', '8,4 5,0 5,16 2,12'], ['Perthro', 'luck', '8,2 5,5 2,0 2,16 5,11 8,14'], ['Berkano', 'growth', '2,0 2,16 8,12 2,8 8,4 2,0'],
  ['Ehwaz', 'the horse', '1,16 1,0 5,6 9,0 9,16'], ['Mannaz', 'mankind', '1,16 1,0 9,8|9,16 9,0 1,8'], ['Laguz', 'water', '3,16 3,0 8,5'],
  ['Ingwaz', 'the seed', '5,2 9,8 5,14 1,8 5,2'], ['Dagaz', 'daybreak', '1,2 1,14 9,2 9,14 1,2']
];
export const STYLES = ['Rune', 'Bindrune', 'Stave'];
const GLOWS = ['#59d8ff', '#7dffb0', '#ff6a5c', '#c58bff', '#ffb547', '#8fb4ff', '#f46fd0'];
const SKIES = ['#10151f', '#171220', '#0f1a18', '#1c1214', '#141414', '#101a26'];
const STONES = ['#6d7480', '#5f6b6a', '#77706a', '#585d72', '#6a6a6a', '#4f5a66'];
const GOLD = '#ffd25a';

export function traits(coin, wallet) {
  const clan = random('coin:' + coin), own = random(`holder:${coin}:${wallet || ''}`);
  const style = pick(clan, STYLES), glow = pick(clan, GLOWS), sky = pick(clan, SKIES);
  const stone = pick(own, STONES);
  const deck = RUNES.slice();
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(own() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return { style, glow, sky, stone, runes: deck.slice(0, 3).map((r) => ({ name: r[0], meaning: r[1], strokes: r[2] })), seed: Math.floor(own() * 1e9) };
}

const f = (n) => Math.round(n * 10) / 10;
const line = (points) => 'M' + points.map(([x, y]) => f(x) + ' ' + f(y)).join('L');
// A rune's strokes placed with its centre at (cx, cy), h tall.
const glyph = (strokes, cx, cy, h) => strokes.split('|').map((s) => line(s.split(' ').map((p) => p.split(',').map(Number)).map(([x, y]) => [cx + (x - 5) * h / 16, cy + (y - 8) * h / 16]))).join('');

// One upright with branches. A level never carries the same slant on both sides, so it cannot make the left-out runes.
function bindrune(rnd) {
  let d = 'M50 24L50 68';
  for (const y of [31, 46, 61]) {
    let used = '';
    for (const side of [-1, 1]) {
      let kind = pick(rnd, ['up', 'down', 'bar', 'bow', '', '']);
      if (kind === used && (kind === 'up' || kind === 'down')) kind = 'bar';
      used = kind;
      const x = 50 + side * 15;
      if (kind === 'up') d += line([[50, y], [x, y - 8]]);
      else if (kind === 'down') d += line([[50, y], [x, y + 7]]);
      else if (kind === 'bar') d += line([[50, y], [x - side * 3, y]]) + line([[x - side * 3, y - 5], [x - side * 3, y + 5]]);
      else if (kind === 'bow') d += line([[50, y - 6], [x - side * 2, y], [50, y + 6]]);
    }
  }
  return d;
}

// Eight arms from a centre ring, each end mirrored about its arm; opposite arms match.
function stave(rnd) {
  const cx = 50, cy = 46;
  const arm = () => ({ tip: pick(rnd, ['fork', 'bar', 'ring', 'arrow', 'dot']), rung: pick(rnd, [0, 1, 2]) });
  const arms = [arm(), arm(), arm(), arm()];
  let d = `M${cx - 5} ${cy}a5 5 0 1 0 10 0a5 5 0 1 0 -10 0`;
  for (let i = 0; i < 8; i++) {
    const a = arms[i % 4], angle = i * Math.PI / 4, ux = Math.sin(angle), uy = -Math.cos(angle), len = i % 2 ? 19 : 23;
    const at = (out, side = 0) => [cx + ux * out - uy * side, cy + uy * out + ux * side];
    d += line([at(5), at(len)]);
    for (let r = 0; r < a.rung; r++) d += line([at(10 + r * 4, -3), at(10 + r * 4, 3)]);
    if (a.tip === 'fork') d += line([at(len + 2, -4), at(len - 3), at(len + 2, 4)]);
    else if (a.tip === 'bar') d += line([at(len, -4), at(len, 4)]);
    else if (a.tip === 'arrow') d += line([at(len - 4, -4), at(len), at(len - 4, 4)]);
    else { const [x, y] = at(len + 2.5), size = a.tip === 'ring' ? 2.5 : 1; d += `M${f(x - size)} ${f(y)}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0 ${-size * 2} 0`; }
  }
  return d;
}

const shade = (hex, by) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by))).toString(16).padStart(2, '0')).join('');

// opts.crown marks the creator's stone; opts.frame draws a border (gold for the biggest holders, and coin badges).
export function svg(coin, wallet, opts = {}) {
  const t = traits(coin, wallet), rnd = random('stone:' + t.seed), glow = opts.crown ? GOLD : t.glow;
  // a standing stone: rounded top, uneven sides
  const edge = [[20, 93], [15, 70], [17, 44], [20, 27], [29, 14], [43, 7], [58, 8], [72, 15], [80, 28], [84, 47], [83, 70], [81, 93]]
    .map(([x, y]) => [x + (rnd() - 0.5) * 6, y >= 93 ? y : y + (rnd() - 0.5) * 6]);
  const stone = line(edge) + 'Z';
  let out = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 100 100">
<defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(t.stone, 1.2)}"/><stop offset="1" stop-color="${shade(t.stone, 0.55)}"/></linearGradient>
<radialGradient id="a"><stop offset="0" stop-color="${glow}" stop-opacity=".35"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
<rect width="100" height="100" fill="${t.sky}"/><circle cx="50" cy="46" r="52" fill="url(#a)"/>`;
  for (let i = 0; i < 14; i++) out += `<circle cx="${f(rnd() * 100)}" cy="${f(rnd() * 45)}" r="${f(0.25 + rnd() * 0.45)}" fill="#dfe8ff" opacity=".6"/>`;
  out += `<ellipse cx="50" cy="93" rx="40" ry="5" fill="#000" opacity=".45"/><path d="${stone}" fill="url(#s)" stroke="#14161c" stroke-width="2" stroke-linejoin="round"/>`;
  for (let i = 0; i < 26; i++) out += `<circle cx="${f(26 + rnd() * 48)}" cy="${f(18 + rnd() * 68)}" r="${f(0.3 + rnd() * 0.9)}" fill="${rnd() < 0.5 ? '#000' : '#fff'}" opacity=".13"/>`;
  for (let c = 0; c < 2; c++) {   // cracks in from an edge
    let [x, y] = edge[1 + Math.floor(rnd() * 10)];
    const points = [[x, y]];
    for (let i = 0; i < 3; i++) { x += (50 - x) * 0.14 + (rnd() - 0.5) * 7; y += (50 - y) * 0.1 + rnd() * 5; points.push([x, y]); }
    out += `<path d="${line(points)}" fill="none" stroke="#14161c" stroke-width=".7" opacity=".55"/>`;
  }
  const main = t.style === 'Rune' ? glyph(t.runes[0].strokes, 50, 46, 42) : t.style === 'Bindrune' ? bindrune(rnd) : stave(rnd);
  const width = t.style === 'Rune' ? 4.6 : t.style === 'Bindrune' ? 3.6 : 2;
  const below = [-13, 0, 13].map((dx, i) => glyph(t.runes[i].strokes, 50 + dx, 81, 10)).join('');
  // carved: a dark cut, then light inside it
  const carve = (d, w) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#101217" stroke-width="${f(w + 2.2)}"/>
<path d="${d}" stroke="${glow}" stroke-width="${f(w + 1.6)}" opacity=".35"/><path d="${d}" stroke="${glow}" stroke-width="${w}"/><path d="${d}" stroke="#fff" stroke-width="${f(w * 0.3)}" opacity=".7"/></g>`;
  out += carve(main, width) + carve(below, 1.3);
  if (opts.crown) out += `<path d="M36 17L33 3L43 9L50 0L57 9L67 3L64 17Z" fill="${GOLD}" stroke="#14161c" stroke-width="1.6" stroke-linejoin="round"/>`;
  if (opts.frame) {
    const c = opts.frame === true ? GOLD : opts.frame;
    out += `<rect x="1.5" y="1.5" width="97" height="97" fill="none" stroke="${c}" stroke-width="3"/>`;
    for (const [x, y] of [[1.5, 1.5], [98.5, 1.5], [1.5, 98.5], [98.5, 98.5]]) out += `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="${c}" transform="rotate(45 ${x} ${y})"/>`;
  }
  return out + '</svg>';
}
export const dataUrl = (coin, wallet, opts) => 'data:image/svg+xml,' + encodeURIComponent(svg(coin, wallet, opts));

// A square PNG as a data URL, for a coin's image and for downloads.
export async function png(coin, wallet, opts, side = 480) {
  const img = new Image();
  img.src = dataUrl(coin, wallet, opts);
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  canvas.getContext('2d').drawImage(img, 0, 0, side, side);
  return canvas.toDataURL('image/png');
}
