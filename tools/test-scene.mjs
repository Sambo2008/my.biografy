import { createCanvas } from '@napi-rs/canvas';
globalThis.createCanvas = createCanvas;
const { GameState } = await import('../game/js/game/state.js');
const { ApartmentScene, HallwayScene } = await import('../game/js/game/scenes.js');

function makeGame(state) {
  return {
    state,
    time: 0,
    audio: { click(){}, setWorld(){}, setTime(){}, switchWorld(){}, night(){}, thud(){}, door(){}, fuse(){} },
    toast(msg){ console.log('toast:', msg); },
    openPhone(){}, openDialogue(){}, goTo(){}, switchWorld(){ console.log('SWITCH'); }, startNightSequence(){}, muteContact(){ console.log('MUTE CONTACT'); }, endSequence(){}, takePhoto(){}, closeCamera(){}, setOverlay(){},
  };
}
const state = new GameState();
const game = makeGame(state);
const c = createCanvas(960,540); const ctx = c.getContext('2d');

const apt = new ApartmentScene(game, 'real', 'morning');
apt.player.x = 250; apt.setCamera(250);
apt.update(0.016, { move: 0, interact: false });
apt.draw(ctx);
console.log('apartment drawn');
console.log('prompt at 250:', apt.getPrompt());
apt.player.x = 355;
console.log('prompt at alarm:', apt.getPrompt());
apt.handleInteract();
console.log('alarm flag:', state.getFlag('alarmStopped'));
apt.player.x = 497;
apt.handleInteract();
apt.update(0.016, { move: 0, interact: true });
apt.update(0.016, { move: 0, interact: true });
console.log('brushed:', state.getFlag('brushed'), 'prompt:', apt.getPrompt());

const still = new ApartmentScene(game, 'still', 'night');
still.player.x = 1438;
still.update(0.016, { move: 0, interact: false });
console.log('still thin spot:', still.nearThinSpot());
still.handlePlayerSwitch();
console.log('switch count test');

const hall = new HallwayScene(game, 'still', 'night');
hall.player.x = 1420;
for (let i=0;i<30;i++) { hall.update(0.05, { move: 0, interact: false }); }
console.log('mute state', hall.entities.mute.state, hall.entities.mute.x, 'danger', hall.danger);
hall.player.x = hall.entities.mute.x + 40;
hall.player.lamp = false;
hall.update(0.05, { move: 0, interact: false });
console.log('mute hunt?', hall.entities.mute.state, 'danger', hall.danger);
hall.draw(ctx);
console.log('hallway drawn');

const realHall = new HallwayScene(game, 'real', 'night');
realHall.player.x = 1420;
realHall.update(0.016, { move: 0, interact: false });
realHall.draw(ctx);
console.log('real hallway drawn');
