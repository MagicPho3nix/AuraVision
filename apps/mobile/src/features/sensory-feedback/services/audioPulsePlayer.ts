import { Audio } from 'expo-av';
import { SYSTEM_CONSTANTS } from '@/config';
import { IAudioPulsePlayer } from '../types';

/**
 * Odtwarzacz cyklicznego impulsu dźwiękowego informującego o trwającej analizie kadru.
 */
export class AudioPulsePlayer implements IAudioPulsePlayer {
  private sound: Audio.Sound | null = null;
  private intervalTimer: NodeJS.Timeout | null = null;
  private isPulsing: boolean = false;
  private isInitializing: boolean = false;
  private sessionCounter: number = 0;
  private readonly intervalMs: number = SYSTEM_CONSTANTS.AUDIO_PULSE_INTERVAL_MS;

  private async ensureSoundLoaded(): Promise<Audio.Sound | null> {
    if (this.sound) {
      return this.sound;
    }
    if (this.isInitializing) {
      return null;
    }

    try {
      this.isInitializing = true;
      // Konfiguracja sesji audio: wyciszanie aplikacji trzecich i odtwarzanie w trybie cichym
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        staysActiveInBackground: false,
      });

      const { sound } = await Audio.Sound.createAsync(
        require('../../../../assets/sounds/audio_pulse.wav'),
        { shouldPlay: false, volume: 0.35, isLooping: false }
      );

      this.sound = sound;
      return sound;
    } catch (err) {
      console.warn('[AudioPulsePlayer] Nie udało się załadować dźwięku pulsu:', err);
      return null;
    } finally {
      this.isInitializing = false;
    }
  }

  private clearTimer(): void {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
  }

  public async start(): Promise<void> {
    if (this.isPulsing) {
      return;
    }
    this.isPulsing = true;
    const currentSession = ++this.sessionCounter;

    const sound = await this.ensureSoundLoaded();
    if (!this.isPulsing || currentSession !== this.sessionCounter) {
      return;
    }

    if (sound) {
      try {
        await sound.replayAsync();
      } catch {}
    }

    this.intervalTimer = setInterval(async () => {
      if (!this.isPulsing || currentSession !== this.sessionCounter || !this.sound) {
        this.clearTimer();
        return;
      }
      try {
        await this.sound.replayAsync();
      } catch {}
    }, this.intervalMs);
  }

  public async stop(): Promise<void> {
    this.isPulsing = false;
    this.sessionCounter++;
    this.clearTimer();

    if (this.sound) {
      try {
        await this.sound.stopAsync();
      } catch {}
    }
  }

  public isPlaying(): boolean {
    return this.isPulsing;
  }

  public async dispose(): Promise<void> {
    await this.stop();
    if (this.sound) {
      try {
        await this.sound.unloadAsync();
      } catch {}
      this.sound = null;
    }
  }
}

export const audioPulsePlayer = new AudioPulsePlayer();
