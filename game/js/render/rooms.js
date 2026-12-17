// Room geometry and set dressing. Both worlds share the same layout so
// that a place stays recognisable when the player crosses over.
import {
  TAU,
  clamp,
  lerp,
  rgba,
  shade,
  mix,
  rand,
  smoothstep,
} from '../core/utils.js';
import { themeFor } from './palette.js';
import { drawRain, getRain, drawHangingDrops, drawFogLayer, glow, drawClock } from './primitives.js';
import { drawMax, drawVera, drawEcho, drawMute } from './characters.js';

export const ROOM_W = 1600;
export const FLOOR_Y = 424;
export const WALL_TOP = 66;

function roundRectLocal(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// Shared architectural pieces
// ---------------------------------------------------------------------------

function wallGradient(ctx, theme, top = WALL_TOP, bottom = FLOOR_Y) {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, theme.wallHi);
  g.addColorStop(0.45, theme.wall);
  g.addColorStop(1, theme.wallShade);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, ROOM_W, bottom - top);
}

function ceiling(ctx, theme) {
  const g = ctx.createLinearGradient(0, 0, 0, WALL_TOP + 30);
  g.addColorStop(0, theme.ceiling);
  g.addColorStop(1, theme.wallShade);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ROOM_W, WALL_TOP + 30);
  ctx.fillStyle = rgba(theme.ink, 0.18);
  ctx.fillRect(0, WALL_TOP - 6, ROOM_W, 6);
}

function floor(ctx, theme) {
  const g = ctx.createLinearGradient(0, FLOOR_Y, 0, 540);
  g.addColorStop(0, theme.floorHi);
  g.addColorStop(0.35, theme.floor);
  g.addColorStop(1, theme.floorDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, FLOOR_Y, ROOM_W, 540 - FLOOR_Y);
  // planks
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = theme.floorDark;
  ctx.lineWidth = 1;
  for (let x = 20; x < ROOM_W; x += 92) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 2);
    ctx.lineTo(x - 18, 540);
    ctx.stroke();
  }
  for (let y = FLOOR_Y + 22; y < 540; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ROOM_W, y);
    ctx.stroke();
  }
  ctx.restore();
  // light pool from the window
  if (theme.sky) {
    const g = ctx.createLinearGradient(0, FLOOR_Y, 0, 540);
    g.addColorStop(0, rgba(theme.windowGlass, 0.06));
    g.addColorStop(1, rgba(theme.windowGlass, 0.16));
    ctx.fillStyle = g;
    ctx.fillRect(380, FLOOR_Y, 620, 116);
  }
}

function baseboard(ctx, theme) {
  ctx.fillStyle = theme.baseboard;
  ctx.fillRect(0, FLOOR_Y - 12, ROOM_W, 12);
  ctx.fillStyle = rgba(theme.ink, 0.2);
  ctx.fillRect(0, FLOOR_Y - 12, ROOM_W, 2);
}

