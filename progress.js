import { campaignLength, stageLength } from './career-story.js?v=27';
import { migrateCareer } from './hospital.js?v=27';

export const careerKey = 'nurse-tycoon-v4';
const scoreKey = 'nurse-career-best-v1';

export const sideCampaigns = [
  { id: 'dispatch', key: 'nurse-dispatch-2021-v1', name: '한울역 검사소', subtitle: '그해 여름의 파견 근무', episode: '파견' },
  { id: 'school', key: 'nurse-school-v1', name: '해솔초 보건실', subtitle: '첫 출근부터 졸업식까지', episode: 'EP.' },
  { id: 'care', key: 'nurse-care-v1', name: '온유요양병원', subtitle: '302호의 사계절', episode: 'EP.' },
];

export function readProgress(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

export function careerProgress() {
  const raw = readProgress(careerKey);
  return raw && typeof raw === 'object' ? migrateCareer(raw) : null;
}

export function completedCareer(saved) {
  return Math.min(campaignLength, Math.max(0, Math.trunc(Number(saved?.day) || 1) - 1));
}

export function bonusUnlocked(saved) {
  return completedCareer(saved) === campaignLength && !(saved.pendingEvening?.day === campaignLength);
}

export function sideProgress(id) {
  const meta = sideCampaigns.find(entry => entry.id === id);
  return readProgress(meta.key)?.records || {};
}

export function nextSideEpisode(records) {
  return Array.from({ length: stageLength }, (_, index) => index + 1)
    .find(episode => !records[episode]) ?? stageLength + 1;
}

export function sideEpisode(records, requested) {
  const next = nextSideEpisode(records);
  const valid = Number.isInteger(requested) && requested >= 1 && requested <= stageLength;
  if (valid && (records[requested] || requested === next)) return requested;
  return Math.min(next, stageLength);
}

export function careerBest() {
  const records = readProgress(scoreKey);
  return records && typeof records === 'object' ? records : {};
}

export function recordCareerBest(day, served, onTime) {
  if (day < 1 || day > campaignLength) return;
  const records = careerBest();
  const previous = records[day];
  const best = { served: Math.max(previous?.served || 0, served), onTime: !!(previous?.onTime || onTime) };
  try { localStorage.setItem(scoreKey, JSON.stringify({ ...records, [day]: best })); } catch { /* Storage is optional. */ }
}

export function resetCareerBest() {
  try { localStorage.removeItem(scoreKey); } catch { /* Storage is optional. */ }
}
