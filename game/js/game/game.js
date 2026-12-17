import { ApartmentScene, HallwayScene } from './scenes.js';
import { DialogueRunner } from './dialogue.js';
import { DIALOGUES, PHONE_THREADS } from '../data/dialogues.js';
import { drawTransitionOverlay } from '../render/compose.js';
import { clamp } from '../core/utils.js';
import { makeMotes } from '../render/primitives.js';

export class Game {
  constructor(canvas, state, input, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = state;
    this.input = input;
    this.audio = audio;
    this.time = 0;
    this.scene = null;
    this.transition = null;
    this.lastFrame = null;
    this.activeOverlay = null;
    this.paused = false;
    this.ended = false;
    this.photoData = null;
    this.phoneThread = null;
    this.dialogueRunner = null;
    this.toastMessage = '';
    this.toastUntil = 0;
    this.switchLock = 0;
    this.ui = null;
    this.sceneEnded = false;
  }

  setUI(ui) {
    this.ui = ui;
  }

  start(world = 'real', timeOfDay = 'morning') {
    this.scene = new ApartmentScene(this, world, timeOfDay);
    this.scene.player.x = 300;
    this.scene.player.facing = 1;
    this.scene.setCamera(300);
    this.state.setFlag('started', true);
  }

  setFlag(key, value = true) { this.state.setFlag(key, value); }
  getFlag(key, fallback = null) { return this.state.getFlag(key, fallback); }
  hasItem(item) { return this.state.hasItem(item); }
  addItem(item) { this.state.addItem(item); }
  removeItem(item) { this.state.removeItem(item); }
  hasNote(id) { return this.state.hasNote(id); }
  unlockNote(id) { this.state.unlockNote(id); }

  get busy() {
    return this.activeOverlay !== null || this.paused || this.ended || this.transition !== null;
  }

  setOverlay(name) {
    if (this.activeOverlay === name) return;
    if (this.activeOverlay) this.scene?.cancelHold();
    this.activeOverlay = name;
    if (this.ui) {
      this.ui.setOverlay(name);
      this.ui.hud.update(this);
    }
  }

  toast(text, duration = 2.4) {
    this.toastMessage = text;
    this.toastUntil = this.time + duration;
    if (this.ui) this.ui.toast(text, duration);
  }

  update(dt) {
    this.time += dt;
    this.switchLock = Math.max(0, this.switchLock - dt);
    if (this.ui) this.ui.hud.update(this);
    if (this.transition) {
      this.updateTransition(dt);
      return;
    }
    if (this.ended || this.paused || this.activeOverlay) return;
    this.scene.update(dt, this.input);
    this.audio?.setTime?.(this.scene.timeOfDay);
    this.handleEdges();
    if (this.ui) this.ui.hud.update(this);
  }

  handleEdges() {
    const input = this.input;
    if (input.interactPressed) this.scene.handleInteract();
    if (input.playerPressed) this.scene.handlePlayerSwitch();
    if (input.lampPressed) {
      this.scene.player.lamp = !this.scene.player.lamp;
      if (this.scene.world === 'still') this.audio?.lamp?.(this.scene.player.lamp);
    }
    if (input.phonePressed) this.openPhone(this.scene.world === 'still' ? 'still' : 'artyom');
    if (input.notebookPressed) this.openNotebook();
    if (input.pausePressed) this.togglePause();
  }

  updateTransition(dt) {
    const tr = this.transition;
    tr.t += dt / (tr.duration || 0.9);
    if (!tr.swapped && tr.t >= 0.48) {
      tr.swapped = true;
      tr.onMid?.();
    }
    if (tr.t >= 1) {
      this.transition = null;
      this.lastFrame = null;
      if (this.ui) this.ui.hud.update(this);
    }
  }

  captureFrame() {
    if (typeof document === 'undefined' || !this.canvas) return;
    try {
      const c = document.createElement('canvas');
      c.width = this.canvas.width;
      c.height = this.canvas.height;
      c.getContext('2d').drawImage(this.canvas, 0, 0);
      this.lastFrame = c;
    } catch {
      this.lastFrame = null;
    }
  }