function drawWindow(ctx, view, x, y, w, h) {
  const theme = view.theme;
  const world = view.world;
  const t = view.t;
  ctx.save();
  // outer frame
  ctx.fillStyle = theme.windowFrame;
  ctx.fillRect(x - 14, y - 14, w + 28, h + 30);
  ctx.fillStyle = theme.windowGlass;
  ctx.fillRect(x, y, w, h);

  // outside
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  if (world === 'still') {
    sky.addColorStop(0, theme.skyHi);
    sky.addColorStop(0.55, theme.sky);
    sky.addColorStop(1, theme.skyDark);
  } else if (view.time === 'night') {
    sky.addColorStop(0, '#0e1722');
    sky.addColorStop(0.6, '#1a2531');
    sky.addColorStop(1, '#2a333c');
  } else {
    sky.addColorStop(0, '#b9c4cc');
    sky.addColorStop(0.65, '#c7cbd0');
    sky.addColorStop(1, '#a9b3ba');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // distant buildings
  const baseY = y + h * 0.78;
  const buildingColor = world === 'still' ? theme.wallShade : (view.time === 'night' ? '#222c36' : '#8e9aa2');
  ctx.fillStyle = rgba(buildingColor, 0.9);
  const buildings = [
    [0, 0.35, 0.16],
    [0.17, 0.52, 0.12],
    [0.31, 0.3, 0.18],
    [0.5, 0.44, 0.14],
    [0.66, 0.58, 0.16],
    [0.84, 0.36, 0.12],
  ];
  for (const [bx, bh, bw] of buildings) {
    const bx0 = x + w * bx;
    const bw0 = w * bw;
    const bh0 = h * bh;
    ctx.fillRect(bx0, baseY - bh0, bw0, bh0 + h * 0.22);
    // windows
    if (world !== 'still') {
      ctx.fillStyle = view.time === 'night' ? 'rgba(220,190,130,0.22)' : 'rgba(235,240,240,0.35)';
      for (let wy = baseY - bh0 + 12; wy < baseY - 10; wy += 18) {
        for (let wx = bx0 + 8; wx < bx0 + bw0 - 8; wx += 16) {
          ctx.fillRect(wx, wy, 7, 9);
        }
      }
      ctx.fillStyle = rgba(buildingColor, 0.9);
    }
  }

  // street / wet asphalt
  const streetY = baseY;
  const sg = ctx.createLinearGradient(0, streetY, 0, y + h);
  sg.addColorStop(0, world === 'still' ? '#2b1d18' : '#3b464d');
  sg.addColorStop(1, world === 'still' ? '#1d1310' : '#252d33');
  ctx.fillStyle = sg;
  ctx.fillRect(x, streetY, w, y + h - streetY);

  // road reflections
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = world === 'still' ? '#c07a4c' : '#d8b070';
  ctx.fillRect(x + w * 0.55, streetY + 8, w * 0.16, 10);
  ctx.restore();

  // trees
  drawTree(ctx, x + w * 0.12, streetY + 2, h * 0.42, world, view.time);
  drawTree(ctx, x + w * 0.9, streetY + 2, h * 0.34, world, view.time);

  // street lamp
  const lampX = x + w * 0.72;
  const lampY = streetY - 26;
  ctx.strokeStyle = world === 'still' ? '#2a1c17' : '#2f353a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lampX, streetY + 16);
  ctx.lineTo(lampX, lampY);
  ctx.quadraticCurveTo(lampX, lampY - 10, lampX + 12, lampY - 10);
  ctx.stroke();
  const glow = world === 'still' ? '#d79a58' : '#ffd28a';
  if (view.time === 'night' || world === 'still') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rgba(glow, 0.35);
    ctx.beginPath();
    ctx.arc(lampX + 12, lampY - 9, 18, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = rgba(glow, 0.9);
    ctx.beginPath();
    ctx.arc(lampX + 12, lampY - 9, 4, 0, TAU);
    ctx.fill();
  }

  // rain
  const rainArea = { x, y, w, h };
  if (world === 'still') {
    drawHangingDrops(ctx, getRain(55, 21, rainArea), t, rainArea, 0.9);
    drawRain(ctx, getRain(26, 22, rainArea), t, rainArea, 0.16, true);
  } else {
    drawRain(ctx, getRain(70, 23, rainArea), t, rainArea, view.time === 'night' ? 0.7 : 0.55);
  }
  // fog
  drawFogLayer(ctx, rainArea, t, world === 'still' ? '#c29a72' : '#c8d2d8', world === 'still' ? 0.18 : 0.1);

  // glass reflection
  ctx.globalAlpha = 0.12;
  const refl = ctx.createLinearGradient(x, y, x + w, y + h);
  refl.addColorStop(0, 'rgba(255,255,255,0.5)');
  refl.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  refl.addColorStop(1, 'rgba(255,255,255,0.35)');
  ctx.fillStyle = refl;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  ctx.restore();

  // mullions
  ctx.strokeStyle = theme.windowFrame;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h * 0.55);
  ctx.lineTo(x + w, y + h * 0.55);
  ctx.stroke();
  ctx.strokeStyle = rgba(theme.ink, 0.25);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 1, y);
  ctx.lineTo(x + w / 2 - 1, y + h);
  ctx.stroke();

  // sill
  ctx.fillStyle = theme.windowFrame;
  ctx.fillRect(x - 20, y + h + 12, w + 40, 14);
  ctx.fillStyle = rgba(theme.ink, 0.16);
  ctx.fillRect(x - 20, y + h + 26, w + 40, 3);
  ctx.restore();

  // curtains
  drawCurtain(ctx, x - 18, y - 10, h + 24, theme.fabric, theme.fabricDark, 1);
  drawCurtain(ctx, x + w + 18, y - 10, h + 24, theme.fabric, theme.fabricDark, -1);
}

function drawCurtain(ctx, x, y, h, color, dark, dir) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(18, h * 0.35, 10, h * 0.72);
  ctx.quadraticCurveTo(14, h * 0.95, 6, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = rgba(dark, 0.5);
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 4, 0);
    ctx.quadraticCurveTo(i * 16, h * 0.4, i * 3.5, h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTree(ctx, x, baseY, h, world, night) {
  ctx.save();
  ctx.strokeStyle = world === 'still' ? '#241612' : '#2b302c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - h * 0.4);
  ctx.moveTo(x, baseY - h * 0.28);
  ctx.lineTo(x - h * 0.14, baseY - h * 0.46);
  ctx.moveTo(x, baseY - h * 0.36);
  ctx.lineTo(x + h * 0.16, baseY - h * 0.55);
  ctx.stroke();
  const leaf = world === 'still' ? '#4d2418' : night ? '#2f2a24' : '#6f7a55';
  const leafHi = world === 'still' ? '#7d3f28' : '#8d7a4a';
  ctx.fillStyle = leaf;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    const r = h * (0.12 + (i % 3) * 0.025);
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * h * 0.18, baseY - h * 0.46 + Math.sin(a) * h * 0.08, r, r * 0.7, a, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = rgba(leafHi, 0.25);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * h * 0.16, baseY - h * 0.48 + Math.sin(a) * h * 0.07, h * 0.08, h * 0.05, a, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawDoor(ctx, view, x, y, w, h, open = false, side = 'room') {
  const theme = view.theme;
  const doorColor = view.world === 'still' ? theme.wallShade : mix(theme.wood, theme.wallShade, 0.25);
  const frameColor = view.world === 'still' ? theme.woodDark : shade(theme.wood, -0.15);
  // frame
  ctx.fillStyle = frameColor;
  ctx.fillRect(x - 14, y - 14, w + 28, h + 14);
  if (open) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#0b0d10');
    g.addColorStop(1, '#161a1e');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // warm light leak from the hallway
    ctx.fillStyle = rgba(view.world === 'still' ? '#a8683f' : '#d8a55f', 0.12);
    ctx.fillRect(x, y + h * 0.2, w, h * 0.8);
  } else {
    ctx.fillStyle = doorColor;
    ctx.fillRect(x, y, w, h);
    // panels
    ctx.strokeStyle = rgba(theme.ink, 0.28);
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const py = y + 24 + i * 92;
      ctx.strokeRect(x + 16, py, w - 32, 66);
    }
    // handle
    ctx.beginPath();
    ctx.arc(x + w - 26, y + h * 0.56, 5, 0, TAU);
    ctx.fillStyle = view.world === 'still' ? theme.metalDark : theme.metal;
    ctx.fill();
    // peephole
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 18, 3, 0, TAU);
    ctx.fillStyle = rgba(theme.ink, 0.5);
    ctx.fill();
  }
  // threshold
  ctx.fillStyle = rgba(theme.ink, 0.3);
  ctx.fillRect(x - 18, y + h - 4, w + 36, 8);
}

