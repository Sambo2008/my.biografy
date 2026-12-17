// The two playable locations of chapter 1. Both worlds share the same
// geometry; only the palette, props and ambient entities change.
import { ROOM_W } from '../render/rooms.js';
import { themeFor } from '../render/palette.js';
import { renderFrame } from '../render/compose.js';
import { makeMotes } from '../render/primitives.js';
import { clamp, lerp, damp, rand } from '../core/utils.js';

const PLAYER_MIN_X = 54;
const PLAYER_MAX_X = ROOM_W - 54;
const INTERACT_RANGE = 98;

function hs(id, x, label, action, priority = 1) {
  return { id, x, label, action, priority };
}

export class LocationScene {
  constructor(game, location, world, timeOfDay) {
    this.game = game;
    this.location = location;
    this.world = world;
    this.timeOfDay = timeOfDay;
    this.player = {
      x: 1420,
      y: 466,
      facing: -1,
      walking: false,
      walkPhase: 0,
      interact: 0,
      lamp: false,
      alpha: 1,
      holding: null,
      blink: 0,
      blinkTimer: rand(2.5, 5),
    };
    this.camera = { x: 0 };
    this.props = {};
    this.entities = {};
    this.dust = makeMotes(58, 9, { x: 0, y: 0, w: 960, h: 540 }, world === 'still');
    this.danger = 0;
    this.flash = 0;
    this.holding = null;
    this.holdProgress = 0;
    this.cameraMode = false;
    this.switchCooldown = 0;
    this.setCamera(this.player.x);
  }

  setCamera(x) {
    this.camera.x = clamp(x - 480, 0, ROOM_W - 960);
  }

  update(dt, input) {
    this.time = (this.game ? this.game.time : 0);
    this.switchCooldown = Math.max(0, this.switchCooldown - dt);

    if (input && input.move !== undefined) {
      const dir = clamp(input.move, -1, 1);
      if (Math.abs(dir) > 0.08) {
        this.player.x = clamp(this.player.x + dir * 172 * dt, PLAYER_MIN_X, PLAYER_MAX_X);
        this.player.facing = dir > 0 ? 1 : -1;
        this.player.walking = true;
        this.player.walkPhase += dt * 9.5;
      } else {
        this.player.walking = false;
        const snap = Math.round(this.player.walkPhase / Math.PI) * Math.PI;
        this.player.walkPhase = lerp(this.player.walkPhase, snap, 1 - Math.exp(-9 * dt));
      }
    }

    this.player.interact = Math.max(0, this.player.interact - dt * 2.4);
    this.player.blinkTimer -= dt;
    if (this.player.blinkTimer <= 0) {
      this.player.blink = 1;
      this.player.blinkTimer = rand(2.6, 5.4);
    }
    this.player.blink = Math.max(0, this.player.blink - dt * 5.5);

    if (this.holding) {
      if (input && input.interact) {
        this.holdProgress += dt / 1.25;
        if (this.holdProgress >= 1) this.finishHold();
      } else {
        this.holding = null;
        this.holdProgress = 0;
      }
    }

    this.camera.x = damp(this.camera.x, clamp(this.player.x - 480, 0, ROOM_W - 960), 7.5, dt);
    this.flash = Math.max(0, this.flash - dt * 1.8);
    this.updateEntities(dt, input);
    this.updateProps(dt);
  }

  finishHold() {
    const id = this.holding;
    this.holding = null;
    this.holdProgress = 0;
    if (id === 'brush') {
      this.game.state.setFlag('brushed', true);
      this.game.toast('Чисто. На этот раз — без спешки.', 2.2);
    }
  }

  cancelHold() {
    this.holding = null;
    this.holdProgress = 0;
  }

  updateProps(dt) {}

  updateEntities(dt, input) {}

  thinSpots() {
    return [];
  }

  nearThinSpot() {
    let best = null;
    let bestDist = Infinity;
    for (const spot of this.thinSpots()) {
      if (!spot.active) continue;
      const d = Math.abs(this.player.x - spot.x);
      if (d < 118 && d < bestDist) {
        best = spot;
        bestDist = d;
      }
    }
    return best;
  }

  cameraTargets() {
    return [];
  }

  hotspots() {
    return [];
  }

