import { calendar, campaignLength, stageLength } from './career-story.js?v=27';
import { hospitals, assignment } from './hospital.js?v=27';
import { shifts } from './dispatch-days.js';
import { days as school } from './school-days.js?v=27';
import { days as care } from './care-days.js';
import { icon } from './icons.js?v=30';
import { bonusUnlocked, careerBest, completedCareer, sideCampaigns, sideProgress, nextSideEpisode } from './progress.js';

const sideStories = [shifts, school, care];
const pad = number => String(number).padStart(2, '0');
const progressBar = (complete, total) =>
  `<span class="journal-meter" aria-hidden="true"><i style="width:${complete / total * 100}%"></i></span>`;
const tag = (text, kind, symbol = '') =>
  `<span class="journal-tag ${kind}">${symbol ? icon(symbol) : ''}${text}</span>`;
const lockedMessage = `${icon('lock')} 번외편 3개 · 본편 완료 후 열려요`;

export function updateStartMenu(save, { replayDay, reviewDay }) {
  const chapter = calendar[save.day - 1];
  const ep = assignment(save.day);
  const complete = completedCareer(save);
  const stageDone = chapter ? Math.max(0, complete - (chapter.stage - 1) * stageLength) : 0;
  const mode = replayDay ? '다시 플레이' : reviewDay ? '개발 체험' : '오늘도 칼퇴 실패';
  document.querySelector('#menu-mode').textContent = mode;
  document.querySelector('#start-stage').textContent = chapter
    ? `STAGE ${chapter.stage} · ${hospitals[chapter.stage - 1]} · ${chapter.episode}`
    : '한빛대학병원 · 자유 근무';
  document.querySelector('#menu-title').textContent = reviewDay ? '근무 체험' : save.day === 1 && !save.pendingEvening ? '첫 출근을 준비해요' : '다음 근무를 준비해요';
  document.querySelector('#menu-shift').textContent = ep ? `${ep.unit} · ${ep.shift} 근무` : '동네 의원 · 주간 근무';
  document.querySelector('#menu-next').textContent = save.pendingEvening ? '퇴근 후 이야기' : chapter?.title || '자유 근무';
  document.querySelector('#menu-progress').textContent = reviewDay ? '체험 기록은 커리어에 저장되지 않아요.'
    : chapter ? `${hospitals[chapter.stage - 1]} · ${stageDone} / ${stageLength}편 완료` : '본편 90편 완료';
  document.querySelector('#menu-meter').innerHTML = reviewDay ? '' : progressBar(chapter ? stageDone : stageLength, stageLength);
  document.querySelector('#menu-locked').innerHTML = lockedMessage;
  document.querySelector('#menu-locked').hidden = !!reviewDay || bonusUnlocked(save);
  document.querySelector('#btn-journal').hidden = !!reviewDay;
  document.querySelector('#btn-bonus').hidden = !!reviewDay || !bonusUnlocked(save);
  document.querySelector('#btn-howto').hidden = !!replayDay;
}

