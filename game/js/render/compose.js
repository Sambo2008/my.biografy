// Frame composition: camera, world layers, characters, atmosphere, grade.
import { W, H, clamp, lerp, rgba } from '../core/utils.js';
import { drawApartment, drawHallway } from './rooms.js';
import { drawMax, drawVera, drawEcho, drawMute } from './characters.js';
import { drawDust, drawGrain, drawVignette, drawScanlines, drawFog, glow, drawThinSpots, drawCameraTargets } from './primitives.js';

const CHAR_Y = 466;

function drawLightCone(ctx, view) {
  if (view.world !== 'still' || !view.playerLamp) return;
  const x = view.playerX ?? 0;
  const y = view.playerY ?? CHAR_Y;
  const flicker = 0.86 + Math.sin(view.t * 11.3) * 0.05 + Math.sin(view.t * 27.1) * 0.03;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x, y - 90, x, y + 150);
  g.addColorStop(0, rgba('#f2c68a', 0.22 * flicker));
  g.addColorStop(0.45, rgba('#d9a566', 0.12 * flicker));
  g.addColorStop(1, rgba('#b07a48', 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 92);
  ctx.lineTo(x + 34, y - 92);
  ctx.lineTo(x + 170, y + 150);
  ctx.lineTo(x - 170, y + 150);
  ctx.closePath();
  ctx.fill();
  glow(ctx, x + 18, y - 92, 90, '#f0c28b', 0.2 * flicker);
  ctx.restore();
}

function drawCharacters(ctx, view) {
  const t = view.t;
  // Echo first (it is light, not solid)
  if (view.echo) {
    drawEcho(ctx, view.echo.x, view.echo.y || CHAR_Y, {
      t,
      alpha: view.echo.alpha ?? 0.8,
      flicker: view.echo.flicker,
      halo: true,
      scale: view.echo.scale || 1,
    });
  }
  if (view.vera) {
    drawVera(ctx, view.vera.x, view.vera.y || CHAR_Y, {
      t,
      walking: view.vera.walking,
      walkPhase: view.vera.walkPhase,
      interact: view.vera.interact,
      mug: view.vera.mug,
      alpha: view.vera.alpha ?? 1,
      scale: view.vera.scale || 1,
    });
  }
  if (view.playerX !== undefined) {
    drawMax(ctx, view.playerX, view.playerY || CHAR_Y, {
      t,
      world: view.world,
      facing: view.playerFacing ?? 1,
      walking: view.playerWalking,
      walkPhase: view.playerWalkPhase ?? 0,
      interact: view.playerInteract ?? 0,
      idle: t,
      blink: view.blink ?? 0,
      alpha: view.playerAlpha ?? 1,
      holding: view.playerHolding,
      lamp: view.playerLamp,
      scale: view.playerScale || 1,
    });
  }
  if (view.mute) {
    drawMute(ctx, view.mute.x, view.mute.y || CHAR_Y, {
      t,
      facing: view.mute.facing ?? 1,
      alert: view.mute.alert,
      rim: '#c98a5a',
      phase: view.mute.phase,
    });
  }
}

export function renderFrame(ctx, view) {
  const t = view.t || 0;
  const theme = view.theme || { morning: {} };
  // backdrop
  ctx.save();
  ctx.fillStyle = view.world === 'still' ? '#1a1210' : (view.time === 'morning' ? '#1b1a18' : '#0c0e12');
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(-view.cameraX, 0);
  if (view.room === 'apartment') drawApartment(ctx, view);
  else if (view.room === 'hallway') drawHallway(ctx, view);
  else if (typeof view.room === 'function') view.room(ctx, view);

  drawLightCone(ctx, view);
  drawCharacters(ctx, view);
  drawThinSpots(ctx, view.thinSpots, t);
  if (view.cameraMode) drawCameraTargets(ctx, view.cameraTargets, t);
  if (view.room === 'apartment' && view.foreground !== false) {
    // foreground dressing (kept behind the HUD, in front of characters)
    if (view.foreground) view.foreground(ctx, view);
  }
  if (view.dust) drawDust(ctx, view.dust, t, view.world, view.dustAlpha ?? 1);
  ctx.restore();

  // ambient fog and grade
  if (view.fog !== false) drawFog(ctx, W, H, t, view.world === 'still' ? '#b99a78' : '#b9c2c6', view.world === 'still' ? 0.05 : 0.035);
  // danger edge
  if (view.danger > 0) {
    const d = clamp(view.danger, 0, 1);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.85);
    g.addColorStop(0, 'rgba(80,20,30,0)');
    g.addColorStop(1, `rgba(90,20,35,${0.38 * d})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // screen texture
  if (view.grain !== false) drawGrain(ctx, W, H, view.world === 'still' ? 0.035 : 0.028, t);
  if (view.world === 'still' && view.scanlines !== false) drawScanlines(ctx, W, H, 0.035, 3);
  if (view.vignette !== false) drawVignette(ctx, W, H, view.world === 'still' ? 0.48 : (view.time === 'night' ? 0.42 : 0.3), view.world === 'still' ? '#160c09' : '#05070a');
  // subtle warm grade in reality, rust in still
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = view.world === 'still' ? 'rgba(150,70,40,0.18)' : 'rgba(255,170,90,0.06)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  ctx.restore();
  return ctx;
}

export function drawTransitionOverlay(ctx, tr, frame) {
  // tr: {type:'smear'|'fade'|'flash', t:0..1}
  if (!tr) return;
  const t = clamp(tr.t, 0, 1);
  if (tr.type === 'smear') {
    const intensity = Math.sin(Math.min(1, t / 0.55) * Math.PI);
    ctx.save();
    // horizontal slice displacement of the previous frame
    const slices = 26;
    const h = H / slices;
    for (let i = 0; i < slices; i++) {
      const sy = i * h;
      const jitter = (Math.sin(i * 12.9898 + t * 40) * 0.5 + 0.5) * 26 * intensity;
      const alpha = 0.15 + 0.25 * intensity;
      ctx.globalAlpha = alpha;
      ctx.drawImage(frame, 0, sy, W, h, jitter, sy, W, h);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(235,226,205,${0.16 * intensity})`;
    ctx.fillRect(0, 0, W, H);
    // chromatic smear
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.12 * intensity;
    ctx.drawImage(frame, 2.5 * intensity, 0);
    ctx.globalAlpha = 0.1 * intensity;
    ctx.fillStyle = 'rgba(120,150,190,0.5)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  } else if (tr.type === 'fade') {
    ctx.fillStyle = `rgba(8,8,10,${Math.sin(t * Math.PI) * 0.92})`;
    ctx.fillRect(0, 0, W, H);
  } else if (tr.type === 'flash') {
    ctx.fillStyle = `rgba(245,235,215,${Math.sin(t * Math.PI) * 0.55})`;
    ctx.fillRect(0, 0, W, H);
  }
}
