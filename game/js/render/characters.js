// Stylised human figures. Side-view figures share one skeleton so the
// same rig can draw Max, Vera, the Echo and the mute ones.
import { TAU, clamp, lerp, rgba } from '../core/utils.js';

const SKIN = '#c99a78';
const SKIN_SHADE = '#a9765a';

export function drawGroundShadow(ctx, x, y, rx, alpha = 0.3, color = '#0a0806') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.28);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.65, rgba(color, alpha * 0.55));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function limb(ctx, x1, y1, x2, y2, x3, y3, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(x2, y2, x3, y3);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawShoe(ctx, x, y, dir, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.quadraticCurveTo(-10, -6, -4, -7);
  ctx.lineTo(8, -7);
  ctx.quadraticCurveTo(13, -7, 12, -1);
  ctx.quadraticCurveTo(12, 1, 8, 1);
  ctx.lineTo(-6, 1);
  ctx.quadraticCurveTo(-9, 1, -8, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawFigure(ctx, o) {
  const {
    skin = SKIN,
    skinShade = SKIN_SHADE,
    hair = '#2b2320',
    jacket = '#335a60',
    jacketDark = '#24444a',
    shirt = '#d8cbb8',
    trouser = '#3d4248',
    trouserDark = '#2c3136',
    shoe = '#2a2724',
    scarf = null,
    silhouette = null,
    rim = null,
    walkPhase = 0,
    walking = false,
    interact = 0,
    idle = 0,
    blink = 0,
    alpha = 1,
    scale = 1,
    height = 150,
    x = 0,
    y = 0,
    sit = false,
    holding = null,
  } = o;

  const fill = (c) => silhouette ? c : (c || '#222');
  const body = silhouette || jacket;
  const bodyDark = silhouette || jacketDark;
  const leg = silhouette || trouser;
  const legDark = silhouette || trouserDark;
  const light = rim || (silhouette ? '#ffffff' : null);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  const s = (height / 150) * scale;
  ctx.scale(s, s);

  const swing = walking ? Math.sin(walkPhase) : 0;
  const bob = walking ? Math.abs(Math.cos(walkPhase)) * 2.2 : Math.sin(idle * 2.1) * 0.9;
  ctx.translate(0, -bob);

  // --- back leg ---------------------------------------------------------
  const backHip = -8;
  const backKneeX = backHip + swing * 13;
  const backKneeY = -33 + Math.max(0, -swing) * 3;
  const backFootX = backKneeX + swing * 12;
  const backFootY = 0 - Math.max(0, -swing) * 4;
  limb(ctx, backHip, -62, backKneeX, backKneeY, backFootX, backFootY - 6, legDark, 14);
  drawShoe(ctx, backFootX, backFootY - 6, swing >= 0 ? 1 : -1, shoe);

  // --- back arm ---------------------------------------------------------
  const armSwing = walking ? -swing * 0.75 : 0;
  const backElbowX = -18 + armSwing * 7;
  const backElbowY = -80 + Math.abs(armSwing) * 2;
  const backHandX = -20 + armSwing * 11;
  const backHandY = -56 + Math.abs(armSwing) * 2;
  limb(ctx, -17, -103, backElbowX, backElbowY, backHandX, backHandY, bodyDark, 11);
  ctx.beginPath();
  ctx.arc(backHandX, backHandY, 5.4, 0, TAU);
  ctx.fillStyle = skinShade;
  ctx.fill();

  // --- torso ------------------------------------------------------------
  ctx.beginPath();
  ctx.moveTo(-18, -107);
  ctx.quadraticCurveTo(-24, -92, -21, -64);
  ctx.quadraticCurveTo(0, -56, 21, -64);
  ctx.quadraticCurveTo(24, -92, 18, -107);
  ctx.quadraticCurveTo(0, -113, -18, -107);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();

  // shirt / open collar
  ctx.beginPath();
  ctx.moveTo(-8, -109);
  ctx.quadraticCurveTo(0, -98, 8, -109);
  ctx.lineTo(12, -107);
  ctx.quadraticCurveTo(0, -100, -12, -107);
  ctx.closePath();
  ctx.fillStyle = shirt;
  ctx.globalAlpha = alpha * 0.95;
  ctx.fill();
  ctx.globalAlpha = alpha;

  // jacket shading on the back side
  ctx.beginPath();
  ctx.moveTo(-18, -107);
  ctx.quadraticCurveTo(-24, -92, -21, -64);
  ctx.quadraticCurveTo(-15, -60, -12, -62);
  ctx.quadraticCurveTo(-17, -88, -15, -104);
  ctx.closePath();
  ctx.fillStyle = bodyDark;
  ctx.globalAlpha = alpha * 0.55;
  ctx.fill();
  ctx.globalAlpha = alpha;

  // zipper line
  ctx.beginPath();
  ctx.moveTo(1, -106);
  ctx.lineTo(2, -64);
  ctx.strokeStyle = rgba(silhouette ? '#ffffff' : '#1b2a2e', 0.35);
  ctx.lineWidth = 1;
  ctx.stroke();

  // collar
  ctx.beginPath();
  ctx.moveTo(-12, -109);
  ctx.lineTo(-2, -101);
  ctx.lineTo(8, -109);
  ctx.strokeStyle = bodyDark;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();

  // --- front leg --------------------------------------------------------
  const frontHip = 8;
  const frontKneeX = frontHip - swing * 13;
  const frontKneeY = -33 + Math.max(0, swing) * 3;
  const frontFootX = frontKneeX - swing * 12;
  const frontFootY = 0 - Math.max(0, swing) * 4;
  limb(ctx, frontHip, -62, frontKneeX, frontKneeY, frontFootX, frontFootY - 6, leg, 15);
  // knee crease
  ctx.beginPath();
  ctx.arc(frontKneeX, frontKneeY, 3, 0, TAU);
  ctx.fillStyle = rgba(legDark, 0.5);
  ctx.fill();
  drawShoe(ctx, frontFootX, frontFootY - 6, swing >= 0 ? 1 : -1, shoe);

  // --- front arm --------------------------------------------------------
  let handX = 24 + armSwing * 11;
  let handY = -58 + Math.abs(armSwing) * 2;
  if (interact > 0) {
    const k = Math.sin(interact * Math.PI);
    handX = lerp(handX, 20, k);
    handY = lerp(handY, -92, k);
  }
  const elbowX = 24 + armSwing * 7;
  const elbowY = -80 + Math.abs(armSwing) * 2;
  limb(ctx, 17, -103, elbowX, elbowY, handX, handY, body, 12);
  // cuff
  ctx.beginPath();
  ctx.arc(handX, handY, 5.8, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(handX, handY, 6.4, 0, TAU);
  ctx.strokeStyle = rgba(skinShade, 0.5);
  ctx.lineWidth = 1;
  ctx.stroke();

  if (holding === 'player') {
    ctx.save();
    ctx.translate(handX, handY + 2);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#3a3a3c';
    roundRectLocal(ctx, -13, -7, 26, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#c9bda6';
    ctx.fillRect(-7, -4, 14, 2);
    ctx.fillStyle = '#e0b46a';
    ctx.beginPath();
    ctx.arc(10, -2, 1.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // --- head -------------------------------------------------------------
  const headY = -128 + (interact > 0 ? -1 : 0);
  const headTilt = interact > 0 ? -0.05 : 0;
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(headTilt);

  // neck
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.lineTo(-7, 18);
  ctx.lineTo(7, 18);
  ctx.lineTo(6, 10);
  ctx.closePath();
  ctx.fillStyle = skinShade;
  ctx.fill();

  // skull + jaw
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.quadraticCurveTo(-17, -14, -6, -22);
  ctx.quadraticCurveTo(6, -26, 14, -17);
  ctx.quadraticCurveTo(18, -12, 17, -5);
  ctx.lineTo(19, -1);
  ctx.lineTo(15, 2);
  ctx.quadraticCurveTo(13, 8, 8, 11);
  ctx.quadraticCurveTo(1, 15, -7, 11);
  ctx.quadraticCurveTo(-12, 7, -14, 2);
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();

  // ear
  ctx.beginPath();
  ctx.ellipse(-4, -1, 3.2, 4.2, -0.1, 0, TAU);
  ctx.fillStyle = skinShade;
  ctx.fill();

  // nose
  ctx.beginPath();
  ctx.moveTo(15, -3);
  ctx.quadraticCurveTo(19, 0, 15, 3);
  ctx.strokeStyle = rgba(skinShade, 0.8);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // mouth
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.quadraticCurveTo(11, 9, 13, 6.5);
  ctx.strokeStyle = rgba(skinShade, 0.75);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // eye / brow
  if (blink > 0.6) {
    ctx.beginPath();
    ctx.moveTo(9, -6);
    ctx.lineTo(13, -6);
    ctx.strokeStyle = rgba(hair, 0.8);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(11, -6.5, 1.7, 0, TAU);
    ctx.fillStyle = '#241d1a';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8.5, -9.5);
    ctx.quadraticCurveTo(11.5, -11, 14.5, -9);
    ctx.strokeStyle = hair;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // stubble
  ctx.beginPath();
  ctx.moveTo(6, 9);
  ctx.quadraticCurveTo(11, 12, 15, 8);
  ctx.quadraticCurveTo(11, 11, 6, 9);
  ctx.fillStyle = rgba('#4b382c', 0.35);
  ctx.fill();

  // hair
  ctx.beginPath();
  ctx.moveTo(-15, 1);
  ctx.quadraticCurveTo(-18, -14, -6, -22);
  ctx.quadraticCurveTo(6, -27, 15, -18);
  ctx.quadraticCurveTo(18, -14, 17, -9);
  ctx.quadraticCurveTo(12, -14, 6, -13);
  ctx.quadraticCurveTo(-2, -12, -8, -10);
  ctx.quadraticCurveTo(-12, -6, -15, 1);
  ctx.closePath();
  ctx.fillStyle = hair;
  ctx.fill();
  // fringe
  ctx.beginPath();
  ctx.moveTo(-2, -16);
  ctx.quadraticCurveTo(4, -20, 11, -16);
  ctx.quadraticCurveTo(6, -13, 2, -11);
  ctx.quadraticCurveTo(-1, -14, -2, -16);
  ctx.closePath();
  ctx.fillStyle = hair;
  ctx.fill();

  // rim light
  if (light) {
    ctx.beginPath();
    ctx.moveTo(-13, -10);
    ctx.quadraticCurveTo(-16, -18, -6, -23);
    ctx.strokeStyle = rgba(light, 0.5);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-17, -105);
    ctx.quadraticCurveTo(-21, -90, -19, -70);
    ctx.strokeStyle = rgba(light, 0.35);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

function roundRectLocal(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawMax(ctx, x, y, o = {}) {
  drawGroundShadow(ctx, x, y, 34 * (o.scale || 1), 0.32, o.world === 'still' ? '#0b0705' : '#120d09');
  drawFigure(ctx, {
    skin: o.skin || (o.world === 'still' ? '#c9b8a4' : SKIN),
    skinShade: o.skinShade || (o.world === 'still' ? '#a99583' : SKIN_SHADE),
    hair: o.hair || '#2b2320',
    jacket: o.jacket || (o.world === 'still' ? '#3a3f40' : '#335a60'),
    jacketDark: o.jacketDark || (o.world === 'still' ? '#22282a' : '#24444a'),
    shirt: o.shirt || '#d8cbb8',
    trouser: o.trouser || (o.world === 'still' ? '#33302c' : '#3d4248'),
    trouserDark: o.trouserDark || (o.world === 'still' ? '#24211e' : '#2c3136'),
    shoe: o.shoe || '#2a2724',
    rim: o.rim || (o.world === 'still' ? '#d8b98a' : null),
    walkPhase: o.walkPhase || 0,
    walking: o.walking,
    interact: o.interact || 0,
    idle: o.idle || 0,
    blink: o.blink || 0,
    alpha: o.alpha ?? 1,
    scale: o.scale || 1,
    height: o.height || 150,
    x,
    y,
    holding: o.holding,
  });
}

export function drawVera(ctx, x, y, o = {}) {
  drawGroundShadow(ctx, x, y, 30 * (o.scale || 1), 0.28);
  drawFigure(ctx, {
    skin: '#d8b193',
    skinShade: '#b8896b',
    hair: '#b9b2a8',
    jacket: '#7a6255',
    jacketDark: '#5e4b40',
    shirt: '#d9c8b2',
    trouser: '#5d5650',
    trouserDark: '#453f39',
    shoe: '#3a332d',
    walkPhase: o.walkPhase || 0,
    walking: o.walking,
    interact: o.interact || 0,
    idle: o.idle || 0,
    alpha: o.alpha ?? 1,
    scale: o.scale || 1,
    height: o.height || 142,
    x,
    y,
    hairBun: true,
  });
  // bun
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = (o.alpha ?? 1);
  ctx.beginPath();
  ctx.arc(-13, -131, 8, 0, TAU);
  ctx.fillStyle = '#b9b2a8';
  ctx.fill();
  ctx.restore();
  if (o.mug) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = (o.alpha ?? 1) * 0.95;
    ctx.translate(24, -56);
    ctx.fillStyle = '#d9c3a5';
    roundRectLocal(ctx, -6, -7, 12, 13, 2);
    ctx.fill();
    ctx.strokeStyle = '#b79a7c';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, -1, 3, 0, TAU);
    ctx.strokeStyle = '#b79a7c';
    ctx.stroke();
    ctx.restore();
  }
}

export function drawEcho(ctx, x, y, o = {}) {
  const flicker = o.flicker ?? (0.55 + 0.18 * Math.sin((o.t || 0) * 3.1));
  const alpha = (o.alpha ?? 0.75) * flicker;
  drawGroundShadow(ctx, x, y, 30, 0.08);
  ctx.save();
  ctx.globalAlpha = alpha;
  drawFigure(ctx, {
    skin: '#d6c6b0',
    skinShade: '#b3a28c',
    hair: '#3a332c',
    jacket: '#5d574d',
    jacketDark: '#3f3a33',
    shirt: '#b9ac96',
    trouser: '#45413b',
    trouserDark: '#302c28',
    shoe: '#26221e',
    walking: false,
    idle: o.t || 0,
    interact: o.interact || 0,
    blink: 0,
    scale: o.scale || 1,
    height: o.height || 156,
    x,
    y,
    glasses: true,
  });
  // double exposure
  ctx.globalAlpha = alpha * 0.35;
  ctx.translate(2.2, -1.5);
  drawFigure(ctx, {
    skin: '#e0d3bd',
    skinShade: '#b8a78f',
    hair: '#2c2722',
    jacket: '#6b6357',
    jacketDark: '#4a443b',
    shirt: '#cfc2ac',
    trouser: '#4a453f',
    trouserDark: '#332f2a',
    shoe: '#292521',
    idle: o.t || 0,
    blink: 0,
    scale: o.scale || 1,
    height: o.height || 156,
    x,
    y,
  });
  ctx.restore();
  // floating dust halo
  if (o.halo) {
    const g = ctx.createRadialGradient(x, y - 80, 4, x, y - 80, 70);
    g.addColorStop(0, 'rgba(230,214,185,0.16)');
    g.addColorStop(1, 'rgba(230,214,185,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - 80, 70, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

export function drawMute(ctx, x, y, o = {}) {
  const sway = Math.sin((o.t || 0) * 0.7 + (o.phase || 0)) * 3;
  const lean = o.alert ? 4 : 0;
  drawGroundShadow(ctx, x + sway, y, 44, 0.35, '#0a0608');
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.scale(o.facing ?? 1, 1);
  ctx.rotate(lean * 0.012);
  // legs
  ctx.strokeStyle = '#171119';
  ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-7, -58);
  ctx.quadraticCurveTo(-10, -30, -11, -4);
  ctx.moveTo(7, -58);
  ctx.quadraticCurveTo(10, -30, 11, -4);
  ctx.stroke();
  // torso: long coat
  ctx.beginPath();
  ctx.moveTo(-16, -112);
  ctx.quadraticCurveTo(-22, -80, -20, -52);
  ctx.lineTo(20, -52);
  ctx.quadraticCurveTo(22, -80, 16, -112);
  ctx.quadraticCurveTo(0, -120, -16, -112);
  ctx.closePath();
  ctx.fillStyle = '#19131b';
  ctx.fill();
  // arms, too long
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-14, -108);
  ctx.quadraticCurveTo(-30, -92, -34, -64);
  ctx.moveTo(14, -108);
  ctx.quadraticCurveTo(30, -92, 34, -64);
  ctx.stroke();
  // head: elongated, featureless
  ctx.beginPath();
  ctx.ellipse(0, -128, 12, 21, 0, 0, TAU);
  ctx.fillStyle = '#140f17';
  ctx.fill();
  // a faint seam / no face
  ctx.beginPath();
  ctx.ellipse(0, -128, 8, 15, 0, 0, TAU);
  ctx.strokeStyle = rgba('#5b4a5a', 0.18);
  ctx.lineWidth = 1;
  ctx.stroke();
  // rim
  if (o.rim) {
    ctx.beginPath();
    ctx.moveTo(-11, -142);
    ctx.quadraticCurveTo(-16, -120, -12, -104);
    ctx.strokeStyle = rgba(o.rim, 0.5);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Portraits (front-facing busts for dialogue / phone)
// ---------------------------------------------------------------------------

export function drawPortrait(ctx, who, size = 180, o = {}) {
  const s = size;
  ctx.save();
  ctx.clearRect(0, 0, s, s);
  const bg = ctx.createRadialGradient(s * 0.5, s * 0.35, s * 0.1, s * 0.5, s * 0.55, s * 0.75);
  if (who === 'vera') {
    bg.addColorStop(0, '#7a5c48');
    bg.addColorStop(1, '#2a211b');
  } else if (who === 'master') {
    bg.addColorStop(0, '#6b4a36');
    bg.addColorStop(1, '#211612');
  } else if (who === 'unknown') {
    bg.addColorStop(0, '#3d4b4d');
    bg.addColorStop(1, '#141a1b');
  } else {
    bg.addColorStop(0, '#5b5348');
    bg.addColorStop(1, '#1d1a16');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  const cx = s * 0.5;
  const cy = s * 0.55;
  const scale = s / 180;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const skin = who === 'vera' ? '#d8b193' : who === 'master' ? '#c9b39a' : who === 'unknown' ? '#c9b8a4' : '#c99a78';
  const skinShade = who === 'vera' ? '#b8896b' : '#a9765a';
  const hair = who === 'vera' ? '#b9b2a8' : who === 'master' ? '#3a332c' : who === 'unknown' ? '#2b2320' : '#2b2320';

  // shoulders
  ctx.beginPath();
  ctx.moveTo(-72, 92);
  ctx.quadraticCurveTo(-86, 50, -58, 22);
  ctx.quadraticCurveTo(0, 8, 58, 22);
  ctx.quadraticCurveTo(86, 50, 72, 92);
  ctx.closePath();
  ctx.fillStyle = who === 'vera' ? '#7a6255' : who === 'master' ? '#5d574d' : who === 'unknown' ? '#3a3f40' : '#335a60';
  ctx.fill();
  // collar / shirt
  ctx.beginPath();
  ctx.moveTo(-34, 30);
  ctx.quadraticCurveTo(0, 56, 34, 30);
  ctx.quadraticCurveTo(0, 44, -34, 30);
  ctx.closePath();
  ctx.fillStyle = who === 'vera' ? '#d9c8b2' : '#b9ac96';
  ctx.fill();

  // neck
  ctx.fillStyle = skinShade;
  ctx.fillRect(-11, -8, 22, 34);

  // head
  ctx.beginPath();
  ctx.ellipse(0, -24, 30, 37, 0, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();

  // ears
  ctx.beginPath();
  ctx.ellipse(-29, -20, 5, 8, 0, 0, TAU);
  ctx.ellipse(29, -20, 5, 8, 0, 0, TAU);
  ctx.fillStyle = skinShade;
  ctx.fill();

  // hair
  ctx.beginPath();
  ctx.moveTo(-31, -18);
  ctx.quadraticCurveTo(-34, -58, -12, -62);
  ctx.quadraticCurveTo(8, -66, 26, -52);
  ctx.quadraticCurveTo(33, -44, 30, -30);
  ctx.quadraticCurveTo(22, -48, 10, -50);
  ctx.quadraticCurveTo(-6, -52, -18, -44);
  ctx.quadraticCurveTo(-26, -36, -31, -18);
  ctx.closePath();
  ctx.fillStyle = hair;
  ctx.fill();
  if (who === 'vera') {
    ctx.beginPath();
    ctx.ellipse(-30, -44, 11, 12, 0.2, 0, TAU);
    ctx.fillStyle = '#b9b2a8';
    ctx.fill();
  }
  if (who === 'master') {
    // glasses
    ctx.strokeStyle = 'rgba(220,210,190,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-11, -26, 9, 7, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(11, -26, 9, 7, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -26);
    ctx.lineTo(2, -26);
    ctx.stroke();
  }

  // eyes
  if (who === 'unknown') {
    ctx.fillStyle = 'rgba(210,220,215,0.55)';
  } else {
    ctx.fillStyle = '#2a201b';
  }
  ctx.beginPath();
  ctx.arc(-12, -24, 2.6, 0, TAU);
  ctx.arc(12, -24, 2.6, 0, TAU);
  ctx.fill();
  // brows
  ctx.strokeStyle = rgba(hair, 0.85);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-18, -34);
  ctx.quadraticCurveTo(-12, -37, -7, -34);
  ctx.moveTo(18, -34);
  ctx.quadraticCurveTo(12, -37, 7, -34);
  ctx.stroke();
  // nose
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.quadraticCurveTo(3, -12, -1, -10);
  ctx.strokeStyle = rgba(skinShade, 0.7);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // mouth
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.quadraticCurveTo(0, -2, 8, -6);
  ctx.strokeStyle = 'rgba(90,55,45,0.75)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  if (who === 'master') {
    // beard stubble
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.quadraticCurveTo(0, 4, 14, -8);
    ctx.quadraticCurveTo(0, -2, -14, -8);
    ctx.fillStyle = 'rgba(60,45,35,0.25)';
    ctx.fill();
  }
  if (who === 'unknown') {
    ctx.fillStyle = 'rgba(190,210,205,0.12)';
    for (let i = 0; i < 6; i++) {
      const y = -70 + i * 18;
      ctx.fillRect(-s * 0.5, y, s, 1);
    }
  }
  ctx.restore();
}
