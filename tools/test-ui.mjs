import { JSDOM } from 'jsdom';
import fs from 'node:fs';

const dom = await JSDOM.fromFile('../game/index.html', { pretendToBeVisual: true });
const { window } = dom;
globalThis.window = window;
globalThis.document = window.document;

function makeCtx() {
  const gradient = { addColorStop() {} };
  const handler = {
    get(target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => gradient;
      if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (prop in target) return target[prop];
      return () => {};
    },
    set(target, prop, value) { target[prop] = value; return true; },
  };
  return new Proxy({ width: 1, height: 1 }, handler);
}
window.HTMLCanvasElement.prototype.getContext = function () { return makeCtx(); };
globalThis.HTMLCanvasElement = window.HTMLCanvasElement;
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);

const { createPanels } = await import('../game/js/ui/panels.js');
const { GameState } = await import('../game/js/game/state.js');
const { DialogueRunner } = await import('../game/js/game/dialogue.js');
const { DIALOGUES } = await import('../game/js/data/dialogues.js');

const state = new GameState();
const game = {
  state,
  activeOverlay: null,
  paused: false,
  ended: false,
  audio: { muted: false, toggleMute() { this.muted = !this.muted; } },
  phoneThreadData: null,
  dialogueRunner: null,
  dialogueAdvance() { console.log('advance'); },
  dialogueChoose(i) { console.log('choose', i); },
  phoneChoose(i) { console.log('phone choose', i); },
  phoneClose() { console.log('phone close'); },
  closeNotebook() { console.log('notebook close'); },
  closeCamera() { console.log('camera close'); },
  resumePause() { console.log('resume'); },
  openNotebook() { console.log('open notebook'); },
  cameraClick() { console.log('camera click'); },
  restart() { console.log('restart'); },
  toast() {},
};
const ui = createPanels(game);
ui.setOverlay('dialogue');
const runner = new DialogueRunner(game, DIALOGUES.artyom);
runner.enter();
ui.dialogue.show(runner, game);
await new Promise(r => setTimeout(r, 120));
console.log('dialogue text:', window.document.getElementById('dialogue-text').textContent);
console.log('speaker:', window.document.getElementById('speaker-name').textContent);
console.log('choices:', window.document.getElementById('dialogue-choices').children.length);
// click card to advance
window.document.getElementById('dialogue-screen').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('after click choices:', window.document.getElementById('dialogue-choices').children.length);
// choose first
const btn = window.document.getElementById('dialogue-choices').querySelector('.choice');
btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
console.log('runner finished?', runner.finished);

// phone
state.setFlag('started', true);
game.phoneThreadData = { id:'x', name:'Тест', avatar:'max', static:false, messages:[{from:'them',time:'07:00',text:'Привет'}], choices:[] };
ui.setOverlay('phone');
ui.phone.show('x', game);
console.log('phone messages:', window.document.getElementById('phone-messages').children.length);
ui.phone.hide();

// notebook
state.unlockNote('radio');
ui.setOverlay('notebook');
ui.notebook.show(game);
console.log('notes:', window.document.getElementById('notes-list').children.length);
console.log('items:', window.document.getElementById('items-list').children.length);
ui.notebook.hide();

// camera/photo
ui.setOverlay('camera');
ui.camera.show(game);
console.log('camera visible:', !window.document.getElementById('camera-screen').classList.contains('hidden'));
ui.camera.photo('data:image/png;base64,AAAA', { note:'wall' });
console.log('photo visible:', !window.document.getElementById('photo-screen').classList.contains('hidden'));
ui.photo.hide();

// pause/end
ui.setOverlay('pause');
ui.pause.show(game);
console.log('pause visible:', !window.document.getElementById('pause-screen').classList.contains('hidden'));
ui.pause.hide();
ui.end.show(game);
console.log('end visible:', !window.document.getElementById('end-screen').classList.contains('hidden'));
ui.end.hide();
console.log('UI test complete');
