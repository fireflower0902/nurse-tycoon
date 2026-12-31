import test from 'node:test';
import assert from 'node:assert/strict';
import { bindSound } from '../sound.js';

test('legacy mute survives a career rewrite and toggles all controls together', t => {
  const store = new Map([['nurse-tycoon-v4',JSON.stringify({muted:false,bgmMuted:true})]]);
  const buttons = ['pause','cs-mute'].map(id=>({
    id, classList:{toggle(){}}, addEventListener(_,fn){this.click=()=>fn({stopPropagation(){}});},
    setAttribute(_,v){this.label=v;}
  }));
  globalThis.document={querySelectorAll:()=>buttons};
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  globalThis.window={addEventListener(){}};
  t.after(()=>{delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;});
  const music={setEnabled(v){this.enabled=v;}};
  let voice;
  const init=preview=>bindSound(music,{preview,icon:name=>name,onChange:muted=>voice=!muted});
  init(false);
  store.delete('nurse-tycoon-v4');
  const sound=init(false);
  assert.equal(sound.muted,true);
  assert.equal(music.enabled,false);
  buttons[1].click();
  assert.equal(music.enabled,true);
  assert.equal(voice,true);
  assert.equal(buttons[0].textContent,'소리 끄기');
  init(true);
  buttons[0].click();
  assert.equal(buttons[1].innerHTML,'mute');
  assert.equal(init(false).muted,false);
});
