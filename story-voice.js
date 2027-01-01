import { clipKey, spokenText } from './voice-cast.js?v=2';

const directory = new URL('./assets/voices/', import.meta.url);
const pitchAndRate = {
  boss: [0.72, 0.92], lead: [1.12, 1], me: [1.3, 0.95], park: [1.45, 1.02],
  lee: [1.2, 0.92], friend: [1.4, 1.05], child: [1.35, 1], narr: [1, 0.9],
};
let manifest;
let loading;
function loadManifest() {
  return loading ??= fetch(new URL('manifest.json?v=2', directory))
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}))
    .then(data => manifest = data && typeof data === 'object' ? data : {});
}

export function createStoryVoice(onChange) {
  const audio = new Audio();
  audio.preload = 'none';
  const speech = window.speechSynthesis;
  let revision = 0;
  let busy = false;

  function setBusy(value) {
    if (busy === value) return;
    busy = value;
    onChange?.(value);
  }

  function stop() {
    revision++;
    setBusy(false);
    audio.onended = audio.onerror = null;
    audio.pause();
    if (audio.hasAttribute('src')) {
      audio.removeAttribute('src');
      audio.load();
    }
    if (speech?.speaking || speech?.pending) speech.cancel();
  }

  function play(lines, onEnd) {
    stop();
    const request = revision;
    const queue = lines.filter(([, text]) => text && spokenText(text));
    let i = 0, heard = false;
    setBusy(queue.length > 0);

    function next() {
      if (request !== revision) return;
      const line = queue[i++];
      if (!line) {
        setBusy(false);
        onEnd?.(heard);
        return;
      }
      const [role, text] = line;
      function fallback() {
        if (request !== revision) return;
        if (!speech || !window.SpeechSynthesisUtterance) { next(); return; }
        const voice = speech.getVoices().filter(v => /^ko/i.test(v.lang));
        const utterance = new SpeechSynthesisUtterance(spokenText(text).replace(/…/g, ', '));
        utterance.lang = 'ko-KR';
        const selected = voice.find(v => /yuna|sora|heami|google/i.test(v.name)) || voice[0];
        if (selected) utterance.voice = selected;
        [utterance.pitch, utterance.rate] = pitchAndRate[role] || pitchAndRate.narr;
        utterance.onend = () => { heard = true; next(); };
        utterance.onerror = next;
        speech.speak(utterance);
        speech.resume();
      }
      function read(clips) {
        if (request !== revision) return;
        const file = clips[clipKey(role, text)];
        if (!/^[a-f0-9]{24}$/.test(file)) { fallback(); return; }
        let settled = false;
        function end(then) {
          if (settled || request !== revision) return;
          settled = true;
          audio.onended = audio.onerror = null;
          then();
        }
        audio.onended = () => end(() => { heard = true; next(); });
        audio.onerror = () => end(fallback);
        audio.src = new URL(file + '.mp3', directory).href;
        audio.play().catch(() => end(fallback));
      }
      if (manifest) read(manifest);
      else loadManifest().then(read);
    }
    next();
  }

  window.addEventListener('pagehide', stop);
  loadManifest();
  return { play, stop, get busy() { return busy; } };
}

export function createPanelVoice(onChange) {
  const voice = createStoryVoice(onChange);
  let button, lines, muted = false;
  const labelPlay = '대사 듣기', labelStop = '대사 멈추기';

  function render(playing = false) {
    if (!button) return;
    button.textContent = playing ? labelStop : labelPlay;
    button.setAttribute('aria-pressed', String(playing));
    button.disabled = muted;
  }
  function start() {
    if (muted || !button) return;
    render(true);
    voice.play(lines, () => render(false));
  }
  function clear() {
    voice.stop();
    button?.remove();
    button = null;
    lines = [];
  }
  function show(container, dialogue, { autoplay = true } = {}) {
    clear();
    lines = dialogue;
    if (!lines.length) return;
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'story-voice-button';
    button.addEventListener('click', () => {
      if (voice.busy) { voice.stop(); render(false); }
      else start();
    });
    const actions = container.querySelector('.action, .choice, .answer, button[data-choice]');
    if (actions) actions.before(button);
    else container.append(button);
    render();
    if (autoplay) start();
  }
  function setMuted(value) {
    muted = value;
    if (muted) voice.stop();
    render(voice.busy);
  }
  window.addEventListener('pagehide', () => render(false));
  return { show, clear, setMuted };
}
