import { useCallback, useEffect, useState } from 'react';
import { feedbackDispatcher } from '../services/feedbackDispatcher';
import { audioPulsePlayer } from '../services/audioPulsePlayer';
import { HapticPattern } from '../types';

/**
 * Hook zarządzający sprzężeniem multisensorycznym (wibracje haptyczne i puls audio)
 * Zgodny z wymogami REQ-FEAT-002 oraz WCAG 2.2 AAA dla osób niewidomych
 */
export function useHapticPulse() {
  const [isAudioPulsing, setIsAudioPulsing] = useState<boolean>(false);

  /**
   * T=0 ms: Potwierdzenie dotknięcia ekranu (Medium Impact)
   */
  const triggerCapture = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerCaptureHaptic();
  }, []);

  /**
   * T_end: Odebranie odpowiedzi z audiodeskrypcją (Success Notification)
   */
  const triggerSuccess = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerSuccessHaptic();
  }, []);

  /**
   * Ostrzeżenie (Warning Notification) np. zbyt ciemny kadr lub przeszkoda
   */
  const triggerWarning = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerWarningHaptic();
  }, []);

  /**
   * Błąd (Error Notification: podwójny impuls) np. błąd sieci lub timeout
   */
  const triggerError = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerErrorHaptic();
  }, []);

  /**
   * Wybór trybu asystenta (Selection)
   */
  const triggerSelection = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerSelectionHaptic();
  }, []);

  /**
   * Uniwersalny wyzwalacz wzorca haptycznego
   */
  const triggerPattern = useCallback(async (pattern: HapticPattern): Promise<void> => {
    await feedbackDispatcher.triggerPattern(pattern);
  }, []);

  /**
   * Uruchamia dyskretny powtarzalny puls dźwiękowy co 600 ms
   */
  const startAudioPulse = useCallback(async (): Promise<void> => {
    setIsAudioPulsing(true);
    await audioPulsePlayer.start();
  }, []);

  /**
   * Natychmiast zatrzymuje puls dźwiękowy
   */
  const stopAudioPulse = useCallback(async (): Promise<void> => {
    setIsAudioPulsing(false);
    await audioPulsePlayer.stop();
  }, []);

  // Sprzątanie pulsu audio przy odmontowaniu widoku
  useEffect(() => {
    return () => {
      audioPulsePlayer.stop();
    };
  }, []);

  return {
    triggerCapture,
    triggerSuccess,
    triggerWarning,
    triggerError,
    triggerSelection,
    triggerPattern,
    startAudioPulse,
    stopAudioPulse,
    isAudioPulsing,
  };
}