function drawPicture(ctx, x, y, w, h, theme, seed = 1) {
  const rng = mulberry(seed);
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = theme.paper;
  ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
  const g = ctx.createLinearGradient(x + 5, y + 5, x + w - 5, y + h - 5);
  g.addColorStop(0, rgba(theme.leaf, 0.75));
  g.addColorStop(0.55, rgba(theme.skyWarm, 0.8));
  g.addColorStop(1, rgba(theme.wallShade, 0.9));
  ctx.fillStyle = g;
  ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
  // simple hills
  ctx.beginPath();
  ctx.moveTo(x + 5, y + h - 30);
  ctx.quadraticCurveTo(x + w * 0.35, y + h * 0.35, x + w - 5, y + h - 24);
  ctx.lineTo(x + w - 5, y + h - 5);
  ctx.lineTo(x + 5, y + h - 5);
  ctx.closePath();
  ctx.fillStyle = rgba(theme.tree, 0.55);
  ctx.fill();
  // tiny sun
  ctx.beginPath();
  ctx.arc(x + w * 0.72, y + h * 0.3, 5, 0, TAU);
  ctx.fillStyle = rgba(theme.lampGlow, 0.7);
  ctx.fill();
  // glass
  ctx.strokeStyle = rgba(theme.white, 0.25);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 5, y + h - 5);
  ctx.lineTo(x + w * 0.55, y + 5);
  ctx.stroke();
}

