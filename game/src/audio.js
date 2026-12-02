// WebAudio-synthesized sound effects for Zeronom's Garden. No audio files.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _noise(dur, vol, when = 0, freq = 1800) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t0);
  }

  // Short low pop when a seed goes into the soil.
  plant() {
    this.ensure();
    this._tone(320, 0.14, 'sine', 0.22, 0, 140);
  }

  // Splashy noise burst for the watering can.
  water() {
    this.ensure();
    this._noise(0.28, 0.25, 0, 2400);
    this._noise(0.2, 0.14, 0.07, 1200);
  }

  // Two-note chime when a ripe crop is picked.
  harvest() {
    this.ensure();
    this._tone(660, 0.12, 'triangle', 0.22);
    this._tone(880, 0.18, 'triangle', 0.22, 0.09);
  }

  // Bright ping when coins land.
  coin() {
    this.ensure();
    this._tone(1320, 0.16, 'sine', 0.18);
    this._tone(1760, 0.2, 'sine', 0.14, 0.07);
  }

  // Four-note jingle when a day ends.
  dayEnd() {
    this.ensure();
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this._tone(f, 0.16, 'triangle', 0.18, i * 0.11));
  }

  // Soft thud for the shovel.
  dig() {
    this.ensure();
    this._noise(0.16, 0.2, 0, 500);
    this._tone(140, 0.12, 'sine', 0.16, 0, 70);
  }

  // Dull buzz for an action that cannot be done.
  error() {
    this.ensure();
    this._tone(160, 0.16, 'square', 0.08, 0, 110);
  }
}
