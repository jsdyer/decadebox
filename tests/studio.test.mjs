import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {filter,dialCode,dialDate,season,bulletin,waveBuffer} from '../web/studio/season.mjs';
const json = path => JSON.parse(fs.readFileSync('web/'+path));
const cfg=json('studio/config.json'),data=json(cfg.desk),book=json(cfg.scores);
test('Each clue narrows the actual season, including unhelpful clues',()=>{
 const results=[[6,2,2,1],[2,2,2,1],[4,2,2,1]];
 const dates=['1995-07-23','1995-09-10','1995-07-12'];
 cfg.tapes.forEach(({team,station,clues},i)=>{
  const rows=season(data,book,station),f={};
  const counts=clues.map(([,,k])=>filter(rows,team,Object.assign(f,k)).days.length);
  assert.deepEqual(counts,results[i]);assert.equal(filter(rows,team,f).days[0].date,dates[i]);
 });
});
test('Do not combine opponents, venues or scores across games',()=>{
 const games=[{away:'XYZ',home:'TOR',a:4,h:2},{away:'TOR',home:'ABC',a:1,h:0}];
 const s=[{games,high:null}];
 assert.equal(filter(s,'TOR',{runs:2,opponent:'ABC'}).days.length,0);
 assert.equal(filter(s,'TOR',{runs:1,against:0,venue:'away'}).days.length,1);
 assert.deepEqual(filter(s,'TOR',{high:0}),{days:[],unknown:1});
 assert.equal(filter([{games,high:2.1}],'TOR',{high:2,tolerance:0.1}).days.length,1);
});
test('Telephone covers every day, including gaps, two-game days and January carry-over',()=>{
 const keys=json(cfg.voice+'.json'),wav=fs.readFileSync('web/'+cfg.voice+'.wav');
 const audio=wav.buffer.slice(wav.byteOffset,wav.byteOffset+wav.byteLength);
 for(const [id,place] of Object.entries(data.stations)){
  const rows=season(data,book,id);
  assert.equal(rows[0].issue,'1994-12-26');
  assert.equal(rows.flatMap(x=>x.games).length,288);
  for(const row of rows){
    assert.equal(dialDate(dialCode(row.date)),row.date);
    let {cues}=bulletin(row,place.label,cfg.clubs);
    assert.equal(cues.includes('missing'),row.high===null);
    for(const k of cues)assert.ok(keys.cues[k],k);
  }
 }
 const sample=waveBuffer(['hello','bye'],keys,audio);
 assert.equal(new DataView(sample.buffer).getUint32(4,true),sample.length-8);
 for(const code of ['','0723','022995','310195','123196','000095'])assert.equal(dialDate(code),null);
});
