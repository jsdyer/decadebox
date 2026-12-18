const start = Date.UTC(1995,0,1);
export const iso = i => new Date(start + i * 86400000).toISOString().slice(0,10);
export const index = d => (Date.parse(d + 'T00:00:00Z') - start) / 86400000;
export function valid(d) {
  const i = index(d);
  return i >= 0 && i < 365 && iso(i) === d;
}
export const chart = (charts, d) => charts.findLast(row => row[0] <= d);
export const week = d => {
  const first = Math.min(358, Math.max(0, index(d)-3));
  return Array.from({length:7}, (_, i) => iso(first+i));
};
export function peak(rows) {
  const highs = rows.map(row => row[0]);
  const valid = highs.filter(Number.isFinite);
  return valid.length ? iso(highs.indexOf(Math.max(...valid))) : null;
}
export const cents = (items, cart, d) => cart.reduce((sum, key) =>
  sum + items[key].cents[Number(d.slice(5,7))-1], 0);
export const seconds = (kb, bps) => Math.ceil(kb*8000/bps);
export const duration = s => [s >= 3600 && Math.floor(s/3600)+' h',
  s >= 60 && Math.floor(s/60)%60+' min', s%60+' s'].filter(Boolean).join(' ');
export const sizeOK = (n,cfg) => Number.isSafeInteger(n) && n >= 1 && n <= cfg.maxKB;
export function openDesk(hash,cfg,data) {
  const p = new URLSearchParams(hash.replace(/^#/,''));
  let reset = false;
  function option(name, test, fallback) {
    if (!p.has(name)) return fallback;
    if (test(p.get(name))) return p.get(name);
    reset = true;
    return fallback;
  }
  const date = option('date',valid,cfg.defaultDate);
  const station = option('station',s => Object.hasOwn(data.stations,s),cfg.defaultStation);
  const size = Number(option('kb',s => sizeOK(+s,cfg),cfg.defaultKB));
  const rate = Number(option('bps',s => cfg.rates.includes(+s),cfg.defaultBps));
  const basket = option('cart',s => !s || s.split(',').every(k=>Object.hasOwn(data.items,k)),cfg.defaultCart.join(','));
  return {date,station,size,rate,cart:[...new Set(basket.split(',').filter(Boolean))],reset};
}
export function links({date,station,size,rate,cart}) {
  const month = date.slice(0,7);
  const other = month === '1995-12' ? '1995-01' : '1995-12';
  const params = new URLSearchParams({date,station,kb:size,bps:rate,cart:cart.join(',')});
  return {
    bookmark:'#'+params,
    charts:'https://coolcode.ca/charttimemachine/#date='+date,
    groceries:'https://coolcode.ca/yesterdaysgroceries/#s=survey&p='+month+'&c='+other+'&q='+cart.map(k=>k+'.1').join(','),
    weather:'https://api.weather.gc.ca/collections/climate-daily/items/'+station+'.'+date.split('-').map(Number).join('.')+'?f=json'
  };
}
