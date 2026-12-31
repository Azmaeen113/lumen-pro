// Screens for the two demo apps: pages/markets.html (V3) and pages/earn.html (Pro, V4).
// Money rules live in appengine.js. State stays in this browser. No real wallet is ever contacted.
import * as E from './appengine.js';

const root = document.querySelector('#app');
const APP = root.dataset.app; // 'markets' | 'earn'
const STORE = 'aave-demo-app';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let S = load();
const ui = { q: '', cat: 'All', sort: 'supplied', dir: -1, market: 'all', hideEmpty: false };
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (saved?.wallet && saved.bridged) return E.accrue(saved);
  } catch {}
  return E.fresh();
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch {} }

/* ---------- formatting ---------- */
const short = (v, d = 2) => {
  for (const [n, u] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (v >= n) return (v / n).toFixed(d) + u;
  return v.toFixed(d);
};
const usd = (v) => '$' + (Math.abs(v) >= 1e5 ? short(v) : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const num = (v) => (v >= 1e5 ? short(v) : v.toLocaleString('en-US', { maximumFractionDigits: v < 1 ? 6 : 4 }));
const pct = (v) => (v === 0 ? '0%' : v < 0.01 ? '<0.01%' : v.toFixed(2) + '%');
const hf = (h) => (h === Infinity ? '∞' : h > 100 ? '>100' : h.toFixed(2));
const hfCls = (h) => (h < 1.2 ? 'bad' : h < 1.6 ? 'mid' : 'good');
const ago = (t) => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`; };

/* ---------- small pieces ---------- */
const P = {
  search: 'm14 14 4 4M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12z', gear: 'M10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM10 2v2M10 16v2M2 10h2M16 10h2M4.300 4.300l1.500 1.500M14.200 14.200l1.500 1.500M4.300 15.700l1.500-1.500M14.200 5.800l1.500-1.500',
  swap: 'M4 7h11l-3-3M16 13H5l3 3', home: 'M3 9l7-6 7 6v8H3z', clock: 'M10 6v4l3 2M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z', pct: 'M4 16 16 4M6 6h.01M14 14h.01', coin: 'M10 6v8M7.500 8h4M8.500 12h4M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
  chart: 'M4 16V9M10 16V4M16 16v-5', globe: 'M3 10h14M10 3c4 4 4 10 0 14M10 3c-4 4-4 10 0 14M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z', vote: 'M4 11h12v5H4zM7 7l2 2 4-5', doc: 'M5 3h10v14H5zM8 7h4M8 11h4', help: 'M8 8a2 2 0 1 1 3 1.700c-.7.4-1 .8-1 1.800M10 14h.01M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z', bridge: 'M3 14V9a7 7 0 0 1 14 0v5M3 14h3v-4M17 14h-3v-4',
};
const ic = (n) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${P[n]}" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const MARK = '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#aave-mark"/></svg>';
const tok = (sym, cls = '') => { const a = E.ASSETS[sym]; return `<span class="tk ${cls}" style="--c:${a.color}" aria-hidden="true">${a.glyph}</span>`; };
const wait = (msg, sub = '') => `<div class="empty"><b>${msg}</b>${sub ? `<p>${sub}</p>` : ''}</div>`;
const needWallet = () => `<div class="empty">${MARK}<b>Connect the demo wallet</b><p>Try every feature with play money. No real wallet or funds are used.</p><button class="b b--w" data-do="connect">Connect demo wallet</button></div>`;
// steady example history for the small charts, ending at today's rate
function history(seed, end, n = 24) {
  let x = [...seed].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 99991, 7);
  const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
  const out = [end];
  for (let i = 1; i < n; i++) out.unshift(Math.max(0.01, out[0] * (1 + (rnd() - 0.48) * 0.16)));
  return out;
}
function spark(seed, end, w = 120, h = 40, area = false) {
  const v = history(seed, end, area ? 40 : 24), lo = Math.min(...v), hi = Math.max(...v);
  const d = v.map((p, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * w).toFixed(1)} ${(h - 3 - ((p - lo) / (hi - lo || 1)) * (h - 8)).toFixed(1)}`).join('');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${area ? `<path d="${d}V${h}H0Z" fill="#998fff" opacity=".14"/>` : ''}<path d="${d}" fill="none" stroke="#998fff" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
const total = (book, app) => Object.entries(book).reduce((t, [k, v]) => { const [m, sym] = k.split(':'); return E.MARKETS[m]?.app === app || !app ? t + v * E.ASSETS[sym].price : t; }, 0);
const pools = (market) => E.MARKETS[market].list.map((s) => E.pool(market, s));
const sums = (list) => list.reduce((t, p) => ({ in: t.in + p.supplied * p.price, out: t.out + p.borrowed * p.price }), { in: 0, out: 0 });
const go = (h) => { if (location.hash === '#' + h) draw(); else location.hash = h; };
const route = () => (location.hash.slice(1) || (APP === 'markets' ? 'markets' : 'earn')).split('/');

/* ---------- Markets app screens ---------- */
const stat = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
const COLS = [['name', 'Asset'], ['supplied', 'Total supplied'], ['supplyApy', 'Supply APY'], ['borrowed', 'Total borrowed'], ['borrowApy', 'Borrow APY'], ['liquidity', 'Available']];
function rowsHtml() {
  const q = ui.q.toLowerCase();
  const val = (p) => (ui.sort === 'name' ? p.name : ['supplied', 'borrowed', 'liquidity'].includes(ui.sort) ? p[ui.sort] * p.price : p[ui.sort]);
  const list = pools('v3').filter((p) => (ui.cat === 'All' || p.cat === ui.cat) && (p.name + p.sym).toLowerCase().includes(q))
    .sort((a, b) => (ui.sort === 'name' ? a.name.localeCompare(b.name) : val(a) - val(b)) * ui.dir);
  const two = (v, price) => (v ? `<b>${short(v)}</b><small>$${short(v * price)}</small>` : '—');
  return list.length ? list.map((p) => `<tr data-go="asset/${p.sym}"><td><span class="as">${tok(p.sym)}<span><b>${p.name}</b><small>${p.sym}</small></span></span></td><td>${two(p.supplied, p.price)}</td><td><b>${pct(p.supplyApy)}</b></td><td>${two(p.borrowed, p.price)}</td><td>${p.borrowApy ? `<b>${pct(p.borrowApy)}</b>` : '—<small>Not borrowable</small>'}</td><td>${p.borrowApy ? two(p.liquidity, p.price) : '—'}</td><td><a class="b" href="#asset/${p.sym}" aria-label="${p.name} details">Details</a></td></tr>`).join('') : `<tr><td colspan="7">${wait('No assets found', 'Try another name or category.')}</td></tr>`;
}
const head = () => COLS.map(([k, l]) => `<th aria-sort="${ui.sort === k ? (ui.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${k}">${l}<i>${ui.sort === k ? (ui.dir > 0 ? '↑' : '↓') : '↕'}</i></button></th>`).join('') + '<th></th>';
const savingsBar = (label) => `<div class="save"><span class="tk tk--xl" style="--c:#12c84f" aria-hidden="true">L</span><div><b>Earn with sLUSD</b><small>LUSD yield, withdraw at any time.</small></div>${stat('Total deposited', '$318.40M')}${stat('APY', pct(E.SAVE_APY))}${label}</div>`;
const marketHero = () => { const t = sums(pools('v3')); return `<section class="hero"><div><h1><span class="tk" style="--c:#6f7cba" aria-hidden="true">Ξ</span>Core <em>V3</em></h1><p>Supply and borrow the widest range of assets on aave.</p></div>${stat('Total market size', '$' + short(t.in))}${stat('Total available', '$' + short(t.in - t.out))}${stat('Total borrows', '$' + short(t.out))}</section>`; };
const V = {
  markets: () => `${marketHero()}<div class="wrap">${savingsBar('<a class="b" href="#savings">View details</a>')}
    <div class="tools"><label class="find">${ic('search')}<input type="search" placeholder="Search asset name or symbol" aria-label="Search assets" value="" data-q></label><select aria-label="Category" data-cat>${['All', 'Stablecoins', 'ETH', 'BTC', 'Other'].map((c) => `<option value="${c}"${c === ui.cat ? ' selected' : ''}>${c === 'All' ? 'All categories' : c}</option>`).join('')}</select></div>
    <div class="tablebox"><table class="mk"><thead><tr>${head()}</tr></thead><tbody data-rows>${rowsHtml()}</tbody></table></div>
    <details class="closed"><summary>Restricted assets</summary><p>These older assets can only be repaid or withdrawn: Legacy LUSD, Wrapped LINK v1.</p></details></div>`,

  dashboard: () => {
    const a = E.account(S, 'v3');
    const top = `<section class="hero"><div><h1>Dashboard</h1><p>Your positions on the Core market.</p></div>${stat('Net worth', usd(a.net))}${stat('Net APY', `${a.netApy.toFixed(2)}%`)}<div><small>Health factor</small><b class="${hfCls(a.health)}">${hf(a.health)}</b></div></section>`;
    if (!S.connected) return `${top}<div class="wrap">${needWallet()}</div>`;
    const mine = (get, act, other, rate) => pools('v3').filter((p) => get(S, 'v3', p.sym) > 0).map((p) => `<li>${tok(p.sym)}<span><b>${p.sym}</b><small>${pct(p[rate])} APY</small></span><span class="r"><b>${num(get(S, 'v3', p.sym))}</b><small>${usd(get(S, 'v3', p.sym) * p.price)}</small></span><button class="b" data-act="${other}" data-m="v3" data-s="${p.sym}">${other === 'withdraw' ? 'Withdraw' : 'Repay'}</button></li>`).join('');
    const mineIn = mine(E.supplied, 'supply', 'withdraw', 'supplyApy'), mineOut = mine(E.owed, 'borrow', 'repay', 'borrowApy');
    const toSupply = pools('v3').filter((p) => S.wallet[p.sym] > 0), toBorrow = pools('v3').filter((p) => p.borrowApy);
    return `${top}<div class="wrap two">
      <section class="panel"><h2>Your supplies <small>${usd(a.collateral)}</small></h2>${mineIn ? `<ul class="list">${mineIn}</ul>` : wait('Nothing supplied yet')}</section>
      <section class="panel"><h2>Your borrows <small>${usd(a.debt)}</small></h2>${mineOut ? `<ul class="list">${mineOut}</ul>` : wait('Nothing borrowed yet')}</section>
      <section class="panel"><h2>Assets to supply</h2><ul class="list">${toSupply.map((p) => `<li>${tok(p.sym)}<span><b>${p.sym}</b><small>${pct(p.supplyApy)} APY</small></span><span class="r"><b>${num(S.wallet[p.sym])}</b><small>In wallet</small></span><button class="b b--w" data-act="supply" data-m="v3" data-s="${p.sym}">Supply</button></li>`).join('')}</ul></section>
      <section class="panel"><h2>Assets to borrow <small>${usd(a.free)} available</small></h2><ul class="list">${toBorrow.map((p) => `<li>${tok(p.sym)}<span><b>${p.sym}</b><small>${pct(p.borrowApy)} APY</small></span><span class="r"><b>${num(E.maxFor(S, 'borrow', 'v3', p.sym))}</b><small>Available</small></span><button class="b b--w" data-act="borrow" data-m="v3" data-s="${p.sym}"${a.free > 0.01 ? '' : ' disabled'}>Borrow</button></li>`).join('')}</ul></section>
      ${activity()}</div>`;
  },

  savings: () => `<section class="hero"><div><h1>Savings</h1><p>Deposit LUSD and earn the savings rate. No lockup.</p></div>${stat('Savings rate', pct(E.SAVE_APY))}${stat('Your savings', usd(S.saved))}${stat('Earning per year', usd((S.saved * E.SAVE_APY) / 100))}</section>
    <div class="wrap two"><section class="panel"><h2>sLUSD rate <small>Example history</small></h2><div class="big">${spark('sLUSD', E.SAVE_APY, 500, 220, true)}</div></section>
    <section class="panel"><h2>Your balance</h2>${S.connected ? `<p class="huge">${S.saved.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 6 })} <small>LUSD</small></p><p class="dim">In wallet: ${num(S.wallet.LUSD || 0)} LUSD</p><div class="row"><button class="b b--w b--l" data-act="save">Deposit</button><button class="b b--l" data-act="unsave"${S.saved ? '' : ' disabled'}>Withdraw</button></div>` : needWallet()}</section></div>`,

  asset: (sym) => {
    if (!E.MARKETS.v3.list.includes(sym)) return V.markets();
    const p = E.pool('v3', sym), use = p.borrowed / p.supplied;
    const line = (l, v) => `<li><span>${l}</span><b>${v}</b></li>`;
    return `<section class="hero"><div><a class="back" href="#markets">‹ Markets</a><h1>${tok(sym)}${p.name} <em>${sym}</em></h1></div>${stat('Reserve size', '$' + short(p.supplied * p.price))}${stat('Available', '$' + short(p.liquidity * p.price))}${stat('Used', pct(use * 100))}${stat('Example price', usd(p.price))}</section>
      <div class="wrap side"><div><section class="panel"><h2>Supply <small>${pct(p.supplyApy)} APY</small></h2><div class="big">${spark(sym + 's', p.supplyApy || 0.01, 600, 200, true)}</div><ul class="facts">${line('Total supplied', `${short(p.supplied)} ${sym}`)}${line('Maximum loan to value', pct(p.ltv * 100))}${line('Liquidation threshold', pct(p.lt * 100))}${line('Can be collateral', p.lt ? 'Yes' : 'No')}</ul></section>
      ${p.borrowApy ? `<section class="panel"><h2>Borrow <small>${pct(p.borrowApy)} APY</small></h2><div class="big">${spark(sym + 'b', p.borrowApy, 600, 200, true)}</div><ul class="facts">${line('Total borrowed', `${short(p.borrowed)} ${sym}`)}${line('Rate type', 'Variable')}</ul></section>` : ''}</div>
      <section class="panel yours"><h2>Your info</h2>${S.connected ? `<ul class="facts">${line('In wallet', num(S.wallet[sym] || 0))}${line('Supplied', num(E.supplied(S, 'v3', sym)))}${line('Borrowed', num(E.owed(S, 'v3', sym)))}${line('You can borrow', num(E.maxFor(S, 'borrow', 'v3', sym)))}</ul><div class="row"><button class="b b--w b--l" data-act="supply" data-m="v3" data-s="${sym}">Supply</button>${p.borrowApy ? `<button class="b b--l" data-act="borrow" data-m="v3" data-s="${sym}">Borrow</button>` : ''}</div>` : needWallet()}</section></div>`;
  },

  /* ---------- Pro screens ---------- */
  earn: () => {
    const t = sums(proPools());
    return `<div class="ph"><div><h1>Earn</h1><p>Supply assets and earn from borrowers.</p></div>${stat('Total deposits', '$' + short(t.in))}</div>${filters('Filter assets')}<div data-rows>${groupsHtml()}</div>`;
  },
  borrow: () => {
    const t = sums(proPools());
    return `<div class="ph"><div><h1>Borrow</h1><p>Borrow against the collateral you hold in each market.</p></div>${stat('Total deposits', '$' + short(t.in))}${stat('Total loans', '$' + short(t.out))}</div>${filters('Filter assets')}<div data-rows>${borrowHtml()}</div>`;
  },
  home: () => {
    const ms = proMarkets(), worth = total(S.supply, 'earn') - total(S.debt, 'earn');
    return `<div class="ph"><div><h1>Home</h1><p>Everything you hold in aave Pro.</p></div>${stat('Net worth', usd(worth))}${stat('Supplied', usd(total(S.supply, 'earn')))}${stat('Borrowed', usd(total(S.debt, 'earn')))}</div>${!S.connected ? needWallet() : ms.map((m) => {
      const a = E.account(S, m), hold = E.MARKETS[m].list.filter((s) => E.supplied(S, m, s) || E.owed(S, m, s));
      return `<section class="panel"><h2>${E.MARKETS[m].name} <small>Health <span class="${hfCls(a.health)}">${hf(a.health)}</span></small></h2>${hold.length ? `<ul class="list">${hold.flatMap((s) => [[E.supplied(S, m, s), 'Supplied', 'withdraw', 'Withdraw'], [E.owed(S, m, s), 'Borrowed', 'repay', 'Repay']].filter(([v]) => v).map(([v, l, act, b]) => `<li>${tok(s)}<span><b>${s}</b><small>${l}</small></span><span class="r"><b>${num(v)}</b><small>${usd(v * E.ASSETS[s].price)}</small></span><button class="b" data-act="${act}" data-m="${m}" data-s="${s}">${b}</button></li>`)).join('')}</ul>` : wait('No positions here yet')}</section>`;
    }).join('') + walletPanel()}`;
  },
  activity: () => `<div class="ph"><div><h1>Activity</h1><p>What you have done in this demo.</p></div></div>${S.connected ? activity() : needWallet()}`,
};
const proMarkets = () => Object.keys(E.MARKETS).filter((m) => E.MARKETS[m].app === 'earn');
const proPools = () => proMarkets().flatMap(pools);
const walletPanel = () => `<section class="panel"><h2>Wallet <small>${usd(Object.entries(S.wallet).reduce((t, [s, v]) => t + v * E.ASSETS[s].price, 0))}</small></h2><ul class="list">${Object.entries(S.wallet).map(([s, v]) => `<li>${tok(s)}<span><b>${s}</b><small>${E.ASSETS[s].name}</small></span><span class="r"><b>${num(v)}</b><small>${usd(v * E.ASSETS[s].price)}</small></span></li>`).join('') || `<li>${wait('Wallet is empty')}</li>`}</ul></section>`;
const activity = () => `<section class="panel wide"><h2>Activity</h2>${S.log.length ? `<ul class="list">${S.log.map((l) => `<li><span><b>${l.text}</b><small>${ago(l.at)}</small></span><span class="r"><b>${usd(l.value)}</b></span></li>`).join('')}</ul>` : wait('No activity yet')}</section>`;
const filters = (ph) => `<div class="tools"><div class="chips" role="group" aria-label="Market">${[['all', 'All markets'], ...proMarkets().map((m) => [m, E.MARKETS[m].name])].map(([m, n]) => `<button data-market="${m}" aria-pressed="${ui.market === m}">${n}</button>`).join('')}</div><select aria-label="Category" data-cat>${['All', 'Stablecoins', 'ETH', 'BTC', 'Other'].map((c) => `<option value="${c}"${c === ui.cat ? ' selected' : ''}>${c === 'All' ? 'All categories' : c}</option>`).join('')}</select><label class="find">${ic('search')}<input type="search" placeholder="${ph}" aria-label="${ph}" data-q></label></div>`;
const shown = (p) => (ui.market === 'all' || p.market === ui.market) && (ui.cat === 'All' || p.cat === ui.cat) && (p.name + p.sym).toLowerCase().includes(ui.q.toLowerCase());
function groupsHtml() {
  const list = proPools().filter((p) => shown(p) && p.supplyApy), by = Object.groupBy ? Object.groupBy(list, (p) => p.sym) : list.reduce((o, p) => ((o[p.sym] ||= []).push(p), o), {});
  const syms = Object.keys(by).sort((a, b) => by[b].reduce((t, p) => t + p.supplied * p.price, 0) - by[a].reduce((t, p) => t + p.supplied * p.price, 0));
  return syms.map((s) => `<section class="grp"><h2>${tok(s)}${E.ASSETS[s].name} <small>${s}</small></h2><div class="cards">${by[s].sort((a, b) => b.supplyApy - a.supplyApy).map((p) => { const mine = E.supplied(S, p.market, s); return `<button class="card" data-act="supply" data-m="${p.market}" data-s="${s}"><span class="card__m">${E.MARKETS[p.market].name}</span><span class="card__a"><small>Supply APY</small><b>${pct(p.supplyApy)}</b>${spark(p.market + s, p.supplyApy)}</span><span class="card__r"><small>Total deposits</small><b>$${short(p.supplied * p.price)}</b></span><span class="card__r"><small>${mine ? 'Your deposit' : 'Backed by'}</small>${mine ? `<b class="good">${num(mine)} ${s}</b>` : `<span class="stack">${E.MARKETS[p.market].list.filter((x) => E.ASSETS[x].lt && x !== s).slice(0, 4).map((x) => tok(x, 'tk--s')).join('')}</span>`}</span></button>`; }).join('')}</div></section>`).join('') || wait('No assets found', 'Try another market, category or name.');
}
function borrowHtml() {
  return proMarkets().filter((m) => ui.market === 'all' || ui.market === m).map((m) => {
    const list = pools(m).filter((p) => shown(p) && p.borrowApy), a = E.account(S, m);
    if (!list.length) return '';
    return `<section class="grp"><h2>${E.MARKETS[m].name} market <small>${S.connected ? `You can borrow ${usd(a.free)}` : ''}</small></h2><div class="tablebox"><table class="mk pro"><thead><tr><th>Borrow</th><th>Your loan</th><th>Borrow APY</th><th>Total borrows</th><th>Liquidity</th><th></th></tr></thead><tbody>${list.map((p) => `<tr><td><span class="as">${tok(p.sym)}<span><b>${p.name}</b><small>${p.sym}</small></span></span></td><td>${E.owed(S, m, p.sym) ? `<b>${num(E.owed(S, m, p.sym))}</b><small>${usd(E.owed(S, m, p.sym) * p.price)}</small>` : '—'}</td><td><b>${pct(p.borrowApy)}</b></td><td>$${short(p.borrowed * p.price)}</td><td>$${short(p.liquidity * p.price)}</td><td><button class="b" data-act="borrow" data-m="${m}" data-s="${p.sym}">Borrow</button></td></tr>`).join('')}</tbody></table></div></section>`;
  }).join('') || wait('No assets found', 'Try another market, category or name.');
}

