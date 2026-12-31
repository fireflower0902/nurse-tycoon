import { icon } from './icons.js?v=31';

// Keep sound independent of career resets, tutorial saves and episode progress.
const key = 'nurse-sound-muted-v1';
const oldKeys = ['nurse-tycoon-v4', 'nurse-dispatch-2021-v1', 'nurse-school-v1', 'nurse-care-v1'];

function readMuted() {
  try {
    const value = localStorage.getItem(key);
    if (value !== null) return value === '1';
    return oldKeys.some(name => {
      try {
        const old = JSON.parse(localStorage.getItem(name));
        return !!(old?.muted || old?.bgmMuted);
      } catch { return false; }
    });
  } catch { return false; }
}

export function bindSound(music, {preview = false, onChange} = {}) {
  let muted = readMuted();
  const buttons = document.querySelectorAll('[data-sound]');
  function render() {
    music.setEnabled(!muted);
    const label = muted ? '소리 켜기' : '소리 끄기';
    for (const button of buttons) {
      button.innerHTML = icon(muted ? 'mute' : 'volume');
      button.title = label;
      button.classList.toggle('off', muted);
      button.setAttribute('aria-label', label);
    }
  }
  function apply(value) {
    if (muted === value) return;
    muted = value;
    render();
    onChange?.(muted);
  }
  for (const button of buttons) button.addEventListener('click', event => {
    event.stopPropagation();
    apply(!muted);
    if (!preview) {
      try { localStorage.setItem(key, muted ? '1' : '0'); } catch { /* Session only. */ }
    }
  });
  if (!preview) {
    // Migrate before any episode rewrites its legacy save.
    try {
      if (muted && localStorage.getItem(key) === null) localStorage.setItem(key, '1');
    } catch { /* Session only. */ }
    window.addEventListener('pageshow', e => { if (e.persisted) apply(readMuted()); });
    window.addEventListener('storage', e => { if (e.key === key) apply(readMuted()); });
  }
  document.addEventListener('click', () => {
    if (music.ctx && music.ctx.state !== 'running' && !music.held) music.activate();
  });
  render();
  return { get muted() { return muted; } };
}
