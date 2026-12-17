import type { NaturalDisasterId } from '../game/types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
    slideToFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(620, 0.06, 'triangle', 0.08);
  }

  public playDiceRoll() {
    this.playTone(280, 0.07, 'triangle', 0.11, 0);
    this.playTone(340, 0.06, 'square', 0.05, 0.05);
  }

  public playDiceBounce(intensity = 0.8) {
    const vol = Math.max(0.03, Math.min(0.18, intensity * 0.15));
    const pitch = 170 + Math.random() * 80;
    this.playTone(pitch, 0.065, 'triangle', vol, 0, pitch * 0.65);
  }

  public playStep(stepNumber = 0) {
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25];
    const freq = scale[stepNumber % scale.length] * (0.96 + Math.random() * 0.08);
    this.playTone(freq, 0.09, 'sine', 0.1, 0);
  }

  public playBounceBack() {
    this.playTone(520, 0.18, 'triangle', 0.15, 0, 260);
    this.playTone(320, 0.16, 'sine', 0.1, 0.12, 440);
  }

  public playLadderClimb() {
    const notes = [392, 493.88, 587.33, 659.25, 783.99, 987.77];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.17, 'triangle', 0.12, idx * 0.15);
      this.playTone(n * 0.5, 0.05, 'sine', 0.06, idx * 0.15);
    });
  }

  public playSnakeSlide() {
    const ctx = this.ensureContext();
    if (ctx) {
      // Scary snake hiss (bandpass-filtered white noise)
      const dur = 0.36;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3400, ctx.currentTime);
      filter.Q.setValueAtTime(2.2, ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(ctx.currentTime);
      noise.stop(ctx.currentTime + dur + 0.02);
    }
    // Fang snap + menacing gulp + spit-out thud
    this.playTone(210, 0.14, 'sawtooth', 0.14, 0.18, 68);
    this.playTone(420, 0.52, 'sawtooth', 0.08, 0.32, 110);
    this.playTone(180, 0.18, 'triangle', 0.14, 1.15, 320);
  }

  public playWildCardAppear() {
    [392, 493.88, 587.33, 739.99].forEach((n, idx) => {
      this.playTone(n, 0.35, 'sine', 0.09, idx * 0.06);
    });
  }

  public playWildCardReveal(isGood: boolean) {
    if (isGood) {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
        this.playTone(n, 0.3, 'triangle', 0.14, idx * 0.06);
      });
    } else {
      this.playTone(220, 0.25, 'sawtooth', 0.11, 0, 146.83);
      this.playTone(155.56, 0.42, 'sawtooth', 0.12, 0.16, 98);
    }
  }

  public playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.46, 0.58];
    fanfare.forEach((n, i) => {
      this.playTone(n, i === fanfare.length - 1 ? 0.65 : 0.18, 'triangle', 0.16, times[i]);
    });
  }

  public playTreasureOpen() {
    // Latch click + creak + shimmering gold coin cascade
    this.playTone(210, 0.08, 'triangle', 0.14, 0.05, 420);
    this.playTone(310, 0.22, 'sawtooth', 0.07, 0.12, 540);
    const coins = [1046.5, 1318.5, 1567.98, 2093.0, 1760.0, 2093.0, 2637.02];
    coins.forEach((freq, idx) => {
      this.playTone(freq, 0.19, 'sine', 0.11, 0.36 + idx * 0.07);
    });
  }

  public playFireworkPop() {
    const ctx = this.ensureContext();
    if (ctx) {
      const dur = 0.22;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.8);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(ctx.currentTime);
      noise.stop(ctx.currentTime + dur + 0.02);
    }
    this.playTone(720 + Math.random() * 340, 0.18, 'sine', 0.08, 0.02, 1320);
  }

  public playThunder() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const dur = 0.85;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.pow(1 - i / bufSize, 1.5);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(75, ctx.currentTime + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + dur + 0.02);
  }

  public playEmote(emote?: string) {
    if (emote === 'cheer') {
      this.playTone(523.25, 0.1, 'triangle', 0.11, 0, 783.99);
      this.playTone(783.99, 0.16, 'triangle', 0.11, 0.09, 1046.5);
    } else if (emote === 'laugh') {
      [587.33, 659.25, 587.33, 659.25].forEach((n, idx) => {
        this.playTone(n, 0.07, 'sine', 0.09, idx * 0.075);
      });
    } else if (emote === 'flex') {
      this.playTone(220, 0.18, 'sawtooth', 0.08, 0, 440);
      this.playTone(554.37, 0.2, 'triangle', 0.1, 0.12);
    } else {
      this.playTone(587.33, 0.1, 'sine', 0.1, 0, 880);
    }
  }

  public playDisaster(type: NaturalDisasterId) {
    if (type === 'lightning_strike') {
      this.playThunder();
      this.playTone(980, 0.12, 'sawtooth', 0.14, 0, 220);
      this.playTone(1340, 0.09, 'square', 0.08, 0.04, 340);
    } else if (type === 'earthquake') {
      this.playThunder();
      this.playTone(72, 0.75, 'sawtooth', 0.15, 0, 44);
      this.playTone(95, 0.55, 'triangle', 0.12, 0.18, 52);
    } else if (type === 'tsunami') {
      this.playThunder();
      this.playTone(160, 0.65, 'sine', 0.14, 0, 95);
      this.playTone(320, 0.55, 'triangle', 0.09, 0.15, 180);
    } else if (type === 'tornado') {
      this.playTone(220, 0.75, 'sine', 0.11, 0, 460);
      this.playTone(460, 0.75, 'sine', 0.09, 0.25, 190);
    } else if (type === 'meteor_shower') {
      [0, 0.16, 0.34].forEach((d) => {
        this.playTone(620, 0.22, 'sawtooth', 0.12, d, 95);
      });
      this.playThunder();
    } else {
      // blizzard
      this.playTone(520, 0.5, 'sine', 0.1, 0, 310);
      this.playTone(1180, 0.28, 'triangle', 0.09, 0.12, 740);
    }
  }
}

export const soundEngine = new SoundEngine();
