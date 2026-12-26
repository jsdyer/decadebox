export const $=id=>document.getElementById(id);
export function el(t,text,style){
 const n=document.createElement(t);
 if(text!==undefined)n.textContent=text;
 if(style)n.className=style;
 return n;
}
export function link(title,url){
 const n=el('a',title);n.href=url;return n;
}
export function save(file,blob){
 const n=link('',URL.createObjectURL(blob));n.download=file;n.click();setTimeout(()=>URL.revokeObjectURL(n.href),20000);
}
export async function load(url,bytes=false){
 const r=await fetch('../'+url,{credentials:'omit'});
 if(!r.ok)throw Error(url);
 return bytes?r.arrayBuffer():r.json();
}
export async function initialize(start){
 try{
   const cfg=await load('studio/config.json');
   const [desk,book]=await Promise.all([load(cfg.desk),load(cfg.scores)]);
   for(const [id,s] of Object.entries(desk.stations).sort((a,b)=>a[1].label.localeCompare(b[1].label)))
    $('station').add(new Option(s.label+' · '+s.province,id));
   $('rights').textContent=book.notice;
   $('edition').textContent='Station and chart edition '+desk.retrieved+' · Baseball edition '+book.retrieved;
   start(cfg,desk,book);
   $('loading').hidden=true;
   $('studio').hidden=false;
 }catch(error){$('loading').textContent='The 1995 files could not open. Reload this page to try again.';console.error(error)}
}
export function references(r){
 const box=el('div',undefined,'refs');
 const params=new URLSearchParams({date:r.date,station:r.station});
 box.append(link('Desk ↗','../#'+params),link('Chart ↗','/charttimemachine/#date='+r.date),
  link('Station ↗','https://api.weather.gc.ca/collections/climate-daily/items/'+r.station+'.'+r.date.split('-').map(Number).join('.')+'?f=json'));
 return box;
}
