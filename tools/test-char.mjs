import { createCanvas } from '@napi-rs/canvas';
globalThis.createCanvas = createCanvas;
const { drawMax } = await import('../game/js/render/characters.js');
const c = createCanvas(960,540); const x = c.getContext('2d');
x.fillStyle='#333'; x.fillRect(0,0,960,540);
drawMax(x, 480, 466, {world:'real', t:1, facing:1});
const d=x.getImageData(0,0,960,540).data; let n=0;
for(let i=0;i<d.length;i+=4){ if(d[i]!==51||d[i+1]!==51||d[i+2]!==51) n++; }
console.log('non-bg pixels', n);
