import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
for (const f of process.argv.slice(2)) {
  const im = await loadImage(fs.readFileSync(f));
  const c = createCanvas(im.width, im.height);
  const x = c.getContext('2d');
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, im.width, im.height).data;
  let sum = 0, min = 255, max = 0, dark = 0, bright = 0;
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2];
    sum += l; if (l<min) min=l; if (l>max) max=l;
    if (l<40) dark++; if (l>200) bright++;
  }
  const n = d.length/4;
  console.log(f, 'avg', (sum/n).toFixed(1), 'min', min, 'max', max, 'dark%', (dark/n*100).toFixed(1), 'bright%', (bright/n*100).toFixed(1));
}