/* ---------- frames ---------- */
const NAV = APP === 'markets' ? [['dashboard', 'Dashboard'], ['markets', 'Markets'], ['savings', 'Savings']] : [['home', 'Home', 'home'], ['activity', 'Activity', 'clock'], ['earn', 'Earn', 'pct'], ['borrow', 'Borrow', 'coin']];
const link = ([h, t, i]) => `<a href="#${h}" data-nav="${h}">${i ? ic(i) : ''}${t}</a>`;
const ext = ([h, t, i]) => `<a href="${h}">${i ? ic(i) : ''}${t}</a>`;
const WALLETS = [
  ['metamask', 'MetaMask', '#f6851b', 'M'], ['coinbase', 'Coinbase Wallet', '#0052ff', 'C'], ['trust', 'Trust Wallet', '#3375bb', 'T'], ['binance', 'Binance Wallet', '#f0b90b', 'B'],
  ['walletconnect', 'WalletConnect', '#3b99fc', 'W'], ['rabby', 'Rabby', '#7084ff', 'R'], ['okx', 'OKX Wallet', '#111', 'O'], ['phantom', 'Phantom', '#ab9ff2', 'P'],
  ['rainbow', 'Rainbow', '#f1517b', 'R'], ['ledger', 'Ledger', '#222', 'L'], ['safe', 'Safe', '#12 a45a'.replace(' ',''), 'S'], ['other', 'Browser wallet', '#6b7280', '+'],
];
const MOCK_WALLETS = APP === 'markets'
  ? Array.from({ length: 615 }, (_, i) => [`preview-${i + 1}`, `Mock wallet ${String(i + 1).padStart(3, '0')}`])
  : [];
