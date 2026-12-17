import { createCanvas } from '@napi-rs/canvas';
globalThis.createCanvas = createCanvas;
const { renderFrame } = await import('../game/js/render/compose.js');
const c = createCanvas(960,540); const x = c.getContext('2d');
const view = { room: () => {}, world:'real', time:'night', cameraX:480, t:1, theme: {muted:'#888'}, props:{}, playerX:480, playerFacing:1, playerWalking:true, playerWalkPhase:1, dust:[], grain:false, fog:false, vignette:false };
renderFrame(x, view);
const d=x.getImageData(0,0,960,540).data; let n=0;
for(let i=0;i<d.length;i+=4){ if(d[i]!==12&&d[i+1]!==14&&d[i+2]!==18) n++; }
console.log('non-bg pixels', n);
