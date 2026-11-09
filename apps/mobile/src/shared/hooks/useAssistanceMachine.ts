import { useCallback, useRef, useState, useEffect } from 'react';
import { SYSTEM_CONSTANTS } from '@/config';
import {
  AssistanceState,
  OperationalMode,
  STATE_PROMPT_TEXTS,
  getNextOperationalMode,
  getSpokenSuccessText,
  formatFrameTelemetry,
} from '../types';
import { useCameraSnapshot, FrameCaptureResult } from '@/features/vision-capture';
import { useHapticPulse } from '@/features/sensory-feedback';
import { useSpeechQueue, TTS_MESSAGES } from '@/features/audio-narration';

/**
 * Maszyna stanów asystenta wizyjnego AuraVision (IDLE -> CAPTURING -> TRANSMITTING -> SPEAKING -> ERROR)
 */
export function useAssistanceMachine() {
  const [state, setState] = useState<AssistanceState>('IDLE');
  const [mode, setModeState] = useState<OperationalMode>('spatial_safety');
  const [customFeedback, setCustomFeedback] = useState<string | null>(null);

  const stateRef = useRef<AssistanceState>('IDLE');
  stateRef.current = state;
  const modeRef = useRef<OperationalMode>('spatial_safety');
  modeRef.current = mode;

  const { cameraRef, isCapturing, captureFrame, permission, requestPermission, onCameraReady, onMountError } =
    useCameraSnapshot();
  const { triggerCapture, triggerSuccess, triggerWarning, triggerError, triggerSelection, startAudioPulse, stopAudioPulse } =
    useHapticPulse();
  const { speak, stop: stopSpeech, repeatLast, isSpeaking } = useSpeechQueue();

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

  const handleCaptureError = useCallback(
    async (error: { code: string; userFeedbackPl: string; message: string }) => {
      setState('ERROR');
      if (error.code === 'LOW_LIGHT') {
        await triggerWarning();
        await speak(TTS_MESSAGES.LOW_LIGHT);
      } else {
        await triggerError();
        await speak(error.userFeedbackPl);
      }
      const isExpected = error.code === 'LOW_LIGHT' || error.code === 'PERMISSION_DENIED';
      setCustomFeedback(isExpected ? error.userFeedbackPl : `${error.userFeedbackPl}\n\n[${error.message}]`);

      setTimeout(() => {
        if (stateRef.current === 'ERROR') {
          setState('IDLE');
          setCustomFeedback(null);
        }
      }, 5000);
    },
    [triggerWarning, triggerError, speak]
  );

  const handleCaptureSuccess = useCallback(
    async (frame: FrameCaptureResult) => {
      await triggerSuccess();
      setState('SPEAKING');

      await speak(getSpokenSuccessText(modeRef.current), {
        onDone: () => {
          setState('IDLE');
          setCustomFeedback(null);
        },
        onStopped: () => {
          setState('IDLE');
          setCustomFeedback(null);
        },
      });

      setCustomFeedback(formatFrameTelemetry(frame));
      setTimeout(() => setCustomFeedback(null), 4500);
    },
    [triggerSuccess, speak]
  );

  const handleScreenTap = useCallback(async (): Promise<void> => {
    // 1. Natychmiastowe wyciszenie mowy gestem tap-to-mute
    if (isSpeaking) {
      await stopSpeech();
      await triggerCapture();
      setState('IDLE');
      setCustomFeedback(null);
      return;
    }

    // 2. Idempotentność i blokada wielokliku
    if (stateRef.current === 'CAPTURING' || stateRef.current === 'TRANSMITTING') {
      return;
    }

    await triggerCapture();

    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setState('ERROR');
        await triggerError();
        setCustomFeedback('Wymagany dostęp do aparatu');
        await speak(TTS_MESSAGES.PERMISSION_DENIED);
        return;
      }
    }

    setState('CAPTURING');
    setCustomFeedback(null);
    await startAudioPulse();
    setState('TRANSMITTING');

    let isTimeoutTriggered = false;
    const timeoutTimer = setTimeout(async () => {
      if (stateRef.current === 'CAPTURING' || stateRef.current === 'TRANSMITTING') {
        isTimeoutTriggered = true;
        await stopAudioPulse();
        setState('ERROR');
        await triggerError();
        setCustomFeedback('Przekroczono czas oczekiwania (Timeout 4.0 s)');
        await speak(TTS_MESSAGES.NETWORK_TIMEOUT);
      }
    }, SYSTEM_CONSTANTS.LATENCY_TIMEOUT_MS);

    try {
      const result = await captureFrame({
        maxDimension: SYSTEM_CONSTANTS.MAX_FRAME_DIMENSION_PX,
        quality: SYSTEM_CONSTANTS.JPEG_COMPRESSION_QUALITY,
      });

      clearTimeout(timeoutTimer);
      if (isTimeoutTriggered) return;
      await stopAudioPulse();

      if (!result.success) {
        await handleCaptureError(result.error);
        return;
      }

      await handleCaptureSuccess(result.frame);
    } catch {
      clearTimeout(timeoutTimer);
      await stopAudioPulse();
      setState('ERROR');
      await triggerError();
      await speak(TTS_MESSAGES.GENERIC_ERROR);
    }
  }, [
    isSpeaking,
    permission,
    requestPermission,
    captureFrame,
    triggerCapture,
    triggerError,
    startAudioPulse,
    stopAudioPulse,
    speak,
    stopSpeech,
    handleCaptureError,
    handleCaptureSuccess,
  ]);

  const handleScreenLongPress = useCallback(async (): Promise<void> => {
    if (isProcessing) return;
    await triggerCapture();
    setState('SPEAKING');
    const repeated = await repeatLast();
    if (!repeated) {
      setState('IDLE');
    }
  }, [isProcessing, triggerCapture, repeatLast]);

  useEffect(() => {
    return () => {
      stopAudioPulse();
      stopSpeech();
    };
  }, [stopAudioPulse, stopSpeech]);

  return {
    state,
    mode,
    statusPromptText,
    isProcessing,
    isSpeaking,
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
