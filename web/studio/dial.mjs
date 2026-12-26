import {dialCode,dialDate,season,dateLabel,bulletin,waveBuffer,daily} from './season.mjs';
import {valid} from '../model.mjs';
import {$,el,link,load,save,initialize,references} from './shared.mjs';

initialize((cfg,desk,book)=>{
 const field=$('digits'),phone=$('voice'),clip=$('clip'),line=$('line');
 const memos=new Map();
 let current,voiceData,generation=0,ring,replace=true,rotation;
 function stop(){
  generation++;phone.pause();clip.pause();phone.hidden=true;
  if(phone.getAttribute('src')){URL.revokeObjectURL(phone.src);phone.removeAttribute('src');phone.load()}
  clearTimeout(ring);ring=null;
 }
 function note(){
  const file=memos.get(current.row.date);
  $('memo').value='';
  $('fileName').textContent=file?.name||'No recording selected';
  $('forget').disabled=!file;
  $('forDate').textContent='Recording for '+current.row.date;
  clip.pause();clip.hidden=!file;
  if(file)clip.src=file.url;
  else{clip.removeAttribute('src');clip.load()}
 }
 function render(date){
  stop();
  const id=$('station').value,place=desk.stations[id].label;
  const row=daily(season(desk,book,id),date);
  const report=bulletin(row,place,cfg.clubs);
  current={...report,row};
  field.value=dialCode(date);
  $('date').value=date;
  $('dateTitle').textContent=dateLabel(date);
  $('locality').textContent=id;
  const items=report.script.slice(1).map((t,i)=>{
   const p=el('div',undefined,'item');
   p.append(el('span',i===0?'Weather':i===1?'Chart':'Sport'));
   if(i>=2 && row.games[i-2])p.append(link(t,'/ballparkdiary/#game='+row.games[i-2].id));
   else p.append(el('b',t));
   return p;
  });
  $('script').replaceChildren(...items);
  $('records').replaceChildren(references(row),el('small','RPM issue '+row.issue));
  $('daylink').href='#'+new URLSearchParams({date,station:id});
  $('daylink').textContent='Link to '+date;
  $('save').disabled=$('text').disabled=false;
  note();
  line.textContent='Ready. Call '+field.value+' or enter another date.';
  replace=true;
 }
 function loadDay(){
  const f=new URLSearchParams(location.hash.slice(1));
  $('station').value=Object.hasOwn(desk.stations,f.get('station'))?f.get('station'):cfg.station;
  render(valid(f.get('date'))?f.get('date'):cfg.opening);
 }
 window.addEventListener('hashchange',loadDay);
 async function call(download=false){
  const date=dialDate(field.value);
  if(!date){
   line.textContent='Use a real 1995 date. Enter six digits, month first. Try 072395.';
   field.focus();field.select();return;
  }
  render(date);
  const token=generation;
  line.textContent='Connecting to Line 95…';
  try{
   voiceData??=Promise.all([load(cfg.voice+'.json'),load(cfg.voice+'.wav',true)]);
   const [keys,wav]=await voiceData;
   if(generation!==token)return;
   const blob=new Blob([waveBuffer(current.cues,keys,wav)],{type:'audio/wav'});
   if(download){
    save('Line-95-'+date+'-'+current.row.station+'.wav',blob);
    line.textContent='Bulletin saved without family audio.';return;
   }
   phone.src=URL.createObjectURL(blob);phone.hidden=false;
   try{await phone.play()}catch{if(token===generation)line.textContent='Press Play in the bulletin to hear this call.'}
  }catch{
   voiceData=null;
   if(token===generation)line.textContent='Voice file unavailable. Read the transcript or try again.';
  }
 }
 phone.onplay=()=>{clip.pause();line.textContent='On the line · '+current.row.date};
 phone.onended=()=>{
  line.textContent='Call complete. Dial another date.';
  if(!clip.hidden)clip.play().catch(()=>{line.textContent='Press Play to hear the family recording.'});
 };
 clip.onplay=()=>phone.pause();
 clip.onerror=()=>{if(!clip.hidden)$('fileName').textContent='Could not play this recording. Try an MP3 or WAV.'};
 $('memo').onchange=e=>{
  const file=e.target.files[0];if(!file)return;
  const date=current.row.date;
  if(memos.has(date))URL.revokeObjectURL(memos.get(date).url);
  memos.set(date,{url:URL.createObjectURL(file),name:file.name});note();
 };
 $('forget').onclick=()=>{
  const d=current.row.date;
  if(memos.has(d))URL.revokeObjectURL(memos.get(d).url);
  memos.delete(d);note();
 };
 function edit(code){
  stop();replace=false;
  field.value=code.replace(/\D/g,'').slice(0,6);
  const left=6-field.value.length;
  $('save').disabled=$('text').disabled=true;
  if(left){line.textContent='Enter '+left+' more digit'+(left===1?'':'s')+'. The bulletin shows your last date.';return}
  const date=dialDate(field.value);
  if(date)render(date);
  else{line.textContent='That date does not exist in 1995. Try 072395.';replace=true}
 }
 for(let i=1;i<=10;i++){
  const b=el('button',i%10);
  const a=(25+i*27)*Math.PI/180;
  b.style.left=(50+38*Math.cos(a))+'%';b.style.top=(50-38*Math.sin(a))+'%';
  b.onclick=()=>{
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    rotation?.cancel();
    rotation=document.querySelector('#dial .hub').animate([{transform:'rotate(0deg)'},{transform:'rotate('+(25+i*27)+'deg)'},{transform:'rotate(0deg)'}],{duration:350+i*55,easing:'ease-in-out'});
   }
   edit((replace?'':field.value)+String(i%10));
   if(dialDate(field.value))ring=setTimeout(()=>call(),400);
  };
  $('wheel').append(b);
 }
 for(const d of cfg.quick.filter(valid)){
  const btn=el('button',new Date(d+'T12:00Z').toLocaleDateString('en-CA',{timeZone:'UTC',month:'short',day:'numeric'}));
  btn.onclick=()=>render(d);$('quick').append(btn);
 }
 $('date').onchange=e=>{if(valid(e.target.value))render(e.target.value);else e.target.value=current.row.date};
 $('station').onchange=()=>render(current.row.date);
 $('call').onclick=()=>call();
 $('clear').onclick=()=>{edit('');field.focus()};
 $('back').onclick=()=>edit(field.value.slice(0,-1));
 field.onfocus=()=>field.select();
 field.oninput=()=>edit(field.value);
 field.onkeydown=e=>{if(e.key==='Enter')call()};
 $('hang').onclick=()=>{stop();line.textContent='Call ended.'};
 $('save').onclick=()=>call(true);
 $('text').onclick=()=>save('Bulletin-'+current.row.date+'.txt',new Blob([[...current.script,
  'RPM issue '+current.row.issue,'ECCC '+current.row.station,book.notice,$('daylink').href].join('\n')],{type:'text/plain'}));
 loadDay();
});
