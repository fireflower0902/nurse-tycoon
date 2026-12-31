import { bonusUnlocked, careerProgress } from './progress.js';

export function enterSideCampaign(load) {
  if (bonusUnlocked(careerProgress())) return load();
  document.querySelector('#square').hidden = true;
  document.querySelector('#sound').hidden = true;
  document.querySelector('#panel').innerHTML = `
    <h1>번외편이 잠겨 있어요</h1>
    <p>대학병원 EP. 30의 퇴근 후 이야기까지 마치면 번외편 3개가 열려요.</p>
    <a class="go" style="display:grid;place-items:center;border-radius:12px" href="./?journal=main">본편 근무일지로</a>`;
}
