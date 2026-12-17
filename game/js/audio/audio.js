// Procedural ambience: rain, room tone, tape hiss, transformer drone and
// the low mechanical sounds of switching worlds. No external audio files.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this._muted = false;
    this.world = 'real';
    this.time = 'night';
    this.ready = false;
    this._noise = null;
    this._rain = null;
    this._rainGain = null;
    this._hiss = null;
    this._hissGain = null;
    this._drone = null;
    this._droneGain = null;
    this._stillDrone = null;
    this._stillGain = null;
    this._whisperTimer = null;
    this._initialized = false;
  }

  get muted() { return this._muted; }

  async init() {
    if (this._initialized) return;
    this._initialized = true;
    const Ctx = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!Ctx) return;
    try {
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this._muted ? 0 : 0.7;
      this.master.connect(this.ctx.destination);
      this._noise = this._makeNoise(2.4);
      this._buildAmbience();
      this.ready = true;
    } catch {
      this.ready = false;
    }
  }

  async resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch { /* ignore */ }
    }
  }

  _makeNoise(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.62 + white * 0.38;
      data[i] = last * 0.8;
    }
    return buffer;
  }

  _noiseSource() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise;
    src.loop = true;
    return src;
  }

  _buildAmbience() {
    // Rain
    this._rain = this._noiseSource();
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1500;
    rainFilter.Q.value = 0.55;
    this._rainGain = this.ctx.createGain();
    this._rainGain.gain.value = 0.05;
    this._rain.connect(rainFilter).connect(this._rainGain).connect(this.master);
    this._rain.start();

    // Low hiss
    this._hiss = this._noiseSource();
    const hissFilter = this.ctx.createBiquadFilter();
    hissFilter.type = 'highpass';
    hissFilter.frequency.value = 5200;
    this._hissGain = this.ctx.createGain();
    this._hissGain.gain.value = 0.006;
    this._hiss.connect(hissFilter).connect(this._hissGain).connect(this.master);
    this._hiss.start();

    // Room tone
    const drone = this.ctx.createGain();
    drone.gain.value = 0.012;
    drone.connect(this.master);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180;
    lp.connect(drone);
    this._drone = lp;
    this._droneGain = drone;
    [55, 82.5, 110].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (i - 1) * 3;
      const g = this.ctx.createGain();
      g.gain.value = i === 0 ? 0.7 : 0.25;
      osc.connect(g).connect(lp);
      osc.start();
    });

    // Still drone
    const still = this.ctx.createGain();
    still.gain.value = 0.0001;
    still.connect(this.master);
    const stillLp = this.ctx.createBiquadFilter();
    stillLp.type = 'lowpass';
    stillLp.frequency.value = 260;
    stillLp.connect(still);
    this._stillDrone = stillLp;
    this._stillGain = still;
    [41.2, 61.7, 82.4].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = -4 + i * 5;
      const g = this.ctx.createGain();
      g.gain.value = i === 0 ? 0.18 : 0.1;
      osc.connect(g).connect(stillLp);
      osc.start();
    });
  }

  setWorld(world) {
    this.world = world;
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const still = world === 'still';
    this._stillGain.gain.cancelScheduledValues(t);
    this._stillGain.gain.setTargetAtTime(still ? 0.035 : 0.0001, t, 0.7);
    this._rainGain.gain.setTargetAtTime(still ? 0.035 : 0.055, t, 0.7);
    this._hissGain.gain.setTargetAtTime(still ? 0.012 : 0.006, t, 0.7);
    if (still) this._scheduleWhisper();
    else this._clearWhisper();
  }

  setTime(time) {
    this.time = time;
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._rainGain.gain.setTargetAtTime(time === 'night' ? 0.045 : 0.05, t, 0.8);
  }

  _scheduleWhisper() {
    this._clearWhisper();
    const delay = 5000 + Math.random() * 9000;
    this._whisperTimer = setTimeout(() => {
      this._whisper();
      this._scheduleWhisper();
    }, delay);
  }

  _clearWhisper() {
    if (this._whisperTimer) {
      clearTimeout(this._whisperTimer);
      this._whisperTimer = null;
    }
  }

  _whisper() {
    if (!this.ready || this.world !== 'still') return;
    try {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noise;
      src.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100 + Math.random() * 1400;
      bp.Q.value = 3 + Math.random() * 3;
      const g = this.ctx.createGain();
      const dur = 1.2 + Math.random() * 2.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = (Math.random() * 2 - 1) * 0.8;
        src.connect(bp).connect(g).connect(pan).connect(this.master);
      } else {
        src.connect(bp).connect(g).connect(this.master);
      }
      src.start(t);
      src.stop(t + dur + 0.1);
    } catch { /* ignore */ }
  }

  switchWorld() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    // tape transport
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(180, t + 0.45);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.7);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.7);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.06, t + 0.05);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    osc.connect(og).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.9);
  }

  night() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._rainGain.gain.setTargetAtTime(0.045, t, 0.5);
  }

  click(vol = 0.2) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.02 * vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  thud() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.4);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.65);
  }

  shutter() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(hp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.15);
  }

  door() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  radioOn() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 1.5);
  }

  lamp(on) {
    this.click(on ? 0.15 : 0.1);
  }

  fuse() {
    this.click(0.35);
    this.thud();
  }

  end() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(0.08, t, 0.8);
  }

  toggleMute() {
    this._muted = !this._muted;
    if (this.ready) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this._muted ? 0 : 0.7, t, 0.08);
    }
    return this._muted;
  }

  pause() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(0.18, t, 0.2);
  }

  resumeAmbience() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this._muted ? 0 : 0.7, t, 0.2);
  }
}
