import { Audio } from 'expo-av';
import { SYSTEM_CONSTANTS } from '@/config';
import { IAudioPulsePlayer } from '../types';

/**
 * Serwis generujący dyskretny powtarzalny impuls dźwiękowy co 600 ms
 * w trakcie trwania analizy AI i oczekiwania sieciowego (REQ-FEAT-002)
 */
export class AudioPulsePlayer implements IAudioPulsePlayer {
  private sound: Audio.Sound | null = null;
  private intervalTimer: NodeJS.Timeout | null = null;
  private isPulsing: boolean = false;
  private isInitializing: boolean = false;
  private sessionCounter: number = 0;
  private readonly intervalMs: number = SYSTEM_CONSTANTS.AUDIO_PULSE_INTERVAL_MS;

  /**
   * Zapewnia zainicjalizowanie i załadowanie dźwięku pulsu do pamięci
   */
  private async ensureSoundLoaded(): Promise<Audio.Sound | null> {
    if (this.sound) {
      return this.sound;
    }
    if (this.isInitializing) {
      return null;
    }

    try {
      this.isInitializing = true;
      // Konfiguracja trybu audio: Audio Ducking (-12 dB) oraz odtwarzanie w trybie cichym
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

  /**
   * Uruchamia powtarzalny puls audio co 600 ms
   * Zabezpieczony identyfikatorem sesji przed wyścigami asynchronicznymi
   */
  public async start(): Promise<void> {
    if (this.isPulsing) {
      return;
    }
    this.isPulsing = true;
    const currentSession = ++this.sessionCounter;

    const sound = await this.ensureSoundLoaded();
    // Jeśli w trakcie ładowania dźwięku nastąpiło zatrzymanie (np. szybki kadr)
    if (!this.isPulsing || currentSession !== this.sessionCounter) {
      return;
    }

    // Odtwórz pierwszy impuls oczekiwania
    if (sound) {
      try {
        await sound.replayAsync();
      } catch {
        // Bezgłośny fallback
      }
    }

    // Uruchom powtarzalny cykl co 600 ms
    this.intervalTimer = setInterval(async () => {
      if (!this.isPulsing || currentSession !== this.sessionCounter || !this.sound) {
        this.clearTimer();
        return;
      }
      try {
        await this.sound.replayAsync();
      } catch {
        // Bezgłośny fallback
      }
    }, this.intervalMs);
  }

  /**
   * Natychmiast zatrzymuje puls audio, wygasza dźwięk i unieważnia aktywną sesję
   */
  public async stop(): Promise<void> {
    this.isPulsing = false;
    this.sessionCounter++;
    this.clearTimer();

    if (this.sound) {
      try {
        await this.sound.stopAsync();
      } catch {
        // Ignorujemy błędy zatrzymania
      }
    }
  }

  /**
   * Zwraca informację, czy puls audio jest aktualnie aktywny
   */
  public isPlaying(): boolean {
    return this.isPulsing;
  }

  /**
   * Zwalnia zasoby audio przy niszczeniu modułu
   */
  public async dispose(): Promise<void> {
    await this.stop();
    if (this.sound) {
      try {
        await this.sound.unloadAsync();
      } catch {
        // Ignorujemy błędy zwalniania
      }
      this.sound = null;
    }
  }
}

export const audioPulsePlayer = new AudioPulsePlayer();
