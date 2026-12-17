import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { renderFrame } from '../game/js/render/compose.js';
import { themeFor } from '../game/js/render/palette.js';
import { makeMotes } from '../game/js/render/primitives.js';
import { drawPortrait } from '../game/js/render/characters.js';

globalThis.createCanvas = createCanvas;

const out = path.resolve('tools/out');
fs.mkdirSync(out, { recursive: true });

function canvas(w = 960, h = 540) {
  const c = createCanvas(w, h);
  return { c, ctx: c.getContext('2d') };
}

function save(name, c) {
  const p = path.join(out, name);
  fs.writeFileSync(p, c.toBuffer('image/png'));
  console.log('wrote', p);
}

const dust = makeMotes(70, 5, { x: 0, y: 0, w: 960, h: 540 }, true);
const dustReal = makeMotes(45, 6, { x: 0, y: 0, w: 960, h: 540 }, false);

// Morning apartment
{
  const { c, ctx } = canvas();
  const view = {
    room: 'apartment',
    world: 'real',
    time: 'morning',
    cameraX: 120,
    t: 1.2,
    theme: themeFor('real', 'morning'),
    props: { clock: '7:02', radioOn: false, doorOpen: false, hour: 7, minute: 2, lightsOn: false },
    playerX: 300,
    playerFacing: 1,
    playerWalking: false,
    playerWalkPhase: 0,
    dust: dustReal,
    dustAlpha: 0.7,
  };
  renderFrame(ctx, view);
  save('apartment-morning.png', c);
}

// Night apartment at desk
{
  const { c, ctx } = canvas();
  const view = {
    room: 'apartment',
    world: 'real',
    time: 'night',
    cameraX: 1060,
    t: 3.4,
    theme: themeFor('real', 'night'),
    props: { clock: '3:14', radioOn: false, doorOpen: false, hour: 3, minute: 14, lightsOn: false },
    playerX: 1130,
    playerFacing: -1,
    playerWalking: false,
    playerWalkPhase: 0,
    dust: dustReal,
    dustAlpha: 0.4,
  };
  renderFrame(ctx, view);
  save('apartment-night.png', c);
}

// Still apartment with Echo
{
  const { c, ctx } = canvas();
  const view = {
    room: 'apartment',
    world: 'still',
    time: 'night',
    cameraX: 1060,
    t: 6.2,
    theme: themeFor('still', 'night'),
    props: { clock: '3:14', radioOn: true, doorOpen: false, hour: 3, minute: 14, lightsOn: false },
    playerX: 1010,
    playerFacing: 1,
    playerWalking: false,
    playerWalkPhase: 0,
    playerLamp: true,
    echo: { x: 1130, y: 452, alpha: 0.8, flicker: 0.7 },
    dust,
    dustAlpha: 1,
  };
  renderFrame(ctx, view);
  save('apartment-still.png', c);
}

// Still hallway with mute
{
  const { c, ctx } = canvas();
  const view = {
    room: 'hallway',
    world: 'still',
    time: 'night',
    cameraX: 560,
    t: 4.0,
    theme: themeFor('still', 'night'),
    props: { clock: '3:14', radioOn: false, doorOpen: false, hour: 3, minute: 14, lightsOn: false },
    playerX: 640,
    playerFacing: -1,
    playerWalking: false,
    playerWalkPhase: 0,
    playerLamp: true,
    mute: { x: 860, y: 470, facing: -1, alert: false, phase: 0 },
    dust,
    dustAlpha: 1,
  };
  renderFrame(ctx, view);
  save('hallway-still.png', c);
}

// Night hallway dark
{
  const { c, ctx } = canvas();
  const view = {
    room: 'hallway',
    world: 'real',
    time: 'night',
    cameraX: 620,
    t: 3.0,
    theme: themeFor('real', 'night'),
    props: { clock: '3:14', radioOn: false, doorOpen: false, hour: 3, minute: 14, lightsOn: false },
    playerX: 700,
    playerFacing: -1,
    playerWalking: false,
    playerWalkPhase: 0,
    dust: dustReal,
    dustAlpha: 0.5,
  };
  renderFrame(ctx, view);
  save('hallway-dark.png', c);
}

// Portrait
{
  const { c, ctx } = canvas(220, 220);
  drawPortrait(ctx, 'max', 220);
  save('portrait-max.png', c);
  const { c: c2, ctx: ctx2 } = canvas(220, 220);
  drawPortrait(ctx2, 'master', 220);
  save('portrait-master.png', c2);
  const { c: c3, ctx: ctx3 } = canvas(220, 220);
  drawPortrait(ctx3, 'vera', 220);
  save('portrait-vera.png', c3);
}

// Debug: centered night apartment, no grain
{
  const { c, ctx } = canvas();
  const view = {
    room: 'apartment',
    world: 'real',
    time: 'night',
    cameraX: 640,
    t: 3.4,
    theme: themeFor('real', 'night'),
    props: { clock: '3:14', radioOn: false, doorOpen: false, hour: 3, minute: 14, lightsOn: false },
    playerX: 1120,
    playerFacing: -1,
    playerWalking: false,
    playerWalkPhase: 0,
    dust: dustReal,
    dustAlpha: 0.4,
    grain: false,
    fog: false,
  };
  renderFrame(ctx, view);
  save('apartment-night-centered.png', c);
}

// Character study: Max alone
{
  const { c, ctx } = canvas();
  const view = {
    room: () => {},
    world: 'real',
    time: 'night',
    cameraX: 0,
    t: 1.0,
    theme: themeFor('real', 'night'),
    props: {},
    playerX: 480,
    playerFacing: 1,
    playerWalking: true,
    playerWalkPhase: Math.PI / 2,
    dust: [],
    grain: false,
    fog: false,
    vignette: false,
  };
  renderFrame(ctx, view);
  save('max-study.png', c);
}

// Character silhouette study on white
{
  const { c, ctx } = canvas();
  const view = {
    room: (x) => { x.fillStyle = '#e9e4d8'; x.fillRect(0, 0, 1600, 540); },
    world: 'real',
    time: 'morning',
    cameraX: 0,
    t: 1.0,
    theme: themeFor('real', 'morning'),
    props: {},
    playerX: 480,
    playerFacing: 1,
    playerWalking: true,
    playerWalkPhase: Math.PI / 2,
    dust: [],
    grain: false,
    fog: false,
    vignette: false,
  };
  renderFrame(ctx, view);
  save('max-silhouette.png', c);
}

// Thin spot study
{
  const { c, ctx } = canvas();
  const view = {
    room: 'apartment',
    world: 'still',
    time: 'night',
    cameraX: 980,
    t: 2.0,
    theme: themeFor('still', 'night'),
    props: { clock: '3:14', radioOn: true, doorOpen: false, hour: 3, minute: 14, lightsOn: false },
    playerX: 1360,
    playerFacing: -1,
    playerWalking: false,
    playerWalkPhase: 0,
    playerLamp: true,
    dust,
    dustAlpha: 1,
    thinSpots: [{ x: 1438, y: 252, active: true, phase: 0.4 }],
    grain: false,
  };
  renderFrame(ctx, view);
  save('still-thin-spot.png', c);
}
