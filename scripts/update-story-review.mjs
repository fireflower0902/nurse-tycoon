import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const root=process.cwd();
const {calendar,episodeLabel,stageLength}=await import(pathToFileURL(root+'/career-story.js'));
const {assignment,hospitals}=await import(pathToFileURL(root+'/hospital.js'));
const {shiftScenes}=await import(pathToFileURL(root+'/shift-scenes.js'));
const {afterWork,wardEveningSummary,outpatientEveningSummary}=await import(pathToFileURL(root+'/evenings.js'));
const src=fs.readFileSync('game.js','utf8');
function part(from,to){const i=src.indexOf(from),j=src.indexOf(to,i+from.length);assert.ok(i>=0&&j>i,from);return src.slice(i,j);}
const ctx=vm.createContext({afterWork,wardEveningSummary,outpatientEveningSummary,calendar,episodeLabel,stageLength,assignment,save:{day:1,home:0}});
vm.runInContext([
  part('const DOCTORS =','const RANKS'),part('const HOMES =','const INVEST'),part('const MATE_DEFS =','const FOCUS'),
  part('const EPISODES =','function pickEpisode'),part('function storyFor','function makeCastModel'),
  part('function eveningStory','const EPISODES'),"const todayAssignment=()=>assignment(save.day);",
  'function closeDay(eve){'+part('  const closing = {','  save.day++;')+'return eve;}',
  'this.shop=SHOP.map(({name,cost,desc,fromDay=1})=>({name,cost,desc,fromDay}));this.docs=DOCTORS;this.events=EPISODES;this.morning=storyFor;this.night=(r,c)=>closeDay(eveningStory(r,c));'
].join('\n'),ctx);
const names={patient:'어르신',child:'아이',family:'보호자',narr:'내레이션',me:'나',park:'박 선생',lee:'이 선생',lead:'한 팀장',boss:'최원장',friend:'수진'};
const lines=[], intern=new Map();
function encode(seq,sub='대진의'){
  return seq.flatMap(s=>{
    const speaker=names[s.who]??sub;
    const entries=s.quiz?[...(s.pre?[[speaker,s.pre]]:[]),['퀴즈','문제 은행에서 한 문항 출제'],[speaker+' · 정답',s.ok],[speaker+' · 오답',s.bad]]:[[speaker,s.text]];
    return entries.map(e=>{const k=JSON.stringify(e);if(!intern.has(k)){intern.set(k,lines.length);lines.push(e);}return intern.get(k);});
  });
}
const days=calendar.map(d=>{
 ctx.save.day=d.day;
 const ep=assignment(d.day),morn=[];
 function branch(label,doc,todayEp,ate=true){
   ctx.save.todayEp=todayEp;ctx.save.lastAteLunch=ate;
   morn.push({label,lines:encode(ctx.morning(doc).steps,doc.name)});
 }
 if(ep)branch('기본 장면',ctx.docs[0]);
 else {
   if(d.day>=6)for(const evt of ctx.events)branch('최원장 · '+evt.title,ctx.docs[0],evt.id);
   else if(d.day===2){branch('전날 점심 먹음',ctx.docs[0]);branch('전날 점심 거름',ctx.docs[0],null,false);}
   else branch('최원장 근무',ctx.docs[0]);
   if(d.day>=4) for(const doc of ctx.docs.slice(1))branch(doc.name+' · '+doc.trait,doc);
 }
 const nights=[];
 const conditions=ep?['기본','미완료 있음']:['평온 · 점심 먹음','점심 거름','환자 폭언','팀장 질책','퀴즈 오답','야근 45분','불쾌한 발언'];
 for(const choice of ['rest','friend','diary']){
   for(const [i,label] of conditions.entries()){
     const served=ep?.patients? ep.patients-(i===1?1:0):ep?0:12;
     const st={served,rx:ep&&!ep.patients?(i===1?3:6):0,rude:!ep&&i===2?2:0,taeum:!ep&&i===3?1:0,quizBad:!ep&&i===4?1:0,harass:!ep&&i===6?1:0,angry:0,ateLunch:i!==1};
     const scene=ctx.night({day:d.day,st,overtime:!ep&&i===5?45:0,chartOT:0},choice);
     nights.push({choice,condition:ep&&!ep.patients?(i?'처방전 3번':'처방전 6번'):label,lines:encode(scene.steps)});
   }
 }
 const moment=shiftScenes.get(d.day);
 return {moment:moment&&{title:moment.title,cue:moment.cue,lines:encode(moment.steps),echo:encode([{who:'me',text:moment.echo}])},day:d.day,stage:d.stage,local:d.localDay,episode:d.episode,tenure:d.tenure,careerMonths:d.careerMonths,title:d.title,unit:ep?.unit||'의원 외래',shift:ep?.shift||'주간',guide:ep?.guide||'',check:ep?.check,morn,nights};
});
const content = { hospitals, lines, days, shop: ctx.shop };
if (process.argv.includes('--json')) {
  await new Promise(resolve => process.stdout.write(JSON.stringify(content), resolve));
  process.exit(0);
}

const file = 'story-review.html';
const html = fs.readFileSync(file, 'utf8');
const data = JSON.stringify(content).replaceAll('<','\\u003c');
const marker = /(<script type="application\/json" id="source">)[\s\S]*?(<\/script>)/;
assert.ok(marker.test(html));
fs.writeFileSync(file, html.replace(marker, (_, open, close) => open + data + close));

// Keep the developer's static preview links and the playable calendar in sync.
const developer = root+'/developer.html';
let count=0;
const escapeHtml = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const updated=fs.readFileSync(developer,'utf8').replace(/<details><summary>EP\. [^<]+<\/summary>.*?<\/details>/g,block=>{
  const day=Number(/index\.html\?day=(\d+)/.exec(block)?.[1]);
  if(!day) return block;
  const d=calendar[day-1];
  assert.equal(day,++count);
  let i=0;
  const result=block.replace(/<summary>.*?<\/summary>/,`<summary>${d.episode} · ${d.tenure} · ${escapeHtml(d.title)}</summary>`)
    .replace(/(<dt>[^<]+<\/dt><dd>)[^<]*(<\/dd>)/g,(all,start,end)=>{
      const n=i++;
      return n>=1 && n<=3 ? start+escapeHtml(d.steps[n-1].text)+end : all;
    });
  assert.ok(i>=4);
  return result;
});
assert.equal(count,calendar.length);
fs.writeFileSync(developer,updated);
