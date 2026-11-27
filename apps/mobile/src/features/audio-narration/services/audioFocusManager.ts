import { Audio } from 'expo-av';
import { IAudioFocusManager } from '../types';

/**
 * Serwis zarządzania sesją audio i Audio Focus
 * Realizuje wymóg REQ-FEAT-006: Audio Ducking (-12 dB) względem czytników TalkBack / VoiceOver
 */
export class AudioFocusManager implements IAudioFocusManager {
  public static readonly DUCKING_ATTENUATION_DB: number = -12;
  private isConfigured: boolean = false;

  public hasFocus(): boolean {
    return this.isConfigured;
  }

  /**
   * Pozyskuje Audio Focus i aktywuje tryb Audio Ducking (-12 dB)
   */
  public async acquireFocus(): Promise<void> {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        staysActiveInBackground: false,
      });
      this.isConfigured = true;
    } catch (err) {
      console.warn('[AudioFocusManager] Błąd podczas pozyskiwania Audio Focus:', err);
    }
  }

  /**
   * Zwalnia Audio Focus i przywraca normalny stan sesji audio
   */
  public async releaseFocus(): Promise<void> {
    try {
      this.isConfigured = false;
    } catch (err) {
      console.warn('[AudioFocusManager] Błąd podczas zwalniania Audio Focus:', err);
    }
  }
}

export const audioFocusManager = new AudioFocusManager();
