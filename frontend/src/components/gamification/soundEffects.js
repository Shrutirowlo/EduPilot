// Web Audio API Procedural Synthesizer for EduMindAI Gamification
// Lightweight, zero-dependency, works offline without external audio files

class SoundSynthesizer {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
  }

  // Soft tone generator
  _playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.08) {
    if (!this.enabled) return;
    try {
      this._initContext();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      // Audio autoplay policy or device without audio
    }
  }

  // Focus Quest start notification: ascending harmonic chime
  playFocusStart() {
    if (!this.enabled) return;
    const notes = [440, 554.37, 659.25]; // A4, C#5, E5
    notes.forEach((freq, idx) => {
      setTimeout(() => this._playTone(freq, 'sine', 0.25, 0.07), idx * 100);
    });
  }

  // Focus Quest completed: triumphant triad
  playFocusComplete() {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      setTimeout(() => this._playTone(freq, 'triangle', 0.35, 0.09), idx * 120);
    });
  }

  // Break start: calm dual bell
  playBreakBell() {
    if (!this.enabled) return;
    this._playTone(392, 'sine', 0.4, 0.08); // G4
    setTimeout(() => this._playTone(587.33, 'sine', 0.5, 0.06), 180); // D5
  }

  // Daily goal achieved / Level up celebration
  playCelebration() {
    if (!this.enabled) return;
    const arpeggio = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    arpeggio.forEach((f, i) => {
      setTimeout(() => this._playTone(f, 'sine', 0.22, 0.08), i * 70);
    });
  }

  // Game action: card flip / move
  playCardFlip() {
    this._playTone(480, 'triangle', 0.06, 0.05);
  }

  // Game action: match pair / snake eat / tile merge
  playScorePoint() {
    this._playTone(620, 'sine', 0.08, 0.07);
    setTimeout(() => this._playTone(840, 'sine', 0.1, 0.07), 50);
  }

  // Game over sound
  playGameOver() {
    if (!this.enabled) return;
    const notes = [330, 293.66, 261.63, 220];
    notes.forEach((freq, idx) => {
      setTimeout(() => this._playTone(freq, 'sawtooth', 0.18, 0.04), idx * 100);
    });
  }
}

export const soundEffects = new SoundSynthesizer();
