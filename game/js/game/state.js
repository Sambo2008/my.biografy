import { NOTES } from '../data/notes.js';

export class GameState {
  constructor() {
    this.flags = Object.create(null);
    this.notes = new Set();
    this.items = new Set();
    this.choices = Object.create(null);
    this.stats = { switches: 0, muteContacts: 0 };
    this.time = { hour: 7, minute: 2 };
    this.reset();
  }

  reset() {
    this.flags = Object.create(null);
    this.notes = new Set();
    this.items = new Set();
    this.choices = Object.create(null);
    this.stats = { switches: 0, muteContacts: 0 };
    this.time = { hour: 7, minute: 2 };
    this.flags.started = false;
    this.flags.alarmStopped = false;
    this.flags.brushed = false;
    this.flags.phoneOpened = false;
    this.flags.radioInspected = false;
    this.flags.radioNight = false;
    this.flags.slept = false;
    this.flags.stillApartment = false;
    this.flags.stillHallway = false;
    this.flags.lightsOn = false;
    this.flags.ended = false;
  }

  setFlag(key, value = true) {
    this.flags[key] = value;
  }

  getFlag(key, fallback = null) {
    const v = this.flags[key];
    return v === undefined ? fallback : v;
  }

  hasItem(item) {
    return this.items.has(item);
  }

  addItem(item) {
    this.items.add(item);
  }

  removeItem(item) {
    this.items.delete(item);
  }

  unlockNote(id) {
    if (NOTES[id]) this.notes.add(id);
  }

  hasNote(id) {
    return this.notes.has(id);
  }

  setChoice(key, value) {
    this.choices[key] = value;
  }

  getChoice(key) {
    return this.choices[key];
  }
}