export function setupJournal(getSave, returnToStart) {
  const screen = document.querySelector('#screen-journal');
  const body = document.querySelector('#journal-body');
  const head = document.querySelector('#journal-title');
  const tabs = [...screen.querySelectorAll('[data-journal-tab]')];
  const button = document.querySelector('#btn-journal');
  const bonus = document.querySelector('#btn-bonus');
  let mode = 'main', stage = 0, side = 0, selected = 1;
  const mainCount = () => Math.min(stageLength, Math.max(0, completedCareer(getSave()) - stage * stageLength));
  const sideMeta = () => sideCampaigns[side];
  const sideRecords = () => sideProgress(sideMeta().id);

  function cellGrid(label, count, isDone, next) {
    return `<div class="journal-grid" aria-label="${label} 목록">${Array.from({ length: count }, (_, i) => {
      const episode = i + 1;
      const done = isDone(episode);
      const future = !done && episode !== next;
      const status = done ? '완료' : future ? '잠김' : '다음 회차';
      return `<button data-journal-ep="${episode}" class="${done ? 'done' : future ? 'future' : 'next'}" aria-pressed="${episode === selected}" aria-label="${label} ${pad(episode)} · ${status}" ${future ? 'disabled' : ''}>${pad(episode)}</button>`;
    }).join('')}</div>`;
  }

  function choice(label, title, details, href, replay, action) {
    return `<div class="journal-pick"><div><span class="journal-kicker">${label} ${pad(selected)} · ${replay ? '완료' : '다음 회차'}</span><h3>${title}</h3>${details ? `<p>${details}</p>` : ''}</div>
      ${href ? `<a class="journal-action" data-journal-play href="${href}">${action}</a>` : `<button class="journal-action" data-journal-play>${action}</button>`}</div>`;
  }

  function mainContent(saved) {
    const complete = completedCareer(saved);
    const wards = hospitals.map((name, index) => {
      const cleared = Math.min(stageLength, Math.max(0, complete - index * stageLength));
      const locked = complete < index * stageLength;
      return `<button data-journal-stage="${index}" class="journal-ward" aria-pressed="${stage === index}" ${locked ? 'disabled' : ''}>
        <span class="journal-step">${pad(index + 1)}</span><span><b>${name}</b><small>${locked ? '이전 근무지 완료 후 열림' : `${cleared} / ${stageLength}편 완료`}</small></span>
        ${locked ? tag('잠김', 'lock', 'lock') : cleared === stageLength ? tag('완료', 'done', 'check') : tag('진행 중', 'next')}</button>`;
    }).join('');
    const count = mainCount();
    const day = stage * stageLength + selected;
    const chapter = calendar[day - 1];
    const replay = selected <= count;
    const best = replay ? careerBest()[day] : null;
    const metrics = best ? `최고 ${assignment(day)?.patients ? '침상 인계' : '환자 처리'} ${best.served}${assignment(day)?.patients ? '곳' : '명'}${best.onTime ? ' · 정시 퇴근' : ''}` : '';
    const action = replay ? '다시 플레이' : saved.pendingEvening ? '퇴근 후 이어하기' : '이어서 플레이';
    return `
      <p class="journal-sub">근무지를 고르고 지난 회차를 다시 열어요.</p>
      <div class="journal-total"><b>본편 진행도</b><strong>${complete} <small>/ ${campaignLength}편</small></strong>${progressBar(complete, campaignLength)}</div>
      <div class="journal-list">${wards}</div>
      <section class="journal-episodes"><div class="journal-row"><h3>${hospitals[stage]} 회차</h3><div class="journal-legend"><span>완료</span><span>다음</span><span>잠김</span></div></div>
        ${cellGrid('EP.', stageLength, episode => episode <= count, count + 1)}
        ${choice('EP.', chapter.title, metrics, replay ? `./?replay=${day}` : '', replay, action)}
      </section>
      ${bonusUnlocked(saved) ? '' : `<p class="journal-note">${lockedMessage}</p>`}`;
  }

  function bonusContent(saved) {
    if (!bonusUnlocked(saved)) return `<div class="journal-total journal-unlock">${icon('lock')}<div><h3>번외편이 잠겨 있어요</h3><p>대학병원 EP. 30의 퇴근 후 이야기까지 마치면 열려요.</p></div></div>`;
    const cards = sideCampaigns.map((entry, index) => {
      const completed = sideProgress(entry.id);
      const count = sideStories[index].filter((_, i) => completed[i + 1]).length;
      return `<button data-journal-side="${index}" class="journal-side" aria-pressed="${side === index}">
        <img src="assets/journal/${entry.id}.jpg" alt=""><span><span class="journal-kicker">번외 ${pad(index + 1)} · ${count} / ${stageLength}편</span>
        <b>${entry.name}</b><small>${entry.subtitle}</small></span>${icon('chevron')}</button>`;
    }).join('');
    const meta = sideMeta();
    const records = sideRecords();
    const next = nextSideEpisode(records);
    const replay = !!records[selected];
    const current = sideStories[side][selected - 1];
    const score = !replay ? '' : meta.id === 'care' ? `최고 별 ${records[selected].best ?? 0} / 3개`
      : meta.id === 'dispatch' ? `최고 귀가 ${records[selected]}명` : records[selected].onTime ? '정시 퇴근 기록 보유' : '';
    return `
      <div class="journal-unlock">${icon('check')}<div><h3>본편 ${campaignLength}편 완료 · 번외편 해금</h3><p>세 가지 근무지 중 어디부터 갈까요?</p></div></div>
      <div class="journal-list">${cards}</div>
      <section class="journal-episodes"><div class="journal-row"><h3>${meta.name} 회차</h3><div class="journal-legend"><span>완료</span><span>다음</span><span>잠김</span></div></div>
        ${cellGrid(meta.episode, stageLength, episode => !!records[episode], next)}
        ${choice(meta.episode, current.title, score, `${meta.id}.html?day=${selected}`, replay, replay ? '다시 플레이' : '플레이')}
      </section>`;
  }

  function paint() {
    const saved = getSave();
    const unlocked = bonusUnlocked(saved);
    head.textContent = mode === 'main' ? '근무일지' : '번외편 선택';
    tabs.forEach(tab => {
      tab.hidden = !unlocked;
      tab.setAttribute('aria-pressed', String(tab.dataset.journalTab === mode));
    });
    body.innerHTML = mode === 'main' ? mainContent(saved) : bonusContent(saved);
  }

  function chooseSide(index) {
    side = index;
    selected = Math.min(stageLength, nextSideEpisode(sideRecords()));
  }

  function open(tab = 'main', options = {}) {
    mode = tab === 'bonus' ? 'bonus' : 'main';
    if (mode === 'main') {
      const current = Math.min(hospitals.length - 1, Math.floor(completedCareer(getSave()) / stageLength));
      stage = Number.isInteger(options.stage) && options.stage >= 0 && options.stage <= current ? options.stage : current;
      selected = Math.min(stageLength, mainCount() + 1);
      if (Number.isInteger(options.episode) && options.episode >= 1 && options.episode <= selected) selected = options.episode;
    } else {
      const index = sideCampaigns.findIndex(entry => entry.id === options.side);
      chooseSide(index < 0 ? 0 : index);
      const records = sideRecords();
      if (Number.isInteger(options.episode) && options.episode >= 1 && options.episode <= stageLength && records[options.episode]) {
        selected = options.episode;
      }
    }
    paint();
    document.querySelector('#screen-start').classList.add('hidden');
    screen.classList.remove('hidden');
    screen.querySelector('.journal-card').scrollTop = 0;
    head.focus({ preventScroll: true });
  }

  button.addEventListener('click', () => open());
  bonus.addEventListener('click', () => open('bonus'));
  document.querySelector('#journal-back').addEventListener('click', () => {
    screen.classList.add('hidden');
    document.querySelector('#screen-start').classList.remove('hidden');
    (mode === 'bonus' && !bonus.hidden ? bonus : button).focus();
  });
  screen.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (!control) return;
    if (control.hasAttribute('data-journal-play')) {
      screen.classList.add('hidden');
      returnToStart();
      return;
    }
    const { journalTab, journalStage, journalSide, journalEp } = control.dataset;
    if (journalTab) {
      open(journalTab);
      return;
    }
    let selector;
    if (journalStage !== undefined) {
      stage = Number(journalStage);
      selected = Math.min(stageLength, mainCount() + 1);
      selector = `[data-journal-stage="${journalStage}"]`;
    } else if (journalSide !== undefined) {
      chooseSide(Number(journalSide));
      selector = `[data-journal-side="${journalSide}"]`;
    } else if (journalEp !== undefined) {
      selected = Number(journalEp);
      selector = `[data-journal-ep="${journalEp}"]`;
    }
    if (selector) {
      paint();
      body.querySelector(selector)?.focus({ preventScroll: true });
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && !screen.classList.contains('hidden')) paint();
  });
  return open;
}
