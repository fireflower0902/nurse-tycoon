// A role stays stable across scenes and both renderers.
export const cast = Object.freeze({
  me: 'Leda', boss: 'Orus', lead: 'Kore', park: 'Autonoe', lee: 'Erinome',
  friend: 'Zephyr', narr: 'Sulafat', kind: 'Achird', slow: 'Sadaltager',
  fast: 'Alnilam', creep: 'Zubenelgenubi', duty: 'Iapetus',
  patient: 'Gacrux', family: 'Charon', child: 'Zephyr',
  stationNurse: 'Sulafat', stationVisitor: 'Enceladus',
  jiwoo: 'Autonoe', harin: 'Achernar', teacher: 'Despina', vicePrincipal: 'Rasalgethi',
  oh: 'Gacrux', kang: 'Algenib', junghee: 'Vindemiatrix', min: 'Callirrhoe',
  bookstore: 'Algieba', daughter: 'Achernar',
});

export function dialogueText(text) {
  return text.trim()
    .replace(/(\d\s*[~∼～]+\s*(?=\d))|[~∼～]+\s*/gu, (mark, range, start, line) => {
      if (range) return range;
      const next = line[start + mark.length];
      if (!next || /[”’)]/u.test(next)) return '.';
      return /[!?.,…]/u.test(next) ? '' : ', ';
    })
    .replace(/(^|\s)(?:하{2,}|호{2,}|허{2,}|헤{2,}|히{2,}|후{2,}|[ㅎㅋ]{2,})([.!?…]*)(?=[\s”’)]|$)/gu,
      (_, space, punctuation, start, line) => space && !/[,.!?…]$/u.test(line.slice(0, start)) ? punctuation : '')
    .replace(/\s+/gu, ' ').trim();
}

export function spokenText(text) {
  const trimmed = text.trim();
  const monologue = trimmed.match(/^\(([^()]*)\)[.!?]?$/u);
  const line = monologue ? monologue[1] : trimmed.replace(/^\([^()]*\)\s*/u, '');
  return dialogueText(line.replace(/[“”]/g, '').replace(/(\d)\s*[~∼～]+\s*(?=\d)/gu, '$1에서 '));
}

export function clipKey(role, text) {
  return (cast[role] || cast.narr) + '|' + spokenText(text);
}

// Narrate the setup separately when the script identifies the character speaking.
function quoted(text, narrator, speaker) {
  if (!text) return [];
  if (!speaker || !text.includes('“')) return [[narrator, text]];
  return text.split(/“([^”]+)”/u).flatMap((part, i) => part.trim() ? [[i % 2 ? speaker : narrator, part.trim()]] : []);
}

const schoolSpeakers = {
  1: 'jiwoo', 2: 'child', 4: 'child', 5: 'teacher', 6: 'child', 7: 'child',
  9: 'child', 11: 'harin', 12: 'harin', 13: 'teacher', 14: 'child',
  16: 'teacher', 17: 'teacher', 19: 'child', 20: 'teacher', 21: 'jiwoo',
  22: 'jiwoo', 23: 'teacher', 24: 'jiwoo', 25: 'child', 26: 'harin',
  27: 'child', 28: 'vicePrincipal', 29: 'harin', 30: 'jiwoo',
};

export const schoolIntroVoice = (day, memory) => [...quoted(memory, 'narr'), ...quoted(day.intro, 'narr', day.number === 15 ? 'harin' : null)];
export const schoolTalkVoice = day => day.question.includes('“')
  ? quoted(day.question, 'narr', schoolSpeakers[day.number]) : quoted(day.question, 'narr');
const schoolEndingSpeakers = {
  '1:1': 'jiwoo', '2:1': 'teacher', '6:1': 'child', '11:1': 'harin',
  '22:0': 'jiwoo', '30:0': 'jiwoo', '30:1': 'jiwoo',
};
export const schoolEndingVoice = (day, choice) =>
  quoted(day.choices[choice][1], 'me', schoolEndingSpeakers[day.number + ':' + choice]);

const careClosing = [
  ['me', '퇴근하려는데 새로 오신 분이 나를 불렀다.'],
  ['bookstore', '김 선생, 책 좋아해요?'],
  ['me', '나는 가방을 고쳐 멨다.'],
  ['me', '다음에 한 권 골라 주세요.'],
];
export const CARE_LAST = careClosing.map(([, text], i) => i % 2 ? '“' + text + '”' : text).join(' ');
const carePeople = ['oh', 'kang', 'junghee'];
const careEndingSpeakers = {
  '1:1': 'oh', '5:0': 'kang', '7:1': 'oh', '8:0': 'kang', '8:1': 'kang',
  '12:0': 'junghee', '14:0': 'kang', '14:1': 'kang', '19:1': 'family',
  '21:1': 'junghee', '23:0': 'kang', '27:0': 'daughter', '28:1': 'oh',
  '29:1': 'kang', '30:1': 'bookstore',
};
export const careIntroVoice = (day, memory) => [...quoted(day.intro, 'narr'), ...quoted(memory, 'narr')];
export const careTalkVoice = day => [[carePeople[day.person], day.line]];
export function careEndingVoice(day, choice) {
  const ending = quoted(day.choices[choice][1], 'me', careEndingSpeakers[day.number + ':' + choice]);
  return day.number === 30 ? [...ending, ...careClosing] : ending;
}

export const STATION_FAILURE = '윤 선생이 가장 긴 줄을 짚었다. “다음엔 한쪽에 두 분쯤 기다릴 때 미리 옮겨 볼까요?”';
const stationIntroSpeakers = {
  2: 'stationNurse', 4: 'patient', 7: 'stationVisitor', 9: 'friend',
  13: 'me', 16: 'stationVisitor', 18: 'stationVisitor', 27: 'stationNurse', 29: 'stationNurse',
};
export const stationIntroVoice = day => quoted(day.intro, 'narr', stationIntroSpeakers[day.day]);
export const stationVisitorVoice = line => quoted(line, 'narr', 'stationVisitor');
export function stationEndingVoice(day, success, memory) {
  return [...quoted(memory, 'me', 'stationVisitor'), ...quoted(success ? day.ending : STATION_FAILURE, 'me', !success || [21, 24].includes(day.day) ? 'stationNurse' : null)];
}
