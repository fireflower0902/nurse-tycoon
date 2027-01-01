import { dialogueText } from './voice-cast.js?v=2';

// Prefer a complete sentence, then punctuation or a Korean clause ending.
const sentenceEnding = /[.!?]+[”’)]*$/u;
const clauseEnding = /(?:[,，;:…~～]|지만|는데|다가|으면|면서|라서|어서|여서|니까|하며|으며|이라)[”’)]*$/u;
const abbreviation = /^[A-Z]{1,4}\.$/u;

export function captionPhrases(text) {
  const phrases = [];
  let current = '';
  for (const word of dialogueText(text).split(/\s+/u)) {
    current = current ? current + ' ' + word : word;
    if ((sentenceEnding.test(word) && !abbreviation.test(word)) ||
        (current.length >= 9 && clauseEnding.test(word))) {
      phrases.push(current);
      current = '';
    }
  }
  if (current) phrases.push(current);
  return phrases;
}

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function captionMarkup(text) {
  return captionPhrases(text).map(phrase =>
    '<span class="story-phrase">' + phrase.replace(/[&<>"']/g, char => entities[char]) + '</span>'
  ).join(' ');
}

export function prepareCaption(element, text) {
  let length = 0;
  const fragment = document.createDocumentFragment();
  const phrases = captionPhrases(text).map((phrase, index) => {
    if (index) {
      fragment.append(' ');
      length++;
    }
    const offset = length;
    length += phrase.length;
    const line = document.createElement('span');
    line.className = 'story-phrase';
    const visible = document.createTextNode('');
    const tail = document.createElement('span');
    tail.className = 'story-caption-tail';
    tail.setAttribute('aria-hidden', 'true');
    tail.textContent = phrase;
    line.append(visible, tail);
    fragment.append(line);
    return { phrase, offset, visible, tail, shown: 0 };
  });
  element.replaceChildren(fragment);
  return {
    length,
    reveal(count) {
      for (const part of phrases) {
        const size = Math.max(0, Math.min(part.phrase.length, Math.floor(count) - part.offset));
        if (size === part.shown) continue;
        part.shown = size;
        part.visible.data = part.phrase.slice(0, size);
        part.tail.textContent = part.phrase.slice(size);
      }
    },
  };
}
