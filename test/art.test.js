'use strict';
const test = require('node:test');
const assert = require('node:assert');

test('a wallet keeps the same stone in a coin, and a coin\'s holders share a clan', async () => {
  const { traits, svg, RUNES, STYLES } = await import('../public/art.js');
  assert.strictEqual(svg('coinA', 'wallet1'), svg('coinA', 'wallet1'));
  assert.notStrictEqual(svg('coinA', 'wallet1'), svg('coinA', 'wallet2'));
  assert.notStrictEqual(svg('coinA', 'wallet1'), svg('coinB', 'wallet1'));
  const clan = traits('coinA', 'wallet1'), seen = new Set();
  for (let i = 0; i < 500; i++) {
    const t = traits('coinA', 'w' + i);
    assert.deepStrictEqual([t.style, t.glow, t.sky], [clan.style, clan.glow, clan.sky]);
    seen.add(svg('coinA', 'w' + i));
  }
  assert.strictEqual(seen.size, 500);
  const styles = new Set();
  for (let i = 0; i < 300; i++) {
    styles.add(traits('c' + i, 'w').style);
    assert.doesNotMatch(svg('c' + i, 'w' + i, { crown: i % 7 === 0, frame: i % 5 === 0 }), /NaN|undefined/);
  }
  assert.strictEqual(styles.size, STYLES.length);
  for (const name of ['Othala', 'Sowilo', 'Tiwaz', 'Algiz']) assert.ok(!RUNES.some((r) => r[0] === name));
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