const NETWORKS = [
  ['ethereum', 'Ethereum', '#627eea', 'E'], ['polygon', 'Polygon', '#8247e5', 'P'], ['arbitrum', 'Arbitrum', '#28a0f0', 'A'], ['optimism', 'Optimism', '#ff0420', 'O'],
  ['base', 'Base', '#0052ff', 'B'], ['avalanche', 'Avalanche', '#e84142', 'A'], ['bnb', 'BNB Chain', '#f0b90b', 'B'], ['gnosis', 'Gnosis', '#133629', 'G'],
  ['scroll', 'Scroll', '#ffd9a0', 'S'], ['zksync', 'zkSync Era', '#8c8dfc', 'Z'], ['linea', 'Linea', '#61dfff', 'L'], ['sonic', 'Sonic', '#1a1a2e', 'S'],
];
const wtok = (c, g) => `<span class="wtk" style="--c:${c}" aria-hidden="true">${g}</span>`;
const walletOptions = (query = '') => {
  const q = query.trim().toLowerCase();
  const matches = WALLETS.filter(([id, name]) => `${id} ${name}`.toLowerCase().includes(q));
  const previews = MOCK_WALLETS.filter(([id, name]) => `${id} ${name}`.toLowerCase().includes(q));
  const options = [
    ...matches.map(([id, name, c, g]) => `<button class="wopt" data-w="${id}">${wtok(c, g)}<b>${name}</b></button>`),
    ...previews.map(([, name]) => `<button class="wopt wopt--preview" disabled>${wtok('#9aa0aa', 'M')}<span class="wopt__meta"><b>${name}</b><small>Mockup only</small></span></button>`),
  ];
  return options.length
    ? options.join('')
    : '<p class="wallet-empty" role="status">No wallet entries match your search.</p>';
};
const netById = (id) => NETWORKS.find((n) => n[0] === id) || NETWORKS[0];
const netBtn = () => { const [, name, c, g] = netById(S.network); return `<button class="b bnet" data-do="network" aria-label="Network: ${name}">${wtok(c, g)}<span class="bnet__n">${name}</span><i>⌄</i></button>`; };
const walletBtn = () => (S.connected ? `<button class="b" data-do="account"><i class="dot"></i>${S.wallet_name || "Wallet"}</button>` : '<button class="b b--w" data-do="connect">Connect Wallet</button>');
const foot = '<footer class="foot"><nav><a href="https://aavee.io/pages/legal.html">Terms</a><a href="https://aavee.io/pages/legal.html">Privacy</a><a href="https://aavee.io/pages/docs.html">Docs</a><a href="https://aavee.io/pages/faqs.html">FAQs</a><a href="https://aavee.io/pages/help.html">Get Support</a><button data-do="privacy">Manage analytics</button></nav><p>Fictional demo. Balances, prices and rates are not real.</p></footer>';
function frame() {
  root.innerHTML = APP === 'markets'
    ? `<div class="ann" data-ann><span>${MARK}aave App is available on iOS and Android <a href="app.html">Get the app ↗</a></span><button data-do="ann" aria-label="Dismiss">×</button></div>
      <header class="top"><a class="brand" href="https://aavee.io/" aria-label="aave home">${MARK}aave</a><nav aria-label="App">${NAV.map(link).join('')}<details class="more"><summary>More</summary><div>${[['https://aavee.io/pages/insights.html', 'Insights'], ['https://aavee.io/pages/governance.html', 'Governance'], ['https://aavee.io/pages/docs.html', 'Docs'], ['https://aavee.io/pages/faqs.html', 'FAQs']].map(ext).join('')}</div></details></nav><div class="acts"><a class="b" href="https://pro.aavee.io/">aave V4 ↗</a><button class="b" data-do="swap">${ic('swap')}Swap</button><button class="b" data-do="bridge">${ic('bridge')}Bridge LUSD</button><span data-netbtn></span><span data-wallet></span><button class="b b--i" data-do="settings" aria-label="Settings">${ic('gear')}</button></div></header><main data-view></main>${foot}`
    : `<div class="proapp"><aside><a class="brand" href="https://aavee.io/" aria-label="aave home">${MARK}aave <em>PRO</em></a><nav aria-label="App">${NAV.slice(0, 2).map(link).join('')}<h3>Explore</h3>${NAV.slice(2).map(link).join('')}<button data-do="swap">${ic('swap')}Swap</button><h3>Protocol</h3>${[['https://aavee.io/pages/insights.html', 'Insights', 'chart'], ['https://aavee.io/pages/v3.html', 'Protocol', 'globe'], ['https://aavee.io/pages/governance.html', 'Governance', 'vote'], ['https://aavee.io/pages/docs.html', 'Developer Docs', 'doc']].map(ext).join('')}<h3>Support</h3>${[['https://aavee.io/pages/help.html', 'Help', 'help']].map(ext).join('')}</nav><a class="tip" href="https://app.aavee.io/"><b>Looking for V3?</b><small>Open the Core market</small></a></aside><div class="body"><header class="ptop"><span class="demo">Demo mode</span><span data-netbtn></span><span data-wallet></span><button class="b b--i" data-do="settings" aria-label="Settings">${ic('gear')}</button></header><main data-view></main>${foot}</div></div>`;
}
function draw() {
  const [name, arg] = route();
  const view = Object.hasOwn(V, name) && (NAV.some(([h]) => h === name) || (APP === 'markets' && name === 'asset')) ? name : NAV[APP === 'markets' ? 1 : 2][0];
  $('[data-view]').innerHTML = V[view](arg);
  $$('[data-q]').forEach((i) => { i.value = ui.q; });
  $$('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === (view === 'asset' ? 'markets' : view)));
  $('[data-wallet]').innerHTML = walletBtn();
  const nb = $('[data-netbtn]'); if (nb) nb.innerHTML = netBtn();
}
const redrawRows = () => { const b = $('[data-rows]'); if (b) b.innerHTML = APP === 'markets' ? rowsHtml() : route()[0] === 'borrow' ? borrowHtml() : groupsHtml(); };

/* ---------- dialogs ---------- */
const dlg = document.createElement('dialog');
dlg.className = 'dlg';
document.body.append(dlg);
let form = null; // { kind, act, market, sym, from, to, exact }
const openDlg = (title, body) => { dlg.innerHTML = `<header><h2>${title}</h2><button data-do="close" aria-label="Close">×</button></header>${body}`; if (!dlg.open) dlg.showModal(); };
const closeDlg = () => { form = null; dlg.close(); };
dlg.addEventListener('close', () => { form = null; });
dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDlg(); });
let toastTimer;
function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
}
const floor = (v) => { const d = v >= 1000 ? 2 : 6; return String(Math.floor(v * 10 ** d) / 10 ** d); };
const PAIRS = { supply: ['supply', 'withdraw'], withdraw: ['supply', 'withdraw'], borrow: ['borrow', 'repay'], repay: ['borrow', 'repay'], save: ['save', 'unsave'], unsave: ['save', 'unsave'] };
const LABEL = { supply: 'Supply', withdraw: 'Withdraw', borrow: 'Borrow', repay: 'Repay', save: 'Deposit', unsave: 'Withdraw' };
const amountBox = (coin, name) => `<label class="amt"><span>${name}</span><div><input inputmode="decimal" autocomplete="off" placeholder="0.00" data-amount>${coin}</div><small><span data-worth>$0.00</span><button type="button" data-do="max">Max <b data-max></b></button></small></label>`;
const coinPick = (which, sel, list) => `<select data-pick="${which}" aria-label="${which === 'from' ? 'From' : 'To'}">${list.map((s) => `<option${s === sel ? ' selected' : ''}>${s}</option>`).join('')}</select>`;
function actDialog(act, market, sym) {
  if (!S.connected) return connectDialog();
  form = { kind: 'act', act, market, sym };
  const coin = sym || 'LUSD', where = market ? ` · ${E.MARKETS[market].name}` : '';
  openDlg(`${coin}${where}`, `<div class="tabs" role="tablist">${PAIRS[act].map((a) => `<button role="tab" aria-selected="${a === act}" data-act="${a}" data-m="${market || ''}" data-s="${sym || ''}">${LABEL[a]}</button>`).join('')}</div>${amountBox(`<b>${tok(coin, 'tk--s')}${coin}</b>`, 'Amount')}<ul class="facts" data-facts></ul><p class="err" data-err role="alert"></p><button class="b b--w b--l" data-do="submit">${LABEL[act]} ${coin}</button>`);
  refresh();
}
function swapDialog(from = 'USDC', to = 'ETH') {
  if (!S.connected) return connectDialog();
  form = { kind: 'swap', from, to };
  const list = Object.keys(E.ASSETS);
  openDlg('Swap', `${amountBox(coinPick('from', from, list), 'You pay')}<button class="flip" data-do="flip" aria-label="Switch direction">↓</button><div class="amt"><span>You receive</span><div><output data-out>0.00</output>${coinPick('to', to, list)}</div></div><ul class="facts" data-facts></ul><p class="err" data-err role="alert"></p><button class="b b--w b--l" data-do="submit">Swap</button>`);
  refresh();
}
function bridgeDialog(from = 'Ethereum', to = 'Base') {
  if (!S.connected) return connectDialog();
  form = { kind: 'bridge', from, to };
  const nets = ['Ethereum', 'Base', 'Arbitrum'];
  openDlg('Bridge LUSD', `<div class="nets"><label>From${coinPick('from', from, nets)}</label><button class="flip" data-do="flip" aria-label="Switch direction">→</button><label>To${coinPick('to', to, nets)}</label></div>${amountBox(`<b>${tok('LUSD', 'tk--s')}LUSD</b>`, 'Amount')}<ul class="facts" data-facts></ul><p class="err" data-err role="alert"></p><button class="b b--w b--l" data-do="submit">Bridge</button>`);
  refresh();
}
const connectDialog = () => {
  const count = WALLETS.length + MOCK_WALLETS.length;
  const note = MOCK_WALLETS.length
    ? `Mockup only: ${count} entries are shown for layout and search testing. Only ${WALLETS.length} are simulated choices; the other ${MOCK_WALLETS.length} are placeholders and cannot connect.`
    : `Choose from ${WALLETS.length} simulated wallet options. This demo never connects to a real wallet or handles funds.`;
  openDlg('Connect a wallet', `<p class="dim">${note}</p><label class="wallet-search">${ic('search')}<input type="search" data-wallet-search aria-label="Search wallet mockup entries" placeholder="Search among ${count} wallet entries" autocomplete="off"></label><div class="wgrid" data-wallet-results>${walletOptions()}</div>`);
};
const networkDialog = () => openDlg('Select a network', `<p class="dim">Choose the network to view. Example networks for this demo.</p><div class="wgrid">${NETWORKS.map(([id, name, c, g]) => `<button class="wopt${S.network === id ? ' is-on' : ''}" data-net="${id}">${wtok(c, g)}<b>${name}</b></button>`).join('')}</div>`);
const connectWith = (id) => { const w = WALLETS.find((x) => x[0] === id); S.connected = true; S.wallet_name = w[1]; save(); closeDlg(); draw(); toast(`Connected with ${w[1]}`); };
const setNetwork = (id) => { S.network = id; save(); closeDlg(); draw(); toast(`Switched to ${netById(id)[1]}`); };
const accountDialog = () => openDlg(S.wallet_name || 'Wallet', `<div class="winfo">${wtok('#998fff', (S.wallet_name || 'W')[0])}<div><b>${S.wallet_name || 'Wallet'}</b><small>0x7c…a91e · ${netById(S.network)[1]}</small></div></div>${walletPanel()}<div class="row"><button class="b b--l" data-do="logout">Disconnect</button><button class="b b--l" data-do="reset">Reset demo</button></div>`);
const settingsDialog = () => openDlg('Settings', '<p class="dim">Your demo balances are saved in this browser only.</p><div class="row"><button class="b b--l" data-do="privacy">Manage analytics</button><button class="b b--l" data-do="reset">Reset demo</button></div>');

