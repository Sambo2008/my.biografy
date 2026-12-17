import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
const file = process.argv[2]; const cols = +process.argv[3]||100; const rows=+process.argv[4]||45;
const im = await loadImage(fs.readFileSync(file));
const scale = Math.min(cols/im.width, rows/im.height);
const w = Math.round(im.width*scale), h = Math.round(im.height*scale);
const c = createCanvas(w,h); const x = c.getContext('2d'); x.drawImage(im,0,0,w,h);
const d = x.getImageData(0,0,w,h).data;
const ramp = '@%#*+=-:. ';
for (let y=0;y<h;y++){let line='';for(let xx=0;xx<w;xx++){const i=(y*w+xx)*4;const l=0.2126*d[i]+0.7152*d[i+1]+0.0722*d[i+2];const v=Math.pow(Math.max(0,Math.min(1,l/255)),0.8);line+=ramp[Math.min(ramp.length-1,Math.floor(v*ramp.length))];}console.log(line);}
