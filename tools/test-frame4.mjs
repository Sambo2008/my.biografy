import { createCanvas } from '@napi-rs/canvas';
globalThis.createCanvas = createCanvas;
const { renderFrame } = await import('../game/js/render/compose.js');
const { themeFor } = await import('../game/js/render/palette.js');
const { drawMax } = await import('../game/js/render/characters.js');
const c = createCanvas(960,540); const x = c.getContext('2d');
drawMax(x, 480, 466, {world:'real', t:1, facing:1});
renderFrame(x, { room: () => {}, world:'real', time:'night', cameraX:0, t:1, theme: themeFor('real','night'), props:{}, playerX:480, playerFacing:1, playerWalking:true, playerWalkPhase:Math.PI/2, dust:[], grain:false, fog:false, vignette:false });
const d=x.getImageData(0,0,960,540).data;
let n=0; for(let i=0;i<d.length;i+=4){ if(d[i]+d[i+1]+d[i+2]>45) n++; }
console.log('non-bg',n);
for (const [px,py] of [[480,400],[480,350],[480,466]]) { const i=(py*960+px)*4; console.log(px,py,[d[i],d[i+1],d[i+2]]); }
