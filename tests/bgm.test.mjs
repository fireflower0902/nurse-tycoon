import test from 'node:test';
import assert from 'node:assert/strict';
import { BackgroundMusic } from '../bgm.js';

test('late audio decode cannot restart a skipped scene or replace the clinic mix', async t => {
  const pending = [];
  const starts = [];
  class AudioContext {
    state = 'running';
    currentTime = 10;
    decodeAudioData() {
      return new Promise(resolve => pending.push(() => resolve({ duration: 66 })));
    }
    createGain() {
      return { gain: { value: 1, cancelAndHoldAtTime() {}, linearRampToValueAtTime(v) { this.value = v; } },
        connect() {}, disconnect() {} };
    }
    createBufferSource() {
      return { loop: false, connect() {}, disconnect() {}, stop() {}, start(time) { starts.push(time); } };
    }
  }
  const originalWindow = globalThis.window;
  globalThis.window = { AudioContext };
  t.after(() => { if (originalWindow) globalThis.window = originalWindow; else delete globalThis.window; });
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }));
  const tick = () => new Promise(resolve => setImmediate(resolve));
  const music = new BackgroundMusic(false);
  music.setScene('home');
  assert.equal(music.ctx, undefined);
  music.setEnabled(true);
  await tick();
  music.setScene('clinic');
  music.setFocus(true);
  await tick();
  assert.equal(pending.length, 3);
  pending[1](); pending[2](); await tick();
  pending[0](); await tick();
  assert.deepEqual(starts, [10.025, 10.025]);
  assert.deepEqual(music.voices.map(v => v.id), ['clinic', 'focus']);
  assert.equal(music.voices[0].source.loopEnd, music.voices[1].source.loopEnd);
  assert.deepEqual(music.voices.map(v => v.gain.gain.value), [0, .63]);
  music.setScene('diary'); await tick();
  music.setScene(null); pending[3](); await tick();
  assert.equal(music.voices.length, 0);
  assert.equal(starts.length, 2);
});
