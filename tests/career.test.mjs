import test from 'node:test';
import assert from 'node:assert/strict';
import { calendar, stageLength, campaignLength, episodeLabel } from '../career-story.js';
import { assignment, migrateCareer } from '../hospital.js';

test('90 career episodes follow the playable hospital and shift calendar', () => {
  assert.equal(stageLength, 30);
  assert.equal(campaignLength, 90);
  assert.equal(calendar.length, campaignLength);
  assert.equal(new Set(calendar.map(d => d.title)).size, campaignLength);
  const shifts = new Map();
  for (const [i, chapter] of calendar.entries()) {
    const day = i + 1;
    const job = assignment(day);
    assert.equal(chapter.day, day);
    assert.equal(chapter.localDay, i % stageLength + 1);
    assert.equal(chapter.stage, Math.floor(i / stageLength) + 1);
    assert.equal(job?.stage ?? 1, chapter.stage);
    assert.ok(chapter.steps.every(line => line.who && line.text));
    if (job) shifts.set(job.id, (shifts.get(job.id) || 0) + 1);
  }
  assert.deepEqual([...shifts.values()], [10, 10, 10, 6, 6, 6, 6, 6]);
  assert.equal(assignment(90).check.title, '잘 받았습니다');
  assert.equal(assignment(91).id, 'emergency');
  assert.equal(assignment(91).free, true);
});

test('old saves keep their current hospital shift and already-paid evening', () => {
  for (const [oldDay, oldStart, newDay] of [
    [7, 8, 7], [8, 8, 31], [10, 8, 33], [11, 8, 61], [20, 8, 70],
    [21, 21, 31], [24, 21, 61], [18, undefined, 18],
  ]) {
    const raw = { day: oldDay, hospitalStart: oldStart, money: 92000, rank: 2,
      items: { cardigan: 1 }, pendingEvening: { day: oldDay, wage: 92000, choice: 'friend' } };
    const save = migrateCareer(raw);
    assert.equal(save.day, newDay);
    assert.deepEqual(save.pendingEvening, { ...raw.pendingEvening, day: newDay });
    assert.equal(save.money, raw.money);
    assert.equal(save.rank, raw.rank);
    assert.deepEqual(save.items, raw.items);
    assert.deepEqual(migrateCareer(save), save);
  }
});

test('playable interludes and the offline review use the same dialogue and evening memory', async () => {
  const { shiftScenes } = await import('../shift-scenes.js');
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../story-review.html', import.meta.url), 'utf8');
  const book = JSON.parse(html.match(/<script type="application\/json" id="source">([\s\S]*?)<\/script>/)[1]);
  assert.equal(book.days.filter(day => day.moment).length, shiftScenes.size);
  for (const [day, scene] of shiftScenes) {
    const review = book.days[day - 1].moment;
    assert.equal(review.title, scene.title);
    assert.deepEqual(review.lines.map(id => book.lines[id][1]), scene.steps.map(step => step.text));
    assert.equal(book.lines[review.echo[0]][1], scene.echo);
    assert.equal(scene.stat, assignment(day)?.patients ? 'care' : 'served');
    const actors = scene.cast.map(c => c.k);
    for (const step of scene.steps) {
      assert.ok(step.who === 'narr' || actors.includes(step.who));
      assert.ok(!step.focus || step.focus === 'prop' || actors.includes(step.focus));
    }
  }
});

test('local episode numbers preserve global links, tenure and free play', async () => {
  const {readFile} = await import('node:fs/promises');
  const html = await readFile(new URL('../story-review.html', import.meta.url),'utf8');
  const book = JSON.parse(html.split('id="source">')[1].split('</script>')[0]);
  const dev = await readFile(new URL('../developer.html', import.meta.url),'utf8');
  for (const [i,chapter] of calendar.entries()) {
    assert.equal(episodeLabel(i+1), 'EP. '+String(i%30+1).padStart(2,'0'));
    assert.ok(chapter.tenure && chapter.careerMonths >= (calendar[i-1]?.careerMonths ?? 0));
    assert.equal(book.days[i].episode, chapter.episode);
    assert.equal(book.days[i].tenure, chapter.tenure);
    assert.ok(dev.includes(`<summary>${chapter.episode} · ${chapter.tenure} · ${chapter.title}</summary>`));
    assert.ok(dev.includes(`href="index.html?day=${i+1}">${chapter.episode} 플레이`));
  }
  assert.deepEqual([30,60,90].map(day=>calendar[day-1].careerMonths),[18,54,114]);
  assert.equal(episodeLabel(91),'자유 근무 1');
});