function mulberry(seed) {
  return (() => {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
}

// ---------------------------------------------------------------------------
// Apartment
// ---------------------------------------------------------------------------

function drawApartmentBackdrop(ctx, view) {
  const theme = view.theme;
  ceiling(ctx, theme);
  wallGradient(ctx, theme);
  floor(ctx, theme);
  baseboard(ctx, theme);
  // wallpaper rhythm
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = theme.wallShade;
  for (let x = 60; x < ROOM_W; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, WALL_TOP + 8);
    ctx.lineTo(x, FLOOR_Y - 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawApartmentWindow(ctx, view) {
  drawWindow(ctx, view, 590, 118, 218, 198);
}

function drawApartmentKitchen(ctx, view) {
  const theme = view.theme;
  const world = view.world;
  // counter
  ctx.fillStyle = theme.fabricWarm;
  ctx.fillRect(420, 366, 410, 58);
  ctx.fillStyle = shade(theme.fabricWarm, -0.12);
  ctx.fillRect(420, 424, 410, 6);
  // cabinet doors
  ctx.strokeStyle = rgba(theme.ink, 0.22);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const x = 436 + i * 78;
    ctx.strokeRect(x, 382, 66, 40);
    ctx.beginPath();
    ctx.arc(x + 33, 402, 2.4, 0, TAU);
    ctx.fillStyle = rgba(theme.ink, 0.35);
    ctx.fill();
  }
  // countertop highlight
  ctx.fillStyle = rgba(theme.white, 0.16);
  ctx.fillRect(420, 366, 410, 3);
  // upper cabinets
  ctx.fillStyle = theme.fabricWarm;
  ctx.fillRect(436, 138, 104, 78);
  ctx.strokeStyle = rgba(theme.ink, 0.22);
  ctx.strokeRect(436, 138, 104, 78);
  ctx.fillStyle = rgba(theme.ink, 0.3);
  ctx.fillRect(436, 158, 104, 4);
  // mirror above sink
  const mirrorX = 452;
  const mirrorY = 176;
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(mirrorX - 8, mirrorY - 8, 122, 152);
  const mg = ctx.createLinearGradient(mirrorX, mirrorY, mirrorX + 112, mirrorY + 138);
  mg.addColorStop(0, rgba(theme.windowGlass, 0.95));
  mg.addColorStop(0.5, rgba(theme.skyWarm, 0.6));
  mg.addColorStop(1, rgba(theme.windowGlass, 0.9));
  ctx.fillStyle = mg;
  ctx.fillRect(mirrorX, mirrorY, 112, 138);
  // mirror reflection hint
  ctx.fillStyle = rgba(theme.white, 0.12);
  ctx.beginPath();
  ctx.moveTo(mirrorX, mirrorY + 120);
  ctx.lineTo(mirrorX + 46, mirrorY + 12);
  ctx.lineTo(mirrorX + 66, mirrorY + 12);
  ctx.lineTo(mirrorX + 28, mirrorY + 120);
  ctx.closePath();
  ctx.fill();
  // sink
  ctx.fillStyle = theme.metal;
  ctx.fillRect(466, 360, 62, 12);
  ctx.beginPath();
  ctx.ellipse(497, 360, 31, 8, 0, 0, TAU);
  ctx.fillStyle = theme.metalDark;
  ctx.fill();
  // faucet
  ctx.strokeStyle = theme.metal;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(500, 358);
  ctx.lineTo(500, 336);
  ctx.quadraticCurveTo(500, 326, 514, 326);
  ctx.stroke();
  // toothbrush cup
  ctx.fillStyle = theme.fabric;
  roundRectLocal(ctx, 522, 344, 24, 22, 4);
  ctx.fill();
  ctx.strokeStyle = theme.metal;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(526, 344);
  ctx.lineTo(526, 332);
  ctx.moveTo(530, 344);
  ctx.lineTo(530, 330);
  ctx.stroke();
  // kettle
  ctx.fillStyle = theme.red;
  ctx.beginPath();
  ctx.ellipse(700, 352, 26, 18, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(700, 334);
  ctx.lineTo(700, 322);
  ctx.strokeStyle = theme.red;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(724, 350, 8, 0, TAU);
  ctx.strokeStyle = theme.metalDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // phone
  ctx.fillStyle = '#1a1c20';
  roundRectLocal(ctx, 804, 342, 22, 34, 3);
  ctx.fill();
  ctx.fillStyle = rgba(theme.windowGlass, 0.22);
  ctx.fillRect(807, 345, 16, 18);
  // mugs
  ctx.fillStyle = theme.fabric;
  ctx.fillRect(760, 348, 18, 18);
  ctx.fillStyle = theme.paper;
  ctx.fillRect(784, 350, 16, 16);
  // cutting board / jar
  ctx.fillStyle = theme.wood;
  ctx.fillRect(726, 348, 58, 8);
  ctx.fillStyle = theme.paperDark;
  ctx.fillRect(776, 336, 24, 14);
  // sink cabinet under
  ctx.fillStyle = theme.fabricDark;
  ctx.fillRect(456, 424, 84, 12);
  if (world === 'still') {
    ctx.fillStyle = rgba(theme.ink, 0.18);
    ctx.fillRect(420, 366, 410, 4);
    ctx.fillStyle = rgba(theme.dust, 0.18);
    ctx.fillRect(420, 372, 410, 2);
  }
}

function drawApartmentBed(ctx, view) {
  const theme = view.theme;
  // headboard
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(78, 286, 58, 138);
  ctx.fillStyle = rgba(theme.ink, 0.25);
  ctx.fillRect(92, 300, 34, 110);
  // mattress
  ctx.fillStyle = view.world === 'still' ? theme.fabricDark : '#cfc2ac';
  roundRectLocal(ctx, 70, 382, 250, 38, 12);
  ctx.fill();
  // blanket
  ctx.fillStyle = view.world === 'still' ? theme.fabricDark : theme.fabric;
  ctx.beginPath();
  ctx.moveTo(150, 392);
  ctx.quadraticCurveTo(90, 414, 70, 400);
  ctx.lineTo(70, 420);
  ctx.lineTo(300, 420);
  ctx.quadraticCurveTo(310, 400, 260, 392);
  ctx.closePath();
  ctx.fill();
  // pillow
  ctx.fillStyle = theme.paper;
  roundRectLocal(ctx, 152, 374, 92, 24, 10);
  ctx.fill();
  ctx.fillStyle = rgba(theme.paperDark, 0.3);
  roundRectLocal(ctx, 160, 378, 76, 16, 8);
  ctx.fill();
  // blanket fold
  ctx.strokeStyle = rgba(theme.ink, 0.16);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, 412);
  ctx.quadraticCurveTo(160, 402, 210, 414);
  ctx.stroke();
  // nightstand
  ctx.fillStyle = theme.wood;
  ctx.fillRect(330, 374, 64, 50);
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(330, 424, 64, 4);
  ctx.beginPath();
  ctx.arc(362, 394, 2, 0, TAU);
  ctx.fillStyle = rgba(theme.ink, 0.4);
  ctx.fill();
  // lamp
  ctx.fillStyle = theme.fabricWarm;
  ctx.beginPath();
  ctx.moveTo(344, 344);
  ctx.lineTo(378, 344);
  ctx.lineTo(372, 326);
  ctx.lineTo(350, 326);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = theme.lampGlow;
  ctx.fillRect(358, 344, 28, 3);
  ctx.strokeStyle = theme.metal;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(361, 344);
  ctx.lineTo(361, 374);
  ctx.stroke();
  // digital clock
  ctx.fillStyle = '#1b2126';
  roundRectLocal(ctx, 338, 356, 34, 20, 3);
  ctx.fill();
  ctx.fillStyle = theme.lampGlow;
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(view.props.clock || '7:02', 355, 369);
  ctx.textAlign = 'left';
  // photo leaning on nightstand
  ctx.save();
  ctx.translate(392, 374);
  ctx.rotate(-0.08);
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, 26, 32);
  ctx.fillStyle = rgba(theme.leaf, 0.5);
  ctx.fillRect(4, 6, 18, 14);
  ctx.restore();
  // dust / blanket detail
  if (view.world === 'still') {
    ctx.fillStyle = rgba(theme.dust, 0.22);
    ctx.fillRect(70, 382, 250, 38);
  }
}

function drawApartmentDesk(ctx, view) {
  const theme = view.theme;
  const world = view.world;
  // desk
  ctx.fillStyle = theme.wood;
  ctx.fillRect(980, 344, 290, 14);
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(996, 358, 14, 66);
  ctx.fillRect(1242, 358, 14, 66);
  // pegboard
  ctx.fillStyle = rgba(theme.fabricWarm, 0.55);
  ctx.fillRect(1004, 128, 246, 142);
  ctx.strokeStyle = rgba(theme.ink, 0.18);
  ctx.lineWidth = 1;
  for (let y = 140; y < 266; y += 18) {
    ctx.beginPath();
    ctx.moveTo(1004, y);
    ctx.lineTo(1250, y);
    ctx.stroke();
  }
  for (let x = 1018; x < 1250; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x, 270);
    ctx.stroke();
  }
  // tools
  ctx.strokeStyle = theme.metal;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1040, 214);
  ctx.lineTo(1076, 186);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1150, 222);
  ctx.lineTo(1188, 196);
  ctx.stroke();
  ctx.fillStyle = theme.metalDark;
  ctx.beginPath();
  ctx.arc(1040, 214, 3, 0, TAU);
  ctx.fill();
  // small shelf above desk
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(1004, 116, 84, 5);
  ctx.fillStyle = theme.paperDark;
  ctx.fillRect(1012, 98, 10, 18);
  ctx.fillRect(1024, 100, 8, 16);
  // wall clock
  drawClock(ctx, 1296, 168, 26, view.props.hour, view.props.minute, {
    theme,
    face: view.world === 'still' ? theme.paperDark : theme.paper,
    rim: theme.metalDark,
  });
  // radio
  if (view.hasRadio || view.world === 'still') drawRadio(ctx, 1120, 344, view, 1);
  // papers / notebook
  ctx.fillStyle = theme.paper;
  ctx.save();
  ctx.translate(1048, 338);
  ctx.rotate(-0.04);
  ctx.fillRect(0, 0, 74, 54);
  ctx.strokeStyle = rgba(theme.ink, 0.18);
  for (let i = 0; i < 5; i++) ctx.fillRect(8, 12 + i * 9, 52 - (i % 2) * 12, 2);
  ctx.restore();
  // mug
  ctx.fillStyle = theme.red;
  ctx.fillRect(1238, 334, 18, 18);
  ctx.fillStyle = theme.metalDark;
  ctx.beginPath();
  ctx.arc(1256, 343, 4, 0, TAU);
  ctx.strokeStyle = theme.metalDark;
  ctx.stroke();
  // task lamp
  ctx.fillStyle = theme.metalDark;
  ctx.beginPath();
  ctx.moveTo(1090, 344);
  ctx.lineTo(1110, 344);
  ctx.lineTo(1106, 322);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = theme.lampGlow;
  ctx.beginPath();
  ctx.ellipse(1100, 320, 16, 5, 0, 0, TAU);
  ctx.fill();
  // chair
  drawChair(ctx, view, 1120, 424);
  // floor lamp? no
  if (world === 'still') {
    // exposed wires / broken glass
    ctx.strokeStyle = rgba(theme.ink, 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1150, 344);
    ctx.quadraticCurveTo(1160, 330, 1140, 320);
    ctx.stroke();
    ctx.fillStyle = rgba(theme.dust, 0.12);
    ctx.fillRect(980, 344, 290, 14);
  }
}

