import { useCallback, useRef, useState, useEffect } from 'react';
import { SYSTEM_CONSTANTS } from '@/config';
import {
  AssistanceState,
  OperationalMode,
  STATE_PROMPT_TEXTS,
} from '../types';
import { useCameraSnapshot } from '@/features/vision-capture';
import { useHapticPulse } from '@/features/sensory-feedback';
import { useSpeechQueue, TTS_MESSAGES } from '@/features/audio-narration';

/**
 * Główna maszyna stanów asystenta wizyjnego AuraVision
 * Koordynuje cykl życia: IDLE -> CAPTURING -> TRANSMITTING -> SPEAKING -> ERROR
 * Realizuje wymagania:
 * - Idempotentność i twardy debouncing (blokada wielokliku)
 * - Twardy timeout fail-safe 4.0 s
 * - Trójkanałowa komunikacja (wibracja + puls audio + mowa TTS)
 * - Dostępność WCAG 2.2 AAA dla osób niewidomych
 */
export function useAssistanceMachine() {
  const [state, setState] = useState<AssistanceState>('IDLE');
  const [mode, setModeState] = useState<OperationalMode>('spatial_safety');
  const [customFeedback, setCustomFeedback] = useState<string | null>(null);

  const stateRef = useRef<AssistanceState>('IDLE');
  stateRef.current = state;

  const modeRef = useRef<OperationalMode>('spatial_safety');
  modeRef.current = mode;

  // Podsystemy Vertical Slice
  const {
    cameraRef,
    isCapturing,
    captureFrame,
    permission,
    requestPermission,
    onCameraReady,
    onMountError,
  } = useCameraSnapshot();

  const {
    triggerCapture,
    triggerSuccess,
    triggerWarning,
    triggerError,
    triggerSelection,
    startAudioPulse,
    stopAudioPulse,
  } = useHapticPulse();

  const {
    speak,
    stop: stopSpeech,
    repeatLast,
    isSpeaking,
  } = useSpeechQueue();

  /**
   * Zwraca tekst statusowy dla interfejsu wizualnego o wysokim kontraście
   */
  const statusPromptText = customFeedback ?? STATE_PROMPT_TEXTS[state][mode];

  /**
   * Sprawdza, czy strefa dotykowa jest zablokowana (ochrona przed wieloklikiem)
   */
  const isProcessing =
    state === 'CAPTURING' || state === 'TRANSMITTING' || isCapturing;

  /**
   * Przełączenie trybu pracy asystenta (Spatial Safety <-> Text Detail)
   * Komunikowane trójkanałowo: zmiana wizualna + wibracja selection + głos TTS
   */
  const toggleMode = useCallback(async (): Promise<void> => {
    if (isProcessing) return;

    const nextMode: OperationalMode =
      modeRef.current === 'spatial_safety' ? 'text_detail' : 'spatial_safety';

    setModeState(nextMode);
    modeRef.current = nextMode;

    await triggerSelection();

    const ttsMsg =
      nextMode === 'spatial_safety'
        ? TTS_MESSAGES.MODE_SPATIAL_SAFETY
        : TTS_MESSAGES.MODE_TEXT_DETAIL;

    await speak(ttsMsg);
  }, [isProcessing, triggerSelection, speak]);

  /**
   * Ustawia konkretny tryb pracy
   */
  const setMode = useCallback(
    async (newMode: OperationalMode): Promise<void> => {
      if (isProcessing || newMode === modeRef.current) return;

      setModeState(newMode);
      modeRef.current = newMode;

      await triggerSelection();

      const ttsMsg =
        newMode === 'spatial_safety'
          ? TTS_MESSAGES.MODE_SPATIAL_SAFETY
          : TTS_MESSAGES.MODE_TEXT_DETAIL;

      await speak(ttsMsg);
    },
    [isProcessing, triggerSelection, speak]
  );

  /**
   * Główna obsługa dotknięcia ekranu (Single-Surface Hitbox)
   */
  const handleScreenTap = useCallback(async (): Promise<void> => {
    // 1. REQ-FEAT-003: Jeśli lektor aktualnie mówi, dotknięcie ekranu natychmiast wycisza mowę
    if (isSpeaking) {
      await stopSpeech();
      await triggerCapture();
      setState('IDLE');
      setCustomFeedback(null);
      return;
    }

    // 2. Standard 4 (AGENTS.md): Idempotentność i blokada wielokliku
    if (stateRef.current === 'CAPTURING' || stateRef.current === 'TRANSMITTING') {
      return;
    }

    // T = 0 ms: Natychmiastowe potwierdzenie haptyczne dotknięcia ekranu (Medium Impact)
    await triggerCapture();

    // Weryfikacja uprawnień do kamery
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

    // Przejście do fazy CAPTURING
    setState('CAPTURING');
    setCustomFeedback(null);

    // T + 50 ms: Uruchomienie powtarzalnego, dyskretnego impulsu audio (co 600 ms)
    await startAudioPulse();

    // Przejście do fazy TRANSMITTING (analiza / przygotowanie payloadu)
    setState('TRANSMITTING');

    // Twardy watchdog timeout 4.0 s (REQ-FEAT-007)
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

      // Zatrzymanie pulsu audio natychmiast po ukończeniu operacji
      await stopAudioPulse();

      if (!result.success) {
        setState('ERROR');

        if (result.error.code === 'LOW_LIGHT') {
          await triggerWarning();
          await speak(TTS_MESSAGES.LOW_LIGHT);
        } else {
          await triggerError();
          await speak(result.error.userFeedbackPl);
        }

        const isExpectedGate =
          result.error.code === 'LOW_LIGHT' || result.error.code === 'PERMISSION_DENIED';
        const displayText = isExpectedGate
          ? result.error.userFeedbackPl
          : `${result.error.userFeedbackPl}\n\n[${result.error.message}]`;

        setCustomFeedback(displayText);

        setTimeout(() => {
          if (stateRef.current === 'ERROR') {
            setState('IDLE');
            setCustomFeedback(null);
          }
        }, 5000);
        return;
      }

      // SUKCES: Wibracja potwierdzająca pomyślne przetworzenie klatki
      await triggerSuccess();
      setState('SPEAKING');

      const { durationMs, sizeBytes, width, height, averageLuminance } = result.frame;
      const spokenSuccess =
        modeRef.current === 'spatial_safety'
          ? 'Kadr zarejestrowany w pamięci. Obraz jest gotowy do analizy przestrzennej.'
          : 'Kadr zarejestrowany w pamięci. Obraz jest gotowy do odczytu tekstu.';

      await speak(spokenSuccess, {
        onDone: () => {
          setState('IDLE');
          setCustomFeedback(null);
        },
        onStopped: () => {
          setState('IDLE');
          setCustomFeedback(null);
        },
      });

      setCustomFeedback(
        `Kadr w RAM: ${width}x${height} (${Math.round(sizeBytes / 1024)} KB, ${durationMs} ms, jasność: ${Math.round(averageLuminance * 100)}%)`
      );

      setTimeout(() => {
        setCustomFeedback(null);
      }, 4500);
    } catch (err: unknown) {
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
    triggerSuccess,
    triggerWarning,
    triggerError,
    startAudioPulse,
    stopAudioPulse,
    speak,
    stopSpeech,
  ]);

  /**
   * Długie przytrzymanie: powtarza ostatnią audiodeskrypcję z pamięci RAM (REQ-FEAT-003)
   */
  const handleScreenLongPress = useCallback(async (): Promise<void> => {
    if (isProcessing) return;

    await triggerCapture();
    setState('SPEAKING');

    const repeated = await repeatLast();
    if (!repeated) {
      setState('IDLE');
    }
  }, [isProcessing, triggerCapture, repeatLast]);

  // Czyszczenie przy odmontowaniu widoku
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
