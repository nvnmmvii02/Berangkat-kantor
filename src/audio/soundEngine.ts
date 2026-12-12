class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playLaneTurn(): void {
    this.playTone(260, 420, 0.08, 'triangle', 0.09);
  }

  public playJumpLow(): void {
    this.playTone(280, 560, 0.14, 'sine', 0.14);
  }

  public playJumpHigh(): void {
    this.playTone(320, 880, 0.24, 'triangle', 0.16);
    this.playTone(540, 1080, 0.18, 'sine', 0.08, 0.05);
  }

  public playDuckSlide(): void {
    this.playTone(420, 150, 0.15, 'sawtooth', 0.07);
  }

  public playTapTick(combo = 1): void {
    const pitch = Math.min(1200, 460 + combo * 35);
    this.playTone(pitch, pitch * 1.18, 0.06, 'triangle', 0.12);
  }

  public playCoin(): void {
    this.playTone(987, 987, 0.06, 'sine', 0.11);
    this.playTone(1318, 1318, 0.12, 'sine', 0.11, 0.055);
  }

  public playCoffeeBoost(): void {
    this.playTone(440, 660, 0.09, 'triangle', 0.14);
    this.playTone(660, 880, 0.09, 'triangle', 0.14, 0.07);
    this.playTone(880, 1320, 0.18, 'sine', 0.15, 0.14);
  }

  public playHornOjol(): void {
    this.playTone(620, 610, 0.07, 'square', 0.06);
    this.playTone(620, 610, 0.09, 'square', 0.06, 0.1);
  }

  public playBaksoTing(): void {
    this.playTone(1480, 1460, 0.11, 'sine', 0.08);
    this.playTone(1480, 1460, 0.11, 'sine', 0.08, 0.14);
  }

  public playCrash(): void {
    this.playTone(220, 55, 0.32, 'sawtooth', 0.18);
    this.playTone(150, 45, 0.38, 'square', 0.12, 0.04);
  }

  public playQteSuccess(): void {
    this.playTone(523, 523, 0.08, 'triangle', 0.15);
    this.playTone(659, 659, 0.08, 'triangle', 0.15, 0.07);
    this.playTone(784, 1046, 0.22, 'triangle', 0.16, 0.14);
  }

  public startMusic(): void {
    if (this.muted || this.bgmTimer !== null) return;
    const bassNotes = [130.81, 130.81, 164.81, 196.0, 146.83, 146.83, 174.61, 196.0];
    const leadNotes = [523.25, 0, 659.25, 587.33, 523.25, 659.25, 783.99, 659.25];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const step = this.bgmStep % 8;
      this.playTone(bassNotes[step], bassNotes[step] * 0.96, 0.12, 'triangle', 0.045);
      const lead = leadNotes[step];
      if (lead > 0) {
        this.playTone(lead, lead, 0.09, 'sine', 0.032, 0.02);
      }
      this.bgmStep++;
    }, 185);
  }

  public stopMusic(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
