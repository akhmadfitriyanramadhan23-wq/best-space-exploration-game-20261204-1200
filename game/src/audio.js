// WebAudio synth for THE EMBERLINE EXPEDITION: every sound is an oscillator
// shaped in code — no audio files, no network. M toggles mute.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.16;
        this.master.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.16;
    return this.muted;
  }

  blip(freq, dur, type = 'sine', slide = 0, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0.9, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** One game event -> its sound. Called by main.js after each step. */
  play(event) {
    this.ensure();
    if (!this.ctx || this.muted) return;
    switch (event) {
      case 'shoot':
        this.blip(880, 0.09, 'square', -520);
        break;
      case 'survey':
        this.blip(523, 0.14, 'sine', 0);
        this.blip(784, 0.2, 'sine', 0, 0.12);
        this.blip(1046, 0.28, 'sine', 0, 0.24);
        break;
      case 'damage':
        this.blip(140, 0.25, 'sawtooth', -60);
        break;
      case 'kill':
        this.blip(320, 0.12, 'triangle', 240);
        break;
      case 'flare':
        this.blip(220, 0.5, 'sawtooth', 180);
        this.blip(110, 0.5, 'sawtooth', 90, 0.1);
        break;
      case 'mite':
        this.blip(180, 0.18, 'square', 120);
        break;
      case 'sell':
        this.blip(660, 0.1, 'sine', 0);
        this.blip(990, 0.16, 'sine', 0, 0.09);
        break;
      case 'buy':
        this.blip(440, 0.12, 'triangle', 220);
        break;
      case 'jump':
        this.blip(196, 0.5, 'sine', 392);
        this.blip(392, 0.5, 'sine', 392, 0.15);
        break;
      case 'win':
        [523, 659, 784, 1046].forEach((f, i) => this.blip(f, 0.35, 'sine', 0, i * 0.16));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((f, i) => this.blip(f, 0.4, 'triangle', 0, i * 0.18));
        break;
      default:
        break;
    }
  }
}
