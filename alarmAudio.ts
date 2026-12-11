// Generator suara alarm lembut namun jelas menggunakan Web Audio API (tanpa file audio eksternal)

class AlarmAudioEngine {
  private ctx: AudioContext | null = null;
  private loopTimer: number | null = null;
  private isPlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlockAudio(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // Abaikan jika browser memblokir autoplay sebelum interaksi
    }
  }

  private playChimeSequence(kind: 'sahur' | 'sholat', volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Nada hangat pentatonik yang jelas terdengar namun nyaman di telinga orang tua
    const notes =
      kind === 'sahur'
        ? [392.0, 440.0, 523.25, 659.25, 523.25, 659.25] // G4 A4 C5 E5 C5 E5
        : [523.25, 659.25, 783.99, 659.25]; // C5 E5 G5 E5

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.32;
      const osc = ctx.createOscillator();
      const oscHarmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      oscHarmonic.type = 'triangle';
      oscHarmonic.frequency.setValueAtTime(freq * 2, start);

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.18, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.05, Math.min(1, volume)) * 0.45, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

      osc.connect(gain);
      oscHarmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      oscHarmonic.start(start);
      osc.stop(start + 0.6);
      oscHarmonic.stop(start + 0.6);
    });
  }

  public startAlarm(kind: 'sahur' | 'sholat', volume = 0.85, loop = true): void {
    this.stopAlarm();
    this.isPlaying = true;
    this.playChimeSequence(kind, volume);

    if (loop) {
      this.loopTimer = window.setInterval(() => {
        if (!this.isPlaying) return;
        this.playChimeSequence(kind, volume);
      }, 3200);
    }
  }

  public playTestOnce(kind: 'sahur' | 'sholat', volume = 0.85): void {
    this.stopAlarm();
    this.playChimeSequence(kind, volume);
  }

  public stopAlarm(): void {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }
}

export const alarmAudio = new AlarmAudioEngine();
