import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { days as school, memoryFor } from '../school-days.js';
import { days as care } from '../care-days.js';
import { shifts } from '../dispatch-days.js';
import { recovery, wardEveningSummary, outpatientEveningSummary } from '../evenings.js';
import { assignment } from '../hospital.js';
import { encounters, problems } from '../dispatch-dialogue.js';
import {
  clipKey, careIntroVoice, careTalkVoice, careEndingVoice, schoolIntroVoice, schoolTalkVoice,
  schoolEndingVoice, stationIntroVoice, stationVisitorVoice, stationEndingVoice,
} from '../voice-cast.js';

const roles = {
  '나': 'me', '최원장': 'boss', '한 팀장': 'lead', '내레이션': 'narr', '박 선생': 'park',
  '이 선생': 'lee', '수진': 'friend', '어르신': 'patient', '보호자': 'family', '아이': 'child',
  '대진 오선생': 'kind', '대진 서선생': 'slow', '대진 윤선생': 'fast', '대진 정선생': 'creep',
};
const book = JSON.parse(execFileSync(process.execPath, ['scripts/update-story-review.mjs', '--json'], {
  encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
}));
const entries = new Map();
function add(group, lines) {
  for (const [role, line] of lines) {
    if (!role || !line) continue;
    const key = clipKey(role, line);
    const boundary = key.indexOf('|');
    const voice = key.slice(0, boundary), text = key.slice(boundary + 1);
    if (!text) continue;
    const id = createHash('sha256').update(key).digest('hex').slice(0, 24);
    if (!entries.has(key)) entries.set(key, { id, key, voice, text, group });
  }
}
const skips = /^(?:오늘은 \d+개 침상 중|처방전을 \d+번 건넸다|늦어진 \d+분만큼)/u;
for (const [speaker, line] of book.lines) {
  if (speaker === '퀴즈' || !line || skips.test(line)) continue;
  const role = roles[speaker.split(' · ')[0]];
  if (!role) throw new Error('Missing voice role for ' + speaker);
  add('본편', [[role, line]]);
}
const bedCounts = new Set(book.days.map(({ day }) => assignment(day)?.patients).filter(Boolean));
for (const beds of bedCounts) {
  for (let served = 0; served <= beds; served++) add('본편', [['me', wardEveningSummary(beds, served)]]);
}
// Include ordinary outpatient totals so a voiced story does not switch voices for the count.
for (let rx = 0; rx <= 48; rx++) add('본편', [['me', outpatientEveningSummary(rx)]]);
const eveningSave = { items: { sleepMask: 1, notebook: 1 }, stamina: 60, mental: 60 };
const eveningResult = { st: { rude: 0 }, overtime: 0, chartOT: 0, heatPack: true };
const home = { recS: 0, recM: 0, max: 100 };
for (const [activity, shift] of [['rest', '주간'], ['rest', '야간'], ['diary', '주간']]) {
  const { items } = recovery(eveningSave, eveningResult, activity, home, shift);
  add('본편', items.map(item => ['me', item.text]));
}
for (const day of school) {
  add('보건교사', schoolIntroVoice(day, ''));
  add('보건교사', schoolTalkVoice(day));
  for (const i of [0, 1]) {
    add('보건교사', schoolEndingVoice(day, i));
    const records = new Proxy({}, { get: () => ({ choice: i }) });
    add('보건교사', schoolIntroVoice(day, memoryFor(day.number, records)));
  }
}
for (const day of care) {
  add('요양병원', careIntroVoice(day, ''));
  add('요양병원', careTalkVoice(day));
  for (const i of [0, 1]) {
    add('요양병원', careEndingVoice(day, i));
    add('요양병원', careIntroVoice(day, day.choices[i][1]));
  }
}
for (const day of shifts) {
  const scene = encounters[day.day];
  add('한울역', stationIntroVoice(day));
  add('한울역', stationEndingVoice(day, true, ''));
  if (!scene) continue;
  add('한울역', stationVisitorVoice(scene[1]));
  for (const memory of [scene[3], scene[5]]) {
    for (const success of [true, false]) add('한울역', stationEndingVoice(day, success, memory));
  }
}
for (const line of Object.values(problems)) add('한울역', [['stationNurse', line]]);

const catalog = [...entries.values()];
if (process.argv.includes('--json')) console.log(JSON.stringify(catalog));
else {
  for (const group of new Set(catalog.map(entry => entry.group))) {
    const lines = catalog.filter(entry => entry.group === group);
    console.log(group, lines.length, lines.reduce((sum, entry) => sum + Array.from(entry.text).length, 0), 'characters');
  }
  console.log('Total', catalog.length, catalog.reduce((sum, entry) => sum + Array.from(entry.text).length, 0), 'characters');
}
