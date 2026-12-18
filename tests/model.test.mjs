import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chart, cents, duration, index, iso, links, openDesk, peak, seconds, valid, week} from '../web/model.mjs';

const read = name => JSON.parse(readFileSync(new URL('../web/'+name,import.meta.url)));
const data = read('desk-2026-12-18.json');
const cfg = read('settings.json');
const defaults = openDesk('',cfg,data);

test('Every local day maps to the correct row, chart listing and a complete week',()=>{
  for (let i=0;i<365;i++) {
    const day = iso(i);
    assert.ok(valid(day));
    assert.equal(index(day),i);
    const [listing] = chart(data.charts,day);
    assert.ok(i-index(listing)>=0 && i-index(listing)<7);
    const dates = week(day);
    assert.equal(dates.length,7);
    assert.ok(dates.includes(day) && dates.every(valid));
  }
  for (const d of ['1994-12-31','1995-02-29','1996-01-01','<script>','1995-6-1']) assert.ok(!valid(d));
});
test('Canada Day and the following Saturday reproduce the archived details',()=>{
  assert.deepEqual(chart(data.charts,'1995-07-01'),['1995-06-26','Have You Ever Really Loved a Woman?','Bryan Adams',[5120]]);
  assert.equal(chart(data.charts,'1995-07-08')[2],'Rod Stewart');
  assert.equal(chart(data.charts,'1995-01-01')[0],'1994-12-26');
  assert.deepEqual(data.stations['1108447'].days[181],[24.6,17.6,0]);
  assert.deepEqual(data.stations['8202250'].days[181],[16,10.3,2.8]);
  assert.deepEqual(data.stations['8202250'].days[188],[25.3,16.3,1.2]);
});
test('Peaks skip gaps, preserve negative temperatures and break ties at the first date',()=>{
  assert.equal(peak([[null],[-9],[-10],[-9]]),'1995-01-02');
  assert.equal(peak([[null]]),null);
  assert.equal(peak(data.stations['1108447'].days),'1995-06-29');
});
test('Package totals use monthly integer cents and linked vectors',()=>{
  assert.equal(cents(data.items,defaults.cart,defaults.date),559);
  assert.equal(cents(data.items,defaults.cart,'1995-01-01'),554);
  assert.equal(cents(data.items,[],'1995-07-01'),0);
  assert.equal(links(defaults).groceries,'https://coolcode.ca/yesterdaysgroceries/#s=survey&p=1995-07&c=1995-12&q=v735169.1,v735175.1,v735174.1,v735182.1');
  assert.ok(links({...defaults,date:'1995-12-31'}).groceries.includes('c=1995-01'));
  assert.match(links(defaults).weather,/1108447\.1995\.7\.1\?f=json/);
  assert.equal(links(defaults).charts,'https://coolcode.ca/charttimemachine/#date=1995-07-01');
});
test('Restore empty or changed carts and reject invalid input without dropping other choices',()=>{
  for (const cart of [[],defaults.cart,['v735220']]) {
    const state = {...defaults,cart};
    assert.deepEqual(openDesk(links(state).bookmark,cfg,data),state);
  }
  const rejected = openDesk('#date=1995-02-29&station=8202250&cart=__proto__&kb=Infinity&bps=56000',cfg,data);
  assert.deepEqual(rejected,{...defaults,reset:true,station:'8202250'});
  assert.equal(openDesk('#station=constructor&kb=-2&cart=a,b',cfg,data).reset,true);
});
test('New stations and products work without fixed limits',()=>{
  const next = {stations:{...data.stations,'1234567':data.stations['1108447']},items:{...data.items,v99:{cents:Array(12).fill(345)}}};
  const s = openDesk('#station=1234567&cart=v99,v99',cfg,next);
  assert.equal(s.station,'1234567');
  assert.equal(cents(next.items,s.cart,s.date),345);
});
test('Decimal kilobytes at two standards and partial seconds',()=>{
  assert.equal(seconds(1440,28800),400);
  assert.equal(duration(seconds(1440,14400)),'13 min 20 s');
  assert.equal(duration(seconds(1,14400)),'1 s');
  assert.equal(duration(3620),'1 h 0 min 20 s');
});
