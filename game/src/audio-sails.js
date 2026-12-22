// Web Audio wrapper that synthesises event sounds and a continuous engine tone.
export class SailAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineNoise = null;
    this.engineNoiseGain = null;
    this.muted = false;
    this.initialized = false;

    // Lazily initialise AudioContext on first user gesture.
    const init = () => { if (!this.initialized) this.ensure(); };
    window.addEventListener('mousedown', init, { once: true });
    window.addEventListener('touchstart', init, { once: true });
    window.addEventListener('keydown', init, { once: true });
  }

  // Bootstrap the AudioContext and master gain node.
  ensure() {
    if (this.initialized) return;
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.initialized = true;
    } catch (e) {
      console.warn('Audio init failed', e);
    }
  }

  // Play a one-shot sound identified by *type*.
  play(type) {
    if (!this.initialized || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.master);

      switch (type) {
        case 'tether': {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(400, t);
          osc.frequency.exponentialRampToValueAtTime(100, t + 0.15);
          gain.gain.setValueAtTime(0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
          osc.start(t);
          osc.stop(t + 0.15);
          break;
        }
        case 'release':
        case 'boost':
        case 'driftboost': {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(200, t);
          osc.frequency.linearRampToValueAtTime(600, t + 0.2);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.25);
          osc.start(t);
          osc.stop(t + 0.25);
          break;
        }
        case 'pickup': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523, t);
          osc.frequency.setValueAtTime(659, t + 0.1);
          gain.gain.setValueAtTime(0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
          osc.start(t);
          osc.stop(t + 0.2);
          break;
        }
        case 'ink': {
          osc.type = 'square';
          osc.frequency.setValueAtTime(100, t);
          osc.frequency.exponentialRampToValueAtTime(50, t + 0.3);
          gain.gain.setValueAtTime(0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
          osc.start(t);
          osc.stop(t + 0.3);
          break;
        }
        case 'shield': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(800, t);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
          osc.start(t);
          osc.stop(t + 0.4);
          break;
        }
        case 'countdown': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, t);
          gain.gain.setValueAtTime(0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
          osc.start(t);
          osc.stop(t + 0.1);
          break;
        }
        case 'go': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, t);
          gain.gain.setValueAtTime(0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
          osc.start(t);
          osc.stop(t + 0.4);
          break;
        }
        case 'lap': {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523, t);
          osc.frequency.setValueAtTime(659, t + 0.15);
          osc.frequency.setValueAtTime(784, t + 0.3);
          gain.gain.setValueAtTime(0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
          osc.start(t);
          osc.stop(t + 0.5);
          break;
        }
        case 'finish': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523, t);
          osc.frequency.setValueAtTime(659, t + 0.15);
          osc.frequency.setValueAtTime(784, t + 0.3);
          osc.frequency.setValueAtTime(1046, t + 0.45);
          gain.gain.setValueAtTime(0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.8);
          osc.start(t);
          osc.stop(t + 0.8);
          break;
        }
        case 'splash': {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(150, t);
          osc.frequency.exponentialRampToValueAtTime(50, t + 0.1);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
          osc.start(t);
          osc.stop(t + 0.15);
          break;
        }
      }
    } catch (e) {
      console.warn('Audio play failed', e);
    }
  }

  // Update the persistent engine drone based on current speed and drift state.
  engine(speed01, drifting) {
    if (!this.initialized || this.muted) return;
    try {
      if (!this.engineOsc) {
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = 'sawtooth';
        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.05;
        this.engineOsc.connect(this.engineGain);
        this.engineGain.connect(this.master);
        this.engineOsc.start();

        // Generate pink-ish noise buffer for engine texture.
        this.engineNoise = this.ctx.createBufferSource();
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.engineNoise.buffer = buf;
        this.engineNoise.loop = true;
        this.engineNoiseGain = this.ctx.createGain();
        this.engineNoiseGain.gain.value = 0.02;
        this.engineNoise.connect(this.engineNoiseGain);
        this.engineNoiseGain.connect(this.master);
        this.engineNoise.start();
      }

      const t = this.ctx.currentTime;
      this.engineOsc.frequency.setTargetAtTime(60 + speed01 * 140, t, 0.1);
      const vol = drifting ? 0.08 : 0.05;
      this.engineGain.gain.setTargetAtTime(vol, t, 0.1);
      this.engineNoiseGain.gain.setTargetAtTime(drifting ? 0.04 : 0.02, t, 0.1);
    } catch (e) {
      console.warn('Audio engine failed', e);
    }
  }

  // Toggle global mute/unmute.
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime, 0.1);
    }
  }
}
