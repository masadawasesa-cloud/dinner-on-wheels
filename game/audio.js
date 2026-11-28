// audio.js — every sound is synthesized with WebAudio; the game ships no audio
// files and makes no requests. Sounds start only after the player's first key
// or click, as browsers require. M toggles mute.

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._roll = null;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch { this.ctx = null; }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol = 0.15, freq = 800, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, (dur * this.ctx.sampleRate) | 0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t0);
  }

  click() { this._tone(660, 0.06, 'square', 0.08); }
  gobble() {
    // A proper gobble: a fast warbling burst.
    for (let i = 0; i < 5; i++) this._tone(300 + Math.random() * 90, 0.07, 'sawtooth', 0.10, 180, i * 0.07);
  }
  pedal() { this._noise(0.05, 0.05, 500); }
  brake() { this._noise(0.22, 0.10, 2400); }
  crash() { this._noise(0.18, 0.25, 300); this._tone(120, 0.2, 'triangle', 0.2, 60); }
  spill() { this._noise(0.3, 0.16, 1200); this._tone(880, 0.25, 'sine', 0.10, 220); }
  hop() { this._tone(300, 0.14, 'sine', 0.10, 620); }
  ovenWarn() { this._tone(196, 0.3, 'triangle', 0.12); this._tone(196, 0.3, 'triangle', 0.12, null, 0.36); }
  ovenBlast() { this._noise(0.7, 0.20, 500); this._tone(90, 0.6, 'sawtooth', 0.06, 55); }
  knife() { this._noise(0.08, 0.07, 3400); }
  door() { this._tone(140, 0.25, 'triangle', 0.08, 90); }
  spotted() { this._tone(523, 0.1, 'square', 0.10); this._tone(784, 0.14, 'square', 0.10, null, 0.09); }
  caught() { this._tone(392, 0.2, 'triangle', 0.16); this._tone(311, 0.2, 'triangle', 0.16, null, 0.18); this._tone(233, 0.5, 'triangle', 0.16, null, 0.36); }
  escaped() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this._tone(n, 0.22, 'triangle', 0.14, null, i * 0.11));
  }
  stageClear() { this._tone(659, 0.14, 'triangle', 0.12); this._tone(880, 0.2, 'triangle', 0.12, null, 0.12); }
}
