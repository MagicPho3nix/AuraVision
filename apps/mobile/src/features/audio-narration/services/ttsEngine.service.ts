import * as Speech from 'expo-speech';
import { audioFocusManager } from './audioFocusManager';
import { DEFAULT_TTS_CONFIG, TTS_MESSAGES } from '../constants/ttsMessages';
import { ITtsEngine, TtsEngineOptions } from '../types';

/**
 * Główny silnik syntezy mowy (TTS) dla AuraVision
 * Realizuje wymagania:
 * - REQ-FEAT-003: Obsługa języka polskiego (pl-PL), natychmiastowe przerywanie i pamięć ostatniego bufora
 * - REQ-FEAT-006: Współpraca z Audio Focus i Audio Ducking (-12 dB)
 * - REQ-FEAT-008 & SC-006: 80 ms bufor ciszy (Preamble) wybudzający DAC słuchawek Bluetooth
 */
export class TtsEngineService implements ITtsEngine {
  private lastSpokenText: string | null = null;
  private isSpeakingInternal: boolean = false;
  private sessionCounter: number = 0;

  /**
   * Zwraca ostatnio odczytany tekst z pamięci RAM (Zero-Disk Footprint)
   */
  public getLastSpokenText(): string | null {
    return this.lastSpokenText;
  }

  /**
   * Sprawdza, czy silnik syntezy aktualnie wypowiada treść
   */
  public async isSpeaking(): Promise<boolean> {
    try {
      const isNativeSpeaking = await Speech.isSpeakingAsync();
      return this.isSpeakingInternal || isNativeSpeaking;
    } catch {
      return this.isSpeakingInternal;
    }
  }

  /**
   * Natychmiast zatrzymuje bieżącą mowę i czyści kolejkę odtwarzania
   */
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

  /**
   * Wypowiada tekst w języku polskim z zachowaniem bufora DAC Bluetooth (80 ms)
   * oraz Audio Ducking
   */
  public async speak(text: string, options?: Partial<TtsEngineOptions>): Promise<void> {
    if (!text || text.trim().length === 0) {
      return;
    }

    // 1. Natychmiastowe zatrzymanie ewentualnej trwającej mowy
    await this.stop();

    const currentSession = ++this.sessionCounter;
    this.lastSpokenText = text;
    this.isSpeakingInternal = true;

    // 2. Pozyskanie Audio Focus (Audio Ducking -12 dB dla TalkBack / VoiceOver)
    await audioFocusManager.acquireFocus();

    // 3. REQ-FEAT-008 & SC-006: Bufor 80 ms ciszy wybudzający DAC słuchawek Bluetooth
    const silenceMs = options?.silenceBufferMs ?? DEFAULT_TTS_CONFIG.silenceBufferMs ?? 80;
    if (silenceMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, silenceMs));
    }

    // Weryfikacja czy w trakcie odliczania bufora nie nadeszło polecenie stop()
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
        onDone: () => {
          if (currentSession === this.sessionCounter) {
            this.isSpeakingInternal = false;
            audioFocusManager.releaseFocus();
            options?.onDone?.();
          }
        },
        onStopped: () => {
          if (currentSession === this.sessionCounter) {
            this.isSpeakingInternal = false;
            audioFocusManager.releaseFocus();
            options?.onStopped?.();
          }
        },
        onError: (error) => {
          if (currentSession === this.sessionCounter) {
            this.isSpeakingInternal = false;
            audioFocusManager.releaseFocus();
            console.error('[TtsEngineService] Błąd natywnej syntezy mowy:', error);
            options?.onError?.(error);
          }
        },
      });
    } catch (err) {
      this.isSpeakingInternal = false;
      await audioFocusManager.releaseFocus();
      console.error('[TtsEngineService] Wyjątek podczas wywołania Speech.speak:', err);
    }
  }

  /**
   * Ponownie odczytuje ostatnio zapamiętany opis z pamięci RAM (np. po geście swipe down dwoma palcami)
   */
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

