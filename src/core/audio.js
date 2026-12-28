// Efectos de sonido 100% sintetizados con Web Audio API (sin archivos externos).

class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  init(muted = false) {
    this.muted = Boolean(muted);
  }

  /** Debe llamarse desde un gesto del usuario (click / tecla / toque). */
  unlock() {
    if (this.muted) {
      // Aun así creamos el contexto para poder activar el sonido al desilenciar.
    }
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.85;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    } catch (err) {
      console.warn('[Nanolu] Web Audio no disponible.', err);
      return false;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (!this.ctx) {
      if (!this.muted) this.unlock();
      return;
    }
    if (!this.muted && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    try {
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, now, 0.025);
    } catch {
      this.master.gain.value = this.muted ? 0 : 0.85;
    }
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) this.unlock();
    if (!this.ctx || !this.master) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  _tone({ freq = 440, endFreq = freq, dur = 0.15, type = 'sine', vol = 0.15, delay = 0, attack = 0.008 }) {
    if (!this._ready()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(attack, dur * 0.5));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    } catch {
      /* silencio */
    }
  }

  _noise({ dur = 0.2, vol = 0.12, delay = 0, freq = 1200, endFreq = freq, q = 0.8, filter = 'lowpass' }) {
    if (!this._ready()) return;
    try {
      if (!this.noiseBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 1.0);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;
      }
      const t0 = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = filter;
      flt.Q.value = q;
      flt.frequency.setValueAtTime(Math.max(30, freq), t0);
      if (endFreq !== freq) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
      }
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(gain);
      gain.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.04);
    } catch {
      /* silencio */
    }
  }

  _notes(notes, { dur = 0.14, gap = 0.09, type = 'triangle', vol = 0.14, delay = 0 } = {}) {
    notes.forEach((freq, i) => {
      this._tone({ freq, dur, type, vol, delay: delay + i * gap });
    });
  }

  play(name, opts = {}) {
    if (this.muted) return;
    switch (name) {
      case 'click':
        this._tone({ freq: 700, endFreq: 930, dur: 0.06, type: 'sine', vol: 0.07 });
        break;
      case 'jump':
        this._tone({ freq: 300, endFreq: 660, dur: 0.17, type: 'triangle', vol: 0.17 });
        this._tone({ freq: 600, endFreq: 1100, dur: 0.1, type: 'sine', vol: 0.05, delay: 0.02 });
        break;
      case 'land':
        this._tone({ freq: 175, endFreq: 90, dur: 0.1, type: 'sine', vol: 0.15 });
        this._noise({ dur: 0.06, vol: 0.05, freq: 450 });
        break;
      case 'berry':
        this._notes([680, 920, 1220], { dur: 0.1, gap: 0.055, type: 'sine', vol: 0.12 });
        break;
      case 'heart':
        this._notes([523, 659, 784, 1046], { dur: 0.12, gap: 0.07, type: 'sine', vol: 0.12 });
        break;
      case 'coin': {
        const base = 1250 * (opts.pitch || 1);
        this._tone({ freq: base, endFreq: base * 1.26, dur: 0.065, type: 'triangle', vol: 0.1 });
        this._tone({ freq: base * 1.5, endFreq: base * 1.7, dur: 0.11, type: 'sine', vol: 0.09, delay: 0.045 });
        break;
      }
      case 'combo':
        this._notes([880, 1109, 1319, 1760], { dur: 0.1, gap: 0.05, type: 'triangle', vol: 0.1 });
        break;
      case 'trick':
        this._notes([523, 659, 880, 1175], { dur: 0.11, gap: 0.055, type: 'triangle', vol: 0.12 });
        this._noise({ dur: 0.2, vol: 0.035, freq: 4500, filter: 'highpass' });
        break;
      case 'ramp':
        this._tone({ freq: 300, endFreq: 920, dur: 0.28, type: 'triangle', vol: 0.16 });
        this._noise({ dur: 0.16, vol: 0.05, freq: 2600, filter: 'highpass' });
        break;
      case 'slide':
        this._noise({ dur: 0.24, vol: 0.1, freq: 1100, endFreq: 420, q: 0.9, filter: 'bandpass' });
        break;
      case 'crash':
        this._noise({ dur: 0.24, vol: 0.17, freq: 520, endFreq: 160 });
        this._tone({ freq: 320, endFreq: 95, dur: 0.34, type: 'triangle', vol: 0.18 });
        this._tone({ freq: 130, endFreq: 70, dur: 0.16, type: 'square', vol: 0.055, delay: 0.02 });
        break;
      case 'zap':
        this._tone({ freq: 220, endFreq: 880, dur: 0.16, type: 'sawtooth', vol: 0.07 });
        this._tone({ freq: 660, endFreq: 1320, dur: 0.12, type: 'triangle', vol: 0.1, delay: 0.04 });
        break;
      case 'turbo':
        this._tone({ freq: 180, endFreq: 1080, dur: 0.5, type: 'sawtooth', vol: 0.075 });
        this._tone({ freq: 360, endFreq: 1440, dur: 0.45, type: 'triangle', vol: 0.1, delay: 0.04 });
        this._notes([659, 880, 1109, 1319], { dur: 0.12, gap: 0.065, type: 'triangle', vol: 0.11, delay: 0.12 });
        this._noise({ dur: 0.45, vol: 0.06, freq: 2200, endFreq: 6000, filter: 'highpass' });
        break;
      case 'boxShake':
        this._tone({ freq: 520, endFreq: 380, dur: 0.07, type: 'triangle', vol: 0.08 });
        break;
      case 'boxOpen': {
        const rarity = opts.rarity || 'comun';
        this._noise({ dur: 0.14, vol: 0.16, freq: 1800, endFreq: 500, q: 1.1, filter: 'bandpass' });
        this._notes([523, 659, 784, 1046], { dur: 0.16, gap: 0.075, type: 'triangle', vol: 0.15, delay: 0.06 });
        if (rarity === 'raro' || rarity === 'epico' || rarity === 'legendario') {
          this._notes([1319, 1568, 2093], { dur: 0.15, gap: 0.06, type: 'sine', vol: 0.11, delay: 0.36 });
        }
        if (rarity === 'epico' || rarity === 'legendario') {
          this._notes([262, 330, 392], { dur: 0.5, gap: 0.02, type: 'triangle', vol: 0.09, delay: 0.45 });
        }
        if (rarity === 'legendario') {
          this._notes([1568, 1976, 2349, 2637, 3136], { dur: 0.25, gap: 0.07, type: 'sine', vol: 0.09, delay: 0.55 });
          this._noise({ dur: 0.8, vol: 0.045, freq: 5200, filter: 'highpass', delay: 0.5 });
        }
        break;
      }
      case 'fanfare':
        this._notes([523, 659, 784, 1046], { dur: 0.3, gap: 0.12, type: 'triangle', vol: 0.15 });
        this._notes([262, 330, 392, 523], { dur: 0.34, gap: 0.12, type: 'sine', vol: 0.09, delay: 0.02 });
        this._tone({ freq: 1046, endFreq: 1568, dur: 0.5, type: 'triangle', vol: 0.14, delay: 0.5 });
        this._noise({ dur: 0.5, vol: 0.04, freq: 5000, filter: 'highpass', delay: 0.48 });
        break;
      case 'finish':
        this._notes([523, 659, 784, 1046, 1318, 1568], { dur: 0.3, gap: 0.105, type: 'triangle', vol: 0.15 });
        this._notes([262, 330, 392, 523, 659, 784], { dur: 0.34, gap: 0.105, type: 'sine', vol: 0.085, delay: 0.02 });
        this._tone({ freq: 1568, endFreq: 2093, dur: 0.55, type: 'triangle', vol: 0.13, delay: 0.65 });
        this._noise({ dur: 0.65, vol: 0.045, freq: 5200, filter: 'highpass', delay: 0.62 });
        break;
      case 'unlock':
        this._notes([659, 880, 1175, 1568], { dur: 0.18, gap: 0.085, type: 'triangle', vol: 0.14 });
        this._noise({ dur: 0.35, vol: 0.035, freq: 4800, filter: 'highpass', delay: 0.12 });
        break;
      case 'record':
        this._notes([784, 988, 1175, 1568, 1976], { dur: 0.22, gap: 0.085, type: 'triangle', vol: 0.13, delay: 0.25 });
        break;
      case 'fail':
        this._notes([440, 392, 330, 262], { dur: 0.3, gap: 0.14, type: 'sine', vol: 0.12 });
        break;
      case 'pause':
        this._tone({ freq: 520, endFreq: 380, dur: 0.14, type: 'sine', vol: 0.1 });
        break;
      case 'resume':
        this._tone({ freq: 420, endFreq: 700, dur: 0.14, type: 'sine', vol: 0.1 });
        break;
      default:
        break;
    }
  }
}

export const audio = new AudioManager();
