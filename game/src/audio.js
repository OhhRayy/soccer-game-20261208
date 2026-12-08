// Kickoff Cup — all sound is synthesised with WebAudio, no audio files.
// One job: kick thumps, whistles, the crowd roar and the goal horn.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowdGain = null;
    this.crowdNodes = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.startCrowdBed();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.ctx.suspend();
    if (!this.muted && this.ctx) this.ctx.resume();
    return this.muted;
  }

  // A quiet looping crowd bed: filtered noise that swells on goals.
  startCrowdBed() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0.018;
    src.connect(filter).connect(this.crowdGain).connect(ctx.destination);
    src.start();
    this.crowdNodes = { src, filter };
  }

  crowdSwell(strength) {
    if (!this.ctx || !this.crowdGain) return;
    const t = this.ctx.currentTime;
    this.crowdGain.gain.cancelScheduledValues(t);
    this.crowdGain.gain.setValueAtTime(this.crowdGain.gain.value, t);
    this.crowdGain.gain.linearRampToValueAtTime(0.018 + 0.22 * strength, t + 0.25);
    this.crowdGain.gain.linearRampToValueAtTime(0.018, t + 3.2);
  }

  blip(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  kick(power) {
    // A low thump: sine dropping fast, louder for harder kicks.
    this.blip(150 + 40 * power, 0.12, 'sine', 0.25 + 0.35 * power, 55);
  }

  pass() {
    this.blip(320, 0.07, 'triangle', 0.12, 210);
  }

  whistle(times) {
    // Referee whistle: two or three short peeps at ~2200 Hz.
    if (!this.ctx || this.muted) return;
    for (let i = 0; i < (times || 1); i++) {
      setTimeout(() => this.blip(2250, 0.22, 'square', 0.08), i * 260);
    }
  }

  goalHorn() {
    // A little three-note horn, then the crowd swells.
    this.blip(392, 0.35, 'sawtooth', 0.12);
    setTimeout(() => this.blip(523, 0.35, 'sawtooth', 0.12), 130);
    setTimeout(() => this.blip(659, 0.6, 'sawtooth', 0.14), 260);
    this.crowdSwell(1);
  }

  click() {
    this.blip(660, 0.05, 'square', 0.06);
  }

  bounce() {
    this.blip(180, 0.05, 'sine', 0.08, 90);
  }
}
