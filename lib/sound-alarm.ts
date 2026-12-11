/**
 * Kavach Industrial Emergency Sound Synthesizer
 * Uses Web Audio API to synthesize a clean, rhythmic electronic alert beep
 * for 5 seconds without requiring external audio files.
 */

class EmergencySoundAlarm {
  private audioCtx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private stopTimer: any = null;
  private activeNodes: { osc: OscillatorNode; gain: GainNode }[] = [];

  private initContext() {
    if (!this.audioCtx) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        this.audioCtx = new AudioCtxClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }
  }

  /**
   * Plays the rhythmic alert beep sound for `durationSeconds` (default: 15.0s).
   */
  public playEmergencyAlarm(durationSeconds: number = 15.0, onEnded?: () => void) {
    try {
      this.stop(); // Stop any currently playing alarm first
      this.initContext();

      if (!this.audioCtx) {
        if (onEnded) setTimeout(onEnded, durationSeconds * 1000);
        return;
      }

      this.isPlaying = true;
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const endTime = now + durationSeconds;

      // Master Gain Node
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.connect(ctx.destination);

      // Clean Alert Beep Oscillator (Pure 950Hz electronic alert tone)
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(950, now);
      osc.connect(masterGain);

      // Schedule rhythmic crisp beeps (0.20s ON beep, 0.15s pause) across duration
      const beepDuration = 0.20;
      const pauseDuration = 0.15;
      const cyclePeriod = beepDuration + pauseDuration; // 0.35s
      const totalBeeps = Math.ceil(durationSeconds / cyclePeriod);

      for (let i = 0; i < totalBeeps; i++) {
        const beepStart = now + i * cyclePeriod;
        const beepEnd = Math.min(beepStart + beepDuration, endTime);

        if (beepStart >= endTime) break;

        // Smooth 8ms attack and decay to prevent audio popping/clicking while keeping crisp beep
        masterGain.gain.setValueAtTime(0.0001, beepStart);
        masterGain.gain.linearRampToValueAtTime(0.35, beepStart + 0.008);
        masterGain.gain.setValueAtTime(0.35, Math.max(beepStart + 0.008, beepEnd - 0.008));
        masterGain.gain.linearRampToValueAtTime(0.0001, beepEnd);
      }

      osc.start(now);
      osc.stop(endTime);

      this.activeNodes.push({ osc, gain: masterGain });

      this.stopTimer = setTimeout(() => {
        this.isPlaying = false;
        this.activeNodes = [];
        if (onEnded) onEnded();
      }, durationSeconds * 1000);
    } catch (err) {
      console.warn("Audio Context playback error:", err);
      this.isPlaying = false;
      if (onEnded) onEnded();
    }
  }

  /**
   * Plays an industrial Error Buzzer sound for `durationSeconds` (default: 15.0s).
   * Used when request from CM400x Edge Core fails to reach STM32H753XIH6 reflex MCU within 15 seconds or device not found.
   */
  public playErrorSound(durationSeconds: number = 15.0, onEnded?: () => void) {
    try {
      this.stop();
      this.initContext();

      if (!this.audioCtx) {
        if (onEnded) setTimeout(onEnded, durationSeconds * 1000);
        return;
      }

      this.isPlaying = true;
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const endTime = now + durationSeconds;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.connect(ctx.destination);

      // Dual-tone sawtooth + triangle error buzz (480Hz & 320Hz industrial warning)
      const osc1 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc1.frequency.setValueAtTime(480, now);
      osc1.connect(masterGain);

      const osc2 = ctx.createOscillator();
      osc2.type = "square";
      osc2.frequency.setValueAtTime(320, now);
      osc2.connect(masterGain);

      // Pulsing error rhythm (0.22s ON buzz, 0.12s pause)
      const pulseDuration = 0.22;
      const pauseDuration = 0.12;
      const cyclePeriod = pulseDuration + pauseDuration; // 0.34s
      const totalCycles = Math.ceil(durationSeconds / cyclePeriod);

      for (let i = 0; i < totalCycles; i++) {
        const pulseStart = now + i * cyclePeriod;
        const pulseEnd = Math.min(pulseStart + pulseDuration, endTime);

        if (pulseStart >= endTime) break;

        masterGain.gain.setValueAtTime(0.0001, pulseStart);
        masterGain.gain.linearRampToValueAtTime(0.40, pulseStart + 0.015);
        masterGain.gain.setValueAtTime(0.40, Math.max(pulseStart + 0.015, pulseEnd - 0.015));
        masterGain.gain.linearRampToValueAtTime(0.0001, pulseEnd);
      }

      osc1.start(now);
      osc1.stop(endTime);
      osc2.start(now);
      osc2.stop(endTime);

      this.activeNodes.push({ osc: osc1, gain: masterGain });
      this.activeNodes.push({ osc: osc2, gain: masterGain });

      this.stopTimer = setTimeout(() => {
        this.isPlaying = false;
        this.activeNodes = [];
        if (onEnded) onEnded();
      }, durationSeconds * 1000);
    } catch (err) {
      console.warn("Audio Context error playback error:", err);
      this.isPlaying = false;
      if (onEnded) onEnded();
    }
  }

  /**
   * Plays a distinct Device Not Found alert sound for 15.0 seconds.
   */
  public playDeviceNotFoundAlarm(durationSeconds: number = 15.0, onEnded?: () => void) {
    this.playErrorSound(durationSeconds, onEnded);
  }

  /**
   * Plays a Heartbeat/Request Timeout error sound for 15.0 seconds.
   */
  public playHeartbeatTimeoutAlarm(durationSeconds: number = 15.0, onEnded?: () => void) {
    this.playErrorSound(durationSeconds, onEnded);
  }

  /**
   * Stops any ongoing emergency sound immediately.
   */
  public stop() {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.activeNodes.length > 0) {
      this.activeNodes.forEach(({ osc, gain }) => {
        try {
          if (this.audioCtx) {
            gain.gain.cancelScheduledValues(this.audioCtx.currentTime);
            gain.gain.setValueAtTime(0.0001, this.audioCtx.currentTime);
          }
          osc.stop();
        } catch {
          // Ignore if already stopped
        }
      });
      this.activeNodes = [];
    }
    this.isPlaying = false;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const soundAlarm = new EmergencySoundAlarm();