  switchWorld() {
    if (this.busy || this.switchLock > 0) return;
    const scene = this.scene;
    const toWorld = scene.world === 'real' ? 'still' : 'real';
    this.switchLock = 0.6;
    this.captureFrame();
    this.transition = {
      type: 'smear',
      t: 0,
      duration: 1.0,
      swapped: false,
      from: { world: scene.world, location: scene.location, x: scene.player.x },
      to: { world: toWorld, location: scene.location },
      onMid: () => {
        const s = scene;
        const next = s.location === 'apartment'
          ? new ApartmentScene(this, toWorld, s.timeOfDay)
          : new HallwayScene(this, toWorld, s.timeOfDay);
        next.player.x = clamp(s.player.x, 54, 1546);
        next.player.facing = s.player.facing;
        next.setCamera(next.player.x);
        this.scene = next;
        this.scene.cameraMode = false;
        if (next.world === 'still') {
          if (next.location === 'apartment') this.state.setFlag('stillApartment', true);
          else this.state.setFlag('stillHallway', true);
        }
        this.state.stats.switches++;
        this.audio?.setWorld(next.world);
        if (this.ui) this.ui.hud.update(this);
      },
    };
    this.audio?.switchWorld?.();
  }

  goTo(location) {
    if (this.busy || this.transition || this.scene.location === location) return;
    this.captureFrame();
    this.transition = {
      type: 'fade',
      t: 0,
      duration: 0.7,
      swapped: false,
      onMid: () => {
        const s = this.scene;
        const next = location === 'apartment'
          ? new ApartmentScene(this, s.world, s.timeOfDay)
          : new HallwayScene(this, s.world, s.timeOfDay);
        next.player.x = 1420;
        next.player.facing = -1;
        next.setCamera(1420);
        this.scene = next;
        this.audio?.door?.();
        if (this.ui) this.ui.hud.update(this);
      },
    };
  }

  startNightSequence() {
    if (this.busy || this.transition || this.state.getFlag('slept')) return;
    this.state.setFlag('slept', true);
    this.captureFrame();
    this.transition = {
      type: 'fade',
      t: 0,
      duration: 1.4,
      swapped: false,
      onMid: () => {
        const s = this.scene;
        s.timeOfDay = 'night';
        s.props.clock = '3:14';
        s.props.hour = 3;
        s.props.minute = 14;
        s.props.radioOn = true;
        s.props.radioNight = false;
        s.flash = 1;
        s.dust = makeMotes(80, 17, { x: 0, y: 0, w: 960, h: 540 }, true);
        this.state.time = { hour: 3, minute: 14 };
        this.state.unlockNote('clock');
        this.state.setFlag('night', true);
        this.audio?.night?.();
        if (this.ui) this.ui.toast('3:14', 2.6);
      },
    };
  }

  muteContact() {
    if (this.scene.world !== 'still' || this.transition) return;
    this.state.stats.muteContacts++;
    this.audio?.thud?.();
    this.captureFrame();
    this.transition = {
      type: 'flash',
      t: 0,
      duration: 0.9,
      swapped: false,
      onMid: () => {
        const s = this.scene;
        const next = new HallwayScene(this, 'real', s.timeOfDay);
        next.player.x = clamp(s.player.x, 54, 1546);
        next.player.facing = s.player.facing;
        next.setCamera(next.player.x);
        this.scene = next;
        this.audio?.setWorld('real');
        if (this.ui) this.ui.hud.update(this);
      },
    };
    this.toast('Что-то коснулось тебя. Откат.', 2.2);
  }

  endSequence() {
    if (this.ended || this.transition) return;
    this.ended = true;
    this.audio?.end?.();
    this.captureFrame();
    this.transition = {
      type: 'fade',
      t: 0,
      duration: 1.2,
      swapped: false,
      onMid: () => {
        this.ui?.end?.show?.(this);
      },
    };
  }

  closeDialogue() {
    this.dialogueRunner = null;
    this.setOverlay(null);
  }

  openDialogue(id, onEnd) {
    if (this.busy || !DIALOGUES[id]) return;
    const runner = new DialogueRunner(this.state, DIALOGUES[id], {
      onEnd: () => {
        this.dialogueRunner = null;
        this.setOverlay(null);
        if (typeof onEnd === 'function') onEnd();
      },
    });
    this.dialogueRunner = runner;
    this.setOverlay('dialogue');
    runner.enter();
    this.ui?.dialogue?.show?.(runner, this);
  }

  dialogueAdvance() {
    const runner = this.dialogueRunner;
    if (!runner) return;
    runner.advance();
    if (runner.finished) {
      this.dialogueRunner = null;
      this.setOverlay(null);
    } else if (this.ui) {
      this.ui.dialogue.refresh(runner);
    }
  }

