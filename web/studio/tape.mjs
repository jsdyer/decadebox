import {season,filter,dateLabel,fullScore} from './season.mjs';
import {$,el,link,save,initialize,references} from './shared.mjs';

initialize((cfg,desk,book)=>{
 const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
 const select=(id,items,any=true)=>{
  const s=$(id);s.replaceChildren();
  if(any)s.add(new Option('Any',''));
  for(const [k,v] of items)s.add(new Option(v,k));
 };
 select('month',months.map((m,i)=>[i+1,m]));
 select('day','Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ').map((v,i)=>[i,v]));
 select('team',['TOR','MON'].map(k=>[k,cfg.clubs[k]]),false);
 select('song',[...new Map(desk.charts.map(([,song,artist])=>[song,song+' · '+artist])).entries()].sort());
 const opponents=()=>{
  const t=$('team').value,played=new Set();
  for(const [id,[v]] of Object.entries(book.games)){
   if(id.startsWith(t))played.add(v);
   if(v===t)played.add(id.slice(0,3));
  }
  select('opponent',[...played].map(k=>[k,cfg.clubs[k]]).sort((a,b)=>a[1].localeCompare(b[1])));
 };
 let mode,tape,team,rows,found,limit,active;
 function start(i){
  mode=i;tape=cfg.tapes[i];active=new Set();
  [...$('tabs').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  $('tag').textContent=tape?.name||'My film';
  $('subject').textContent=tape?.label||'Your recording';
  $('help').textContent=tape?'Try the clues in order. The tapes are imaginary. The records are real.':'Leave unknown clues blank. Selecting a club alone does not require a game. Runs and opponent refer to the same game.';
  $('custom').hidden=!!tape;
  $('clues').replaceChildren();
  if(tape)tape.clues.forEach(([source,name],j)=>{
   const b=el('button',undefined,'clue'),num=el('span',j+1),s=el('span');
   s.append(el('small',source),name);b.append(num,s);b.setAttribute('aria-pressed','false');
   b.onclick=()=>{
    const on=!active.has(j);if(on)active.add(j);else active.delete(j);
    b.setAttribute('aria-pressed',String(on));num.textContent=on?'✓':j+1;
    update(on?found.length:null);
   };$('clues').append(b);
  });
  for(const s of $('custom').querySelectorAll('select'))s.selectedIndex=0;
  for(const s of $('custom').querySelectorAll('input'))s.value='';
  $('station').value=tape?.station||cfg.station;opponents();update();
 }
 function update(prev=null){
  const station=$('station').value;
  team=tape?.team||$('team').value;
  const f={};
  if(tape){for(const j of active)Object.assign(f,tape.clues[j][2])}
  else for(const id of ['month','day','venue','light','runs','against','high','opponent','song','tolerance']){
   const val=$(id).value;
   if(val!=='')f[id]=['venue','light','opponent','song'].includes(id)?val:Number(val);
  }
  rows=season(desk,book,station);
  const {days,unknown}=filter(rows,team,f);found=days;limit=6;
  const n=days.length;
  $('count').textContent=n===1?'1 day fits':n+' possible days';
  $('stamp').textContent=n===1?days[0].date.slice(5).replace('-',' / '):'?? / ??';
  let msg=tape?'Select the first clue and watch the dates change.':'Add clues to narrow the calendar.';
  if(!n)msg='No confirmed match. Clear one clue at a time to find the conflict.';
  else if(n===1)msg=dateLabel(days[0])+'. Check the game, chart and weather below.';
  else if(n===prev)msg='That clue removes no dates. '+(n===2?'Both days still fit.':'Try another clue.');
  else if(n<rows.length) msg=(prev!==null?(prev-n)+' fewer dates. ':'')+(n===2?'Compare the two days below.':'Try another clue.');
  if(unknown) msg+=' Missing observations leave '+unknown+' more unconfirmed.';
  $('result').textContent=msg;
  $('export').disabled=!n;
  const set=new Set(days);
  $('matrix').replaceChildren(...months.map((m,i)=>{
   const cell=el('div',undefined,'month');cell.append(el('small',m));
   for(const r of rows.filter(r=>+r.date.slice(5,7)===i+1)){
    const mark=el('span',undefined,'day'+(set.has(r)?n===1?' last':' yes':''));
    mark.title=r.date;cell.append(mark);
   }
   return cell;
  }));
  $('legend').textContent='One mark per day, left to right. Coloured days fit. Station · '+desk.stations[station].label+'.';
  $('solution').replaceChildren();
  if(n===1)$('solution').append(listen(days[0]));
  show();
 }
 function listen(r){return link('☎ Hear this day','../dial-a-day/#'+new URLSearchParams({date:r.date,station:r.station}))}
 function show(){
  $('heading').textContent=found.length?'Showing '+Math.min(limit,found.length)+' of '+found.length:'No dates fit';
  $('more').hidden=limit>=found.length;
  $('matches').replaceChildren(...found.slice(0,limit).map(r=>{
   const card=el('article',undefined,'card');
   card.append(el('h3',dateLabel(r.date)));
   const games=r.games.filter(g=>[g.home,g.away].includes(team));
   if(!games.length)card.append(el('p','No '+cfg.clubs[team]+' game'));
   for(const g of games)card.append(link(fullScore(g,cfg.clubs)+' · '+(g.light==='D'?'day':'night'),'/ballparkdiary/#game='+g.id));
   card.append(el('p','“'+r.title+'” · '+r.artist),el('small','RPM listing · '+r.issue),
    el('p','High '+(r.high===null?'unavailable':r.high.toFixed(1)+'°C')+' · Precipitation '+(r.rain===null?'unavailable':r.rain==='T'?'trace':r.rain+' mm')),
    references(r),listen(r));
   return card;
  }));
 }
 $('custom').oninput=e=>{if(e.target.id==='team')opponents();update()};
 $('more').onclick=()=>{limit+=12;show()};
 $('export').onclick=()=>{
  const csv=[['Date','Station','High C','Precipitation mm (T = trace)','RPM issue','Number one','Artist','Final scores, visitors first','Ballpark Diary IDs'],
   ...found.map(r=>[r.date,r.station,r.high,r.rain,r.issue,r.title,r.artist,r.games.map(g=>fullScore(g,cfg.clubs)).join(' / '),r.games.map(g=>g.id).join(' / ')])];
  save('tape-1995.csv',new Blob([csv.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 };
 [...cfg.tapes.map(t=>t.name),'My clues'].forEach((name,i)=>{
  const b=el('button',name);
  b.onclick=()=>{start(i);history.replaceState(null,'','#'+(cfg.tapes[i]?String(i+1):'mine'))};
  $('tabs').append(b);
 });
 $('reset').onclick=()=>start(mode);
 const h=location.hash.slice(1);
 start(h==='mine'?cfg.tapes.length:cfg.tapes[Number(h)-1]?Number(h)-1:0);
});
