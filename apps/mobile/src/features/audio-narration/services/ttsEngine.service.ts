import * as Speech from 'expo-speech';
import { audioFocusManager } from './audioFocusManager';
import { DEFAULT_TTS_CONFIG, TTS_MESSAGES } from '../constants/ttsMessages';
import { ITtsEngine, TtsEngineOptions } from '../types';

/**
 * Silnik syntezy mowy (TTS) z obsługą przerywania i bufora powtórzeń.
 * Logika bufora wybudzania słuchawek Bluetooth przygotowana przy wsparciu Gemini 3.8 Flash.
 */
export class TtsEngineService implements ITtsEngine {
  private lastSpokenText: string | null = null;
  private isSpeakingInternal: boolean = false;
  private sessionCounter: number = 0;

  public getLastSpokenText(): string | null {
    return this.lastSpokenText;
  }

  public async isSpeaking(): Promise<boolean> {
    try {
      const isNativeSpeaking = await Speech.isSpeakingAsync();
      return this.isSpeakingInternal || isNativeSpeaking;
    } catch {
      return this.isSpeakingInternal;
    }
  }

  public async stop(): Promise<void> {
    this.sessionCounter++;
    this.isSpeakingInternal = false;

    try {
      await Speech.stop();
    } catch (err) {
      console.warn('[TtsEngineService] Błąd przy zatrzymywaniu mowy:', err);
    } finally {
      await audioFocusManager.releaseFocus();
    }
  }

  public async speak(text: string, options?: Partial<TtsEngineOptions>): Promise<void> {
    if (!text || text.trim().length === 0) {
      return;
    }

    await this.stop();

    const currentSession = ++this.sessionCounter;
    this.lastSpokenText = text;
    this.isSpeakingInternal = true;

    await audioFocusManager.acquireFocus();

    // Bufor ciszy wybudzający przetwornik słuchawek bezprzewodowych (zapobiega ucinaniu pierwszej sylaby)
    const silenceMs = options?.silenceBufferMs ?? DEFAULT_TTS_CONFIG.silenceBufferMs ?? 80;
    if (silenceMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, silenceMs));
    }

    if (currentSession !== this.sessionCounter) {
      return;
    }

    const language = options?.language ?? DEFAULT_TTS_CONFIG.language;
    const rate = options?.rate ?? DEFAULT_TTS_CONFIG.rate ?? 1.0;
    const pitch = options?.pitch ?? DEFAULT_TTS_CONFIG.pitch ?? 1.0;

    this.isSpeakingInternal = true;

    try {
      Speech.speak(text, {
        language,
        rate,
        pitch,
        onStart: () => {
          if (currentSession === this.sessionCounter) {
            this.isSpeakingInternal = true;
            options?.onStart?.();
          }
        },
        onDone: () => this.handleSpeechEnd(currentSession, options?.onDone),
        onStopped: () => this.handleSpeechEnd(currentSession, options?.onStopped),
        onError: (error) => {
          this.handleSpeechEnd(currentSession, () => options?.onError?.(error));
          console.error('[TtsEngineService] Błąd natywnej syntezy mowy:', error);
        },
      });
    } catch (err) {
      this.isSpeakingInternal = false;
      await audioFocusManager.releaseFocus();
      console.error('[TtsEngineService] Wyjątek podczas wywołania Speech.speak:', err);
    }
  }

  private handleSpeechEnd(session: number, callback?: () => void): void {
    if (session === this.sessionCounter) {
      this.isSpeakingInternal = false;
      void audioFocusManager.releaseFocus();
      callback?.();
    }
  }

  public async repeatLast(): Promise<boolean> {
    if (this.lastSpokenText) {
      await this.speak(this.lastSpokenText);
      return true;
    }

    await this.speak(TTS_MESSAGES.NO_PREVIOUS_NARRATION);
    return false;
  }
}

export const ttsEngineService = new TtsEngineService();

