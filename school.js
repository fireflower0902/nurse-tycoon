import { captionMarkup } from './story-caption.js?v=1';
import { createPanelVoice } from './story-voice.js?v=2';
import { schoolIntroVoice, schoolTalkVoice, schoolEndingVoice } from './voice-cast.js?v=2';
import { sideCampaigns, sideEpisode, nextSideEpisode } from './progress.js';
import { bindSound } from './sound.js?v=31';
import {days,memoryFor,exercises} from './school-days.js?v=27';
import {newShift,advance,schedule,ready,taskName,duties,plans} from './school-shift.js';
import {schoolRoom} from './school-room.js';
import {BackgroundMusic} from './bgm.js?v=33';

const $=selector=>document.querySelector(selector);
const panel=$('#panel');
const sky=$('#sky');
const draw=schoolRoom($('canvas'));
const music=new BackgroundMusic(true);
const { key } = sideCampaigns.find(entry => entry.id === 'school');
const requested=Number(new URLSearchParams(location.search).get('day'));
let records={},shift,labels=[],mode,day;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  records=saved?.records||{};
} catch { $('#error').textContent='저장한 수첩을 열지 못했어요.'; }
function save(){
  try{
    localStorage.setItem(key,JSON.stringify({records}));
    $('#error').textContent='';
  }catch{ $('#error').textContent='이 브라우저에 수첩을 저장하지 못했어요.'; }
}
const voice=createPanelVoice(active=>music.setVoiceActive(active));
voice.setMuted(bindSound(music,{onChange:voice.setMuted}).muted);
function nextDay(){return nextSideEpisode(records);}
function show(view,title,body){
  voice.clear();
  mode=view;
  panel.innerHTML=body;
  panel.scrollTop=0;
  sky.innerHTML='<span>'+title+'</span>';
  $('#labels').replaceChildren();
  labels=[];
  music.setHeld(view==='pause');
  music.setScene(['work','pause','talk','exercise'].includes(view)?'clinic':view==='finish'?'diary':null);
}
function text(node,value){
  if(node.textContent!==value)node.textContent=value;
}
function calendar(){
  shift=null;
  const unlocked=nextDay();
  const count=Object.keys(records).length;
  show('calendar','해솔초 · 출석부',`
    <div class="kicker">${count+'편 완료 · 정시 퇴근 '+Object.values(records).filter(r=>r.onTime).length+'회'}</div>
    <h1>선생님, 내일도 계세요?</h1>
    <small>3월 첫 출근부터 이듬해 2월 졸업식까지, 기억에 남은 이야기 30편을 담았어요.</small>
    <div class="grid">${days.map(d=>`<button data-day="${d.number}" class="${d===day?'selected':records[d.number]?'done':''}" ${!records[d.number]&&d.number!==unlocked?'disabled':''}>${d.number}</button>`).join('')}</div>
    <small>다시 플레이하면 정시 퇴근 기록만 갱신돼요.</small>`);
  for(const b of panel.querySelectorAll('[data-day]'))b.onclick=()=>brief(days[b.dataset.day-1]);
}
function brief(d){
  day=d;
  shift=null;
  const memory=memoryFor(day.number,records);
  show('brief',(records[d.number]?'다시 플레이 · ':'첫해 · ')+day.chapter,`
    <div class="row"><span class="kicker">${d.episode} · ${d.month}월 · ${d.chapter}</span><button id="days">출석부</button></div>
    <h1>${d.title}</h1>
    ${memory?`<small>${captionMarkup(memory)}</small>`:''}
    <p>${captionMarkup(d.intro)}</p>
    ${records[d.number]?`<details><summary>지난번 퇴근길 메모</summary><p>${captionMarkup(d.choices[records[d.number].choice][1])}</p></details>`:''}
    <p class="note"><b>${d.duty}</b> · 방문 ${d.count}명<br>${d.sports?'운동회 주간에는 한꺼번에 찾아와요.':d.number===1?'학생이 돌아간 뒤 방문 일지까지 적어 주세요.':'쉬는 시간에 학생이 몰려요. 비는 시간에 학교 업무를 챙겨요.'}</p>
    <div class="row action"><button id="guide">게임 방법</button><button class="go" id="start">등교 준비</button></div>`);
  voice.show(panel,schoolIntroVoice(d,memory),{autoplay:false});
  $('#days').onclick=calendar;
  $('#start').onclick=prepare;
  $('#guide').onclick=guide;
}
function guide(){
  show('guide','교무실 · 첫 인계',`<h1>보건실에서 보내는 하루</h1>
    <p>아이 머리 위 <b>이름표</b>를 누르면 노란 표시의 김 선생님이 찾아가요. 같은 아이의 다음 이름표를 눌러 교실 복귀까지 챙겨 주세요.</p>
    <p>침대에 누운 아이는 8초 뒤 다시 확인해요. 그동안 다른 아이를 만나거나 책상 일을 할 수 있어요.</p>
    <p>할 일은 세 건까지 예약할 수 있어요. 예약을 누르면 취소돼요. 종이 울려도 남은 일을 마칠 수 있어요.</p>
    <div class="row"><button id="back">돌아가기</button><button class="go" id="start">등교 준비</button></div>`);
  $('#back').onclick=()=>brief(day);
  $('#start').onclick=prepare;
}
function prepare(){
  show('prepare','등교 전 · 교무실',`<h1>오늘은 뭘 미리 해 둘까요?</h1>
    <p>${day.number===1?'첫날은 기록 양식부터 추천해요.':day.number>=5?'보호자 연락이 필요한 학생도 찾아와요.':'쉬는 시간 사이에 기록을 모아 쓸 수 있어요.'}</p>
    ${plans.map(([name,effect],i)=>`<button class="answer ${i===0?'go':''}" data-plan="${i}">${name}<small>${effect}</small></button>`).join('')}
    <button class="action" id="back">돌아가기</button>`);
  $('#back').onclick=()=>brief(day);
  for(const b of panel.querySelectorAll('[data-plan]'))b.onclick=()=>{
    shift=newShift(day,Number(b.dataset.plan));
    advance(shift,0);
    work();
  };
}
function deskExercise() {
  const [title,prompt,answer,others,tip]=exercises[day.number];
  const options=[...others];
  options.splice((day.number+shift.plan)%3,0,answer);
  show('exercise','책상 업무 · 시간 정지',`<div class="kicker">${day.duty}</div><h1>${title}</h1>
    <p>${prompt}</p><div id="feedback" role="status"></div>
    ${options.map(option=>`<button class="answer">${option}</button>`).join('')}`);
  for(const button of panel.querySelectorAll('.answer')) button.onclick=()=>{
    if(button.textContent!==answer) {
      button.disabled=true;
      $('#feedback').textContent=tip;
      return;
    }
    shift.checked=true;
    work();
    book('project');
  };
}
function book(key){
  if(key==='project'&&exercises[day.number]&&!shift.checked&&shift.queue.length<3) return deskExercise();
  const warning=schedule(shift,key);
  if(warning) {
    shift.warning=warning;
    shift.warningUntil=shift.time+1.6;
  }
  update();
}
function work(){
  show('work','',`<div id="work">
    <div class="row"><b id="count"></b><button id="pause">일시정지</button></div>
    <p id="status" aria-live="polite"></p>
    <progress max="1" value="0"></progress>
    <div id="todo"></div>
    <div class="row"><button id="schoolwork"></button><button id="log"></button></div>
    <small id="hint"></small>
  </div>`);
  labels=shift.students.map(p=>{
    const b=document.createElement('button');
    b.innerHTML='<b>'+p.name+'</b><span></span>';
    b.onclick=()=>book(p.id);
    $('#labels').append(b);
    return b;
  });
  $('#schoolwork').onclick=()=>book('project');
  $('#log').onclick=()=>book('log');
  $('#pause').onclick=pause;
  update();
}
function pause(){
  if(mode!=='work')return;
  show('pause','보건실 · 잠시 멈춤',`<h1>잠시 쉬어 갈까요?</h1>
    <p>오늘은 ${plans[shift.plan][0]}를 했어요. 이름표가 주황색이면 오래 기다린 아이예요. 일지와 학교 업무도 마쳐 주세요.</p>
    <div class="row"><button id="leave">오늘 다시 시작</button><button id="resume" class="go">계속하기</button></div>`);
  $('#resume').onclick=work;
  $('#leave').onclick=()=>brief(day);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function update(){
  const s=shift;
  const left=Math.ceil(s.limit-s.time);
  const pending=key=>s.queue.includes(key)||s.active?.key===key;
  text(sky.firstChild,`${day.episode} · ${left>0?'하교까지 '+left+'초':'방과 후 +'+Math.abs(left)+'초'}`);
  const outside=s.students.filter(p=>p.tasks.length&&p.arrival<=s.time&&p.slot<0).length;
  text($('#count'),`교실 복귀 ${s.done}/${day.count}명${outside?' · 복도 '+outside+'명':''}`);
  for(const p of s.students){
    const b=labels[p.id];
    b.hidden=p.slot<0;
    if(b.hidden)continue;
    const active=s.active?.key===p.id;
    const queued=s.queue.includes(p.id);
    const resting=p.until>s.time;
    b.disabled=!ready(s,p)||pending(p.id);
    b.className=active?'working':queued?'booked':resting?'resting':p.wait>10&&p.tasks[0]==='check'?'waiting':'';
    text(b.lastChild,active?'진행 중':queued?'예약됨':resting?'휴식 '+Math.ceil(p.until-s.time)+'초':duties[p.tasks[0]]);
  }
  const job=s.active;
  const next=s.students.find(p=>ready(s,p)&&!pending(p.id));
  const status=job?taskName(s,job.key)+(job.kind==='check'?' · “'+job.p.visit+'”':''):
    next?next.name+'의 이름표를 눌러 주세요.':!s.project?'지금 학교 업무를 할 수 있어요.':s.logs?'일지를 정리해 주세요.':'다음 방문을 기다리는 중이에요.';
  text($('#status'),s.warningUntil>s.time?s.warning:status);
  $('progress').value=job?job.elapsed/job.total:0;
  const todo=$('#todo');
  const signature=JSON.stringify(s.queue);
  if(todo.dataset.signature!==signature){
    todo.dataset.signature=signature;
    todo.innerHTML=s.queue.length?'':'예약 없음 · 다른 업무도 미리 누를 수 있어요.';
    s.queue.forEach((key,i)=>{
      const b=document.createElement('button');
      b.textContent=taskName(s,key)+' ×';
      b.onclick=()=>{s.queue.splice(i,1);update();};
      todo.append(b);
    });
  }
  const project=$('#schoolwork'), log=$('#log');
  project.disabled=s.project||pending('project');
  text(project,(s.project?'✓ ':'')+day.duty);
  log.disabled=!s.logs||pending('log');
  log.className=log.disabled?'':'ready';
  text(log,'일지 기록 '+s.logs+'건');
  const upcoming=s.students.find(p=>p.arrival>s.time);
  text($('#hint'),upcoming?'다음 방문 '+Math.ceil(upcoming.arrival-s.time)+'초 뒤 · '+plans[s.plan][1]:'마지막 방문까지 도착했어요. 기록과 학교 업무를 확인하세요.');
}
function conversation(){
  show('talk','보건실 · 시간이 멈췄어요',`<div class="kicker">${day.episode} · ${day.title}</div>
    <h1>잠깐 나눈 이야기</h1><p class="reply">${captionMarkup(day.question)}</p>
    ${day.choices.map(([answer],i)=>`<button class="answer" data-choice="${i}">${answer}</button>`).join('')}`);
  voice.show(panel,schoolTalkVoice(day));
  for(const b of panel.querySelectorAll('[data-choice]')) b.onclick=()=>{shift.choice=Number(b.dataset.choice);work();};
}
function finish(){
  const s=shift;
  const onTime=s.time<=s.limit;
  const previous=records[day.number];
  records[day.number]={choice:previous?.choice??s.choice,onTime:onTime||!!previous?.onTime};
  save();
  const last=day.number===days.length;
  show('finish','해솔초 · 퇴근길',`<div class="kicker">${day.episode} · ${onTime?'정시 퇴근':'방과 후 '+Math.ceil(s.time-s.limit)+'초'}</div>
    <h1>${last?'지우의 졸업식, 나의 첫해':day.title}</h1>
    <p class="reply">${captionMarkup(day.choices[s.choice][1])}</p>
    <p class="note">학생 ${s.done}명 복귀 · 일지 작성 완료<br>${day.duty} 완료 · 가장 긴 첫 대기 ${Math.ceil(s.maxWait)}초</p>
    <small>${previous?'기존 이야기 선택은 그대로 남아요.':last?'해솔초 보건실 30편을 모두 마쳤어요.':'이 브라우저의 보건실 수첩에 기록해요.'}</small>
    <div class="row action"><button id="days">출석부</button><button class="go" id="next">${previous||last?'근무일지로':'다음 등교'}</button></div>`);
  voice.show(panel,schoolEndingVoice(day,s.choice));
  $('#days').onclick=calendar;
  $('#next').onclick=()=>{if(previous||last)location.href=`./?journal=bonus&side=school&ep=${day.number}`;else brief(days[day.number]);};
}
let lastFrame=performance.now();
function frame(now){
  const dt=Math.min(.2,(now-lastFrame)/1000);
  lastFrame=now;
  if(mode==='work'){
    const result=advance(shift,dt);
    if(result==='conversation')conversation();
    else if(result==='finished')finish();
    else update();
  }
  const studentTalk=mode==='talk'&&![5,8,10,13,16,17,18,20,23,28].includes(day.number);
  draw(shift,dt,now/1000,labels,studentTalk);
  requestAnimationFrame(frame);
}
brief(days[sideEpisode(records, requested)-1]);
requestAnimationFrame(frame);