  getPrompt() {
    if (this.nearThinSpot()) {
      return { key: 'Q', label: 'Пленка · тонкое место', thin: true };
    }
    const list = this.hotspots();
    let best = null;
    for (const h of list) {
      if (Math.abs(this.player.x - h.x) <= INTERACT_RANGE) {
        if (!best || h.priority < best.priority) best = h;
      }
    }
    if (!best) return null;
    let label = best.label;
    if (this.holding === best.id) label = 'Продолжить';
    return { key: 'E', label, id: best.id, progress: this.holdProgress };
  }

  handleInteract() {
    const prompt = this.getPrompt();
    if (!prompt || prompt.thin || !prompt.id) return;
    const list = this.hotspots();
    const hotspot = list.find((h) => h.id === prompt.id);
    if (hotspot && typeof hotspot.action === 'function') hotspot.action(this);
  }

  handlePlayerSwitch() {
    if (this.switchCooldown > 0) return;
    if (this.nearThinSpot()) {
      this.game.switchWorld();
      return;
    }
    this.switchCooldown = 0.9;
    if (this.game.state.hasItem('player')) {
      this.game.toast('Пленка скользит. Здесь стена.', 1.9);
      this.game.audio?.click?.(0.25);
    } else {
      this.game.toast('Сначала найди плеер.', 1.9);
    }
  }

