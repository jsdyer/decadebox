import {iso,index,chart,valid} from '../model.mjs';
export const dialCode = d => d.slice(5,7)+d.slice(8)+'95';
export function dialDate(code){
  if (!/^\d{4}95$/.test(code)) return null;
  const d='1995-'+code.slice(0,2)+'-'+code.slice(2,4);
  return valid(d) ? d : null;
}
export const dateLabel = d => new Date(d+'T12:00:00Z').toLocaleDateString('en-CA',
  {timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'});
export function season(data,book,station){
  const schedule=new Map();
  for(const [id,[away,a,h,light]] of Object.entries(book.games)){
    const md=id.slice(7,11);
    if(!schedule.has(md))schedule.set(md,[]);
    schedule.get(md).push({id,home:id.slice(0,3),away,a,h,light});
  }
  return data.stations[station].days.map(([high,low,rain],i)=>{
    const date=iso(i),[issue,title,artist]=chart(data.charts,date);
    return {date,day:new Date(date+'T12:00Z').getUTCDay(),station,high,low,rain,issue,title,artist,
      games:schedule.get(dialCode(date).slice(0,4))||[]};
  });
}
export function matchesGame(g,team,f){
  if(g.home!==team && g.away!==team)return false;
  const home=g.home===team;
  return (f.runs===undefined || (home?g.h:g.a)===f.runs)
   && (f.against===undefined || (home?g.a:g.h)===f.against)
   && (!f.venue || (home?'home':'away')===f.venue)
   && (!f.opponent || (home?g.away:g.home)===f.opponent)
   && (!f.light || g.light===f.light);
}
export function filter(rows,team,f){
  const needGame=['runs','against','venue','opponent','light'].some(k=>f[k]!==undefined) || f.played;
  const needTemp=['high','below','above'].some(k=>f[k]!==undefined);
  let unknown=0;
  const days=rows.filter(r=>{
    if((f.month && +r.date.slice(5,7)!==f.month) || (f.day!==undefined && r.day!==f.day)
     || (f.artist && r.artist!==f.artist) || (f.song && r.title!==f.song)
     || (needGame && !r.games.some(g=>matchesGame(g,team,f))))return false;
    if((needTemp && r.high===null)||(f.dry && r.rain===null)){unknown++;return false}
    if(f.high!==undefined && Math.abs(f.high-r.high)>(f.tolerance||0)+1e-7)return false;
    if((f.below!==undefined && r.high>=f.below)||(f.above!==undefined && r.high<=f.above))return false;
    return !f.dry || r.rain===0;
  });
  return {days,unknown};
}
export const fullScore=(g,clubs)=>clubs[g.away]+' '+g.a+' · '+clubs[g.home]+' '+g.h;
export function bulletin(row,station,clubs){
  const {date,day,high,games,issue,title,artist}=row;
  const script=['Welcome to the Canadian time line. '+dateLabel(date)+'.',
    station+' · '+(high===null?'Daily high unavailable.':'High of '+high.toFixed(1)+'°C.'),
    'RPM number one · “'+title+'” by '+artist+'.',
    ...(games.length?games.map(g=>fullScore(g,clubs)):['No Blue Jays or Expos game today.'])];
  const cues=['hello','w'+day,'m'+Number(date.slice(5,7)),'d'+Number(date.slice(8)),'year',row.station];
  if(high===null)cues.push('missing');
  else {
    let [whole,part]=Math.abs(high).toFixed(1).split('.');
    cues.push('temp',...(high<0?['cold']:[]),whole,'point',part,'unit');
  }
  cues.push('chart',issue,games.length?'sports':'rest');
  for(const g of games)cues.push(g.away,String(g.a),g.home,String(g.h));
  cues.push('bye');
  return {script,cues};
}
export function waveBuffer(cues,segments,wav){
  const {rate,cues:table}=segments;
  const pieces=cues.map(id=>{
    const [start,size]=table[id];
    if(start<0||!size||start+size+44>wav.byteLength)throw Error('Missing voice segment');
    return new Uint8Array(wav,44+start,size);
  });
  const size=pieces.reduce((s,p)=>s+p.byteLength,0);
  const output=new Uint8Array(44+size+(size%2));
  output.set(new Uint8Array(wav,0,44));
  const view=new DataView(output.buffer);
  if(view.getUint32(24,true)!==rate || view.getUint32(36)!==0x64617461)throw Error('Unexpected voice format');
  view.setUint32(4,output.byteLength-8,true);
  view.setUint32(40,size,true);
  let cursor=44;
  for(const p of pieces){output.set(p,cursor);cursor+=p.byteLength}
  return output;
}
export const daily=(rows,date)=>rows[index(date)];
