import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
const file = process.argv[2];
const cols = Number(process.argv[3] || 100);
const rows = Number(process.argv[4] || 45);
const gamma = Number(process.argv[5] || 0.7);
const im = await loadImage(fs.readFileSync(file));
const W = im.width, H = im.height;
const scale = Math.min(cols / W, rows / H);
const w = Math.max(1, Math.round(W * scale));
const h = Math.max(1, Math.round(H * scale));
const c = createCanvas(w, h);
const x = c.getContext('2d');
x.drawImage(im, 0, 0, w, h);
const d = x.getImageData(0, 0, w, h).data;
const vals = [];
for (let i = 0; i < d.length; i += 4) vals.push(0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2]);
vals.sort((a,b)=>a-b);
const lo = vals[Math.floor(vals.length*0.05)], hi = vals[Math.floor(vals.length*0.97)];
const ramp = ' .:-=+*#%@';
for (let y = 0; y < h; y++) {
  let line = '';
  for (let xx = 0; xx < w; xx++) {
    const i = (y * w + xx) * 4;
    const lum = 0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2];
    let v = (lum - lo) / Math.max(1, hi - lo);
    v = Math.pow(Math.max(0, Math.min(1, v)), gamma);
    line += ramp[Math.min(ramp.length-1, Math.floor(v * ramp.length))];
  }
  console.log(line);
}