  draw(ctx) {
    const view = {
      room: this.location,
      world: this.world,
      time: this.timeOfDay,
      cameraX: this.camera.x,
      t: this.game ? this.game.time : this.time,
      theme: themeFor(this.world, this.timeOfDay),
      props: this.props,
      playerX: this.player.x,
      playerY: this.player.y,
      playerFacing: this.player.facing,
      playerWalking: this.player.walking,
      playerWalkPhase: this.player.walkPhase,
      playerInteract: this.player.interact,
      playerLamp: this.player.lamp,
      playerAlpha: this.player.alpha,
      playerHolding: this.player.holding,
      dust: this.dust,
      dustAlpha: this.world === 'still' ? 1 : 0.55,
      danger: this.danger,
      thinSpots: this.thinSpots(),
      hasRadio: this.game.state.hasItem('radio'),
      cameraMode: this.cameraMode,
      cameraTargets: this.cameraMode ? this.cameraTargets() : [],
      echo: this.world === 'still' && this.location === 'apartment'
        ? { x: 1132, y: 452, alpha: 0.82 }
        : null,
      vera: this.entities.vera || null,
      mute: this.entities.mute && Math.abs(this.entities.mute.x - this.camera.x) < 760
        ? this.entities.mute
        : null,
    };
    renderFrame(ctx, view);
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(244,232,207,${this.flash * 0.35})`;
      ctx.fillRect(0, 0, 960, 540);
    }
  }
}

// ---------------------------------------------------------------------------
// Apartment
// ---------------------------------------------------------------------------

export class ApartmentScene extends LocationScene {
  constructor(game, world = 'real', timeOfDay = 'morning') {
    super(game, 'apartment', world, timeOfDay);
    this.props = {
      clock: timeOfDay === 'night' ? '3:14' : '7:02',
      hour: timeOfDay === 'night' ? 3 : 7,
      minute: timeOfDay === 'night' ? 14 : 2,
      radioOn: false,
      radioInspected: false,
      radioNight: false,
      doorOpen: false,
      lightsOn: false,
    };
    if (world === 'still') {
      this.props.clock = '3:14';
      this.props.hour = 3;
      this.props.minute = 14;
      this.props.radioOn = true;
      this.props.radioNight = true;
    }
    this.player.x = 1420;
    this.player.facing = -1;
    this.setCamera(this.player.x);
  }

  updateProps(dt) {
    if (this.timeOfDay === 'night' && this.props.radioOn && !this.props.radioNight) {
      this.props.radioNight = true;
    }
  }

  thinSpots() {
    const active = this.world === 'still' || this.timeOfDay === 'night';
    return active ? [{ x: 700, y: 252, active: true, phase: 0.4 }] : [];
  }

  cameraTargets() {
    if (this.world !== 'still') return [];
    return [
      { x: 700, y: 252, note: 'wall', phase: 0.2 },
      { x: 1132, y: 402, note: 'echo_photo', phase: 1.7 },
    ];
  }

  hotspots() {
    const s = this.game.state;
    const near = (x) => Math.abs(this.player.x - x) <= INTERACT_RANGE;
    const list = [];

    if (near(355) && !s.getFlag('alarmStopped')) {
      list.push(hs('alarm', 355, 'Остановить будильник', (scene) => {
        scene.game.state.setFlag('alarmStopped', true);
        scene.game.toast('Тихо. На этот раз.', 1.8);
        scene.game.audio?.click?.(0.3);
      }, 0.5));
    }
    if (near(497) && !s.getFlag('brushed')) {
      list.push(hs('brush', 497, 'Протереть зубы', (scene) => {
        scene.holding = 'brush';
        scene.holdProgress = 0;
      }, 0.6));
    }
    if (near(812)) {
      list.push(hs('phone', 812, 'Сообщения', (scene) => {
        scene.game.openPhone(scene.world === 'still' ? 'still' : 'artyom');
      }, 0.7));
    }
    if (near(1330) && !s.hasItem('player') && !s.getFlag('jacketPicked')) {
      list.push(hs('jacket', 1330, 'Забрать куртку', (scene) => {
        scene.game.state.setFlag('jacketPicked', true);
        scene.game.state.addItem('player');
        scene.game.state.unlockNote('player');
        scene.game.toast('В кармане — старый плеер.', 2.2);
        scene.game.audio?.click?.(0.3);
      }, 0.8));
    }
    if (near(1120)) {
      list.push(hs('radio', 1120, this.props.radioOn ? 'Слушать радио' : 'Проверить радио', (scene) => {
        if (scene.timeOfDay === 'morning') {
          if (!scene.props.radioInspected) {
            scene.props.radioInspected = true;
            scene.game.state.setFlag('radioInspected', true);
            scene.game.state.unlockNote('radio');
            scene.game.toast('На обороте: «Не включать после 23:00».', 2.4);
          } else {
            scene.game.toast('Пыль. Проводка цела. Гудит сам.', 2.0);
          }
        } else {
          if (!scene.props.radioOn) {
            scene.props.radioOn = true;
            scene.game.toast('Радио включилось само.', 2.2);
            scene.game.audio?.radioOn?.();
          } else {
            scene.game.toast('Шипение. Иногда — чей-то голос.', 2.0);
          }
        }
      }, 0.9));
    }
    if (near(200) && this.timeOfDay === 'morning' && !s.getFlag('slept')) {
      list.push(hs('bed', 200, 'Ложиться', (scene) => {
        scene.game.startNightSequence();
      }, 1.2));
    }
    if (near(700) && this.timeOfDay === 'morning') {
      list.push(hs('window', 700, 'Посмотреть в окно', (scene) => {
        scene.game.toast('Дождь. Город блестит, как мокрый асфальт.', 2.4);
      }, 1.6));
    }
    if (near(1438)) {
      list.push(hs('door', 1438, 'Выйти в подъезд', (scene) => {
        scene.game.goTo('hallway');
      }, 1.1));
    }
    return list;
  }
}

// ---------------------------------------------------------------------------
// Hallway
// ---------------------------------------------------------------------------

export class HallwayScene extends LocationScene {
  constructor(game, world = 'real', timeOfDay = 'night') {
    super(game, 'hallway', world, timeOfDay);
    this.props = {
      lightsOn: world === 'real' && game.state.getFlag('lightsOn', false),
      doorOpen: false,
      fuseInstalled: world === 'real' && game.state.getFlag('fuseInstalled', false),
    };
    this.player.x = 1420;
    this.player.facing = -1;
    this.setCamera(this.player.x);
    this.dust = makeMotes(72, 11, { x: 0, y: 0, w: 960, h: 540 }, world === 'still');
    if (world === 'still') {
      this.entities.mute = {
        x: 780,
        y: 466,
        facing: -1,
        state: 'wander',
        phase: rand(0, 6.28),
        speed: 0,
        patrol: 780,
      };
    }
  }

  updateProps(dt) {
    // nothing to animate; lights are controlled by the fuse
  }

  thinSpots() {
    const active = this.world === 'still' || this.timeOfDay === 'night';
    return active ? [{ x: 300, y: 250, active: true, phase: 1.4 }] : [];
  }

  updateEntities(dt, input) {
    if (this.world !== 'still' || !this.entities.mute) return;
    const m = this.entities.mute;
    const dist = Math.abs(m.x - this.player.x);
    const light = this.player.lamp && dist < 250;
    const cover = this.player.x < 390 || this.player.x > 1065;
    let speed = 0;
    let dir = m.facing;

    if (light) {
      m.state = 'flee';
      dir = Math.sign(m.x - this.player.x) || 1;
      speed = 52;
    } else if (dist < 105 && !cover) {
      m.state = 'hunt';
      dir = Math.sign(this.player.x - m.x) || 1;
      speed = 27;
    } else if (cover && dist < 300) {
      m.state = 'lost';
      speed = 0;
    } else {
      m.state = 'wander';
      dir = Math.sin(this.time * 0.55 + m.phase) >= 0 ? 1 : -1;
      speed = 16;
    }

    m.x += dir * speed * dt;
    if (m.x < 520) { m.x = 520; dir = 1; }
    if (m.x > 1040) { m.x = 1040; dir = -1; }
    m.facing = dir;
    this.danger = clamp(1 - dist / 330, 0, 1) * (m.state === 'hunt' ? 1 : 0.28);

    if (dist < 62 && !light) {
      this.game.muteContact();
      m.state = 'gone';
    }
  }

  hotspots() {
    const s = this.game.state;
    const near = (x) => Math.abs(this.player.x - x) <= INTERACT_RANGE;
    const list = [];

    if (near(960) && !s.getFlag('veraSpoken')) {
      list.push(hs('veraDoor', 960, 'Зайти к Вере', (scene) => {
        scene.openVera();
      }, 0.4));
    }
    if (near(600)) {
      list.push(hs('mailbox', 600, 'Почтовый ящик', (scene) => {
        scene.game.toast('Счета, каталог и один конверт без адреса.', 2.2);
      }, 1.4));
    }
    if (near(456)) {
      let label = 'Проверить щиток';
      let action = (scene) => scene.game.toast('Дверца закрыта. Внутри — пыль.', 2.0);
      if (this.world === 'still') {
        if (!s.hasItem('fuse')) {
          label = 'Взять предохранник';
          action = (scene) => {
            scene.game.state.addItem('fuse');
            scene.game.state.unlockNote('fuse');
            scene.game.toast('Рабочий предохранник. Возьму.', 2.4);
            scene.game.audio?.click?.(0.3);
          };
        } else {
          label = 'Щиток пуст';
          action = (scene) => scene.game.toast('Здесь уже ничего нет.', 1.8);
        }
      } else if (this.world === 'real' && this.props.lightsOn) {
        label = 'Свет работает';
        action = (scene) => scene.game.toast('Лампа горит ровно. Странно, как тихо.', 2.0);
      } else if (this.world === 'real' && s.hasItem('fuse') && !this.props.lightsOn) {
        label = 'Вставить предохранник';
        action = (scene) => {
          scene.game.state.removeItem('fuse');
          scene.game.state.setFlag('fuseInstalled', true);
          scene.game.state.setFlag('lightsOn', true);
          scene.props.lightsOn = true;
          scene.props.fuseInstalled = true;
          scene.game.state.unlockNote('lights');
          scene.game.toast('Щёлк. Свет.', 2.0);
          scene.game.audio?.fuse?.();
        };
      } else if (this.world === 'real' && !this.props.lightsOn) {
        label = 'Пусто';
        action = (scene) => scene.game.toast('В щитке пусто. Где-то должен быть предохранник.', 2.2);
      }
      list.push(hs('fuse', 456, label, action, 0.6));
    }
    if (near(1350)) {
      if (this.world === 'real' && this.props.lightsOn && !s.getFlag('ended')) {
        list.push(hs('listen', 1350, 'Послушать, что за дверью', (scene) => {
          scene.game.endSequence();
        }, 0.3));
      } else {
        list.push(hs('door', 1350, 'В квартиру', (scene) => {
          scene.game.goTo('apartment');
        }, 0.9));
      }
    }
    if (near(1140)) {
      list.push(hs('notice', 1140, 'Доска объявлений', (scene) => {
        scene.game.toast('Уведомления. Одно — с незнакомой датой: «14».', 2.2);
      }, 1.5));
    }
    return list;
  }

  openVera() {
    if (this.game.state.getFlag('veraSpoken')) return;
    this.entities.vera = { x: 960, y: 466, mug: true, alpha: 1 };
    this.game.openDialogue('vera', () => {
      this.entities.vera = null;
      this.game.state.setFlag('veraSpoken', true);
      this.game.state.addItem('radio');
      this.game.toast('Радио у тебя. Тяжёлое.', 2.2);
      this.game.audio?.door?.();
    });
  }
}
