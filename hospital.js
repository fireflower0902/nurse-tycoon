import { stageLength, campaignLength } from './career-story.js?v=27';
// 근무표 순서가 커리어의 진행 순서다. 마지막 순환부터는 대학병원에 계속 근무한다.
export const hospitals = ['햇살내과의원', '새봄종합병원', '한빛대학병원'];
export const episodes = [
  {
    id: 'outpatient', unit: '외래센터', shift: '주간', start: 9, patients: 0, color: '#21796d',
    title: '두 개의 창구', intro: '의원에서 보낸 1년 반이 끝났다. 새봄종합병원 첫 발령은 외래센터다.',
    dialogue: '여기선 원무과가 접수와 수납을 맡아요. 진료가 끝난 분을 불러 처방전을 건네고 다음 장소를 안내해 주세요.',
    guide: '진료가 끝난 환자의 서류 배지를 탭해 간호사 데스크에서 처방전을 전달하세요. 이후 처치를 마치면 원무과에서 수납해요.',
    tasks: [],
  },
  {
    id: 'evening',
    check: {"title": "보호자 연락 기록", "question": "보호자에게 두 차례 전화했지만 연결되지 않았어요. 다음 팀에 어떤 메모를 남길까요?", "correct": "연락 시각과 재연락 요청", "other": "설명을 마쳤다고 기록", "feedback": "통화가 연결되기 전에는 설명 완료로 표시할 수 없어요."},
    unit: '통합병동', shift: '저녁', start: 15, patients: 3, color: '#387888',
    title: '창가 세 자리', intro: '오후 세 시. 외래층이 한산해질 때 병동에서는 다음 근무가 시작된다.',
    dialogue: '창가 세 분은 내가 낮에 봤어요. 침상에서 요청을 듣고, 물품 전달과 보호자 연락 결과를 인계장에 남겨 주세요.',
    guide: '각 침상의 첫 요청을 확인하고 연락 또는 물품 준비를 마치세요. 마지막 인계는 직접 맡아요.',
    tasks: [['침상 요청 확인', 'bed'], ['요청 물품 준비', 'supply'], ['보호자 연락', 'station'], ['저녁 인계', 'station']],
  },
  {
    id: 'night',
    check: {"title": "아침 검사 일정", "question": "메모에 적힌 검사 시간이 방금 바뀌었어요. 아침 팀에 무엇을 넘길까요?", "correct": "변경된 시간과 전달 여부", "other": "어제 출력한 일정표", "feedback": "받는 팀이 바뀐 시간을 볼 수 있도록 메모를 갱신해요."},
    unit: '통합병동', shift: '야간', start: 23, patients: 4, color: '#475d89',
    title: '불이 꺼진 병동', intro: '밤 열한 시. 불이 꺼진 복도에서 네 침상의 호출등만 반짝인다.',
    dialogue: '오늘은 입원 중인 분들을 이어받아요. 호출에 응답하고, 아침 팀이 이어서 볼 내용을 남겨 주세요.',
    guide: '호출 확인 뒤 병실 순회와 아침 일정 확인을 나눠 맡고, 아침 팀에 침상별로 인계하세요.',
    tasks: [['호출 응답', 'bed'], ['병실 순회', 'bed'], ['아침 일정 확인', 'station'], ['아침 인계', 'station']],
  },
  {
    id: 'emergency',
    check: {"title": "전동 목적지 확인", "question": "처음 연락한 병동은 만실이고, 7병동에서 자리를 확정했어요. 어느 쪽에 인계할까요?", "correct": "7병동 수용 담당자", "other": "처음 문의한 병동", "feedback": "환자를 실제로 받을 병동의 확인이 필요해요."},
    unit: '응급실', shift: '저녁', start: 15, patients: 4, color: '#ad654b',
    title: '전동 대기 구역', intro: '한빛대학병원 첫 배치. 응급실 관찰 구역에는 병동 자리를 기다리는 환자들이 있다.',
    dialogue: '관찰 침상 번호와 이동 요청을 맞춰 봐요. 받는 병동에 연락이 닿아야 전동 인계를 끝낼 수 있어요.',
    guide: '관찰 침상의 이동 요청과 수용 병동을 확인하고 전동 인계를 마치세요.',
    tasks: [['이동 요청 확인', 'bed'], ['병동 연락', 'station'], ['이동 물품 준비', 'supply'], ['전동 인계', 'station']],
  },
  {
    id: 'medicine',
    check: {"title": "회진 질문 회신", "question": "환자가 내일 검사 장소를 물었어요. 장소 변경을 확인했다면 어디에 먼저 알려줄까요?", "correct": "질문한 환자의 침상", "other": "다른 병실의 게시판", "feedback": "질문한 환자에게 돌아가 변경된 장소를 알려주세요."},
    unit: '내과병동', shift: '주간', start: 7, patients: 4, color: '#397968',
    title: '회진 수첩', intro: '아침 회진을 앞두고 환자마다 묻고 싶은 말이 하나씩 쌓였다.',
    dialogue: '침상에서 질문을 모아 주세요. 회신과 검사 일정을 확인한 뒤 환자에게 직접 돌아가면 돼요.',
    guide: '질문을 모으고 회신 또는 검사 일정을 확인한 뒤 침상에서 설명하세요.',
    tasks: [['회진 질문 받기', 'bed'], ['회신 확인', 'station'], ['검사 일정 확인', 'station'], ['일정 설명', 'bed']],
  },
  {
    id: 'surgery',
    check: {"title": "회복실 이동표", "question": "이동표에는 같은 성을 가진 두 사람이 있어요. 어느 서류를 전달할까요?", "correct": "환자 식별 정보가 일치하는 이동표", "other": "목록 맨 위의 이동표", "feedback": "이름 순서만으로는 누구의 서류인지 확인할 수 없어요."},
    unit: '수술실', shift: '주간', start: 7, patients: 4, color: '#486fa0',
    title: '회복실로 가는 길', intro: '수술실 앞 대기 구역. 같은 색 담요 아래에도 네 사람의 이동 일정은 모두 다르다.',
    dialogue: '환자별 이동표를 먼저 확인해요. 필요한 서류와 물품이 준비되면 받는 팀에 직접 인계해 주세요.',
    guide: '이동표를 확인하고 서류 또는 동행 물품을 준비한 뒤 회복실에 인계하세요.',
    tasks: [['이동표 확인', 'bed'], ['동행 물품 준비', 'supply'], ['서류 대조', 'station'], ['회복실 인계', 'station']],
  },
  {
    id: 'pediatrics',
    check: {"title": "아이에게 남긴 약속", "question": "아이에게 그림 카드를 같이 읽자고 약속했어요. 준비한 카드를 어디로 가져갈까요?", "correct": "아이와 보호자가 있는 침상", "other": "간호사 데스크의 서류함", "feedback": "함께 읽기로 했던 침상에 돌아가야 약속이 마무리돼요."},
    unit: '소아과', shift: '저녁', start: 15, patients: 3, color: '#a56a89',
    title: '작은 목소리', intro: '병실 문 뒤에서 아이가 내일도 같은 선생님이 오느냐고 묻는다.',
    dialogue: '아이와 보호자가 궁금해하는 게 달라요. 설명 자료를 챙기고, 마지막엔 아이에게 다시 가 주세요.',
    guide: '아이의 질문을 듣고 설명 카드나 보호자 메모를 준비한 뒤 침상에서 함께 읽으세요.',
    tasks: [['아이 이야기 듣기', 'bed'], ['설명 카드 준비', 'supply'], ['보호자 메모 확인', 'station'], ['함께 읽기', 'bed']],
  },
  {
    id: 'intensive',
    check: {"title": "교대 연락 대조", "question": "인계장에 보낸 연락은 있지만 회신 칸은 비어 있어요. 다음 팀에 어떻게 남길까요?", "correct": "회신 대기와 확인할 담당자", "other": "회신 완료로 표시", "feedback": "다음 팀이 누가 회신을 기다리는지 알아야 해요."},
    unit: '중환자실', shift: '야간', start: 23, patients: 4, color: '#655f9a',
    title: '아침 팀에게', intro: '마지막 순환 근무. 조용한 중환자실에서 한 줄의 인계 메모가 다음 여덟 시간을 잇는다.',
    dialogue: '침상 기록과 연락 내역을 대조하고 빠진 메모를 정리해요. 마지막 인계는 오늘 담당인 김 선생이 맡아 주세요.',
    guide: '침상 기록을 대조하고 연락과 물품 내역을 모아 다음 교대에 인계하세요.',
    tasks: [['침상 기록 대조', 'bed'], ['연락 내역 확인', 'station'], ['물품 내역 확인', 'supply'], ['교대 인계', 'station']],
  },
];

