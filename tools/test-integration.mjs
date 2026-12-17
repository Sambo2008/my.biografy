import { JSDOM } from 'jsdom';
const dom = await JSDOM.fromFile('../game/index.html', { pretendToBeVisual: true });
const { window } = dom;
globalThis.window = window;
globalThis.document = window.document;
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
globalThis.devicePixelRatio = 1;

function makeCtx() {
  const gradient = { addColorStop() {} };
  const handler = {
    get(target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => gradient;
      if (prop === 'createPattern') return () => ({});
      if (prop === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === 'putImageData') return () => {};
      if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (prop === 'measureText') return () => ({ width: 10 });
      if (prop in target) return target[prop];
      return () => {};
    },
    set(target, prop, value) { target[prop] = value; return true; },
  };
  return new Proxy({ width: 1, height: 1 }, handler);
}
window.HTMLCanvasElement.prototype.getContext = function () { return makeCtx(); };
globalThis.HTMLCanvasElement = window.HTMLCanvasElement;

try {
  await import('../game/js/main.js');
  await new Promise(r => setTimeout(r, 150));
  console.log('title loaded, hud visible?', document.getElementById('hud').classList.contains('visible'));
  document.getElementById('title-screen').click();
  await new Promise(r => setTimeout(r, 150));
  console.log('after start, hud visible?', document.getElementById('hud').classList.contains('visible'), 'title hidden?', document.getElementById('title-screen').classList.contains('hidden'));
  console.log('prompt', document.getElementById('prompt').classList.contains('show'), document.getElementById('prompt-label').textContent);
  console.log('player disabled', document.getElementById('player-widget').classList.contains('disabled'));
  window.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true }));
  await new Promise(r => setTimeout(r, 100));
  const toast = document.getElementById('toast').textContent;
  if (toast !== 'Тихо. На этот раз.') throw new Error(`Keyboard E did not interact; toast was: ${toast}`);
  window.dispatchEvent(new window.KeyboardEvent('keyup', { code: 'KeyE', key: 'e', bubbles: true }));
  console.log('keyboard E interaction ok:', toast);
  console.log('integration ok');
} catch (e) {
  console.error('INTEGRATION ERROR', e);
  process.exitCode = 1;
}
setTimeout(() => { try { dom.window.close(); } catch {} }, 50);
setTimeout(() => process.exit(0), 300);
