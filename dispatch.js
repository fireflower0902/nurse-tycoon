import { captionMarkup } from './story-caption.js?v=1';
import { createPanelVoice } from './story-voice.js?v=2';
import { STATION_FAILURE, stationIntroVoice, stationVisitorVoice, stationEndingVoice } from './voice-cast.js?v=2';
import { encounters, problems } from './dispatch-dialogue.js';
import { sideCampaigns, sideEpisode, nextSideEpisode } from './progress.js';
import { bindSound } from './sound.js?v=31';
import { shifts, conditions } from './dispatch-days.js';
import { plaza, plazaScale, plazaOffset } from './dispatch-plaza.js';
import { BackgroundMusic } from './bgm.js?v=33';

const $ = selector => document.querySelector(selector);
const panel = $('#panel');
const sky = $('#sky');
const draw = plaza($('canvas'));
const music = new BackgroundMusic(true);
const requested = Number(new URLSearchParams(location.search).get('day'));
const { key } = sideCampaigns.find(entry => entry.id === 'dispatch');
const pay = 250000;
const won = amount => amount.toLocaleString('ko-KR') + '원';
const names = ['접수','검사 지원','귀가 안내'];
let records = {};
try {
  const saved = JSON.parse(localStorage.getItem(key));
  records = saved?.records || {};
} catch { $('#error').textContent = '저장 기록을 읽을 수 없어요.'; }
function save() {
  try {
    localStorage.setItem(key,JSON.stringify({records}));
    $('#error').textContent = '';
  } catch { $('#error').textContent = '브라우저에 저장하지 못했어요. 창을 닫으면 기록이 사라질 수 있어요.'; }
}
const voice=createPanelVoice(active=>music.setVoiceActive(active));
voice.setMuted(bindSound(music,{onChange:voice.setMuted}).muted);
const unlocked = () => nextSideEpisode(records);
let day = shifts[sideEpisode(records, requested)-1];
let state, playing = false;
function show(html, label) {
  voice.clear();
  panel.innerHTML=html;
  panel.scrollTop=0;
  sky.innerHTML='<span>'+label+'</span>';
}
function brief() {
  music.setScene(null);
  state=null;
  const [weather, description]=conditions[day.type];
  show(`<div class="row"><div class="kicker">파견 ${String(day.day).padStart(2,'0')}/30 · ${day.chapter}</div><button id="days">근무표</button></div>
    <h1>${day.title}</h1><p>${captionMarkup(day.intro)}</p>
    <p class="note"><b>${weather} · ${day.count}명 · ${day.seconds}초</b><br>${description}</p>
    <small>파견 20만 + 위험수당 5만 · ${records[day.day]?'이미 정산한 회차예요':'본편과 별도로 저장돼요'}</small>
    <div class="row action"><button id="guide">게임 방법</button><button id="start" class="go">${day.day===1&&!records[1]?'첫 근무 배우기':'근무 시작'}</button></div>`,
    '2021년 여름 · 파견 수첩');
  voice.show(panel,stationIntroVoice(day),{autoplay:false});
  $('#days').onclick=calendar;
  $('#guide').onclick=guide;
  $('#start').onclick=day.day===1&&!records[1]?guide:start;
}
function calendar() {
  music.setScene(null);
  const count=Object.keys(records).length;
  show(`<div class="kicker">번외편 · ${count}회 근무 완료</div>
    <h1>그해 여름, 임시선별검사소</h1>
    <small>누적 수당 ${won(count*pay)} · 다시 해도 중복 지급되지 않아요.</small>
    <div class="grid">${shifts.map(d=>`<button data-day="${d.day}" class="${d.day===day.day?'selected':records[d.day]?'done':''}" ${!records[d.day]&&d.day!==unlocked()?'disabled':''}>${d.day}</button>`).join('')}</div>
    <small>당시 파견 수당 사례를 바탕으로 재구성한 가상의 근무예요. 본편 보유금과 별도로 집계해요.</small>`,'한울역 · 근무표');
  for (const button of panel.querySelectorAll('[data-day]')) button.onclick=()=>{
    day=shifts[Number(button.dataset.day)-1];
    brief();
  };
}
function guide() {
  show(`<h1>노란 표시가 나예요</h1>
    <p>사람들은 왼쪽부터 접수 → 검사 지원 → 귀가 안내 순서로 이동해요. <b>천막이나 업무 버튼</b>을 누르면 그 줄을 계속 맡아요.</p>
    <p>파란 윤 선생의 버튼을 누르면 서로 자리를 바꿔요. 비어 있는 줄로 직접 이동할 수도 있어요.</p>
    <p>더위가 100이면 6초간 쉬어요. 미리 쉬면 4초면 돼요. 목표 인원을 마쳐야 다음 회차가 열려요.</p>
    <div class="row"><button id="back">돌아가기</button><button class="go" id="go">근무 시작</button></div>`,'출근 전 인계');
  $('#back').onclick=brief;
  $('#go').onclick=start;
}
function schedule(type,n) {
  return Array.from({length:n},(_,i)=>{
    const f=i/(n-1);
    if(type==='bus') return i<Math.ceil(n/2) ? 3*f : 27+5*f;
    if(type==='rush') {
      const first=Math.ceil(n/2);
      return i<first ? i*1.2 : 20+(i-first)*1.2;
    }
    if(type==='late') return 43*Math.sqrt(f);
    if(type==='rain') return 40*(.5+4*(f-.5)**3);
    return 40*f;
  });
}
function start() {
  state={time:0, next:0, arrivals:schedule(day.type,day.count), lanes:[0,0,0], workers:[0,1],
    progress:[0,0,0], heat:0, rest:0, breaks:0, done:0, auto:0, assisted:-1, event:false,
    target:Math.ceil(day.count*.8), heatRate:conditions[day.type][2], move:0};
  show(`<div id="work"><div class="row"><b id="goal"></b><b id="heat"></b></div>
    <meter min="0" max="100" low="65" high="85" optimum="10"></meter>
    <div class="lanes">${names.map(name=>`<button>${name}<b></b><em></em><i></i></button>`).join('')}</div>
    <div id="tip" role="status"></div>
    <div class="row"><button id="rest" class="go">그늘에서 쉬기 · 4초</button><button id="pause">일시정지</button></div></div>`,'');
  state.buttons=[...panel.querySelectorAll('.lanes button')];
  state.buttons.forEach((button,i)=>button.onclick=()=>move(i));
  $('#pause').onclick=pause;
  $('#rest').onclick=()=>rest(false);
  resume();
}
$('canvas').onclick=e=>{
  const rect=e.target.getBoundingClientRect();
  const unit=plazaScale(rect.width,rect.height);
  const x=(e.clientX-rect.left-rect.width/2)/unit;
  const y=(e.clientY-rect.top-rect.height/2)/unit-plazaOffset;
  if(Math.abs(x)<5.25 && y>-4.7 && y<3.2) move(Math.round(x/3.5)+1);
};
function move(i) {
  const s=state;
  if(!playing||s.rest||s.workers[0]===i) return;
  if(i===s.workers[1]) s.workers[1]=s.workers[0];
  s.workers[0]=i;
  s.move=.5;
  update();
}
function rest(forced) {
  if(!playing||state.rest) return;
  state.rest=forced?6:4;
  if(forced) state.auto++;
  else state.breaks++;
  state.returnTo=state.workers[0];
  state.workers[0]=-1;
  update();
}
function resume() {
  voice.clear();
  playing=true;
  music.setHeld(false);
  music.setScene('clinic');
  $('#dialog')?.remove();
  $('#work').hidden=false;
  update();
}
function dialog(text,actions,dialogue=[]) {
  playing=false;
  music.setHeld(true);
  $('#work').hidden=true;
  const card=document.createElement('div');
  card.id='dialog';
  card.innerHTML=text;
  for(const [label,action] of actions) {
    const button=document.createElement('button');
    button.className='action go';
    button.style.width='100%';
    button.textContent=label;
    button.onclick=action;
    card.append(button);
  }
  panel.append(card);
  voice.show(card,dialogue);
  panel.scrollTop=0;
}
function pause() {
  if(!playing) return;
  dialog('<h1>잠시 멈췄어요</h1><p>근무를 나가면 이번 회차는 처음부터 시작해요.</p>',
    [['계속하기',resume],['근무 나가기',()=>{music.setScene(null);brief();}]]);
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); });
function encounter() {
  const [title,line,a,afterA,b,afterB]=encounters[day.day];
  function choose(memory) {
    state.memory=memory;
    resume();
  }
  dialog(`<div class="kicker">한울역 · ${title}</div><h1>잠깐만요, 선생님</h1><p>${captionMarkup(line)}</p>`,
    [[a,()=>choose(afterA)],[b,()=>choose(afterB)]],stationVisitorVoice(line));
}
function supportChoice() {
  state.event=true;
  const helpEntry=['family','late','bus','rain'].includes(day.type);
  const lane=helpEntry?0:2;
  dialog(`<div class="kicker">윤 선생 · 교대 시간</div><h1>${captionMarkup('“'+problems[day.type]+'”')}</h1>
    <p>남은 근무 동안 한 가지 지원을 받을 수 있어요.</p>`,[
    [names[lane]+' 인력 지원 · 해당 줄 자동 진행',()=>{state.assisted=lane;resume();}],
    ['그늘막 확장 · 더위 증가 절반',()=>{state.heatRate*=.5;resume();}],
  ],[['stationNurse',problems[day.type]]]);
}
function tick(dt) {
  const s=state;
  s.time+=dt;
  while(s.arrivals[s.next]<=s.time) { s.next++; s.lanes[0]++; }
  if(s.rest) {
    s.rest=Math.max(0,s.rest-dt);
    s.heat=Math.max(0,s.heat-25*dt);
    if(!s.rest) s.workers[0]=s.returnTo;
  } else {
    s.heat=Math.min(100,s.heat+dt*2.2*s.heatRate);
    if(s.heat>=100) rest(true);
  }
  s.move=Math.max(0,s.move-dt);
  for(let i=2;i>=0;i--) {
    if(!s.lanes[i]) continue;
    const mine=s.workers[0]===i;
    const partner=s.workers[1]===i;
    let rate=mine&&!s.move ? 1 : partner ? .88 : 0;
    if(i===s.assisted) rate+=.52;
    const duration=[day.type==='family'?2.1:1.6,2.25,1.45][i];
    s.progress[i]+=dt*rate/duration;
    if(s.progress[i]>=1) {
      s.progress[i]=0;
      s.lanes[i]--;
      if(i===2) s.done++;
      else s.lanes[i+1]++;
    }
  }
  if(s.time>=day.seconds||s.done===day.count) return finish();
  if(encounters[day.day]&&!s.memory&&s.time>=day.seconds*.24) return encounter();
  if(day.day>=4&&!s.event&&s.time>=day.seconds*(day.type==='bus' ? .32 : .42)) return supportChoice();
  update();
}
function setText(element,value) {
  if(element.textContent!==value) element.textContent=value;
}
function update() {
  const s=state;
  const arrival=day.type==='rush' && s.time>=15 && s.time<25;
  const notice=arrival ? (s.time<20?' · 열차 곧 도착':' · 2차 인파') : '';
  setText(sky.firstChild, `파견 ${String(day.day).padStart(2,'0')} · ${Math.ceil(day.seconds-s.time)}초 남음${notice}`);
  setText($('#goal'), `귀가 ${s.done}/${day.count}명 · 목표 ${s.target}명`);
  setText($('#heat'), '더위 '+Math.floor(s.heat));
  $('meter').value=s.heat;
  s.buttons.forEach((button,i)=>{
    const owner=s.workers.indexOf(i);
    button.className=owner===0?'mine':owner===1?'partner':'';
    setText(button.querySelector('b'), s.lanes[i]+'명');
    setText(button.querySelector('em'), ['나','윤 선생'][owner] || (i===s.assisted?'지원 인력':'탭해 이동'));
    button.querySelector('i').style.width=s.progress[i]*100+'%';
    button.disabled=!!s.rest;
  });
  $('#rest').disabled=!!s.rest;
  setText($('#rest'), s.rest?`교대 중 · ${Math.ceil(s.rest)}초`:'그늘에서 쉬기 · 4초');
  const empty=s.lanes.findIndex((n,i)=>n&&!s.workers.includes(i)&&i!==s.assisted);
  const tip=s.rest?'윤 선생이 자리를 지키고 있어요.':s.heat>80?'더위가 높아요. 강제 휴식 전에 잠깐 쉬어요.':
    empty>=0?`${names[empty]}에 ${s.lanes[empty]}명이 기다려요. 해당 버튼을 눌러 이동하세요.`:
    s.assisted>=0?names[s.assisted]+'에 지원 인력이 왔어요.':'자리를 맡으면 자동으로 진행돼요. 파란 버튼을 누르면 서로 교대해요.';
  if($('#tip').textContent!==tip) $('#tip').textContent=tip;
}
function finish() {
  playing=false;
  const s=state;
  const success=s.done>=s.target;
  const paid=!!records[day.day];
  if(success) {
    records[day.day]=Math.max(records[day.day]||0,s.done);
    save();
  }
  music.setScene('diary');
  const end=day.day===30;
  show(`<div class="kicker">파견 ${String(day.day).padStart(2,'0')} · 근무일지 · 귀가 ${s.done}명 · 남은 인계 ${day.count-s.done}명</div>
    <h1>${success?end?'서른 번의 근무를 마치며':'오늘의 근무를 마쳤어요':'목표까지 '+(s.target-s.done)+'명'}</h1>
    ${s.memory ? `<p class="note">${captionMarkup(s.memory)}</p>` : ''}
    <p>${captionMarkup(success?day.ending:STATION_FAILURE)}</p>
    <p class="note">자율 휴식 ${s.breaks}회 · 강제 휴식 ${s.auto}회<br>
    ${!success?'다시 도전하면 이번 근무를 완료할 수 있어요.':(paid?'정산 완료':'+250,000원')+' · 누적 '+won(Object.keys(records).length*pay)}</p>
    <div class="row"><button id="list">근무표</button><button id="next" class="go">${!success?'다시 도전':paid||end?'근무일지로':'다음 근무'}</button></div>`,'한울역 · 퇴근길');
  voice.show(panel,stationEndingVoice(day,success,s.memory));
  $('#list').onclick=calendar;
  $('#next').onclick=()=>{
    if(success&&(paid||end)) {location.href=`./?journal=bonus&side=dispatch&ep=${day.day}`;return;}
    if(success) day=shifts[day.day];
    brief();
  };
}
let last=performance.now();
function frame(now) {
  const dt=Math.min(.15,(now-last)/1000);
  last=now;
  if(playing) tick(dt);
  const rush=day.type==='rush';
  const time=state?.time||0;
  const crowded=rush && (time<10 || (time>=18 && time<31));
  draw(state?.lanes||[2,1,1],state?.workers||[0,1],day.type,now/1000,dt,crowded);
  requestAnimationFrame(frame);
}
brief();
requestAnimationFrame(frame);