// 당일 컷신의 사건이 첫 침상 인계 때 다시 등장하는 날들.
const handoverScenes = {
  39: ['받겠습니다', '인계장에 걸어 둔 전화는 아직 답이 없어요. 교대할 때 누구 이름을 적을까요?', '다음 확인을 맡기로 한 사람', '지난번 전화한 사람', '다시 확인할 사람이 이 일을 받았는지 맞춰 보세요.'],
  45: ['아침에 걸 전화', '아침에 전화하기로 했는데 지금 담당자는 곧 퇴근해요. 어떤 메모를 넘길까요?', '아침 담당자와 통화 약속 시각', '전화하기로 했다는 표시만', '받는 팀이 누구에게 언제 전화할지 알아야 약속을 이어갈 수 있어요.'],
  51: ['닫힌 통로', '저녁에 안내한 연결 통로가 야간에는 닫혀요. 다음 안내에 무엇을 덧붙일까요?', '야간에 문의할 당직 데스크', '낮에 쓴 통로 사진', '문이 닫힌 뒤에도 실제로 찾을 수 있는 곳을 알려주세요.'],
  54: ['돌아온 메모', '아침 팀에서 연락을 받아 안내까지 마쳤다고 알려 왔어요. 무엇을 남길까요?', '받은 시각과 안내 완료', '재연락 요청', '이미 받은 회신을 남겨야 다음 팀이 같은 전화를 피할 수 있어요.'],
  60: ['마지막 야간 인계', '곧 아침 팀이 옵니다. 끝난 연락과 회신 대기가 섞인 메모를 어떻게 읽을까요?', '회신을 기다리는 일과 다음 담당부터', '끝난 일만 시간순으로', '다음 근무자가 이어갈 일을 먼저 알려주세요.'],
  66: ['빈 침상과 수용 확인', '자리는 비었지만 받는 병동과 통화가 되지 않았어요. 인계장 상태는?', '침상 확보 · 수용 확인 대기', '전동 인계 완료', '자리를 찾은 일과 받는 팀의 확인은 따로 기록해요.'],
  69: ['별 카드', '아이가 지난번 별 카드를 또 들었어요. 카드가 무슨 뜻인지 어떻게 확인할까요?', '아이에게 다시 물어보기', '지난번 설명을 들었다고 표시하기', '같은 그림도 오늘 아이가 하고 싶은 말은 다를 수 있어요.'],
  72: ['종이 한 장 줄이기', '새 양식을 하나 더 쓰느라 환자에게 돌아가는 시간이 늦어져요. 회진 질문은 어디에 남길까요?', '팀이 함께 쓰는 회진표의 정해 둔 칸', '내 주머니의 별도 메모만', '다음 사람이 이미 확인하는 곳에 남기면 이중으로 적을 일을 줄일 수 있어요.'],
  78: ['같은 성의 이동표', '같은 성을 가진 두 사람의 이동표를 넘겨받았어요. 어느 표를 고를까요?', '환자 식별 정보를 대조한 표', '먼저 눈에 들어온 성이 적힌 표', '익숙한 성만으로는 어느 사람의 이동표인지 알 수 없어요.'],
  85: ['다섯 가지 양식', '과별 양식은 달라도 한 가지 질문에는 답할 수 있어야 해요. 무엇을 확인할까요?', '다음 일을 맡은 사람', '다섯 과의 양식 색 통일', '양식을 넘겨받은 뒤 누가 이어갈지 확인해요.'],
  90: ['잘 받았습니다', '마지막 교대, 회신 하나를 기다리고 있어요. 이 메모를 어디까지 넘겨야 할까요?', '아침 담당자가 내용을 되짚고 인수할 때까지', '서류함 위에 놓을 때까지', '마지막 한 줄이 누구 손에 닿았는지 확인하고 인계를 마쳐요.'],
};

