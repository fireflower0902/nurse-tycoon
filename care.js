import { captionMarkup } from './story-caption.js?v=1';
import { createPanelVoice } from './story-voice.js?v=2';
import { CARE_LAST, careIntroVoice, careTalkVoice, careEndingVoice } from './voice-cast.js?v=2';
import { sideCampaigns, sideEpisode, nextSideEpisode } from './progress.js';
import { bindSound } from './sound.js?v=31';
import {days,people,memory} from './care-days.js';
import {start,order,status,advance,score} from './care-shift.js';
import {careRoom} from './care-room.js';
import {BackgroundMusic} from './bgm.js?v=33';
const $=q=>document.querySelector(q);
const panel=$('#panel'), sky=$('#sky'),labels=$('#labels');
const draw=careRoom($('canvas'));
const requested=Number(new URLSearchParams(location.search).get('day'));
const { key } = sideCampaigns.find(entry => entry.id === 'care');
let records={},s,d,view,help=false;
try{
 const data=JSON.parse(localStorage.getItem(key));
 for(const day of days){
  const r=data?.records?.[day.number];
  if([0,1].includes(r?.choice))records[day.number]=r;
 }
}catch{$('#error').textContent='저장 기록을 읽지 못했어요.';}
function save(){
 try{localStorage.setItem(key,JSON.stringify({records}));$('#error').textContent='';}
 catch{$('#error').textContent='이 기기에서 진행 상황을 저장할 수 없어요.';}
}
const music=new BackgroundMusic(true);
const voice=createPanelVoice(active=>music.setVoiceActive(active));
voice.setMuted(bindSound(music,{onChange:voice.setMuted}).muted);
function show(mode,caption,body){
 voice.clear();
 view=mode;
 panel.className=mode;
 panel.innerHTML=body;
 panel.scrollTop=0;
 labels.replaceChildren();
 sky.innerHTML='<span>'+caption+'</span>';
 music.setHeld(mode==='pause');
 music.setScene(['work','pause','talk','handover'].includes(mode)?'clinic':mode==='finish'?'diary':null);
}
function next(){return nextSideEpisode(records);}
function journal(){
 show('journal','302호 · 근무일지',`
 <div class="row"><b>첫 봄부터 다음 봄까지</b><button id="back">닫기</button></div>
 <small>${Object.keys(records).length} / 30편 · ★ ${Object.values(records).reduce((a,r)=>a+r.best,0)} / 90 · 최고 기록 유지</small>
 <div class="grid">${days.map(day=>`<button data-day="${day.number}" class="${d===day?'selected':records[day.number]?'done':''}" ${records[day.number]||day.number===next()?'':'disabled'}>${day.number}${records[day.number]?'<br>'+'★'.repeat(records[day.number].best):''}</button>`).join('')}</div>
 <details><summary>함께한 순간들</summary>${days.filter(day=>records[day.number]).map(day=>`<p><b>${day.episode} · ${day.title}</b><br>${day.choices[records[day.number].choice][1]}</p>`).join('')||'<p>첫 인계를 마치면 여기에 기록이 남아요.</p>'}</details>`);
 $('#back').onclick=()=>brief(d);
 for(const b of panel.querySelectorAll('[data-day]'))b.onclick=()=>brief(days[b.dataset.day-1]);
}
function brief(day){
 d=day;s=null;help=false;
 const last=memory(d,records);
 show('brief',(records[d.number]?'다시 플레이 · ':'302호의 사계절 · ')+d.chapter,`
 <div class="row"><span class="kicker">${d.episode} / 30 · ${d.number===30?'이듬해 ':''}${d.month}월 · ${people[d.person]} 님</span><button id="days">근무일지</button></div>
 <h1>${d.title}</h1><p>${captionMarkup(d.intro)}</p>
 ${last?`<p class="note"><b>지난번에</b> · ${captionMarkup(last)}</p>`:''}
 <div class="goal"><b>오늘의 약속</b> · ${start(d).deadline}초 안에 ${people[d.person]} 님의 ${d.focus} 마치기</div>
 <small>${d.number===1?'오금순 님의 첫 순회가 끝나면 같은 카드를 다시 눌러 호칭을 확인해요.':d.number>=21?'팀 공유까지 마치고 인계해요. 동료 지원은 두 번이에요.':d.number>=6?'돌봄 뒤에는 잠시 기다렸다 다시 확인해요.':'세 분의 순회와 돌봄, 간호 기록을 마쳐 주세요.'}</small>
 <div class="row action"><button id="guide">게임 방법</button><button class="go" id="start">${records[d.number]?'다시 근무하기':'근무 시작'}</button></div>`);
 voice.show(panel,careIntroVoice(d,last),{autoplay:false});
 $('#days').onclick=journal;
 $('#start').onclick=()=>{s=start(d);work();};
 $('#guide').onclick=()=>{
  show('guide','302호 · 첫 인계',`<h1>세 분의 하루를 맡아요</h1>
  <p>침상 이름이나 아래 카드를 눌러요. 노란 화살표가 나예요. 예약을 다시 누르면 취소돼요.</p>
  <p>호출이 오래 기다리면 주황색이 돼요. <b>동료 요청</b>을 누른 뒤 아직 예약하지 않은 호출을 고르면 파란 화살표 동료가 맡아요. 간호 기록은 직접 해요.</p>
  <p>오늘의 약속을 지키면 ★ 하나, 정시 퇴근하면 ★ 하나, 긴 기다림 없이 인계를 한 번에 맞히면 ★ 하나예요. 대화 중에는 시간이 멈춰요. 내가 고른 약속을 기억했다가 다음 근무자에게 전해 주세요. 시간이 지나도 끝까지 돌볼 수 있어요.</p>
  <button id="back">돌아가기</button>`);
  $('#back').onclick=()=>brief(d);
 };
}
function pause(){
 if(view!=='work')return;
 show('pause','시간 정지','<h1>잠시 쉬어 가요</h1><p>근무를 나가면 이번 회차는 처음부터 시작해요.</p><div class="row"><button id="exit">근무 나가기</button><button class="go" id="resume">계속하기</button></div>');
 $('#exit').onclick=()=>brief(d);$('#resume').onclick=work;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function work(){
 show('work',d.episode+' · '+d.title,`<div class="row"><b id="count"></b><b id="clock"></b><button id="pause">일시정지</button></div>
 <div class="goal" id="goal"></div><div class="lanes">${s.names.map(name=>`<button><em></em><b>${name}</b><span></span><i></i></button>`).join('')}</div>
 <div class="row"><button id="help">동료 요청 · ${s.help}회</button><small id="wait"></small></div><p id="tip"></p>`);
 $('#pause').onclick=pause;
 $('#help').onclick=()=>{help=!help;render();};
 labels.innerHTML=s.names.map(name=>`<button>${name}</button>`).join('');
 const cards=[...panel.querySelectorAll('.lanes button')];
 cards.forEach((b,i)=>b.onclick=labels.children[i].onclick=()=>{
  if(order(s,i,help))help=false;
  render();
 });
 render();
}
function set(el,str){if(el.textContent!==str)el.textContent=str;}
function render(){
 const left=Math.ceil(s.limit-s.time);
 const remaining=Math.max(0,Math.ceil(s.deadline-s.time));
 set($('#goal'),s.met===true?'★ 약속을 지켰어요 · '+d.focus:s.met===false?'약속보다 늦었지만 잘 마쳤어요':s.names[d.person]+' · '+d.focus+(remaining?'까지 '+remaining+'초':' · 늦어도 꼭 찾아가요'));
 set($('#count'),`돌봄 ${s.done} / ${s.total}`);
 set($('#clock'),left>=0?'교대까지 '+left+'초':'연장 +'+(-left)+'초');
 set($('#wait'),'긴 기다림 '+s.late+'건');
 const btn=$('#help');
 const canHelp=s.tasks.some(t=>t.index<t.list.length-1);
 if(!canHelp)help=false;
 btn.disabled=!s.help||!!s.workers[1]||!canHelp;
 btn.setAttribute('aria-pressed',String(help));
 set(btn,help?'요청 취소':s.workers[1]?'동료 지원 중':'동료 요청 · '+s.help+'회');
 set($('#tip'),help?'예약 전 호출을 골라 주세요. 마지막 간호 기록은 직접 맡아요.':s.queue.length?'예약 순서 · '+s.queue.map(i=>s.names[i]).join(' → ')+' (다시 누르면 취소)':s.done===0?'약속이 있는 분부터 순회를 시작하세요.':'호출을 눌러 다음 업무를 예약하세요. 주황색은 오래 기다린 분이에요.');
 s.tasks.forEach((t,i)=>{
  const card=$('.lanes').children[i],tag=labels.children[i];
  const state=status(s,i),job=s.workers.find(j=>j?.i===i);
  const urgent=state==='호출'&&t.wait>8-s.level;
  const progress=job?job.elapsed/job.duration:state==='호출'?Math.min(1,t.wait/(12-s.level)):0;
  card.dataset.state=state;
  card.classList.toggle('target',i===d.person&&s.met===null);
  card.classList.toggle('urgent',urgent);
  tag.className=job?(state==='직접'?'gold':'blue'):urgent?'urgent':'';
  set(card.children[0],state==='예약'?'예약 '+(s.queue.indexOf(i)+1):state==='대기'?Math.ceil(t.ready-s.time)+'초 후':state);
  set(card.children[2],t.list[t.index]||'인계 준비');
  card.children[3].style.width=(100*progress)+'%';
 });
}
function talk(){
 help=false;
 show('talk',people[d.person]+' 님 · 시간 정지',`<b class="kicker">${d.title}</b><h1 style="font-size:21px;margin:14px 0">${captionMarkup('“'+d.line+'”')}</h1>
 ${d.choices.map(([a],i)=>`<button class="choice" data-choice="${i}">${a}</button>`).join('')}`);
 voice.show(panel,careTalkVoice(d));
 panel.querySelectorAll('.choice').forEach((b,i)=>b.onclick=()=>{s.choice=i;s.phase='work';work();});
}
function handover(){
 show('handover','교대 · 인계 확인',`<h1>다음 근무자에게</h1><p>${s.names[d.person]} 님과 함께 정한 일은 무엇이었나요?</p>
 ${d.choices.map(([a],i)=>`<button class="choice" data-answer="${i}">${a}</button>`).join('')}<p id="hint" role="status"></p>`);
 panel.querySelectorAll('.choice').forEach((b,i)=>b.onclick=()=>{
  if(i!==s.choice){s.corrected=true;b.disabled=true;$('#hint').textContent='함께 정한 내용은 “'+d.choices[s.choice][0]+'”였어요. 확인한 뒤 다시 전해 주세요.';}
  else finish();
 });
}
function finish(){
 const onTime=s.time<=s.limit;
 const stars=score(s);
 const previous=records[d.number];
 const best=Math.max(previous?.best||0,stars);
 records[d.number]=previous?{...previous,best}:{best,choice:s.choice,onTime,late:s.late,corrected:!!s.corrected};
 save();
 const last=d.number===30;
 show('finish',d.episode+' · 퇴근길',`<span class="kicker">${onTime?'정시 퇴근':'연장 '+Math.ceil(s.time-s.limit)+'초'} · 긴 기다림 ${s.late}건 · ${s.corrected?'인계 수정 완료':'한 번에 인계 성공'}</span>
 <div class="stars" aria-label="별 ${stars}개">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div>
 <small>${s.met?'약속 성공':'약속 지연'} · ${onTime?'정시 교대':'시간 초과'} · ${s.corrected||s.late?'다음엔 기다림과 인계를 챙겨요':'기다림 없이 정확한 인계'}</small>
 <h1>${last?'다시 봄, 302호':d.title}</h1><p>${captionMarkup(d.choices[s.choice][1])}</p>
 ${last?`<p class="note">${captionMarkup(CARE_LAST)}</p>`:''}
 <small>${previous?'최고 별점만 갱신돼요.':Object.keys(records).length+' / 30편 · 이 기기의 근무일지'}</small>
 <div class="row action"><button id="days">근무일지</button><button class="go" id="next">${previous||last?'근무일지로':'다음 이야기'}</button></div>`);
 voice.show(panel,careEndingVoice(d,s.choice));
 $('#days').onclick=journal;
 $('#next').onclick=()=>{if(previous||last)location.href=`./?journal=bonus&side=care&ep=${d.number}`;else brief(days[d.number]);};
}
brief(days[sideEpisode(records, requested)-1]);
let before=performance.now();
function frame(now){
 const dt=Math.min(.2,(now-before)/1000);before=now;
 if(view==='work'){
  advance(s,dt);
  if(s.phase==='talk')talk();
  else if(s.phase==='handover')handover();
  else render();
 }
 draw(s,d,view==='pause'?0:dt,now/1000,view==='talk');
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
