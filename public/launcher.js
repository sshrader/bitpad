// The "Launch a coin" form. The launch itself is built and checked by launch-kit.js, which loads only when it is needed.
import { findWallet, connect, sign, NO_WALLET } from './wallet.js';
import { square } from './square.js';
import { png, dataUrl } from './art.js';

const $ = (id) => document.getElementById(id);
const form = $('launchForm'), log = $('log'), done = $('done');
let info = null, upload = null, seed = '';
// Set by the admin page's team launch: before(user) may refuse the launch, after(mint) runs once the coin exists.
export const hooks = {};
const teamWaiting = () => { try { return !!localStorage.getItem('teamFunded'); } catch (e) { return false; } };

const post = async (url, body, token) => {
  const r = await fetch(url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'The server replied ' + r.status);
  return data;
};
const link = (text, href) => { const a = document.createElement('a'); a.textContent = text; a.href = href; if (/^https:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
// One line in a log. Returns the function that reports how it ended.
export function step(label, to = log) {
  const li = document.createElement('li');
  li.textContent = label;
  to.append(li);
  return (status, detail, href) => {
    li.className = status;
    li.textContent = label + (detail ? ': ' + detail : '');
    if (href) li.append(' ', link('View', href));
  };
}

let kit = null;
export function loadKit() {
  kit = kit || new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/launch-kit.js';
    s.onload = () => resolve(window.LaunchKit);
    s.onerror = () => { kit = null; s.remove(); reject(new Error('The launcher did not load. Reload the page.')); };
    document.head.append(s);
  });
  return kit;
}

// The coin's picture is a rune stone worked out from a random number, unless the launcher uploads their own.
function roll() {
  seed = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
  upload = null;
  form.image.value = '';
  $('thumb').src = dataUrl(seed, '', { frame: true });
}
$('roll').addEventListener('click', roll);
form.image.addEventListener('change', async () => {
  upload = null;
  if (!form.image.files[0]) { $('thumb').src = dataUrl(seed, '', { frame: true }); return; }
  try { upload = await square(form.image.files[0]); $('thumb').src = upload; }
  catch (e) { form.image.value = ''; step(e.message)('err'); }
});
roll();

const GMGN = 'https://gmgn.ai/sol/token/';
// GMGN is opened in a tab made while the click still counts, or the browser would block it. The tab says what it waits for.
function waitingTab() {
  let tab = null;
  try {
    tab = window.open('about:blank', '_blank');
    tab.document.title = 'Waiting for your coin';
    tab.document.body.textContent = 'Approve the launch in your wallet. This tab then opens your coin on GMGN.';
  } catch (e) { /* blocked: the link after the launch still works */ }
  return tab;
}

// Asks the server to list a launched coin, with a button to try again if the network is slow to show it.
async function list(result, token, after) {
  const s = step('List the coin');
  done.replaceChildren();
  try {
    await post('/api/launch/listed', { mint: result.mint, signature: result.signature }, token);
    s('ok', 'Your coin is on the site');
    done.append(link('See your coin', '/c/' + result.mint));
    if (info.cluster === 'mainnet') done.append(link('Open in GMGN', GMGN + result.mint));
    if (after === 'coin') location.assign('/c/' + result.mint);
  } catch (e) {
    s('err', e.message);
    const again = document.createElement('button');
    again.type = 'button'; again.className = 'gold'; again.textContent = 'List my coin';
    again.addEventListener('click', () => { again.disabled = true; list(result, token, after); });
    done.append('Coin address: ' + result.mint + ' ', again);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  log.replaceChildren(); done.replaceChildren();
  const fields = $('fields');
  fields.disabled = true;
  let current = null, tab = null;
  const after = form.elements.after.value;
  const begin = (label) => (current = step(label));
  try {
    const wallet = findWallet();
    if (!wallet) throw new Error(NO_WALLET);
    if (typeof wallet.signAllTransactions !== 'function') throw new Error('This wallet cannot approve a launch. Use Phantom or Solflare.');
    const buy = Number(form.buy.value);
    if (!(buy >= 0 && buy <= info.maxBuy)) throw new Error('The first buy must be between 0 and ' + info.maxBuy + ' SOL.');
    const name = form.elements.name.value.trim(), symbol = form.symbol.value.trim();

    if (after === 'gmgn') tab = waitingTab();
    let s = begin('Connect wallet');
    const user = await connect(wallet);
    s('ok', user.slice(0, 4) + '...' + user.slice(-4));
    if (hooks.before) await hooks.before(user);
    else if (teamWaiting() && !confirm('You have funded team wallets, and they do NOT buy from this page. Use Team launch on /admin. Launch from here anyway?')) throw new Error('Not launched.');

    s = begin('Sign in (free, sends nothing)');
    const { nonce, message } = await post('/api/launch/challenge', { wallet: user });
    const signature = await sign(wallet, message);
    const { token } = await post('/api/launch/session', { wallet: user, nonce, signature });
    s('ok');

    s = begin('Save image and details');
    const image = upload || await png(seed, '', { frame: true }, 384);
    const { id, uri } = await post('/api/launch/metadata', { name, symbol, image, description: form.description.value, website: form.website.value, twitter: form.twitter.value }, token);
    s('ok');

    const LaunchKit = await loadKit();
    window.LAUNCH_DEVNET_PROXY = info.devnetProxy;
    const coins = [{ id, name, symbol, uri, buySol: buy }];
    const [result] = await LaunchKit.launchBatch({ cluster: info.cluster, wallet, user, programId: info.program, platformId: info.platformId, coins }, begin);
    if (result.ok && tab && !tab.closed) {
      try { tab.opener = null; } catch (e) { /* already cut */ }
      tab.location.href = GMGN + result.mint;
      tab = null;
    }
    const following = (result.ok || result.unknown) && hooks.after ? hooks.after(result.mint, user) : null;
    if (result.ok || result.unknown) await list(result, token, after);
    await following;
  } catch (e) {
    console.error(e);
    const text = e && e.code === 4001 ? 'You declined the request.' : (e && e.message) || String(e);
    // The kit marks its own failed steps; anything else is reported on the step that was running.
    if (!log.querySelector('li.err')) (current || step('Could not launch'))('err', text);
  } finally {
    if (tab) tab.close();   // the coin did not launch
    fields.disabled = false;
  }
});

(async () => {
  const net = $('net');
  try { info = await (await fetch('/api/launch/info')).json(); } catch (e) { net.textContent = 'The launcher is not answering. Reload the page.'; return; }
  if (!info.open) { net.textContent = 'Launching is closed right now.'; return; }
  if (info.cluster === 'devnet') {
    net.textContent = 'Devnet test mode: coins made here use free test SOL and are worth nothing. ';
    net.append(link('Get test SOL', 'https://faucet.solana.com'));
  } else net.textContent = 'Live on mainnet: launching spends real SOL and cannot be undone. Coins can lose all their value.';
  // GMGN only shows real coins, so there is nothing to open for a devnet one.
  if (info.cluster !== 'mainnet') {
    const gmgn = form.elements.after.querySelector('[value="gmgn"]');
    gmgn.disabled = true;
    gmgn.textContent += ' (mainnet only)';
  }
  info.maxBuy = Math.min(info.maxBuy, Number(form.dataset.maxBuy) || info.maxBuy);
  form.buy.max = info.maxBuy;
  $('fields').disabled = false;
})();