const formMax = () => (form.kind === 'act' ? E.maxFor(S, form.act, form.market, form.sym) : form.kind === 'swap' ? S.wallet[form.from] || 0 : E.onNetwork(S, form.from));
const readAmount = () => form.exact ?? Number($('[data-amount]', dlg).value.replace(/,/g, '') || 0);
const run = (s, v) => (form.kind === 'act' ? E.act(s, form.act, form.market, form.sym, v) : form.kind === 'swap' ? E.swap(s, form.from, form.to, v) : E.bridge(s, form.from, form.to, v));
function refresh() {
  if (!form || !dlg.open) return;
  const v = readAmount(), max = formMax(), coin = form.kind === 'act' ? form.sym || 'LUSD' : form.kind === 'swap' ? form.from : 'LUSD';
  $('[data-max]', dlg).textContent = num(max);
  $('[data-worth]', dlg).textContent = usd((v || 0) * E.ASSETS[coin].price);
  const facts = [];
  let after = null, err = '';
  try { if (v) after = run(structuredClone(S), v); } catch (e) { err = e.message; }
  if (form.kind === 'act') {
    if (form.market) {
      const p = E.pool(form.market, form.sym), was = E.account(S, form.market).health;
      facts.push([PAIRS[form.act][0] === 'supply' ? 'Supply APY' : 'Borrow APY', pct(PAIRS[form.act][0] === 'supply' ? p.supplyApy : p.borrowApy)]);
      facts.push(['Health factor', `<span class="${hfCls(was)}">${hf(was)}</span>${after ? ` → <span class="${hfCls(E.account(after, form.market).health)}">${hf(E.account(after, form.market).health)}</span>` : ''}`]);
      if (form.act === 'borrow' && !max) err = E.pool(form.market, form.sym).borrowApy ? (E.account(S, form.market).collateral ? 'You have reached your borrow limit in this market' : `Supply collateral in the ${E.MARKETS[form.market].name} market first`) : 'This asset cannot be borrowed';
    } else facts.push(['Savings rate', pct(E.SAVE_APY)], ['Earning per year', usd(((after ? after.saved : S.saved) * E.SAVE_APY) / 100)]);
  }
  if (form.kind === 'swap') {
    $('[data-out]', dlg).textContent = v > 0 ? num(E.quote(form.from, form.to, v)) : '0.00';
    facts.push(['Rate', `1 ${form.from} = ${num(E.ASSETS[form.from].price / E.ASSETS[form.to].price)} ${form.to}`], ['Fee', '0.05%']);
  }
  if (form.kind === 'bridge') facts.push([`On ${form.from}`, `${num(E.onNetwork(S, form.from))} LUSD`], [`On ${form.to}`, `${num(E.onNetwork(S, form.to))} LUSD`]);
  $('[data-facts]', dlg).innerHTML = facts.map(([l, x]) => `<li><span>${l}</span><b>${x}</b></li>`).join('');
  $('[data-err]', dlg).textContent = err;
  $('[data-do=submit]', dlg).disabled = !after;
}
function submit() {
  try {
    E.accrue(S);
    const next = run(structuredClone(S), form.exact != null ? formMax() : readAmount());
    S = next; save(); closeDlg(); draw(); toast(`${S.log[0].text} ✓`);
  } catch (e) { $('[data-err]', dlg).textContent = e.message; }
}
function privacy() {
  if ($('.priv')) return;
  const box = document.createElement('div');
  box.className = 'priv'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Privacy choices');
  box.innerHTML = '<b>We value your privacy</b><p>We use analytics to understand how the app is used and to improve it. Your choice is saved in this browser. See our <a href="https://aavee.io/pages/legal.html#cookies">Cookie Policy</a>.</p><div class="row"><button class="b" data-ok="0">Opt out</button><button class="b b--w" data-ok="1">Allow analytics</button></div>';
  document.body.append(box);
  $$('button', box).forEach((b) => b.addEventListener('click', () => { const y = b.dataset.ok === '1'; try { localStorage.setItem('aave-analytics', JSON.stringify([true, y, y, y])); } catch {} box.remove(); }));
}

