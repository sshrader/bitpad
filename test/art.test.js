'use strict';
const test = require('node:test');
const assert = require('node:assert');

test('a wallet keeps the same character in a coin, and a coin\'s holders share a species', async () => {
  const { pixels, traits, svg, SIZE, SPECIES, GEAR, EYES, MOUTHS } = await import('../public/art.js');
  assert.strictEqual(svg('coinA', 'wallet1'), svg('coinA', 'wallet1'));
  assert.notStrictEqual(svg('coinA', 'wallet1'), svg('coinA', 'wallet2'));
  assert.notStrictEqual(svg('coinA', 'wallet1'), svg('coinB', 'wallet1'));
  const tribe = traits('coinA', 'wallet1');
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const t = traits('coinA', 'w' + i);
    assert.deepStrictEqual([t.species, t.back], [tribe.species, tribe.back]);
    seen.add(svg('coinA', 'w' + i));
  }
  assert.ok(seen.size > 480, 'holders should mostly look different, got ' + seen.size);
  // Every species, eye, mouth and hat draws a full square.
  for (let i = 0; i < 2000; i++) {
    const grid = pixels('c' + i, 'w' + i, { crown: i % 7 === 0, frame: i % 5 === 0 });
    assert.strictEqual(grid.length, SIZE);
    for (const row of grid) for (const c of row) assert.match(c, /^#[0-9a-f]{6}$/i);
  }
  assert.ok(Object.keys(SPECIES).length && GEAR.length && EYES.length && MOUTHS.length);
});

test('the holder list ranks buyers and forgets a wallet that stays away', () => {
  const { createCoin } = require('../world/coin');
  const coin = createCoin(), mint = { decimals: 0, supply: 100n };
  coin.update([{ w: 'a', units: 60n }, { w: 'b', units: 40n }], mint, 1000);
  assert.deepStrictEqual(coin.holders().map((h) => [h.w, h.rank, h.pct, h.since]), [['a', 1, 60, 1000], ['b', 2, 40, 1000]]);
  coin.update([{ w: 'a', units: 100n }], mint, 2000);
  assert.strictEqual(coin.find('b'), null);
  coin.update([{ w: 'a', units: 100n }, { w: 'b', units: 1n }], mint, 3000);
  assert.strictEqual(coin.find('b').since, 1000);
  coin.update([{ w: 'a', units: 100n }], mint, 4000);
  coin.update([{ w: 'a', units: 100n }], mint, 4000 + 11 * 60000);
  coin.update([{ w: 'b', units: 1n }], mint, 4000 + 12 * 60000);
  assert.strictEqual(coin.find('b').since, 4000 + 12 * 60000);
});