function drawChair(ctx, view, x, y) {
  const theme = view.theme;
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(x + 8, 344, 6, 80);
  ctx.fillRect(x + 74, 344, 6, 80);
  ctx.fillRect(x + 2, 336, 86, 10);
  ctx.fillRect(x + 4, 350, 82, 6);
  ctx.fillStyle = rgba(theme.ink, 0.25);
  ctx.fillRect(x + 2, 420, 86, 4);
}

function drawApartmentDoor(ctx, view) {
  const theme = view.theme;
  const open = view.props.doorOpen;
  drawDoor(ctx, view, 1392, 146, 92, 278, open, 'room');
  // coat rack
  ctx.strokeStyle = theme.metalDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1300, 424);
  ctx.lineTo(1300, 210);
  ctx.moveTo(1290, 210);
  ctx.quadraticCurveTo(1300, 190, 1312, 206);
  ctx.stroke();
  // jacket
  ctx.fillStyle = theme.jacket;
  ctx.beginPath();
  ctx.moveTo(1312, 214);
  ctx.quadraticCurveTo(1350, 220, 1348, 258);
  ctx.quadraticCurveTo(1346, 300, 1330, 318);
  ctx.lineTo(1320, 318);
  ctx.quadraticCurveTo(1324, 290, 1322, 250);
  ctx.quadraticCurveTo(1320, 224, 1312, 214);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(theme.ink, 0.2);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(1330, 218);
  ctx.lineTo(1328, 316);
  ctx.stroke();
  // pocket bulge (the player lives here)
  ctx.fillStyle = rgba(theme.ink, 0.12);
  ctx.beginPath();
  ctx.ellipse(1332, 274, 9, 11, 0.1, 0, TAU);
  ctx.fill();
}

function drawApartmentDetails(ctx, view) {
  const theme = view.theme;
  // rug
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = theme.rug;
  ctx.beginPath();
  ctx.moveTo(470, 438);
  ctx.quadraticCurveTo(760, 452, 1120, 438);
  ctx.lineTo(1110, 486);
  ctx.quadraticCurveTo(760, 500, 480, 486);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(theme.rugDark, 0.7);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(490 + i * 24, 448 + i * 10);
    ctx.quadraticCurveTo(760, 458 + i * 10, 1100 - i * 24, 448 + i * 10);
    ctx.stroke();
  }
  ctx.restore();
  // plant
  drawPlant(ctx, view, 386, 424, 1);
  // laundry basket
  drawBasket(ctx, view, 238, 438);
  // cardboard box
  drawBox(ctx, view, 1188, 452);
  // wall art
  drawPicture(ctx, 252, 178, 112, 84, theme, 7);
  drawPicture(ctx, 300, 202, 62, 52, theme, 11);
  // shelf above bed
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(150, 150, 140, 5);
  ctx.fillStyle = theme.paperDark;
  ctx.fillRect(158, 132, 9, 18);
  ctx.fillRect(168, 134, 7, 16);
  ctx.fillRect(177, 130, 11, 20);
  // small plant on shelf
  ctx.fillStyle = theme.plant;
  ctx.beginPath();
  ctx.ellipse(222, 142, 12, 7, 0.3, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = theme.plantDark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(222, 144);
  ctx.lineTo(222, 150);
  ctx.stroke();
  // fridge
  drawFridge(ctx, view, 846);
  // umbrella / cane near door
  ctx.strokeStyle = theme.woodDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1360, 424);
  ctx.lineTo(1360, 350);
  ctx.stroke();
  ctx.fillStyle = theme.red;
  ctx.beginPath();
  ctx.arc(1360, 346, 6, 0, TAU);
  ctx.fill();
  // window sill plant
  ctx.fillStyle = theme.plant;
  ctx.beginPath();
  ctx.ellipse(760, 318, 16, 8, -0.2, 0, TAU);
  ctx.fill();
  // peeling / stains in still
  if (view.world === 'still') {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = theme.wallShade;
    ctx.beginPath();
    ctx.moveTo(700, 90);
    ctx.quadraticCurveTo(760, 120, 730, 180);
    ctx.quadraticCurveTo(700, 220, 760, 260);
    ctx.quadraticCurveTo(800, 230, 790, 170);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawFridge(ctx, view, x) {
  const theme = view.theme;
  ctx.fillStyle = view.world === 'still' ? theme.fabricDark : '#c9c1b2';
  roundRectLocal(ctx, x, 150, 96, 274, 10);
  ctx.fill();
  ctx.fillStyle = rgba(theme.ink, 0.16);
  ctx.fillRect(x + 8, 246, 80, 2);
  // handles
  ctx.fillStyle = theme.metal;
  ctx.fillRect(x + 86, 174, 5, 40);
  ctx.fillRect(x + 86, 262, 5, 40);
  // magnets / notes
  ctx.fillStyle = theme.red;
  ctx.fillRect(x + 14, 176, 16, 16);
  ctx.fillStyle = theme.paper;
  ctx.fillRect(x + 34, 270, 22, 26);
  ctx.strokeStyle = rgba(theme.ink, 0.2);
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 38, 278 + i * 7, 14, 2);
}

