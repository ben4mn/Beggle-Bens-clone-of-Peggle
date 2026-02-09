const Audio = {
  ctx: null,
  initialized: false,
  pegHitCount: 0,
  muted: false,

  // C4 chromatic scale frequencies
  chromaticScale: [
    261.63, 277.18, 293.66, 311.13, 329.63, 349.23,
    369.99, 392.00, 415.30, 440.00, 466.16, 493.88,
    523.25, 554.37, 587.33, 622.25, 659.25, 698.46,
    739.99, 783.99, 830.61, 880.00, 932.33, 987.77
  ],

  // Ode to Joy melody (note indices into a simple scale, starting from C4)
  odeToJoy: [
    { note: 4, dur: 0.4 }, { note: 4, dur: 0.4 }, { note: 5, dur: 0.4 },
    { note: 7, dur: 0.4 }, { note: 7, dur: 0.4 }, { note: 5, dur: 0.4 },
    { note: 4, dur: 0.4 }, { note: 2, dur: 0.4 }, { note: 0, dur: 0.4 },
    { note: 0, dur: 0.4 }, { note: 2, dur: 0.4 }, { note: 4, dur: 0.4 },
    { note: 4, dur: 0.6 }, { note: 2, dur: 0.2 }, { note: 2, dur: 0.8 },
    { note: 4, dur: 0.4 }, { note: 4, dur: 0.4 }, { note: 5, dur: 0.4 },
    { note: 7, dur: 0.4 }, { note: 7, dur: 0.4 }, { note: 5, dur: 0.4 },
    { note: 4, dur: 0.4 }, { note: 2, dur: 0.4 }, { note: 0, dur: 0.4 },
    { note: 0, dur: 0.4 }, { note: 2, dur: 0.4 }, { note: 4, dur: 0.4 },
    { note: 2, dur: 0.6 }, { note: 0, dur: 0.2 }, { note: 0, dur: 0.8 }
  ],

  // Scale for Ode to Joy (C major starting on C4)
  odeScale: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25],

  init() {
    if (this.initialized) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.initialized = true;
  },

  _playTone(freq, duration, type = 'sine', vol = 0.15, startTime = null) {
    if (!this.initialized || this.muted) return;
    const t = startTime || this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  },

  _playNoise(duration, vol = 0.1) {
    if (!this.initialized || this.muted) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * vol;
    }
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    source.connect(gain);
    gain.connect(this.ctx.destination);
    source.start();
  },

  playPegHit() {
    const idx = clamp(this.pegHitCount, 0, this.chromaticScale.length - 1);
    this._playTone(this.chromaticScale[idx], 0.15, 'sine', 0.12);
    this.pegHitCount++;
  },

  resetPegHitCount() {
    this.pegHitCount = 0;
  },

  playLaunch() {
    this._playTone(200, 0.1, 'triangle', 0.1);
    this._playTone(300, 0.1, 'triangle', 0.08);
  },

  playBounce() {
    this._playTone(150 + Math.random() * 100, 0.05, 'square', 0.04);
  },

  playCatch() {
    this._playTone(523.25, 0.1, 'sine', 0.15);
    this._playTone(659.25, 0.1, 'sine', 0.12);
    this._playTone(783.99, 0.15, 'sine', 0.1);
  },

  playPowerUp() {
    for (let i = 0; i < 5; i++) {
      this._playTone(400 + i * 100, 0.15, 'sine', 0.1, this.ctx.currentTime + i * 0.05);
    }
  },

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.50];
    for (let i = 0; i < notes.length; i++) {
      this._playTone(notes[i], 0.3, 'sine', 0.12, this.ctx.currentTime + i * 0.15);
    }
  },

  playLose() {
    this._playTone(200, 0.4, 'sawtooth', 0.08);
    this._playTone(150, 0.6, 'sawtooth', 0.06, this.ctx.currentTime + 0.3);
  },

  playOdeToJoy() {
    if (!this.initialized || this.muted) return;
    let time = this.ctx.currentTime + 0.1;
    for (const n of this.odeToJoy) {
      const freq = this.odeScale[n.note];
      this._playTone(freq, n.dur * 0.9, 'sine', 0.18, time);
      // Harmony
      this._playTone(freq * 0.5, n.dur * 0.9, 'sine', 0.06, time);
      time += n.dur;
    }
  },

  playFreeBall() {
    const notes = [392, 493.88, 587.33, 783.99];
    for (let i = 0; i < notes.length; i++) {
      this._playTone(notes[i], 0.2, 'sine', 0.12, this.ctx.currentTime + i * 0.1);
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
};
