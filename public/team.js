// The admin page's team launch. Wallet keys are made and kept in this tab only; the site is told their addresses, never
// their keys. The launch form below is the public one, with these wallets buying once the coin exists.
import { findWallet, connect, NO_WALLET } from './wallet.js';
import { step, loadKit, hooks } from './launcher.js';
import { $, el, short } from './ui.js';

const log = $('teamLog'), begin = (label) => step(label, log);
let kps = [], exported = false, token = '';

const api = async (method, body) => {
  const res = await fetch('/api/admin/team', { method, headers: { 'x-admin-token': token }, body: body && JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
};
// The kit builds wallets with its own copy of the Solana library.
async function ready() {
  const kit = await loadKit(), info = await (await fetch('/api/launch/info')).json();
  window.LAUNCH_DEVNET_PROXY = info.devnetProxy;
  return { kit, info };
}
async function adminWallet() {
  const wallet = findWallet();
  if (!wallet) throw new Error(NO_WALLET);
  return { wallet, user: await connect(wallet) };
}
const buyEach = () => Number($('teamSol').value);

function list(balances) {
  $('teamList').replaceChildren(...kps.map((k, i) => {
    const b = balances && balances[i];
    return el('li', k.publicKey.toBase58() + (b ? `: ${b.sol.toFixed(4)} SOL${b.tokens > 0n ? `, ${(Number(b.tokens) / 1e6).toLocaleString()} coins` : ''}` : ''));
  }));
}
async function refresh() {
  if (!kps.length) return;
  const { kit, info } = await ready();
  list(await kit.teamBalances({ cluster: info.cluster, kps, mint: $('teamMint').value.trim() }));
}
function act(button, work) {
  $(button).addEventListener('click', async () => {
    $(button).disabled = true;
    try { await work(); await refresh(); }
    catch (e) { begin(e && e.code === 4001 ? 'You declined the request.' : (e && e.message) || String(e))('err'); }
    finally { $(button).disabled = false; }
  });
}
async function needWallets() {
  if (!kps.length) throw new Error('Make or load the team wallets first.');
}

act('teamMake', async () => {
  if (kps.length && !confirm('Replace these wallets? Return their funds first, or keep the keys file.')) return;
  const { kit } = await ready(), count = Number($('teamCount').value);
  kit.checkTeamAmounts(count, buyEach());
  kps = Array.from({ length: count }, () => kit.newWallet());
  exported = false; list();
});
act('teamExport', async () => {
  await needWallets();
  const file = { note: 'Private keys. Anyone holding this file controls these wallets.', wallets: kps.map((k) => ({ address: k.publicKey.toBase58(), secretKey: Array.from(k.secretKey) })) };
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
  a.download = 'bitpad-team-wallets.json';
  a.click();
  URL.revokeObjectURL(a.href);
  exported = true;
});
$('teamLoad').addEventListener('change', async () => {
  try {
    const { kit } = await ready(), data = JSON.parse(await $('teamLoad').files[0].text());
    if (!Array.isArray(data.wallets) || !data.wallets.length || data.wallets.length > 3) throw new Error('That is not a team keys file.');
    kps = data.wallets.map((w) => kit.walletFrom(w.secretKey));
    exported = true;
    await api('POST', { wallets: kps.map((k) => k.publicKey.toBase58()) });
    await refresh();
  } catch (e) { kps = []; list(); begin(e.message)('err'); }
});
act('teamFund', async () => {
  await needWallets();
  if (!exported) throw new Error('Save the keys first. Without them, SOL in these wallets is lost if this tab closes.');
  if (!$('teamAgree').checked) throw new Error('Tick the box about team labels first.');
  const { kit, info } = await ready();
  kit.checkTeamAmounts(kps.length, buyEach());
  await api('POST', { wallets: kps.map((k) => k.publicKey.toBase58()) });   // labelled before any money moves
  const { wallet, user } = await adminWallet();
  log.replaceChildren();
  await kit.fundTeam({ cluster: info.cluster, wallet, user, kps, buyEach: buyEach() }, begin);
});

async function buy(mint, creator) {
  const { kit, info } = await ready();
  await kit.teamBuy({ cluster: info.cluster, programId: info.program, platformId: info.platformId, mint, creator, kps, buyEach: buyEach() }, begin);
}
async function giveBack(sell) {
  await needWallets();
  const mint = $('teamMint').value.trim(), { user } = await adminWallet(), { kit, info } = await ready();
  if (sell && !mint) throw new Error('Enter the coin address to sell.');
  if (!confirm(`${sell ? 'Sell every coin and send' : 'Send everything'} to ${short(user)}?`)) return;
  log.replaceChildren();
  await kit.teamReturn({ cluster: info.cluster, programId: info.program, platformId: info.platformId, mint, creator: user, kps, user, sell }, begin);
}
act('teamBuyNow', async () => {
  await needWallets();
  const mint = $('teamMint').value.trim();
  if (!mint) throw new Error('Enter the coin address.');
  const { user } = await adminWallet();   // the coin's creator
  log.replaceChildren();
  await buy(mint, user);
});
act('teamRefresh', needWallets);
act('teamSell', () => giveBack(true));
act('teamSend', () => giveBack(false));

addEventListener('beforeunload', (e) => { if (kps.length) { e.preventDefault(); e.returnValue = ''; } });

export async function showTeam(password) {
  token = password;
  let enabled = false;
  try { ({ enabled } = await api('GET')); } catch (e) { return; }
  $('teamBox').hidden = !enabled;
  if (!enabled) return;
  // With no wallets made, a launch here is an ordinary one. Once made, they must be funded before the launch starts.
  hooks.before = async () => {
    if (!kps.length) return;
    const { kit, info } = await ready();
    kit.checkTeamAmounts(kps.length, buyEach());
    const balances = await kit.teamBalances({ cluster: info.cluster, kps, mint: '' });
    if (balances.some((b) => b.sol < buyEach() + 0.01)) throw new Error('Fund the team wallets first (step 3).');
    await api('POST', { wallets: kps.map((k) => k.publicKey.toBase58()) });
  };
  hooks.after = async (mint, creator) => {
    $('teamMint').value = mint;
    if (!kps.length) return;
    log.replaceChildren();
    try { await buy(mint, creator); await refresh(); }
    catch (e) { begin(e.message)('err'); }
  };
}