function drawPlant(ctx, view, x, y, scale) {
  const theme = view.theme;
  const dead = view.world === 'still';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = dead ? theme.woodDark : '#a46a4a';
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(18, 0);
  ctx.lineTo(14, -28);
  ctx.lineTo(-14, -28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = dead ? theme.plantDark : theme.plant;
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.35;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(Math.cos(a) * 16, -42, Math.cos(a) * 26, -52 + (i % 2) * 6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBasket(ctx, view, x, y) {
  const theme = view.theme;
  ctx.fillStyle = view.world === 'still' ? theme.fabricDark : '#8a6a55';
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 26);
  ctx.lineTo(x + 24, y - 26);
  ctx.lineTo(x + 18, y);
  ctx.lineTo(x - 18, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(theme.ink, 0.25);
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 14, y - 26);
    ctx.lineTo(x + i * 11, y);
    ctx.stroke();
  }
  ctx.fillStyle = view.world === 'still' ? theme.fabricDark : '#c9bda6';
  ctx.fillRect(x - 16, y - 34, 32, 10);
}

function drawBox(ctx, view, x, y) {
  const theme = view.theme;
  ctx.fillStyle = view.world === 'still' ? theme.paperDark : '#b79a78';
  ctx.fillRect(x, y - 34, 86, 34);
  ctx.strokeStyle = rgba(theme.ink, 0.25);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y - 34, 86, 34);
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 34);
  ctx.lineTo(x + 43, y);
  ctx.stroke();
}

export function drawApartment(ctx, view) {
  drawApartmentBackdrop(ctx, view);
  drawApartmentWindow(ctx, view);
  drawApartmentKitchen(ctx, view);
  drawApartmentBed(ctx, view);
  drawApartmentDesk(ctx, view);
  drawApartmentDoor(ctx, view);
  drawApartmentDetails(ctx, view);
  // character layer is drawn by the scene (so characters can be positioned
  // independently of props)
}

function drawRadio(ctx, x, y, view, scale = 1) {
  const theme = view.theme;
  const still = view.world === 'still';
  const on = view.props.radioOn;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const w = 112;
  const h = 62;
  ctx.fillStyle = still ? theme.woodDark : '#6d4a31';
  roundRectLocal(ctx, -w / 2, -h, w, h, 7);
  ctx.fill();
  ctx.fillStyle = still ? theme.metalDark : '#8a6142';
  roundRectLocal(ctx, -w / 2 + 6, -h + 6, w - 12, h - 12, 5);
  ctx.fill();
  // speaker grille
  ctx.fillStyle = still ? theme.metalDark : '#3f2c1f';
  ctx.beginPath();
  ctx.arc(-26, -h + 20, 17, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.arc(-26 + Math.cos(a) * 11, -h + 20 + Math.sin(a) * 11, 1.2, 0, TAU);
    ctx.fillStyle = rgba(theme.lampGlow, 0.18);
    ctx.fill();
  }
  // dial window
  const dx = 12;
  const dy = -h + 18;
  const dw = 34;
  const dh = 26;
  ctx.fillStyle = still ? '#2a1d18' : '#1c2a2c';
  roundRectLocal(ctx, dx, dy, dw, dh, 3);
  ctx.fill();
  if (on) {
    const g = ctx.createRadialGradient(dx + dw / 2, dy + dh / 2, 2, dx + dw / 2, dy + dh / 2, 26);
    g.addColorStop(0, rgba(theme.lampGlow, 0.9));
    g.addColorStop(1, rgba(theme.lampGlow, 0));
    ctx.fillStyle = g;
    ctx.fillRect(dx - 6, dy - 6, dw + 12, dh + 12);
    ctx.fillStyle = rgba(theme.lampCore, 0.9);
    ctx.fillRect(dx + 8, dy + 8, 3, 14);
  }
  // knobs
  ctx.fillStyle = still ? theme.metalDark : '#c9bda6';
  ctx.beginPath();
  ctx.arc(-12, -16, 6, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-12, -6, 6, 0, TAU);
  ctx.fill();
  // antenna
  if (!still) {
    ctx.strokeStyle = theme.metal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(34, -h + 4);
    ctx.lineTo(58, -h - 22);
    ctx.stroke();
  }
  // label
  ctx.fillStyle = still ? 'rgba(200,180,150,0.4)' : 'rgba(240,225,195,0.75)';
  ctx.font = '600 7px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('3:14', 0, -h + 46);
  ctx.textAlign = 'left';
  // glow / vibration
  if (on) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, -h / 2, 70, theme.lampGlow, 0.22);
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Hallway
// ---------------------------------------------------------------------------

