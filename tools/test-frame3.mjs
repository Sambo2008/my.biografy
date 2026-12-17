import { createCanvas } from '@napi-rs/canvas';
globalThis.createCanvas = createCanvas;
const { renderFrame } = await import('../game/js/render/compose.js');
const { themeFor } = await import('../game/js/render/palette.js');
const c = createCanvas(960,540); const x = c.getContext('2d');
const view = { room: () => {}, world:'real', time:'night', cameraX:480, t:1, theme: themeFor('real','night'), props:{}, playerX:480, playerFacing:1, playerWalking:true, playerWalkPhase:Math.PI/2, dust:[], grain:false, fog:false, vignette:false };
renderFrame(x, view);
const d=x.getImageData(0,0,960,540).data;
for (const [px,py] of [[480,400],[480,350],[480,466],[460,400],[500,400],[480,250]]) {
 const i=(py*960+px)*4; console.log(px,py,[d[i],d[i+1],d[i+2],d[i+3]]);
}
let min=255,max=0; for(let i=0;i<d.length;i+=4){const l=d[i]+d[i+1]+d[i+2]; if(l<min)min=l; if(l>max)max=l;}
console.log('min',min,'max',max);