export function assignment(day) {
  if (day <= stageLength) return null;
  const general = day <= stageLength * 2;
  const offset = day - (general ? stageLength : stageLength * 2) - 1;
  const index = general ? offset % 3 : 3 + offset % 5;
  const ep = { ...episodes[index], stage: general ? 2 : 3, free: day > campaignLength };
  if (handoverScenes[day]) {
    const [title, question, correct, other, feedback] = handoverScenes[day];
    ep.check = { title, question, correct, other, feedback };
  }
  return ep;
}

// 옛 병원 발령일은 저장마다 다를 수 있다. 종합병원의 교대와 대학병원의 진료과 순서를 유지한다.
export function migrateCareer(raw) {
  if (raw.calendarVersion === 2) return raw;
  const oldDay = raw.day || 1;
  const oldStart = raw.hospitalStart;
  let day = Math.min(oldDay, stageLength);
  if (oldStart && oldDay >= oldStart) {
    const offset = oldDay - oldStart;
    day = offset < 3 ? stageLength + 1 + offset : stageLength * 2 + 1 + offset - 3;
  }
  return { ...raw, calendarVersion: 2, day,
    ...(raw.pendingEvening ? { pendingEvening: { ...raw.pendingEvening, day } } : {}) };
}

export function arrivalInterval(day) {
  if (day <= 3) return [12.5, 10.5, 8.8][day - 1];
  if (day <= stageLength) return Math.max(5.4, 8.2 - (day - 3) * 0.5);
  return Math.max(6, 9 - Math.floor((day - stageLength - 1) / 3) * 0.35);
}

// 두 중간 업무를 침상별로 나눈다. 중환자실에서는 두 내역 모두 대조한다.
export function bedsidePlan(episode, bedIndex) {
  const [first, a, b, last] = episode.tasks;
  const middle = bedIndex % 2 ? [b, a] : [a, b];
  return [first, ...(episode.id === 'intensive' ? middle : middle.slice(0, 1)), last];
}
