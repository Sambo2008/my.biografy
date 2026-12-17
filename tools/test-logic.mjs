import { createCanvas } from '@napi-rs/canvas';
globalThis.createCanvas = createCanvas;
const { GameState } = await import('../game/js/game/state.js');
const { DialogueRunner, validateDialogue } = await import('../game/js/game/dialogue.js');
const { DIALOGUES, PHONE_THREADS } = await import('../game/js/data/dialogues.js');
const { NOTES } = await import('../game/js/data/notes.js');

let errors = [];
for (const d of Object.values(DIALOGUES)) errors.push(...validateDialogue(d));
console.log('dialogue errors:', errors.length, errors);

// Artyom choices
for (const choice of [0, 1]) {
  const s = new GameState();
  const game = { state: s, toast(){}, setFlag(k,v){s.setFlag(k,v)}, unlockNote(id){s.unlockNote(id)}, getFlag(k,f){return s.getFlag(k,f)} };
  const r = new DialogueRunner(game, DIALOGUES.artyom);
  r.enter();
  console.log('artyom start:', r.node.speaker, '| choices', r.choices.map(c=>c.text));
  r.choose(choice);
  console.log(' ->', r.node.speaker, r.node.text);
  r.advance();
  console.log(' -> finished', r.finished, 'choice', s.getChoice('artyom_reply'));
}
// Vera
for (const choice of [0,1,2]) {
  const s = new GameState();
  const game = { state: s, toast(){}, setFlag(k,v){s.setFlag(k,v)}, unlockNote(id){s.unlockNote(id)}, getFlag(k,f){return s.getFlag(k,f)} };
  const r = new DialogueRunner(game, DIALOGUES.vera);
  r.enter(); r.advance();
  console.log('vera choices', r.choices.map(c=>c.text));
  r.choose(choice);
  r.advance();
  r.advance();
  console.log(' vera end', r.finished, 'trust', s.getFlag('vera_trust'), 'notes', [...s.notes]);
}
// Master loop
{
  const s = new GameState();
  const game = { state: s, toast(){}, setFlag(k,v){s.setFlag(k,v)}, unlockNote(id){s.unlockNote(id)}, getFlag(k,f){return s.getFlag(k,f)} };
  const r = new DialogueRunner(game, DIALOGUES.master);
  r.enter();
  console.log('master start', r.node.text, 'choices', r.choices.map(c=>c.text));
  r.choose(1); r.advance();
  console.log('q2 next choices', r.choices.map(c=>c.text));
  r.choose(0); r.advance();
  console.log('back choices', r.choices.map(c=>c.text));
  r.choose(0); r.advance();
  console.log('back choices', r.choices.map(c=>c.text));
  r.choose(1);
  console.log('finished', r.finished, 'notes', [...s.notes]);
}
console.log('notes', Object.keys(NOTES).length, 'threads', Object.keys(PHONE_THREADS).length);
