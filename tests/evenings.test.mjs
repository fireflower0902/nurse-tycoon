import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { afterWork, recovery } from '../evenings.js';

test('all 270 reviewed activity endings contain the corresponding authored lines', async () => {
  const html = await readFile(new URL('../story-review.html', import.meta.url), 'utf8');
  const book = JSON.parse(html.match(/<script type="application\/json" id="source">([\s\S]*?)<\/script>/)[1]);
  const openings = new Set(), endings = new Set();
  for (const day of book.days) {
    const story = afterWork(day.day);
    openings.add(story.opening);
    for (const choice of ['rest', 'friend', 'diary']) {
      const scenes = day.nights.filter(scene => scene.choice === choice);
      assert.ok(scenes.length);
      const last = choice === 'friend' ? story.reply : story[choice];
      endings.add(last);
      for (const scene of scenes) {
        const dialogue = scene.lines.map(id => book.lines[id]);
        assert.equal(dialogue[0][1], story.opening);
        assert.ok(dialogue.some(([speaker, line]) => speaker === '나' && line === last));
        if (choice === 'friend') assert.ok(dialogue.some(([speaker, line]) => speaker === '수진' && line === story.friend));
      }
    }
  }
  assert.equal(openings.size, 90);
  assert.equal(endings.size, 270);
  assert.equal(afterWork(91), null);
});

test('item recovery respects activity, shift, penalties and home caps', () => {
  const save = { stamina: 18, mental: 32, items: { sleepMask: 1, notebook: 1 } };
  const result = { st: { rude: 0 }, overtime: 0, chartOT: 0 };
  const home = { max: 100, recS: 55, recM: 35 };
  const get = (choice, shift, changes) => recovery(save, { ...result, ...changes }, choice, home, shift);
  assert.equal(get('rest', '주간').stamina, 92);
  assert.equal(get('rest', '야간').stamina, 100);
  assert.equal(get('diary', '야간').mental, 83);
  assert.equal(get('friend', '야간').mental, 87);
  assert.deepEqual(get('friend', '야간').items, []);
  assert.equal(get('diary', '저녁', { heatPack: true, overtime: 40 }).stamina, 74);
  assert.equal(get('diary', '저녁', { dinner: true, st: { rude: 3 } }).mental, 65);
  assert.equal(recovery({ ...save, items: {} }, result, 'diary', home, '야간').mental, 75);
});
