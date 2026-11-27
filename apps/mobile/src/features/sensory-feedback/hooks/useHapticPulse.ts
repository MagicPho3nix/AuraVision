import { useCallback, useEffect, useState } from 'react';
import { feedbackDispatcher } from '../services/feedbackDispatcher';
import { audioPulsePlayer } from '../services/audioPulsePlayer';
import { HapticPattern } from '../types';

/**
 * Hook zarządzający odpowiedziami haptycznymi i powtarzalnym pulsem dźwiękowym podczas przetwarzania.
 */
export function useHapticPulse() {
  const [isAudioPulsing, setIsAudioPulsing] = useState<boolean>(false);

  const triggerCapture = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerCaptureHaptic();
  }, []);

  const triggerSuccess = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerSuccessHaptic();
  }, []);

  const triggerWarning = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerWarningHaptic();
  }, []);

  const triggerError = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerErrorHaptic();
  }, []);

  const triggerSelection = useCallback(async (): Promise<void> => {
    await feedbackDispatcher.triggerSelectionHaptic();
  }, []);

  const triggerPattern = useCallback(async (pattern: HapticPattern): Promise<void> => {
    await feedbackDispatcher.triggerPattern(pattern);
  }, []);

  const startAudioPulse = useCallback(async (): Promise<void> => {
    setIsAudioPulsing(true);
    await audioPulsePlayer.start();
  }, []);

  const stopAudioPulse = useCallback(async (): Promise<void> => {
    setIsAudioPulsing(false);
    await audioPulsePlayer.stop();
  }, []);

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

