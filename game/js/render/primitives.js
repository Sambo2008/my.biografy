// Low-level drawing helpers: surfaces, shapes, grain, light, weather.
import { TAU, clamp, lerp, rand, mulberry32, rgba } from '../core/utils.js';

const surfaceCache = new Map();

export function makeSurface(w, h) {
  const key = `${w}x${h}`;
  if (surfaceCache.has(key)) return surfaceCache.get(key);
  let surface;
  if (typeof document !== 'undefined' && document.createElement) {
    surface = document.createElement('canvas');
    surface.width = w;
    surface.height = h;
  } else if (typeof createCanvas === 'function') {
    surface = createCanvas(w, h);
  } else if (typeof OffscreenCanvas !== 'undefined') {
    surface = new OffscreenCanvas(w, h);
  } else {
    throw new Error('No canvas surface available');
  }
  surfaceCache.set(key, surface);
  return surface;
}

export function makeNoise(size = 256, seed = 1337) {
  const c = makeSurface(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const rng = mulberry32(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + Math.floor(rng() * 135);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const noiseCache = new Map();
export function getNoisePattern(ctx, size = 256) {
  if (!noiseCache.has(size)) noiseCache.set(size, makeNoise(size));
  const c = noiseCache.get(size);
  const pattern = ctx.createPattern(c, 'repeat');
  pattern.__noiseSize = size;
  return pattern;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRoundRect(ctx, x, y, w, h, r, stroke, width = 1) {
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function line(ctx, x1, y1, x2, y2, color, width = 1, alpha = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width;
  ctx.stroke();
}

export function glow(ctx, x, y, radius, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.35, rgba(color, alpha * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function softShadow(ctx, x, y, rx, ry, alpha = 0.25, color = '#000000') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.7, rgba(color, alpha * 0.5));
  g.addColorStop(1, rgba(color, 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / Math.max(rx, 1));
  ctx.translate(-x, -y);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(rx, ry), 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawGrain(ctx, w, h, amount = 0.045, t = 0) {
  if (amount <= 0) return;
  const size = 128;
  const pattern = getNoisePattern(ctx, size);
  ctx.save();
  ctx.globalAlpha = amount;
  ctx.globalCompositeOperation = 'overlay';
  const ox = Math.floor((t * 17) % size);
  const oy = Math.floor((t * 29) % size);
  ctx.translate(-ox, -oy);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w + size, h + size);
  ctx.restore();
}

export function drawVignette(ctx, w, h, strength = 0.35, color = '#05070a') {
  const g = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(0.62, rgba(color, strength * 0.25));
  g.addColorStop(1, rgba(color, strength));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawScanlines(ctx, w, h, alpha = 0.05, step = 3) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#000000';
  for (let y = 0; y < h; y += step) ctx.fillRect(0, y, w, 1);
  ctx.restore();
}

export function drawFog(ctx, w, h, t, color = '#b9b0a2', alpha = 0.05) {
  const g1 = ctx.createLinearGradient(0, h * 0.55, 0, h);
  g1.addColorStop(0, rgba(color, 0));
  g1.addColorStop(1, rgba(color, alpha));
  ctx.fillStyle = g1;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);
  const g2 = ctx.createRadialGradient(w * 0.5 + Math.sin(t * 0.1) * 30, h * 0.7, 20, w * 0.5, h * 0.7, w * 0.7);
  g2.addColorStop(0, rgba(color, alpha * 1.4));
  g2.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------------------
// Weather
// ---------------------------------------------------------------------------

function makeRain(count, seed, area) {
  const rng = mulberry32(seed);
  const drops = [];
  for (let i = 0; i < count; i++) {
    drops.push({
      x: rng() * area.w,
      y: rng() * area.h,
      len: 8 + rng() * 22,
      speed: 0.35 + rng() * 0.55,
      alpha: 0.12 + rng() * 0.3,
      drift: 0.12 + rng() * 0.18,
    });
  }
  return drops;
}

const rainCache = new Map();
export function getRain(count, seed, area) {
  const key = `${count}:${seed}:${area.w}x${area.h}`;
  if (!rainCache.has(key)) rainCache.set(key, makeRain(count, seed, area));
  return rainCache.get(key);
}

export function drawRain(ctx, drops, t, area, alphaScale = 1, vertical = false) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  ctx.lineCap = 'round';
  for (const d of drops) {
    let x = d.x + Math.sin((t * 0.06 + d.x) * 0.01) * 6;
    let y = d.y + t * 14 * d.speed;
    if (vertical) {
      // suspended / reversed rain: slow upward drift
      y = area.h - ((d.y + t * 6 * d.speed) % area.h);
      x += Math.sin(t * 0.4 + d.x) * 3;
    }
    y %= area.h;
    if (vertical) y = area.h - y;
    const len = vertical ? d.len * 0.7 : d.len;
    ctx.strokeStyle = `rgba(214,226,232,${d.alpha * alphaScale})`;
    ctx.lineWidth = vertical ? 1 : 1.2;
    ctx.beginPath();
    ctx.moveTo(area.x + x, area.y + y);
    ctx.lineTo(area.x + x - len * 0.22, area.y + y + len);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHangingDrops(ctx, drops, t, area, alphaScale = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  for (const d of drops) {
    const y = area.y + ((d.y + t * 4 * d.speed) % area.h);
    const x = area.x + d.x + Math.sin(t * 0.7 + d.y) * 2;
    ctx.fillStyle = `rgba(225,220,210,${d.alpha * alphaScale})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 1.4, 2.6, 0.15, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFogLayer(ctx, area, t, color, alpha) {
  const g = ctx.createLinearGradient(area.x, area.y + area.h * 0.35, area.x, area.y + area.h);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(1, rgba(color, alpha));
  ctx.fillStyle = g;
  ctx.fillRect(area.x, area.y + area.h * 0.35, area.w, area.h * 0.65);
}

// ---------------------------------------------------------------------------
// Dust / motes
// ---------------------------------------------------------------------------

export function drawDust(ctx, motes, t, world, alphaScale = 1) {
  ctx.save();
  ctx.globalCompositeOperation = world === 'still' ? 'lighter' : 'source-over';
  for (const m of motes) {
    const x = m.x + Math.sin(t * m.sway + m.phase) * 8;
    const y = m.y + Math.cos(t * m.rise + m.phase) * 10;
    const a = (0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.phase))) * alphaScale;
    ctx.fillStyle = rgba(world === 'still' ? '#e7d6b8' : '#f0d9b0', a * m.alpha);
    ctx.beginPath();
    ctx.arc(x, y, m.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function makeMotes(count, seed, area, still = false) {
  const rng = mulberry32(seed);
  const arr = [];
  for (let i = 0; i < count; i++) {
    arr.push({
      x: rng() * area.w,
      y: rng() * area.h,
      r: (still ? 0.8 : 0.5) + rng() * (still ? 2.2 : 1.4),
      sway: 0.2 + rng() * 0.5,
      rise: 0.15 + rng() * 0.35,
      phase: rng() * TAU,
      alpha: 0.4 + rng() * 0.6,
    });
  }
  return arr;
}

// ---------------------------------------------------------------------------
// Clock
// ---------------------------------------------------------------------------

export function drawClock(ctx, x, y, r, hour, minute, opts = {}) {
  const theme = opts.theme || {};
  const face = opts.face || '#e8ddc9';
  const rim = opts.rim || '#3a3129';
  ctx.save();
  ctx.translate(x, y);
  // rim
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, TAU);
  ctx.fillStyle = face;
  ctx.fill();
  // ticks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2;
    const inner = i % 3 === 0 ? r * 0.72 : r * 0.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * (r * 0.82), Math.sin(a) * (r * 0.82));
    ctx.strokeStyle = i % 3 === 0 ? rgba(theme.ink || '#2f2a25', 0.75) : rgba(theme.ink || '#2f2a25', 0.35);
    ctx.lineWidth = i % 3 === 0 ? 1.6 : 0.9;
    ctx.stroke();
  }
  // hands
  const ha = ((hour % 12) + minute / 60) / 12 * TAU - Math.PI / 2;
  const ma = (minute / 60) * TAU - Math.PI / 2;
  ctx.strokeStyle = rgba(theme.ink || '#2f2a25', 0.9);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.4, r * 0.055);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(ha) * r * 0.5, Math.sin(ha) * r * 0.5);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(ma) * r * 0.72, Math.sin(ma) * r * 0.72);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.5, r * 0.055), 0, TAU);
  ctx.fillStyle = rgba(theme.ink || '#2f2a25', 0.85);
  ctx.fill();
  if (opts.glass) {
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, 'rgba(255,255,255,0.18)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.02)');
    g.addColorStop(1, 'rgba(255,255,255,0.1)');
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Dimension seams and camera markers
// ---------------------------------------------------------------------------

export function drawThinSpots(ctx, spots, t) {
  if (!spots) return;
  for (const spot of spots) {
    if (!spot.active) continue;
    const x = spot.x;
    const y = spot.y;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + (spot.phase || 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // vertical shimmer
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      for (let yy = y - 190; yy <= y + 12; yy += 12) {
        const wobble = Math.sin(yy * 0.035 + t * 1.7 + i * 1.3) * (3 + pulse * 4);
        const px = x + i * 7 + wobble;
        if (yy === y - 190) ctx.moveTo(px, yy);
        else ctx.lineTo(px, yy);
      }
      ctx.strokeStyle = `rgba(226,205,168,${0.05 + 0.07 * pulse})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // floor rings
    for (let i = 0; i < 3; i++) {
      const rx = 18 + i * 15 + pulse * 4;
      const ry = 5 + i * 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 2, rx, ry, 0, 0, TAU);
      ctx.strokeStyle = `rgba(226,205,168,${0.1 + 0.08 * pulse})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // dust spiral
    for (let i = 0; i < 8; i++) {
      const a = t * 0.9 + (i / 8) * TAU;
      const r = 10 + (i % 3) * 7;
      const px = x + Math.cos(a) * r * 1.6;
      const py = y - 10 - Math.sin(a) * r * 2.2;
      ctx.fillStyle = `rgba(232,214,182,${0.12 + 0.1 * pulse})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.1, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawCameraTargets(ctx, targets, t) {
  if (!targets) return;
  for (const target of targets) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4 + target.phase);
    ctx.save();
    ctx.strokeStyle = `rgba(236,220,190,${0.2 + 0.25 * pulse})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.ellipse(target.x, target.y, 26 + pulse * 5, 22 + pulse * 4, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(target.x - 34, target.y);
    ctx.lineTo(target.x - 16, target.y);
    ctx.moveTo(target.x + 16, target.y);
    ctx.lineTo(target.x + 34, target.y);
    ctx.moveTo(target.x, target.y - 34);
    ctx.lineTo(target.x, target.y - 16);
    ctx.moveTo(target.x, target.y + 16);
    ctx.lineTo(target.x, target.y + 34);
    ctx.stroke();
    ctx.restore();
  }
}
