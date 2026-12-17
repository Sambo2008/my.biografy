import { Game } from './game/game.js';
import { GameState } from './game/state.js';
import { Input } from './core/input.js';
import { AudioEngine } from './audio/audio.js';
import { createUI } from './ui/index.js';
import { renderFrame } from './render/compose.js';
import { themeFor } from './render/palette.js';
import { makeMotes } from './render/primitives.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const titleScreen = document.getElementById('title-screen');

let dpr = 1;
let started = false;
let titleTime = 0;
let lastTime = performance.now();

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min(vw / 960, vh / 540);
  canvas.style.width = `${Math.max(1, Math.round(960 * scale))}px`;
  canvas.style.height = `${Math.max(1, Math.round(540 * scale))}px`;
  const bw = Math.round(960 * dpr);
  const bh = Math.round(540 * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const state = new GameState();
const input = new Input();
const audio = new AudioEngine();
const game = new Game(canvas, state, input, audio);
const ui = createUI(game);
game.setUI(ui);

const titleDust = makeMotes(96, 23, { x: 0, y: 0, w: 960, h: 540 }, true);

function drawTitle(t) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const view = {
    room: 'apartment',
    world: 'still',
    time: 'night',
    cameraX: 820 + Math.sin(t * 0.055) * 90,
    t,
    theme: themeFor('still', 'night'),
    props: { clock: '3:14', hour: 3, minute: 14, radioOn: true, radioNight: true, doorOpen: false, lightsOn: false },
    dust: titleDust,
    dustAlpha: 1,
    thinSpots: [{ x: 700, y: 252, active: true, phase: 0.4 }],
    hasRadio: true,
    echo: { x: 1132, y: 452, alpha: 0.82 },
    cameraMode: false,
    cameraTargets: [],
  };
  renderFrame(ctx, view);
}

function startGame() {
  if (started) return;
  started = true;
  input.clear();
  audio.init();
  audio.resume();
  audio.setWorld('real');
  audio.setTime('morning');
  titleScreen.classList.add('leaving');
  setTimeout(() => titleScreen.classList.add('hidden'), 700);
  game.start();
  game.setOverlay(null);
  document.getElementById('hud').classList.add('visible');
  ui.hud.update(game);
  lastTime = performance.now();
}

titleScreen.addEventListener('click', startGame);
window.addEventListener('keydown', (e) => {
  input.onKeyDown(e);
  if (!started && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    startGame();
  }
});
window.addEventListener('keyup', (e) => input.onKeyUp(e));
window.addEventListener('blur', () => input.clear());

function toggleLamp() {
  if (!game.scene) return;
  game.scene.player.lamp = !game.scene.player.lamp;
  game.audio?.lamp?.(game.scene.player.lamp);
}

function handleOverlay() {
  if (game.paused) {
    if (input.pausePressed || input.startPressed) game.resumePause();
    return;
  }
  const ov = game.activeOverlay;
  if (!ov) return;
  if (ov === 'dialogue') {
    if (input.interactPressed || input.startPressed) {
      game.dialogueAdvance();
    } else if (input.choice1Pressed) {
      game.dialogueChoose(0);
    } else if (input.choice2Pressed) {
      game.dialogueChoose(1);
    } else if (input.choice3Pressed) {
      game.dialogueChoose(2);
    } else if (input.choice4Pressed) {
      game.dialogueChoose(3);
    } else if (input.pausePressed) {
      game.closeDialogue();
    }
  } else if (ov === 'phone') {
    if (input.choice1Pressed) game.phoneChoose(0);
    else if (input.choice2Pressed) game.phoneChoose(1);
    else if (input.pausePressed) game.phoneClose();
  } else if (ov === 'notebook') {
    if (input.pausePressed || input.notebookPressed) game.closeNotebook();
  } else if (ov === 'camera') {
    if (input.pausePressed) game.closeCamera();
    if (input.lampPressed) toggleLamp();
  } else if (ov === 'pause') {
    if (input.pausePressed || input.startPressed) game.resumePause();
  }
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!started) {
    titleTime += dt;
    drawTitle(titleTime);
  } else {
    input.consume();
    handleOverlay();
    game.update(dt);
    game.draw();
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