  dialogueChoose(index) {
    const runner = this.dialogueRunner;
    if (!runner) return;
    runner.choose(index);
    if (runner.finished) {
      this.dialogueRunner = null;
      this.setOverlay(null);
    } else if (this.ui) {
      this.ui.dialogue.refresh(runner);
    }
  }

  openPhone(threadId) {
    if (this.busy || !PHONE_THREADS[threadId]) return;
    this.phoneThread = threadId;
    this.phoneThreadData = PHONE_THREADS[threadId];
    this.setOverlay('phone');
    this.ui?.phone?.show?.(threadId, this);
    this.audio?.click?.(0.2);
  }

  phoneChoose(index) {
    const thread = PHONE_THREADS[this.phoneThread];
    if (!thread) return;
    const choice = thread.choices?.[index];
    if (!choice) return;
    if (choice.effect) choice.effect(this.state);
    if (choice.reply) thread.messages.push(choice.reply);
    if (choice.incoming) thread.messages.push(choice.incoming);
    if (this.ui) this.ui.phone.refresh(thread, this);
    this.audio?.click?.(0.2);
  }

  phoneClose() {
    this.phoneThread = null;
    this.setOverlay(null);
  }

  openNotebook() {
    if (this.busy) return;
    this.setOverlay('notebook');
    this.ui?.notebook?.show?.(this);
  }

  closeNotebook() {
    this.setOverlay(null);
  }

  openCamera() {
    if (this.busy || this.scene.world !== 'still') return;
    this.scene.cameraMode = true;
    this.setOverlay('camera');
    this.ui?.camera?.show?.(this);
  }

  closeCamera() {
    if (this.scene) this.scene.cameraMode = false;
    this.setOverlay(null);
  }

  cameraClick(clientX, clientY) {
    if (!this.scene.cameraMode) return;
    const p = this.screenToWorld(clientX, clientY);
    const target = this.scene.cameraTargets().find((t) =>
      Math.abs(t.x - p.x) < 120 && Math.abs(t.y - p.y) < 150
    );
    if (!target) {
      this.toast('Здесь просто стена.', 1.6);
      this.audio?.click?.(0.15);
      return;
    }
    this.takePhoto(target);
  }

  takePhoto(target) {
    const noteId = target.note;
    if (noteId && this.state.hasNote(noteId)) {
      this.toast('Это уже в блокноте.', 1.8);
      this.closeCamera();
      return;
    }
    if (noteId) this.state.unlockNote(noteId);
    this.photoData = this.snapshot(target);
    if (this.ui) this.ui.camera.photo(this.photoData, target);
    this.audio?.shutter?.();
    this.closeCamera();
    this.toast('Запись в блокноте.', 2.2);
  }

  snapshot(target) {
    if (typeof document === 'undefined' || !this.canvas) return null;
    try {
      const c = document.createElement('canvas');
      c.width = 360;
      c.height = 203;
      const x = c.getContext('2d');
      const sx = (target.x - this.scene.camera.x) * (this.canvas.width / 960);
      const sy = target.y * (this.canvas.height / 540);
      const sw = 220 * (this.canvas.width / 960);
      const sh = 126 * (this.canvas.height / 540);
      x.drawImage(this.canvas, sx - sw / 2, sy - sh / 2, sw, sh, 0, 0, 360, 203);
      x.fillStyle = 'rgba(10,10,12,0.28)';
      x.fillRect(0, 0, 360, 203);
      x.strokeStyle = 'rgba(235,220,190,0.5)';
      x.lineWidth = 2;
      x.strokeRect(1, 1, 358, 201);
      return c.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / rect.width) * 960;
    const ly = ((clientY - rect.top) / rect.height) * 540;
    return { x: lx + this.scene.camera.x, y: ly };
  }

  resumePause() {
    this.paused = false;
    if (this.ui) this.ui.pause.hide();
    this.audio?.resume?.();
  }

  togglePause() {
    if (this.ended) return;
    if (this.activeOverlay && this.activeOverlay !== 'pause') return;
    this.paused = !this.paused;
    if (this.ui) this.paused ? this.ui.pause.show(this) : this.ui.pause.hide();
    if (this.paused) this.audio?.pause?.();
    else this.audio?.resume?.();
  }

  restart() {
    window.location.reload();
  }

  draw() {
    this.scene.draw(this.ctx);
    if (this.transition) {
      drawTransitionOverlay(this.ctx, this.transition, this.lastFrame);
    }
  }
}
