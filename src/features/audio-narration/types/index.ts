/**
 * Typy i kontrakty dla modułu audio-narration (TTS, kolejka mowy, Audio Focus)
 * Zgodne ze specyfikacją REQ-FEAT-003, REQ-FEAT-006, REQ-FEAT-008
 */

export type TtsPriority = 'normal' | 'urgent';

export type TtsStatus = 'idle' | 'preparing' | 'speaking' | 'stopped' | 'error';

export interface SpeechQueueItem {
  id: string;
  text: string;
  priority: TtsPriority;
  createdAt: number;
}

export interface TtsEngineOptions {
  language: string;
  rate?: number;
  pitch?: number;
  silenceBufferMs?: number;
  onStart?: () => void;
  onDone?: () => void;
  onStopped?: () => void;
  onError?: (error: Error) => void;
}

export interface ITtsEngine {
  speak(text: string, options?: Partial<TtsEngineOptions>): Promise<void>;
  stop(): Promise<void>;
  isSpeaking(): Promise<boolean>;
  repeatLast(): Promise<boolean>;
  getLastSpokenText(): string | null;
}

export interface IAudioFocusManager {
  acquireFocus(): Promise<void>;
  releaseFocus(): Promise<void>;
  hasFocus(): boolean;
}
