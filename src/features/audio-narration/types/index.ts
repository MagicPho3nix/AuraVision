export interface SpeechQueueItem {
  id: string;
  text: string;
  priority: 'normal' | 'urgent';
  createdAt: number;
}

export interface TtsEngineOptions {
  language: string;
  rate?: number;
  pitch?: number;
  silenceBufferMs?: number;
}

