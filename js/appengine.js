// Rules for the demo apps: markets, balances, limits and interest. No page code here.
// Everything is simulated. Prices, rates and pool sizes are fixed example values.
const YEAR = 365 * 24 * 3600 * 1000;
const FEE = 0.0005; // swap fee
export const SAVE_APY = 6.1;

// symbol: name, category, colour, glyph, price, pool supplied, pool borrowed, supply %, borrow %, max loan-to-value, liquidation threshold
const RAW = {
  ETH: ['Ethereum', 'ETH', '#6f7cba', 'Ξ', 3332, 1.31e6, 1.02e6, 1.42, 1.98, 0.8, 0.83],
  USDC: ['USD Coin', 'Stablecoins', '#2775ca', '$', 1, 2.62e9, 1.92e9, 5.8, 6.42, 0.75, 0.78],
  USDT: ['Tether', 'Stablecoins', '#26a17b', '₮', 1, 1.9e9, 1.41e9, 4.21, 5.36, 0.75, 0.78],
  wstETH: ['Wrapped stETH', 'ETH', '#00a3ff', 'Ξ', 4010, 8.4e5, 2100, 0.06, 0.41, 0.78, 0.81],
  WBTC: ['Wrapped Bitcoin', 'BTC', '#f09242', '₿', 67350, 24800, 890, 0.02, 0.42, 0.73, 0.78],
  cbBTC: ['Coinbase BTC', 'BTC', '#1652f0', '₿', 67350, 18200, 140, 0.01, 0.31, 0.73, 0.78],
  LUSD: ['Lumen USD', 'Stablecoins', '#12c84f', 'L', 1, 1.35e8, 8.6e7, 4.1, 4.85, 0, 0],
  DAI: ['Dai', 'Stablecoins', '#f4b731', '◈', 1, 1.2e8, 9.4e7, 3.62, 5.05, 0.63, 0.77],
  LUM: ['Lumen Token', 'Other', '#998fff', '◐', 92.4, 9.6e5, 0, 0, 0, 0.66, 0.73],
  LINK: ['Chainlink', 'Other', '#2a5ada', '⬡', 17.8, 6.7e6, 2.4e5, 0.04, 0.62, 0.66, 0.71],
  EURC: ['Euro Coin', 'Stablecoins', '#2b6cb0', '€', 1.08, 3.8e7, 2.1e7, 2.05, 3.7, 0.7, 0.75],
  PYUSD: ['PayPal USD', 'Stablecoins', '#0070e0', 'P', 1, 6.3e6, 4.2e6, 2.6, 4.31, 0, 0],
  XAUt: ['Tether Gold', 'Other', '#c9a14a', 'Au', 4260, 14300, 0, 0, 0, 0.7, 0.75],
};
export const ASSETS = Object.fromEntries(Object.entries(RAW).map(([sym, r]) => [sym, { sym, name: r[0], cat: r[1], color: r[2], glyph: r[3], price: r[4], supplied: r[5], borrowed: r[6], supplyApy: r[7], borrowApy: r[8], ltv: r[9], lt: r[10] }]));

// Each market has its own positions and health factor. share = part of the example pool, bonus = rate difference
export const MARKETS = {
  v3: { name: 'Core', app: 'markets', share: 1, bonus: 0, list: Object.keys(ASSETS) },
  core: { name: 'Core', app: 'earn', share: 0.42, bonus: 0.24, list: ['USDC', 'USDT', 'LUSD', 'ETH', 'WBTC', 'wstETH', 'EURC', 'DAI', 'LINK', 'LUM'] },
  prime: { name: 'Prime', app: 'earn', share: 0.27, bonus: -0.35, list: ['USDC', 'USDT', 'LUSD', 'ETH', 'WBTC', 'cbBTC', 'XAUt'] },
  plus: { name: 'Yield Loop', app: 'earn', share: 0.08, bonus: 0.85, list: ['USDC', 'LUSD', 'ETH', 'wstETH', 'EURC', 'PYUSD'] },
};
export function pool(market, sym) {
  const m = MARKETS[market], a = ASSETS[sym];
  const shift = (v) => (v ? Math.max(0.01, +(v + m.bonus).toFixed(2)) : 0);
  const supplied = a.supplied * m.share, borrowed = a.borrowed * m.share;
  return { ...a, market, supplied, borrowed, liquidity: supplied - borrowed, supplyApy: shift(a.supplyApy), borrowApy: shift(a.borrowApy) };
}

export const fresh = () => ({ connected: false, wallet_name: null, network: 'ethereum', at: Date.now(), wallet: { ETH: 4, USDC: 12000, USDT: 5000, WBTC: 0.12, LUSD: 2500, LUM: 40 }, bridged: { Base: 0, Arbitrum: 0 }, supply: {}, debt: {}, saved: 0, log: [] });
const key = (market, sym) => `${market}:${sym}`;
export const supplied = (s, market, sym) => s.supply[key(market, sym)] || 0;
export const owed = (s, market, sym) => s.debt[key(market, sym)] || 0;