/* ---------- events ---------- */
const DO = {
  close: closeDlg, connect: connectDialog, account: accountDialog, settings: settingsDialog, submit,
  swap: () => swapDialog(), bridge: () => bridgeDialog(), network: networkDialog,
  privacy: () => { if (dlg.open) closeDlg(); privacy(); },
  ann: () => { $('[data-ann]').remove(); try { sessionStorage.setItem('aave-ann', '1'); } catch {} },
  login: () => { S.connected = true; save(); closeDlg(); draw(); toast('Demo wallet connected'); },
  logout: () => { S.connected = false; save(); closeDlg(); draw(); toast('Disconnected'); },
  reset: () => { const on = S.connected; S = E.fresh(); S.connected = on; save(); closeDlg(); draw(); toast('Demo reset'); },
  max: () => { const m = formMax(); $('[data-amount]', dlg).value = floor(m); form.exact = m; refresh(); },
  flip: () => { const { kind, from, to } = form; (kind === 'swap' ? swapDialog : bridgeDialog)(to, from); },
};
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-do],[data-w],[data-net],[data-act],[data-sort],[data-market],[data-go]');
  if (!e.target.closest('.more')) $('.more')?.removeAttribute('open');
  if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.do) DO[d.do]();
  else if (d.w) connectWith(d.w);
  else if (d.net) setNetwork(d.net);
  else if (d.act) actDialog(d.act, d.m || null, d.s || null);
  else if (d.sort) { ui.dir = ui.sort === d.sort ? -ui.dir : d.sort === 'name' ? 1 : -1; ui.sort = d.sort; $('.mk thead tr').innerHTML = head(); redrawRows(); $(`[data-sort=${d.sort}]`).focus(); }
  else if (d.market) { ui.market = d.market; $$('[data-market]').forEach((b) => b.setAttribute('aria-pressed', b === t)); redrawRows(); }
  else if (d.go && !e.target.closest('a')) go(d.go);
});
document.addEventListener('input', (e) => {
  if (e.target.matches('[data-q]')) { ui.q = e.target.value; redrawRows(); }
  if (e.target.matches('[data-amount]')) { form.exact = null; refresh(); }
  if (e.target.matches('[data-wallet-search]')) $('[data-wallet-results]', dlg).innerHTML = walletOptions(e.target.value);
});
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-cat]')) { ui.cat = e.target.value; redrawRows(); }
  if (e.target.matches('[data-pick]')) { form[e.target.dataset.pick] = e.target.value; form.exact = null; refresh(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-amount]') && !$('[data-do=submit]', dlg).disabled) submit(); });
addEventListener('hashchange', () => { ui.q = ''; draw(); scrollTo(0, 0); });
addEventListener('storage', (e) => { if (e.key === STORE) { S = load(); draw(); } });
// interest builds up while the page is open
setInterval(() => {
  E.accrue(S);
  if (S.connected) save();
  if (!document.hidden && !dlg.open && S.connected && ['dashboard', 'savings', 'home'].includes(route()[0]) && !$('[data-view]').contains(document.activeElement)) draw();
}, 3000);

frame();
try { if (sessionStorage.getItem('aave-ann')) $('[data-ann]')?.remove(); if (!localStorage.getItem('aave-analytics')) privacy(); } catch {}
draw();
