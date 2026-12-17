const KEY_ACTIONS = {
  KeyE: 'interact',
  Space: 'interact',
  KeyQ: 'player',
  KeyL: 'lamp',
  KeyT: 'phone',
  KeyN: 'notebook',
  Escape: 'pause',
  Enter: 'start',
  Digit1: 'choice1',
  Digit2: 'choice2',
  Digit3: 'choice3',
  Digit4: 'choice4',
};

const MOVE_KEYS = new Set(['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight']);

export class Input {
  constructor() {
    this.keys = new Set();
    this.prevKeys = new Set();
    this._pressed = new Set();
    this.gamepad = null;
    this.prevButtons = new Set();
    this._padMove = 0;
    this._padInteract = false;
    this._padLamp = false;
    this._padPhone = false;
    this._padNotebook = false;
    this._padPause = false;
    this._padPlayer = false;
    this._padButtons = new Set();
  }

  onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'Escape' && this._pressed.has('pause')) {
      // Escape is handled once per press.
    }
  }

  onKeyUp(e) {
    this.keys.delete(e.code);
  }

  clear() {
    this.keys.clear();
    this.prevKeys.clear();
    this._pressed.clear();
  }

  get interact() {
    return this.keys.has('KeyE') || this.keys.has('Space') || this._padInteract;
  }

  get move() {
    let v = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) v -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) v += 1;
    v += this._padMove;
    return Math.max(-1, Math.min(1, v));
  }

  consume() {
    this._pressed = new Set();
    for (const code of this.keys) {
      if (!this.prevKeys.has(code)) {
        const action = KEY_ACTIONS[code];
        if (action) this._pressed.add(action);
      }
    }
    this.prevKeys = new Set(this.keys);
    this.pollGamepad();
    for (const action of this._padActions()) this._pressed.add(action);
    this._padActions = () => [];
    return this._pressed;
  }

  _padActions() {
    const out = [];
    const g = this.gamepad;
    if (!g) return out;
    if (g.buttons[0]?.pressed && !this.prevButtons.has(0)) out.push('interact');
    if (g.buttons[3]?.pressed && !this.prevButtons.has(3)) out.push('player');
    if (g.buttons[2]?.pressed && !this.prevButtons.has(2)) out.push('lamp');
    if (g.buttons[4]?.pressed && !this.prevButtons.has(4)) out.push('phone');
    if (g.buttons[5]?.pressed && !this.prevButtons.has(5)) out.push('notebook');
    if (g.buttons[9]?.pressed && !this.prevButtons.has(9)) out.push('pause');
    this.prevButtons = new Set();
    for (let i = 0; i < g.buttons.length; i++) if (g.buttons[i]?.pressed) this.prevButtons.add(i);
    return out;
  }

  pollGamepad() {
    const pads = navigator?.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of pads) if (p && p.connected) { pad = p; break; }
    this.gamepad = pad;
    if (!pad) {
      this._padMove = 0;
      this._padInteract = false;
      this._padLamp = false;
      this._padPhone = false;
      this._padNotebook = false;
      this._padPause = false;
      this._padPlayer = false;
      return;
    }
    const ax = pad.axes[0] || 0;
    const ay = pad.axes[1] || 0;
    this._padMove = Math.abs(ax) < 0.18 ? 0 : Math.sign(ax) * Math.min(1, (Math.abs(ax) - 0.18) / 0.6);
    this._padInteract = !!pad.buttons[0]?.pressed;
    this._padPlayer = !!pad.buttons[3]?.pressed;
    this._padLamp = !!pad.buttons[2]?.pressed;
    this._padPhone = !!pad.buttons[4]?.pressed;
    this._padNotebook = !!pad.buttons[5]?.pressed;
    this._padPause = !!pad.buttons[9]?.pressed;
  }

  get interactPressed() { return this._pressed.has('interact'); }
  get playerPressed() { return this._pressed.has('player'); }
  get lampPressed() { return this._pressed.has('lamp'); }
  get phonePressed() { return this._pressed.has('phone'); }
  get notebookPressed() { return this._pressed.has('notebook'); }
  get pausePressed() { return this._pressed.has('pause'); }
  get startPressed() { return this._pressed.has('start'); }
  get choice1Pressed() { return this._pressed.has('choice1'); }
  get choice2Pressed() { return this._pressed.has('choice2'); }
  get choice3Pressed() { return this._pressed.has('choice3'); }
  get choice4Pressed() { return this._pressed.has('choice4'); }
}
