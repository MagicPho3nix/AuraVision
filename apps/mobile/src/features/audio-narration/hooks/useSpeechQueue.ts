import { useCallback, useEffect, useState } from 'react';
import { ttsEngineService } from '../services/ttsEngine.service';
import { TtsEngineOptions } from '../types';

/**
 * Hook zarządzający syntezą mowy, Audio Ducking i buforem powtarzania
 * Zapewnia natychmiastowe przerywanie mowy oraz automatyczne sprzątanie przy odmontowaniu
 */
export function useSpeechQueue() {
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [lastSpokenText, setLastSpokenText] = useState<string | null>(null);

  /**
   * Wypowiada zadany tekst przez natywny silnik TTS (pl-PL)
   */
  const speak = useCallback(
    async (text: string, options?: Partial<TtsEngineOptions>): Promise<void> => {
      setLastSpokenText(text);
      setIsSpeaking(true);

      try {
        await ttsEngineService.speak(text, {
          ...options,
          onStart: () => {
            setIsSpeaking(true);
            options?.onStart?.();
          },
          onDone: () => {
            setIsSpeaking(false);
            options?.onDone?.();
          },
          onStopped: () => {
            setIsSpeaking(false);
            options?.onStopped?.();
          },
          onError: (err) => {
            setIsSpeaking(false);
            options?.onError?.(err);
          },
        });
      } catch {
        setIsSpeaking(false);
      }
    },
    []
  );

  /**
   * Natychmiast przerywa mowę (np. przy dotknięciu ekranu lub geście Magic Tap)
   */
  const stop = useCallback(async (): Promise<void> => {
    setIsSpeaking(false);
    await ttsEngineService.stop();
  }, []);

  /**
   * Powtarza ostatnią audiodeskrypcję z pamięci RAM bez ponownego zdjęcia
   */
  const repeatLast = useCallback(async (): Promise<boolean> => {
    return ttsEngineService.repeatLast();
  }, []);

  // Automatyczne zatrzymanie syntezy przy odmontowaniu widoku
  useEffect(() => {
    return () => {
      ttsEngineService.stop();
    };
  }, []);

  return {
    speak,
    stop,
    repeatLast,
    isSpeaking,
    lastSpokenText,
  };
}

