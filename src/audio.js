class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _playTone({ type = "sine", startFreq, endFreq, duration = 0.08, volume = 0.12 }) {
    if (this.muted) return;
    this._ensureCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  shoot() {
    this._playTone({ type: "triangle", startFreq: 540, endFreq: 180, duration: 0.06, volume: 0.09 });
  }

  enemyShoot() {
    this._playTone({ type: "sawtooth", startFreq: 260, endFreq: 110, duration: 0.08, volume: 0.05 });
  }

  hit() {
    this._playTone({ type: "square", startFreq: 220, endFreq: 90, duration: 0.05, volume: 0.06 });
  }

  kill() {
    this._playTone({ type: "sawtooth", startFreq: 190, endFreq: 45, duration: 0.14, volume: 0.12 });
  }

  playerHurt() {
    this._playTone({ type: "sawtooth", startFreq: 150, endFreq: 55, duration: 0.18, volume: 0.18 });
  }

  dash() {
    this._playTone({ type: "sine", startFreq: 280, endFreq: 620, duration: 0.1, volume: 0.08 });
  }

  melee() {
    this._playTone({ type: "triangle", startFreq: 320, endFreq: 110, duration: 0.09, volume: 0.12 });
  }

  emptyClick() {
    this._playTone({ type: "square", startFreq: 140, endFreq: 90, duration: 0.03, volume: 0.06 });
  }

  pickup() {
    this._playTone({ type: "sine", startFreq: 520, endFreq: 880, duration: 0.12, volume: 0.1 });
  }

  levelUp() {
    if (this.muted) return;
    this._playTone({ type: "triangle", startFreq: 440, endFreq: 660, duration: 0.12, volume: 0.1 });
    setTimeout(() => {
      this._playTone({ type: "triangle", startFreq: 660, endFreq: 880, duration: 0.16, volume: 0.1 });
    }, 90);
  }

  busHorn() {
    if (this.muted) return;
    this._playTone({ type: "sawtooth", startFreq: 130, endFreq: 125, duration: 0.25, volume: 0.12 });
    setTimeout(() => {
      this._playTone({ type: "sawtooth", startFreq: 165, endFreq: 160, duration: 0.35, volume: 0.12 });
    }, 220);
  }

  chestOpen() {
    if (this.muted) return;
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => {
        this._playTone({ type: "sine", startFreq: f, endFreq: f * 1.04, duration: 0.14, volume: 0.09 });
      }, i * 60);
    });
  }

  buildWood() {
    this._playTone({ type: "triangle", startFreq: 180, endFreq: 95, duration: 0.07, volume: 0.14 });
  }

  shieldDrink() {
    this._playTone({ type: "sine", startFreq: 360, endFreq: 720, duration: 0.18, volume: 0.1 });
  }

  bossRoar() {
    this._playTone({ type: "sawtooth", startFreq: 110, endFreq: 55, duration: 0.4, volume: 0.16 });
  }

  victory() {
    if (this.muted) return;
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => {
        this._playTone({ type: "triangle", startFreq: f, endFreq: f, duration: 0.22, volume: 0.12 });
      }, i * 110);
    });
  }
}

export const sfx = new SoundFX();
