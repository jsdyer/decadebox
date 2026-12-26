import {cents,chart,duration,index,iso,links,openDesk,peak,seconds,sizeOK,valid,week} from './model.mjs';
const $ = id => document.getElementById(id);
const node = (tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};
function dateText(d, options={}) {
  return new Date(d+'T12:00Z').toLocaleDateString('en-CA',{timeZone:'UTC', ...options});
}
const price = cents => '$'+(cents/100).toFixed(2);
const temp = n => n === null ? '—' : n.toFixed(1)+' °C';
const commas = n => n.toLocaleString('en-CA');
const edition = './desk-2026-12-18.json';
async function load(path) {
  const r = await fetch(path);
  if (!r.ok) throw Error('Missing data');
  return r.json();
}
function start([cfg,data]) {
  const {stations,items,charts} = data;
  let state;
  const names = Object.keys(stations).sort((a,b)=>stations[a].label.localeCompare(stations[b].label,'en-CA'));
  for (const k of names) $('station').add(new Option(stations[k].label+', '+stations[k].province,k));
  for (const r of cfg.rates) $('rate').add(new Option(r/1000,r));
  $('size').max = cfg.maxKB;
  for (const [file,kb] of Object.entries(cfg.files)) {
    const button = node('button',file+' · '+commas(kb)+' kB');
    button.onclick = () => { $('size').value = kb; renderTransfer(); };
    $('files').append(button);
  }
  const download = node('a','Download the edition (JSON)');
  download.href = edition;
  $('edition').append('Retrieved '+data.retrieved+' · '+names.length+' stations · '+Object.keys(items).length+' groceries · '+charts.filter(row=>row[0].startsWith('1995')).length+' listings in 1995. ',download);
  function setLinks() {
    const urls = links(state);
    $('bookmark').href = urls.bookmark;
    $('chartlink').href = urls.charts;
    $('basketlink').href = urls.groceries;
    $('listen').href='./dial-a-day/#'+new URLSearchParams({date:state.date,station:state.station});
    $('original').href = urls.weather;
    $('feedback').textContent = '';
  }
  function renderSong() {
    const [day,song,artist,ids] = chart(charts,state.date);
    $("charts").dataset.listing = 'RPM listing · '+day;
    $('tapedate').textContent = dateText(day,{day:'numeric',month:'short',year:'numeric'}).toUpperCase();
    $('archive').setAttribute('aria-label',(ids.length?'RPM record':'Annual index')+' for '+day);
    $('song').textContent = song;
    $('artist').textContent = artist;
    $('archive').href = ids.length ? 'https://recherche-collection-search.bac-lac.gc.ca/eng/home/record?IdNumber='+ids[0]+'&app=rpm' :
      'https://en.wikipedia.org/wiki/List_of_number-one_singles_of_'+day.slice(0,4)+'_(Canada)';
    $('archive').textContent = (ids.length?'RPM record':'Annual index')+' ↗';
  }
  function renderWeather() {
    const {date,station} = state;
    const {label,province,days} = stations[station];
    const [hi,lo,precip] = days[index(date)];
    $('place').textContent = label+', '+province+' · '+date;
    $('sourceplace').textContent = 'Selected record · '+stations[station].name+' · '+station+' · '+date;
    $('high').textContent = temp(hi);
    $('low').textContent = temp(lo);
    $('precip').textContent = precip === 'T' ? 'Trace' : precip === null ? '—' : precip+' mm';
    const dates = week(date);
    const values = dates.map(d=>days[index(d)][0]).filter(Number.isFinite);
    const floor = Math.min(...values);
    const span = Math.max(...values)-floor || 1;
    $('week').replaceChildren();
    for (const d of dates) {
      const high = days[index(d)][0];
      const button = node('button','');
      const marker = node('span','');
      if (high !== null) marker.style.bottom = (6 + 74*(high-floor)/span)+'%';
      else marker.hidden = true;
      const graph = node('span','');
      graph.className = 'graph';
      graph.append(marker);
      button.append(node('b',high??'—'),graph,dateText(d,{day:'numeric',month:'short'}));
      button.setAttribute('aria-label',d+' high '+(high===null?'unavailable':temp(high)));
      button.setAttribute('aria-pressed',d===date);
      button.onclick = () => { selectDay(d); $('week').querySelector('[aria-pressed=true]').focus({preventScroll:true}); };
      $('week').append(button);
    }
    const highest = peak(days);
    $('peak').disabled = !highest;
    $('peak').onclick = () => selectDay(highest);
    setLinks();
  }
  function renderReceipt() {
    const {date,cart} = state;
    const remaining = Object.keys(items).filter(k=>!cart.includes(k)).sort((a,b)=>items[a].name.localeCompare(items[b].name,'en-CA'));
    $('product').replaceChildren();
    const amount = key => price(cents(items,[key],date));
    for (const k of remaining) $('product').add(new Option(items[k].name+' · '+amount(k),k));
    if (!remaining.length) $('product').add(new Option('All packages added',''));
    $('product').disabled = $('add').disabled = !remaining.length;
    $('empty').disabled = $('basketlink').hidden = !cart.length;
    $('month').textContent = dateText(date,{month:'long',year:'numeric'});
    $('receipt').replaceChildren();
    cart.forEach((k,i)=>{
      const row = node('div','');
      const title = node('a',items[k].name);
      title.href = 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810000201';
      const label = node('span','');
      label.append(title,node('small',k));
      const del = node('button','×');
      del.setAttribute('aria-label','Remove '+items[k].name);
      del.onclick = () => {
        cart.splice(i,1);
        renderReceipt();
        const buttons = $('receipt').querySelectorAll('button');
        (buttons[i] || buttons[i-1] || $('product')).focus({preventScroll:true});
      };
      row.append(label,node('b',amount(k)),del);
      $('receipt').append(row);
    });
    if (!cart.length) $('receipt').textContent = 'Choose a package above.';
    const total = cents(items,cart,date);
    $('total').textContent = price(total);
    $('change').replaceChildren(total>1000?'Over $10':'Change from $10',node('span',price(Math.abs(1000-total))));
    $('change').classList.toggle('over',total>1000);
    setLinks();
  }
  function selectDay(d) {
    state.date = $('date').value = d;
    $('warning').hidden = true;
    $('today').textContent = dateText(d,{dateStyle:'full'});
    $('prev').disabled = index(d) < 7;
    $('next').disabled = index(d) > 357;
    renderWeather();
    renderSong();
    renderReceipt();
  }
  function renderTransfer() {
    const kb = $('size').valueAsNumber;
    state.rate = +$('rate').value;
    const ok = sizeOK(kb,cfg);
    $('timer').textContent = ok ? duration(seconds(kb,state.rate)) : '—';
    $('math').textContent = ok ?
      commas(kb)+' kB × 8,000 bits/kB ÷ '+commas(state.rate)+' bits/s. Rounded up.' :
      'Enter 1 to '+commas(cfg.maxKB)+' whole kB to calculate or share.';
    $('size').setAttribute('aria-invalid',!ok);
    $('copy').disabled = $('bookmark').hidden = !ok;
    if (ok) state.size = kb;
    setLinks();
  }
  function restore(hash) {
    state = openDesk(hash,cfg,data);
    $('station').value = state.station;
    $('size').value = state.size;
    $('rate').value = state.rate;
    $('warning').textContent = 'One or more saved choices were invalid. Defaults replaced those choices.';
    selectDay(state.date);
    $('warning').hidden = !state.reset;
    renderTransfer();
  }
  $('date').onchange = () => {
    if (valid($('date').value)) {
      selectDay($('date').value);
    } else {
      $('warning').hidden = false;
      $('warning').textContent = 'Choose a day in 1995. The previous date is still selected.';
      $('date').value = state.date;
    }
  };
  $('station').onchange = () => { state.station = $('station').value; renderWeather(); };
  $('prev').onclick = () => selectDay(iso(index(state.date)-7));
  $('next').onclick = () => selectDay(iso(index(state.date)+7));
  $('random').onclick = () => selectDay(iso(6+7*Math.floor(Math.random()*52)));
  $('empty').onclick = () => { state.cart = [];renderReceipt(); };
  $('refill').onclick = () => { state.cart = [...cfg.defaultCart];renderReceipt(); };
  $('add').onclick = () => { state.cart.push($('product').value);renderReceipt(); };
  $('size').oninput = $('rate').onchange = renderTransfer;
  $('reset').onclick = () => {
    history.replaceState(null,'',location.pathname);
    restore('');
  };
  $('print').onclick = () => window.print();
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('bookmark').href);
      $('feedback').textContent = 'Desk link copied.';
    } catch {
      $('feedback').textContent = 'Copy the address of Open link instead.';
    }
  };
  window.addEventListener('hashchange',()=>{
    if (location.hash.includes('=') || !location.hash) restore(location.hash);
  });
  restore(location.hash);
  $('desk').hidden = false;
  $('loading').hidden = true;
}
Promise.all([load('./settings.json'),load(edition)]).then(start).catch(()=>{
  $('loading').textContent='The saved edition could not open. Reload or use the sources below.';
});
