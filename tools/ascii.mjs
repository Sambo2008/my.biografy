import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
const file = process.argv[2];
const cols = Number(process.argv[3] || 110);
const rows = Number(process.argv[4] || 50);
const c = createCanvas(1, 1);
const ctx = c.getContext('2d');
const img = createCanvas(1, 1);
const ictx = img.getContext('2d');
const buf = fs.readFileSync(file);
const src = createCanvas(1, 1);
// decode via @napi-rs canvas loadImage
const { loadImage } = await import('@napi-rs/canvas');
const im = await loadImage(buf);
const W = im.width, H = im.height;
const scale = Math.min(cols / W, rows / H);
const w = Math.max(1, Math.round(W * scale));
const h = Math.max(1, Math.round(H * scale));
const c2 = createCanvas(w, h);
const x = c2.getContext('2d');
x.drawImage(im, 0, 0, w, h);
const data = x.getImageData(0, 0, w, h).data;
const ramp = ' .:-=+*#%@';
for (let y = 0; y < h; y++) {
  let line = '';
  for (let xx = 0; xx < w; xx++) {
    const i = (y * w + xx) * 4;
    const r = data[i], g = data[i+1], b = data[i+2];
    const lum = 0.2126*r + 0.7152*g + 0.0722*b;
    const idx = Math.min(ramp.length-1, Math.floor(lum / 256 * ramp.length));
    line += ramp[idx];
  }
  console.log(line);
}
