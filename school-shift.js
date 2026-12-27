const names=['지우','민준','서윤','도현','유나','시우','소율','윤호','예린','하린'];
const visits=['무릎을 긁었어요','잠깐 쉬고 싶어요','담임 선생님이 보내셨어요','혼자 이야기하고 싶어요'];
const positions=[[-3.65,3.1],[-1.25,3.1],[1.25,3.1],[3.65,3.1]];
export const beds=[[-3.85,-2.2],[-3.85,.4]];
export const desk=[2.6,-1.65];
export const duties={check:'이야기 듣기',care:'돌봄',call:'담임 연락',family:'보호자 연락',rest:'침대 안내',review:'다시 확인',return:'교실 복귀',log:'일지 기록',project:'학교 업무'};
export const plans=[
  ['기록 양식 준비','일지를 한 번에 4명까지 기록'],
  ['연락망 정리','담임·보호자 연락 시간 절반'],
];
export function newShift(day,plan) {
  const students=Array.from({length:day.count},(_,i)=>{
    const kind=(i+day.number-1)%4;
    const tasks=['check'];
    if(kind===1 || (day.sports&&i%2===0)) tasks.push('rest','review');
    else tasks.push('care');
    if(kind===2 || (day.number>8&&i%3===1)) tasks.push('call');
    if(day.number>=5&&i===1) tasks.push('family');
    tasks.push('return');
    const visit=day.sports&&kind===0?'운동장에서 넘어졌어요':visits[kind];
    const featured=[11,12,15,26,29].includes(day.number)?9:0;
    const recurring=[1,3,4,11,12,15,21,22,26,29,30].includes(day.number);
    const look=i===0&&recurring ? featured : 1+(day.number+i-1)%8;
    return {id:i,look,name:names[look],visit,tasks,slot:-1,bed:-1,wait:0,
      arrival:day.sports?Math.floor(i/3)*16+i%3:[0,4,12,13,24,25,35,36][i]};
  });
  return {day,students,plan,time:0,limit:42+day.count*3+(day.sports?7:0)+Math.max(0,day.count-5)*4,done:0,logs:0,project:false,
    choice:null,queue:[],active:null,maxWait:0,teacher:[0,0]};
}
export function ready(s,p) {
  return p.slot>=0 && p.tasks.length && !(p.until>s.time);
}
export function schedule(s,key) {
  if(s.queue.includes(key)||s.active?.key===key) return '이미 예약했어요.';
  if(s.queue.length>=3) return '예약은 세 건까지 가능해요.';
  if(s.students[key]?.tasks[0]==='rest' && s.students.filter(child=>child.bed>=0 ||
    (child.tasks[0]==='rest'&&(s.queue.includes(child.id)||s.active?.key===child.id))).length>=beds.length)
    return '두 침대가 사용 중이에요. 먼저 쉬던 아이를 확인해 주세요.';
  if(key==='log'&&!s.logs) return '교실로 돌아간 뒤 기록이 생겨요.';
  if(key==='project'&&s.project) return '오늘 학교 업무를 마쳤어요.';
  if(typeof key==='number'&&!ready(s,s.students[key])) return '아직 쉬고 있어요.';
  s.queue.push(key);
  return '';
}
export function taskName(s,key) {
  if(key==='project') return s.day.duty;
  if(key==='log') return duties.log;
  const p=s.students[key];
  return p.name+' · '+duties[p.tasks[0]];
}
function begin(s) {
  const key=s.queue.shift();
  const p=s.students[key];
  const kind=p?p.tasks[0]:key;
  const atDesk=!p||kind==='call'||kind==='family';
  const [x,z]=atDesk?desk:studentSpot(p);
  const target=atDesk?desk:p.bed>=0?[x+2,z]:[x+(x<0?1:-1),z-1.42];
  const from=s.teacher;
  const travel=Math.hypot(target[0]-from[0],target[1]-from[1])*.105;
  let duration={log:1.7,project:3.4,call:2.2,family:2.6,return:.72,rest:1.15}[kind]||1.32;
  if(s.plan===1 && (kind==='family'||kind==='call')) duration*=.5;
  s.active={key,kind,p,from,target,travel,elapsed:0,total:travel+duration};
}
function complete(s) {
  const {kind,p}=s.active;
  s.active=null;
  if(kind==='log') {s.logs=Math.max(0,s.logs-(s.plan===0?4:2));return;}
  if(kind==='project') {s.project=true;return;}
  p.tasks.shift();
  if(kind==='rest') {
    p.bed=beds.findIndex((_,i)=>!s.students.some(child=>child.bed===i));
    if(p.bed<0) {p.tasks.unshift('rest');return;}
    p.until=s.time+8;
  }
  if(kind==='review') p.bed=-1;
  if(kind==='return') {s.logs++;s.done++;p.slot=-1;}

}
export function advance(s,dt) {
  s.time+=dt;
  for(const p of s.students) {
    if(!p.tasks.length||p.arrival>s.time) continue;
    if(p.slot<0) p.slot=positions.findIndex((_,i)=>!s.students.some(child=>child.slot===i));
    if(p.tasks[0]==='check'&&s.active?.p!==p) {
      p.wait+=dt;
      s.maxWait=Math.max(s.maxWait,p.wait);
    }
  }
  if(!s.active && s.queue.length) begin(s);
  const job=s.active;
  if(job) {
    job.elapsed+=dt;
    const ratio=job.travel?Math.min(1,job.elapsed/job.travel):1;
    s.teacher=job.target.map((v,i)=>job.from[i]+(v-job.from[i])*ratio);
    if(job.elapsed>=job.total) complete(s);
  }
  if(s.choice===null && s.done>=Math.ceil(s.day.count/2)) return 'conversation';
  if(s.done===s.day.count && s.project && !s.logs) return 'finished';
  return 'work';
}
export function studentSpot(p) {
  return p.bed>=0?beds[p.bed]:positions[p.slot];
}
