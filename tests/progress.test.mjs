import test from 'node:test';
import assert from 'node:assert/strict';
import { bonusUnlocked, completedCareer, nextSideEpisode, sideEpisode, recordCareerBest, careerBest } from '../progress.js';

test('episode 90 only unlocks bonus campaigns after its evening is completed', () => {
  assert.equal(completedCareer(null), 0);
  assert.equal(completedCareer({ day: 31 }), 30);
  assert.equal(bonusUnlocked({ day: 90, pendingEvening: { day: 90 } }), false);
  assert.equal(bonusUnlocked({ day: 91, pendingEvening: { day: 90 } }), false);
  assert.equal(bonusUnlocked({ day: 91 }), true);
  assert.equal(bonusUnlocked({ day: 92, pendingEvening: { day: 92 } }), true);
});

test('out-of-order links can open a recorded side episode or the next unfinished one', () => {
  const records = { 1: 13, 2: 15, 5: 17 };
  assert.equal(nextSideEpisode(records), 3);
  assert.equal(sideEpisode(records, 2), 2);
  assert.equal(sideEpisode(records, 5), 5);
  assert.equal(sideEpisode(records, 3), 3);
  assert.equal(sideEpisode(records, 7), 3);
  assert.equal(sideEpisode(records, 0.5), 3);
});

test('only better replay results are saved independently from the career state', t => {
  const state = new Map([['nurse-tycoon-v4', '{"day":91,"money":300}']]);
  globalThis.localStorage = { getItem: key => state.get(key) ?? null, setItem: (key, value) => state.set(key, value) };
  t.after(() => { delete globalThis.localStorage; });
  recordCareerBest(1, 10, false);
  recordCareerBest(1, 4, true);
  recordCareerBest(91, 99, true);
  assert.deepEqual(careerBest(), { 1: { served: 10, onTime: true } });
  assert.equal(state.get('nurse-tycoon-v4'), '{"day":91,"money":300}');
});