function drawHallwayBackdrop(ctx, view) {
  const theme = view.theme;
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  g.addColorStop(0, theme.ceiling);
  g.addColorStop(0.3, theme.wallHi);
  g.addColorStop(1, theme.wallShade);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ROOM_W, FLOOR_Y);
  // ceiling band
  ctx.fillStyle = rgba(theme.ink, 0.12);
  ctx.fillRect(0, 0, ROOM_W, 18);
  // wall seams
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = theme.wallShade;
  for (let x = 40; x < ROOM_W; x += 240) {
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, FLOOR_Y - 12);
    ctx.stroke();
  }
  ctx.restore();
  // floor
  const fg = ctx.createLinearGradient(0, FLOOR_Y, 0, 540);
  fg.addColorStop(0, theme.floorHi);
  fg.addColorStop(0.5, theme.floor);
  fg.addColorStop(1, theme.floorDark);
  ctx.fillStyle = fg;
  ctx.fillRect(0, FLOOR_Y, ROOM_W, 116);
  // tiles
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = theme.floorDark;
  for (let x = 0; x < ROOM_W; x += 72) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x - 14, 540);
    ctx.stroke();
  }
  for (let y = FLOOR_Y + 18; y < 540; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(ROOM_W, y);
    ctx.stroke();
  }
  ctx.restore();
  // runner
  ctx.fillStyle = theme.rug;
  ctx.beginPath();
  ctx.moveTo(300, 440);
  ctx.quadraticCurveTo(800, 456, 1320, 440);
  ctx.lineTo(1310, 500);
  ctx.quadraticCurveTo(800, 516, 310, 500);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(theme.rugDark, 0.55);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(330 + i * 28, 450 + i * 11);
    ctx.quadraticCurveTo(800, 462 + i * 11, 1300 - i * 28, 450 + i * 11);
    ctx.stroke();
  }
  // baseboard
  ctx.fillStyle = theme.baseboard;
  ctx.fillRect(0, FLOOR_Y - 12, ROOM_W, 12);
}

function drawStairwell(ctx, view) {
  const theme = view.theme;
  const x = 40;
  const w = 380;
  const floorY = FLOOR_Y;
  // opening
  ctx.fillStyle = '#15181b';
  ctx.fillRect(x, 120, w, 304);
  // steps
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const sx = x + 30 + i * 36;
    const sy = floorY - i * 22;
    ctx.fillStyle = i % 2 === 0 ? theme.wood : theme.woodDark;
    ctx.fillRect(sx, sy - 12, 36, 12);
    ctx.fillStyle = rgba(theme.ink, 0.18);
    ctx.fillRect(sx, sy - 12, 36, 2);
  }
  // railing
  ctx.strokeStyle = theme.metalDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 20, floorY - 40);
  ctx.lineTo(x + w - 30, floorY - 180);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const px = x + 20 + (w - 50) * t;
    const py = floorY - 40 - 140 * t;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + 52);
    ctx.stroke();
  }
  // frosted window
  const wx = x + 70;
  const wy = 150;
  ctx.fillStyle = theme.windowFrame;
  ctx.fillRect(wx - 10, wy - 10, 150, 120);
  ctx.fillStyle = view.world === 'still' ? theme.sky : (view.time === 'night' ? '#1a2531' : '#aebdc6');
  ctx.fillRect(wx, wy, 130, 100);
  if (view.world === 'still') {
    ctx.fillStyle = rgba(theme.skyHi, 0.4);
    ctx.fillRect(wx, wy, 130, 100);
    drawHangingDrops(ctx, getRain(28, 41, { x: wx, y: wy, w: 130, h: 100 }), view.t, { x: wx, y: wy, w: 130, h: 100 }, 0.8);
  } else if (view.time === 'night') {
    drawRain(ctx, getRain(30, 42, { x: wx, y: wy, w: 130, h: 100 }), view.t, { x: wx, y: wy, w: 130, h: 100 }, 0.5);
  }
  ctx.strokeStyle = theme.windowFrame;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wx + 65, wy);
  ctx.lineTo(wx + 65, wy + 100);
  ctx.stroke();
  // landing light
  if (view.time === 'night' || view.world === 'still') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, wx + 65, wy + 60, 60, view.world === 'still' ? '#c88a52' : '#ffcf8a', 0.16);
    ctx.restore();
  }
}

function drawMailboxes(ctx, view) {
  const theme = view.theme;
  const x = 470;
  const y = 250;
  ctx.fillStyle = theme.fabricDark;
  ctx.fillRect(x, y, 390, 150);
  ctx.strokeStyle = rgba(theme.ink, 0.25);
  ctx.lineWidth = 2;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const mx = x + 12 + c * 63;
      const my = y + 16 + r * 42;
      ctx.strokeRect(mx, my, 54, 34);
      ctx.fillStyle = rgba(theme.metal, 0.5);
      ctx.fillRect(mx + 42, my + 12, 4, 10);
      if (r === 1 && c === 2) {
        ctx.fillStyle = rgba(theme.red, 0.65);
        ctx.fillRect(mx + 4, my + 20, 24, 6);
      }
    }
  }
  // labels
  ctx.fillStyle = rgba(theme.paper, 0.8);
  ctx.font = '600 8px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('ПАВЛОВНА', x + 24, y + 34);
  ctx.fillText('МАКС', x + 112, y + 116);
  ctx.fillText('3:14', x + 250, y + 72);
}

