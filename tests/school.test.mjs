import test from 'node:test';
import assert from 'node:assert/strict';
import {days, exercises, memoryFor} from '../school-days.js';
import {advance, newShift, ready, schedule} from '../school-shift.js';

test('each school day has two journal paths, and later visits remember the selected answer',()=>{
  assert.equal(days.length,30);
  assert.equal(new Set(days.map(d=>d.title)).size,30);
  for(const d of days){
    assert.equal(d.choices.length,2);
    for(const [line,reply] of d.choices) assert.ok(line && reply);
    assert.notEqual(d.choices[0][1],d.choices[1][1]);
  }
  for(const [,prompt,answer,others,feedback] of Object.values(exercises)){
    assert.ok(prompt && feedback);
    assert.equal(new Set([answer,...others]).size,3);
  }
  assert.equal(memoryFor(4,{}),'');
  assert.notEqual(memoryFor(4,{1:{choice:0}}),memoryFor(4,{1:{choice:1}}));
});

test('both morning plans can finish all 30 days, including overtime, without sharing a bed',()=>{
  for(const day of days) for(const plan of [0,1]){
    const s=newShift(day,plan);
    let status;
    for(let i=0;i<2100;i++){
      status=advance(s,.1);
      if(status==='finished')break;
      if(status==='conversation')s.choice=plan;
      const occupied=s.students.filter(p=>p.bed>=0).map(p=>p.bed);
      assert.equal(new Set(occupied).size,occupied.length);
      if(i%10!==0||s.queue.length>=2)continue;
      const options=s.students.filter(p=>ready(s,p)).map(p=>p.id);
      for(const key of [...options,'project','log'])if(!schedule(s,key))break;
    }
    assert.equal(status,'finished',day.title);
    assert.equal(s.done,day.count);
    assert.ok(s.project && s.logs===0);
  }
});

test('incoming pupils and repeat taps cannot reserve duplicate tasks',()=>{
  const s=newShift(days[0],0);
  advance(s,0);
  assert.ok(schedule(s,1));
  assert.equal(schedule(s,0),'');
  assert.ok(schedule(s,0));
  advance(s,.1);
  assert.ok(schedule(s,0));
  assert.ok(schedule(s,'log'));
  assert.equal(s.queue.length,0);
});

test('school episodes run from the first spring to graduation the next February',()=>{
  const months=days.map(d=>d.month<3?d.month+12:d.month);
  assert.deepEqual(months,[...months].sort((a,b)=>a-b));
  assert.equal(months[0],3);
  assert.equal(months.at(-1),14);
  assert.match(days[14].intro,/여름방학/);
  assert.match(days[15].intro,/개학/);
  assert.equal(days.at(-1).episode,'EP. 30');
  assert.match(days.at(-1).intro,/졸업식.*지우/);
});
