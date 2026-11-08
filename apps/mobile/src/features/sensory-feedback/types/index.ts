/**
 * Typy i kontrakty dla modułu sensory-feedback (haptyka i puls audio)
 * Zgodne ze specyfikacją REQ-FEAT-002 i architekturą AuraVision
 */

export type HapticPattern = 'capture' | 'success' | 'warning' | 'error' | 'selection';

export interface SensoryFeedbackConfig {
  hapticsEnabled: boolean;
  audioPulseEnabled: boolean;
  audioPulseIntervalMs: number;
}

export type AudioPulseStatus = 'idle' | 'pulsing' | 'stopped';

export interface IFeedbackDispatcher {
  triggerCaptureHaptic(): Promise<void>;
  triggerSuccessHaptic(): Promise<void>;
  triggerWarningHaptic(): Promise<void>;
  triggerErrorHaptic(): Promise<void>;
  triggerSelectionHaptic(): Promise<void>;
  triggerPattern(pattern: HapticPattern): Promise<void>;
}

export interface IAudioPulsePlayer {
  start(): Promise<void>;
  stop(): Promise<void>;
  isPlaying(): boolean;
  dispose(): Promise<void>;
}