// Interest since the last update, compounded over the elapsed time
export function accrue(s, now = Date.now()) {
  const years = Math.max(0, now - s.at) / YEAR;
  const grow = (apy) => Math.pow(1 + apy / 100, years);
  for (const [book, rate] of [[s.supply, 'supplyApy'], [s.debt, 'borrowApy']]) {
    for (const k in book) book[k] *= grow(pool(...k.split(':'))[rate]);
  }
  s.saved *= grow(SAVE_APY);
  s.at = now;
  return s;
}

export function account(s, market) {
  let collateral = 0, limit = 0, cover = 0, debt = 0, income = 0, cost = 0;
  for (const sym of MARKETS[market].list) {
    const p = pool(market, sym), up = supplied(s, market, sym) * p.price, down = owed(s, market, sym) * p.price;
    collateral += up; limit += up * p.ltv; cover += up * p.lt; debt += down;
    income += up * p.supplyApy; cost += down * p.borrowApy;
  }
  return { collateral, debt, free: Math.max(0, limit - debt), health: debt > 0.005 ? cover / debt : Infinity, net: collateral - debt, netApy: collateral - debt > 0 ? (income - cost) / (collateral - debt) : 0, cover };
}

// Largest amount each action allows right now
export function maxFor(s, action, market, sym) {
  if (action === 'save') return s.wallet.LUSD || 0;
  if (action === 'unsave') return s.saved;
  const p = pool(market, sym), acc = account(s, market);
  if (action === 'supply') return s.wallet[sym] || 0;
  if (action === 'repay') return Math.min(owed(s, market, sym), s.wallet[sym] || 0);
  if (action === 'borrow') return p.borrowApy ? Math.min(acc.free / p.price, p.liquidity) : 0;
  if (action === 'withdraw') {
    const have = supplied(s, market, sym);
    if (acc.debt <= 0.005 || !p.lt) return have;
    return Math.max(0, Math.min(have, (acc.cover - acc.debt * 1.01) / (p.lt * p.price))); // keep health at 1.01 or above
  }
  return 0;
}

const near = (v) => (v < 1e-9 ? 0 : v);
const add = (book, k, v) => { const n = near((book[k] || 0) + v); if (n) book[k] = n; else delete book[k]; };
function check(amount, max) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter an amount');
  if (amount > max * (1 + 1e-9)) throw new Error('Amount is above your limit');
  return Math.min(amount, max);
}
const note = (s, text, value) => { s.log.unshift({ text, value, at: s.at }); s.log.length = Math.min(s.log.length, 50); };

export function act(s, action, market, sym, amount) {
  if (!s.connected) throw new Error('Connect the demo wallet first');
  const v = check(amount, maxFor(s, action, market, sym)), k = key(market, sym);
  if (action === 'supply') { add(s.wallet, sym, -v); add(s.supply, k, v); }
  if (action === 'withdraw') { add(s.supply, k, -v); add(s.wallet, sym, v); }
  if (action === 'borrow') { add(s.debt, k, v); add(s.wallet, sym, v); }
  if (action === 'repay') { add(s.wallet, sym, -v); add(s.debt, k, -v); }
  if (action === 'save') { add(s.wallet, 'LUSD', -v); s.saved += v; }
  if (action === 'unsave') { s.saved = near(s.saved - v); add(s.wallet, 'LUSD', v); }
  const names = { supply: 'Supplied', withdraw: 'Withdrew', borrow: 'Borrowed', repay: 'Repaid', save: 'Saved', unsave: 'Withdrew from savings' };
  const coin = sym || 'LUSD';
  note(s, `${names[action]} ${+v.toPrecision(6)} ${coin}${market && !action.includes('save') ? ` · ${MARKETS[market].name}` : ''}`, v * ASSETS[coin].price);
  return s;
}

export const quote = (from, to, amount) => (amount * ASSETS[from].price * (1 - FEE)) / ASSETS[to].price;
export function swap(s, from, to, amount) {
  if (!s.connected) throw new Error('Connect the demo wallet first');
  if (from === to) throw new Error('Choose two different assets');
  const v = check(amount, s.wallet[from] || 0), out = quote(from, to, v);
  add(s.wallet, from, -v); add(s.wallet, to, out);
  note(s, `Swapped ${+v.toPrecision(6)} ${from} for ${+out.toPrecision(6)} ${to}`, v * ASSETS[from].price);
  return s;
}

export const onNetwork = (s, net) => (net === 'Ethereum' ? s.wallet.LUSD || 0 : s.bridged[net]);
export function bridge(s, from, to, amount) {
  if (!s.connected) throw new Error('Connect the demo wallet first');
  if (from === to) throw new Error('Choose two different networks');
  const v = check(amount, onNetwork(s, from));
  for (const [net, d] of [[from, -v], [to, v]]) { if (net === 'Ethereum') add(s.wallet, 'LUSD', d); else s.bridged[net] = near(s.bridged[net] + d); }
  note(s, `Bridged ${+v.toPrecision(6)} LUSD from ${from} to ${to}`, v);
  return s;
}
