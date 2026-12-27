import {people} from './care-days.js';
const rounds=[
 ['식사 보조','재활 동행','가족 연락'],
 ['옷 정리','면회 안내','취침 환경'],
 ['침구 교체','재활 일정','통화 지원'],
 ['활동 보조','재활 복귀','편지 전달'],
 ['가족 면담','퇴원 상담','일정 조율'],
 ['소지품 확인','퇴원 인계','안부 확인']
];
export function start(day){
 const level=Math.floor((day.number-1)/5);
 const names=people.slice();
 const duties=rounds[level].slice();
 if(day.number===30){names[1]='정 사장';duties[1]='입원 안내';}
 duties[day.person]=day.focus;
 const n=level<1?3:level<4?4:5;
 // A personal appointment is timed independently from the overall shift.
 const deadline=level===0?24:level===1?17:level===2?14:level===3?12:10;
 return {names,day,level,deadline,met:null,time:0,limit: n*9-level*2+6,queue:[],workers:[null,null],help:level<2?1:2,
  tasks:duties.map((d,i)=>({list:['첫 순회',d,...(n>=4?['다시 확인']:[]),...(n===5?['팀 공유']:[]),'간호 기록'],
   index:0,ready:0,wait:0,late:false})),done:0,total:n*3,late:0,choice:null,phase:'work'};
}
export function status(s,i){
 const t=s.tasks[i];
 if(t.index===t.list.length)return '완료';
 if(s.workers[0]?.i===i)return '직접';
 if(s.workers[1]?.i===i)return '동료';
 if(s.queue.includes(i))return '예약';
 if(t.ready>s.time)return '대기';
 return '호출';
}
export function order(s,i,help=false){
 if(s.phase!=='work'||!s.tasks[i])return false;
 const state=status(s,i);
 if(state==='예약'&&!help){s.queue.splice(s.queue.indexOf(i),1);return true;}
 if(state!=='호출')return false;
 if(help){
  if(!s.help||s.workers[1]||s.tasks[i].index===s.tasks[i].list.length-1)return false;
  s.workers[1]={i,elapsed:0,duration:3.4};s.help--;
 }else s.queue.push(i);
 return true;
}
export function advance(s,dt){
 if(s.phase!=='work')return;
 s.time+=dt;
 if(!s.workers[0]&&s.queue.length){
  const i=s.queue.shift();
  s.workers[0]={i,elapsed:0,duration:s.tasks[i].index===1?3.5:2.6};
 }
 s.tasks.forEach((t,i)=>{
  if(['예약','호출'].includes(status(s,i))){
   t.wait+=dt;
   if(!t.late&&t.wait>12-s.level){t.late=true;s.late++;}
  }
 });
 s.workers.forEach((job,k)=>{
  if(!job)return;
  job.elapsed+=dt;
  if(job.elapsed<job.duration)return;
  const t=s.tasks[job.i];
  t.index++;s.done++;s.workers[k]=null;
  t.ready=s.time+(t.index===2&&s.level?5:1);
  t.late=false;t.wait=0;
  if(job.i===s.day.person&&t.index===2){
   s.met=s.time<=s.deadline;
   s.phase='talk';
  }
 });
 if(s.done===s.total)s.phase='handover';
}

export function score(s){
 return Number(s.met)+Number(s.time<=s.limit)+Number(!s.corrected&&s.late===0);
}
