import { useCallback, useRef, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import {
  AssistanceState,
  ClientTelemetry,
  OperationalMode,
  STATE_PROMPT_TEXTS,
  getNextOperationalMode,
  formatPipelineTelemetry,
} from '../types';
import { normalizeApiError } from '../utils';
import { useCameraSnapshot, uploadFrame } from '@/features/vision-capture';
import { useHapticPulse } from '@/features/sensory-feedback';
import { useSpeechQueue, TTS_MESSAGES } from '@/features/audio-narration';

export function useAssistanceMachine() {
  const [state, setState] = useState<AssistanceState>('IDLE');
  const [mode, setModeState] = useState<OperationalMode>('spatial_safety');
  const [customFeedback, setCustomFeedback] = useState<string | null>(null);

  const stateRef = useRef<AssistanceState>('IDLE');
  stateRef.current = state;
  const modeRef = useRef<OperationalMode>('spatial_safety');
  modeRef.current = mode;
  const abortControllerRef = useRef<AbortController | null>(null);
  const safetyTimerRef = useRef<NodeJS.Timeout | null>(null);

  const { cameraRef, isCapturing, isTorchOn, captureFrame, permission, requestPermission, onCameraReady, onMountError } =
    useCameraSnapshot();
  const { triggerCapture, triggerSuccess, triggerWarning, triggerError, triggerSelection, startAudioPulse, stopAudioPulse } =
    useHapticPulse();
  const { speak, stop: stopSpeech, repeatLast, isSpeaking } = useSpeechQueue();

  const isSpeakingActive = state === 'SPEAKING' || isSpeaking;
  const isProcessing = state === 'CAPTURING' || state === 'TRANSMITTING' || isCapturing;
  const statusPromptText = customFeedback ?? STATE_PROMPT_TEXTS[state][mode];

  const changeMode = useCallback(
    async (nextMode: OperationalMode) => {
      if (isProcessing) return;
      setModeState(nextMode);
      modeRef.current = nextMode;
      await triggerSelection();
      const msg = nextMode === 'spatial_safety' ? TTS_MESSAGES.MODE_SPATIAL_SAFETY : TTS_MESSAGES.MODE_TEXT_DETAIL;
      await speak(msg);
    },
    [isProcessing, triggerSelection, speak]
  );

  const toggleMode = useCallback(() => changeMode(getNextOperationalMode(modeRef.current)), [changeMode]);
  const setMode = useCallback((newMode: OperationalMode) => changeMode(newMode), [changeMode]);

  const resetToIdle = useCallback(() => {
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    setState('IDLE');
    setCustomFeedback(null);
  }, []);

  const handleScreenTap = useCallback(async (): Promise<void> => {
    const tapStartTime = Date.now();

    // 1. Natychmiastowe wyciszenie mowy gestem tap-to-mute lub anulowanie trwającego zapytania
    if (
      isSpeakingActive ||
      isProcessing ||
      stateRef.current === 'SPEAKING' ||
      stateRef.current === 'CAPTURING' ||
      stateRef.current === 'TRANSMITTING'
    ) {
      abortControllerRef.current?.abort();
      await stopSpeech();
      await stopAudioPulse();
      await triggerCapture();
      resetToIdle();
      return;
    }

    void triggerCapture();

    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setState('ERROR');
        void triggerError();
        setCustomFeedback('Wymagany dostęp do aparatu');
        await speak(TTS_MESSAGES.PERMISSION_DENIED);
        return;
      }
    }

    setState('CAPTURING');
    setCustomFeedback(null);
    void startAudioPulse();

    try {
      let captureResult = await captureFrame({ mode: modeRef.current });

      // Jeśli kadr jest zbyt ciemny (zarówno dla tekstu, jak i przestrzeni),
      // wykonaj automatyczną próbę ratunkową z doświetleniem latarką LED
      if (!captureResult.success && captureResult.error.code === 'LOW_LIGHT') {
        captureResult = await captureFrame({ mode: modeRef.current, forceTorch: true });
      }

      if (!captureResult.success) {
        await stopAudioPulse();
        setState('ERROR');
        if (captureResult.error.code === 'LOW_LIGHT') {
          await triggerWarning();
          await speak(TTS_MESSAGES.LOW_LIGHT);
        } else {
          await triggerError();
          await speak(captureResult.error.userFeedbackPl);
        }
        setCustomFeedback(captureResult.error.userFeedbackPl);
        setTimeout(resetToIdle, 5000);
        return;
      }

      // Faza transmisji i inferencji AI
      setState('TRANSMITTING');
      abortControllerRef.current = new AbortController();

      const telemetry: ClientTelemetry = {
        capture_duration_ms: captureResult.frame.durationMs,
        device_model: Platform.select({ ios: 'Apple Device', android: 'Android Device', default: 'Mobile Device' }),
        os_version: `${Platform.OS} ${Platform.Version}`,
        network_type: 'wifi',
      };

      const response = await uploadFrame({
        imageData: captureResult.frame.base64,
        mode: modeRef.current,
        telemetry,
        signal: abortControllerRef.current.signal,
      });

      void stopAudioPulse();

      if (response.priority_level === 'warning') {
        void triggerWarning();
      } else {
        void triggerSuccess();
      }

      setState('SPEAKING');
      const e2eDurationMs = Date.now() - tapStartTime;
      const telemetryLine = formatPipelineTelemetry(captureResult.frame, e2eDurationMs);
      setCustomFeedback(`${response.narration}\n\n[${telemetryLine}]`);

      const safetyTimeoutMs = Math.max(7000, response.narration.length * 100);
      safetyTimerRef.current = setTimeout(() => {
        if (stateRef.current === 'SPEAKING') {
          resetToIdle();
        }
      }, safetyTimeoutMs);

      await speak(response.narration, {
        onDone: resetToIdle,
        onStopped: resetToIdle,
      });
    } catch (error) {
      await stopAudioPulse();
      const normalized = normalizeApiError(error);

      if (normalized.isAborted) {
        resetToIdle();
        return;
      }

      setState('ERROR');
      await triggerError();
      setCustomFeedback(normalized.ttsFeedbackPl);
      await speak(normalized.ttsFeedbackPl);
      setTimeout(resetToIdle, 5000);
    }
  }, [
    isSpeakingActive,
    isProcessing,
    permission,
    requestPermission,
    captureFrame,
    triggerCapture,
    triggerSuccess,
    triggerWarning,
    triggerError,
    startAudioPulse,
    stopAudioPulse,
    speak,
    stopSpeech,
    resetToIdle,
  ]);

  const handleScreenLongPress = useCallback(async (): Promise<void> => {
    if (isProcessing) return;
    await triggerCapture();
    setState('SPEAKING');
    const repeated = await repeatLast();
    if (!repeated) {
      resetToIdle();
    }
  }, [isProcessing, triggerCapture, repeatLast, resetToIdle]);

  useEffect(() => {
    return () => {
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
      }
      abortControllerRef.current?.abort();
      stopAudioPulse();
      stopSpeech();
    };
  }, [stopAudioPulse, stopSpeech]);

  return {
    state,
    mode,
    statusPromptText,
    isProcessing,
    isSpeaking: isSpeakingActive,
    isTorchOn,
    handleScreenTap,
    handleScreenLongPress,
    toggleMode,
    setMode,
    cameraRef,
    permission,
    requestPermission,
    onCameraReady,
    onMountError,
  };
}