function drawHallwayDoors(ctx, view) {
  const theme = view.theme;
  // Vera's door
  drawDoor(ctx, view, 900, 150, 118, 274, false, 'hall');
  // Max's door (open state controlled by props)
  drawDoor(ctx, view, 1290, 150, 118, 274, view.props.doorOpen, 'hall');
  // notice board
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(1066, 214, 150, 148);
  ctx.fillStyle = theme.paperDark;
  ctx.fillRect(1074, 222, 134, 132);
  const notes = [
    [1082, 232, 54, 34, theme.red],
    [1144, 230, 52, 30, theme.gold],
    [1086, 276, 56, 32, theme.paper],
    [1148, 268, 48, 34, theme.fabric],
    [1082, 318, 66, 30, theme.paperDark],
  ];
  for (const [nx, ny, nw, nh, col] of notes) {
    ctx.fillStyle = col;
    ctx.save();
    ctx.translate(nx + nw / 2, ny + nh / 2);
    ctx.rotate((nx % 2 ? 0.04 : -0.05));
    ctx.fillRect(-nw / 2, -nh / 2, nw, nh);
    ctx.restore();
  }
  // intercom panel near Max's door
  ctx.fillStyle = theme.metalDark;
  roundRectLocal(ctx, 1246, 300, 42, 76, 4);
  ctx.fill();
  ctx.fillStyle = rgba(theme.lampGlow, 0.15);
  ctx.fillRect(1250, 308, 30, 22);
  ctx.fillStyle = theme.metal;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(1254 + i * 6, 344, 1.5, 0, TAU);
    ctx.fill();
  }
}

function drawFuseBox(ctx, view, x, y) {
  const theme = view.theme;
  ctx.fillStyle = theme.metalDark;
  roundRectLocal(ctx, x, y, 64, 92, 5);
  ctx.fill();
  ctx.fillStyle = view.world === 'still' ? '#2a1d18' : '#3a322a';
  roundRectLocal(ctx, x + 6, y + 8, 52, 76, 3);
  ctx.fill();
  ctx.strokeStyle = rgba(theme.metal, 0.4);
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    ctx.strokeRect(x + 12, y + 16 + i * 15, 40, 10);
  }
  // fuse slots
  if (view.world === 'still') {
    ctx.fillStyle = rgba(theme.lampGlow, 0.5);
    ctx.fillRect(x + 16, y + 22, 32, 6);
    ctx.fillStyle = theme.metal;
    ctx.fillRect(x + 16, y + 48, 32, 8);
    // open cover
    ctx.strokeStyle = theme.metal;
    ctx.beginPath();
    ctx.moveTo(x + 62, y + 6);
    ctx.lineTo(x + 78, y - 8);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1a1512';
    ctx.fillRect(x + 16, y + 22, 32, 6);
    ctx.fillRect(x + 16, y + 48, 32, 8);
  }
  // label
  ctx.fillStyle = rgba(theme.paper, 0.6);
  ctx.font = '600 6px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('СВЕТ', x + 32, y + 86);
}

function drawHallwayLight(ctx, view) {
  const theme = view.theme;
  const x = 700;
  const y = 96;
  const on = view.props.lightsOn;
  ctx.strokeStyle = theme.metalDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 26, 40);
  ctx.lineTo(x - 26, y);
  ctx.moveTo(x + 26, 40);
  ctx.lineTo(x + 26, y);
  ctx.stroke();
  ctx.fillStyle = on ? rgba(theme.lampGlow, 0.9) : theme.metalDark;
  ctx.beginPath();
  ctx.ellipse(x, y, 30, 10, 0, 0, TAU);
  ctx.fill();
  if (on) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, x, y + 14, 180, theme.lampGlow, 0.28);
    ctx.restore();
    // light cone
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createLinearGradient(x, y + 14, x, FLOOR_Y + 20);
    lg.addColorStop(0, rgba(theme.lampGlow, 0.16));
    lg.addColorStop(1, rgba(theme.lampGlow, 0));
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 14);
    ctx.lineTo(x + 34, y + 14);
    ctx.lineTo(x + 210, FLOOR_Y + 30);
    ctx.lineTo(x - 210, FLOOR_Y + 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawCrates(ctx, view, x, y) {
  const theme = view.theme;
  ctx.fillStyle = theme.paperDark;
  ctx.fillRect(x, y - 34, 58, 34);
  ctx.fillRect(x + 62, y - 24, 44, 24);
  ctx.strokeStyle = rgba(theme.ink, 0.35);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y - 34, 58, 34);
  ctx.strokeRect(x + 62, y - 24, 44, 24);
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 34);
  ctx.lineTo(x + 33, y);
  ctx.stroke();
}

function drawCatBowl(ctx, view) {
  const theme = view.theme;
  ctx.fillStyle = theme.fabricWarm;
  ctx.beginPath();
  ctx.ellipse(1050, 430, 22, 8, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = theme.woodDark;
  ctx.beginPath();
  ctx.ellipse(1050, 426, 16, 6, 0, 0, TAU);
  ctx.fill();
  if (view.world === 'still') {
    ctx.fillStyle = rgba(theme.ink, 0.3);
    ctx.beginPath();
    ctx.ellipse(1050, 427, 12, 4, 0, 0, TAU);
    ctx.fill();
  }
}

export function drawHallway(ctx, view) {
  drawHallwayBackdrop(ctx, view);
  drawStairwell(ctx, view);
  drawMailboxes(ctx, view);
  drawHallwayDoors(ctx, view);
  drawFuseBox(ctx, view, 424, 258);
  drawHallwayLight(ctx, view);
  drawCatBowl(ctx, view);
  if (view.world === 'still') {
    drawCrates(ctx, view, 1092, 448);
    // cracks and dust
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = themeFor('still').ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(760, 30);
    ctx.lineTo(748, 120);
    ctx.lineTo(766, 180);
    ctx.lineTo(752, 260);
    ctx.stroke();
    ctx.restore();
  }
}
