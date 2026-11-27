import { Audio } from 'expo-av';
import { IAudioFocusManager } from '../types';

/**
 * Menedżer sesji audio z wyciszaniem dźwięków tła (Audio Ducking)
 */
export class AudioFocusManager implements IAudioFocusManager {
  public static readonly DUCKING_ATTENUATION_DB: number = -12;
  private isConfigured: boolean = false;

  public hasFocus(): boolean {
    return this.isConfigured;
  }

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

  public async releaseFocus(): Promise<void> {
    try {
      this.isConfigured = false;
    } catch (err) {
      console.warn('[AudioFocusManager] Błąd podczas zwalniania Audio Focus:', err);
    }
  }
}

export const audioFocusManager = new AudioFocusManager();
