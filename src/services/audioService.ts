/**
 * Synthesizes realistic, rich alarm tones using the Web Audio API.
 * Works natively in all browsers without relying on external media files.
 */

class AlarmAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private intervalId: number | null = null;
  private activeOscillators: OscillatorNode[] = [];
  private activeGains: GainNode[] = [];

  private getContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public playTone(frequency: number, type: OscillatorType, duration: number, volume: number = 0.5, startTimeOffset: number = 0) {
    try {
      const ctx = this.getContext();
      const now = ctx.currentTime + startTimeOffset;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);

      // Smooth attack & decay
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.05);

      this.activeOscillators.push(osc);
      this.activeGains.push(gain);

      setTimeout(() => {
        const oscIdx = this.activeOscillators.indexOf(osc);
        if (oscIdx !== -1) this.activeOscillators.splice(oscIdx, 1);
        const gainIdx = this.activeGains.indexOf(gain);
        if (gainIdx !== -1) this.activeGains.splice(gainIdx, 1);
      }, (duration + startTimeOffset + 0.1) * 1000);
    } catch (e) {
      console.warn('Audio playback error:', e);
    }
  }

  private playSoundPattern(sound: string, volume: number) {
    const vol = Math.min(1, Math.max(0.05, volume));

    switch (sound) {
      case 'gentle_chime': {
        // Pentatonic morning melody: C5, E5, G5, B5, C6
        const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
        notes.forEach((freq, idx) => {
          this.playTone(freq, 'sine', 0.6, vol * 0.4, idx * 0.18);
        });
        break;
      }
      case 'digital_pulse': {
        // Classic electronic alarm beep-beep-beep-beep
        for (let i = 0; i < 4; i++) {
          this.playTone(880, 'square', 0.08, vol * 0.25, i * 0.12);
        }
        break;
      }
      case 'radiant_marimba': {
        // Uplifting harmonic chord progression
        const chord = [440, 554.37, 659.25, 880];
        chord.forEach((freq, idx) => {
          this.playTone(freq, 'triangle', 0.4, vol * 0.4, idx * 0.09);
        });
        setTimeout(() => {
          if (this.isPlaying) {
            const chord2 = [493.88, 622.25, 739.99, 987.77];
            chord2.forEach((freq, idx) => {
              this.playTone(freq, 'triangle', 0.4, vol * 0.4, idx * 0.09);
            });
          }
        }, 600);
        break;
      }
      case 'radar_ping': {
        // Futuristic sonar ping with high frequency sweep
        this.playTone(1200, 'sine', 0.5, vol * 0.5, 0);
        this.playTone(600, 'sine', 0.4, vol * 0.3, 0.08);
        break;
      }
      case 'retro_bell':
      default: {
        // Fast dual bell ringing
        for (let i = 0; i < 6; i++) {
          this.playTone(1046.5, 'triangle', 0.06, vol * 0.35, i * 0.07);
          this.playTone(1318.5, 'sine', 0.06, vol * 0.25, i * 0.07 + 0.02);
        }
        break;
      }
    }
  }

  public startAlarmSound(sound: string, volume: number = 0.8) {
    if (this.isPlaying) return;
    this.isPlaying = true;

    // Immediately play the first burst
    this.playSoundPattern(sound, volume);

    // Repeat every 1.8 to 2.2 seconds
    const intervalMs = sound === 'digital_pulse' ? 1400 : 2000;
    this.intervalId = window.setInterval(() => {
      if (!this.isPlaying) return;
      this.playSoundPattern(sound, volume);
    }, intervalMs);
  }

  public stopAlarmSound() {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Cut any ringing audio cleanly
    try {
      this.activeGains.forEach(gain => {
        try {
          gain.gain.setValueAtTime(0.0001, this.ctx?.currentTime || 0);
        } catch {
          // ignore
        }
      });
      this.activeOscillators.forEach(osc => {
        try {
          osc.stop();
        } catch {
          // ignore
        }
      });
    } catch (e) {
      console.warn(e);
    }
    this.activeOscillators = [];
    this.activeGains = [];
  }

  public previewSound(sound: string, volume: number = 0.6) {
    this.stopAlarmSound();
    this.playSoundPattern(sound, volume);
  }
}

export const alarmAudio = new AlarmAudioSynthesizer();
