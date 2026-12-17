import { createCanvas } from '@napi-rs/canvas';
globalThis.createCanvas = createCanvas;
const { GameState } = await import('../game/js/game/state.js');
const { Game } = await import('../game/js/game/game.js');
const canvas = createCanvas(960,540); const ctx = canvas.getContext('2d');
const state = new GameState();
const audio = { setWorld(){}, setTime(){}, switchWorld(){}, night(){}, thud(){}, door(){}, fuse(){}, click(){}, radioOn(){}, lamp(){}, end(){} };
const input = { move:0, interact:false, interactPressed:false, playerPressed:false, lampPressed:false, phonePressed:false, notebookPressed:false, pausePressed:false };
const game = new Game(canvas, state, input, audio);
game.ui = { hud:{update(){}}, setOverlay(){}, toast(){}, phone:{show(){}}, dialogue:{show(){}}, notebook:{show(){}}, camera:{show(){}}, pause:{show(){}}, end:{show(){}} };
game.openDialogue = (id, cb) => cb && cb();
game.start();
// to hallway
let s = game.scene; s.player.x = 1438; s.handleInteract(); game.update(0.8);
console.log('hallway', game.scene.location, game.scene.world);
// switch to still hallway
s = game.scene; s.player.x = 300; s.handlePlayerSwitch(); game.update(1.1);
console.log('still hallway', game.scene.location, game.scene.world);
// door back to still apartment
s = game.scene; s.player.x = 1350; s.handleInteract(); game.update(0.8);
console.log('still apt', game.scene.location, game.scene.world);
// switch at window to reality
s = game.scene; s.player.x = 700; s.handlePlayerSwitch(); game.update(1.1);
console.log('real apt', game.scene.location, game.scene.world);
