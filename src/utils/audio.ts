/**
 * Web Audio API soundscape & SFX synthesizer for ساقطري.
 * Produces peaceful, mysterious harmonic exploration music, soft coastal
 * ambient noise, and responsive tactile puzzle sound effects.
 */
class SaqdriAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private ambientNode: AudioNode | null = null;
  private isMusicPlaying = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVolume = 0.35;
  private sfxVolume = 0.7;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? this.musicVolume * 0.25 : 0;
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume * 0.4 : 0;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public configure(opts: {
    musicEnabled: boolean;
    sfxEnabled: boolean;
    musicVolume: number;
    sfxVolume: number;
  }) {
    this.musicEnabled = opts.musicEnabled;
    this.sfxEnabled = opts.sfxEnabled;
    this.musicVolume = Math.max(0, Math.min(1, opts.musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume));
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        this.musicEnabled ? this.musicVolume * 0.25 : 0,
        this.ctx.currentTime,
        0.15
      );
    }
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(
        this.sfxEnabled ? this.sfxVolume * 0.4 : 0,
        this.ctx.currentTime,
        0.05
      );
    }
    if (this.musicEnabled && !this.isMusicPlaying && this.ctx) {
      this.startAmbientMusic();
    } else if (!this.musicEnabled && this.isMusicPlaying) {
      this.stopAmbientMusic();
    }
  }

  public unlockAndStartMusic() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.musicEnabled && !this.isMusicPlaying) {
      this.startAmbientMusic();
    }
  }

  private startAmbientMusic() {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || this.isMusicPlaying) return;
    this.isMusicPlaying = true;

    // Gentle filtered pink-ish sea breeze ambience
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.25;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.22;
    noise.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(this.musicGain);
    noise.start();
    this.ambientNode = noise;

    // Peaceful Hijaz / coastal island pentatonic notes (Hz)
    const scale = [196.0, 220.0, 233.08, 293.66, 329.63, 392.0, 440.0];
    let step = 0;

    const playNote = () => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const freq = scale[(step * 2 + (step % 3)) % scale.length];
      step++;

      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.16, now + 0.6);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

      osc.connect(noteGain);
      noteGain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 3.6);
    };

    playNote();
    this.musicTimer = window.setInterval(playNote, 2800);
  }

  public stopAmbientMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ambientNode && 'stop' in this.ambientNode) {
      try {
        (this.ambientNode as AudioBufferSourceNode).stop();
      } catch {
        // Ignore already stopped
      }
      this.ambientNode = null;
    }
  }

  public playTap() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.06);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCorrect() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.075);
      g.gain.setValueAtTime(0.001, now + idx * 0.075);
      g.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.075 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.075 + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 0.48);
    });
  }

  public playWrong() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.22);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playVictory() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      g.gain.setValueAtTime(0.001, now + idx * 0.09);
      g.gain.exponentialRampToValueAtTime(0.26, now + idx * 0.09 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.72);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.75);
    });
  }

  public playWorldUnlock() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const arp = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    arp.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.1);
      g.gain.setValueAtTime(0.001, now + idx * 0.1);
      g.gain.exponentialRampToValueAtTime(0.3, now + idx * 0.1 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.9);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.95);
    });
  }
}

export const soundEngine = new SaqdriAudioEngine();
