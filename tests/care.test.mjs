import test from 'node:test';
import assert from 'node:assert/strict';
import {days,memory} from '../care-days.js';
import {start,order,advance,status,score} from '../care-shift.js';

test('care ward: both choices on all 30 shifts reach handover, with or without help',()=>{
 assert.equal(days.length,30);
 assert.equal(new Set(days.map(d=>d.title)).size,30);
 assert.equal(new Set(days.flatMap(d=>d.choices.map(c=>c[1]))).size,60);
 for(const choice of [0,1]){
  const records={};
  for(const day of days){
   const s=start(day);
   assert.equal(s.names[1],day.number===30?'정 사장':'강태식');
   let talks=0;
   for(let t=0;t<1000&&s.phase!=='handover';t++){
    if(s.phase==='talk'){
     const before=s.time;
     advance(s,10);
     assert.equal(s.time,before);
     s.choice=choice;s.phase='work';talks++;
    }
    for(let i=0;i<3;i++)if(status(s,i)==='호출'){
     if(!choice||!order(s,i,true))assert.ok(order(s,i));
    }
    advance(s,.1);
   }
   assert.equal(s.phase,'handover');
   assert.equal(s.done,s.total);
   assert.equal(talks,1);
   const prev=days.slice(0,day.number-1).findLast(d=>d.person===day.person);
   assert.equal(memory(day,records),prev?.choices[choice][1]);
   records[day.number]={choice};
  }
 }
});
test('care ward: reservations cancel, occupied beds reject duplicate orders, overtime stays playable',()=>{
 const s=start(days[0]);
 order(s,0);order(s,0);
 assert.equal(s.queue.length,0);
 assert.ok(order(s,1,true));
 assert.ok(!order(s,1));
 assert.ok(order(s,2));
 advance(s,.1);
 assert.ok(!order(s,2,true));
 assert.ok(!order(s,2));
 for(let i=0;i<450;i++)advance(s,.1);
 assert.ok(s.time>s.limit&&s.late>0);
 assert.ok(order(s,0));
});

test('care ward: prioritizing the promised visit and using help can earn all 90 stars',()=>{
 for(const d of days){
  const s=start(d);
  assert.ok(d.focus);
  for(let n=0;n<1000&&s.phase!=='handover';n++){
   if(s.phase==='talk'){s.choice=0;s.phase='work';}
   for(let k=0;k<3;k++){
    const i=(k+d.person)%3;
    if(status(s,i)!=='호출')continue;
    if(k===1&&order(s,i,true))continue;
    order(s,i);
   }
   advance(s,.1);
  }
  assert.equal(s.phase,'handover');
  assert.equal(score(s),3,d.episode);
  s.corrected=true;
  assert.equal(score(s),2);
 }
});
