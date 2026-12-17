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
game.openDialogue = (id, cb) => { console.log('dialogue', id); cb && cb(); };
game.start();
let s = game.scene;
console.log('start', s.location, s.world, s.player.x, s.getPrompt());
s.player.x = 355; s.handleInteract(); console.log('alarm', state.getFlag('alarmStopped'));
s.player.x = 497; s.handleInteract();
for (let i=0;i<30;i++) s.update(0.05, {...input, interact:true});
console.log('brushed', state.getFlag('brushed'));
s.player.x = 812; s.handleInteract(); game.setOverlay(null);
s.player.x = 1330; s.handleInteract();
console.log('has player', state.hasItem('player'), 'note', state.hasNote('player'));
s.player.x = 1438; s.handleInteract(); game.update(0.8);
console.log('hallway', game.scene.location, game.scene.world, game.scene.player.x);
s = game.scene; s.player.x = 960; s.handleInteract();
console.log('vera', state.getFlag('veraSpoken'), state.hasItem('radio'));
s.player.x = 1350; s.handleInteract(); game.update(0.8);
console.log('back apt', game.scene.location, state.hasItem('radio'));
s = game.scene; s.player.x = 1120; s.handleInteract(); console.log('radio note', state.hasNote('radio'));
s.player.x = 200; s.handleInteract(); game.update(1.6);
console.log('night', s.timeOfDay, s.props.clock, state.getFlag('night'));
// to still apartment
s.player.x = 700; s.handlePlayerSwitch(); game.update(1.1);
console.log('still apt', game.scene.world, game.scene.location, 'switches', state.stats.switches);
s = game.scene; console.log('targets', s.cameraTargets().map(t=>t.note));
// exit still apartment to still hallway
s.player.x = 1438; s.handleInteract(); game.update(0.8);
console.log('still hallway', game.scene.location, game.scene.world, 'mute', !!game.scene.entities.mute);
// take fuse
s = game.scene; s.player.x = 456; console.log('fuse prompt', s.getPrompt()); s.handleInteract();
console.log('fuse', state.hasItem('fuse'), state.hasNote('fuse'));
// switch at window to reality hallway
s.player.x = 300; s.handlePlayerSwitch(); game.update(1.1);
console.log('real hallway', game.scene.location, game.scene.world);
// install
s = game.scene; s.player.x = 456; console.log('install prompt', s.getPrompt()); s.handleInteract();
console.log('lights', state.getFlag('lightsOn'), state.getFlag('fuseInstalled'));
// listen
s.player.x = 1350; console.log('listen prompt', s.getPrompt()); s.handleInteract();
game.update(1.4);
console.log('ended', game.ended);
// reverse path check
