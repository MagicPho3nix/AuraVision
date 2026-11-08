import React, { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ModeSelector } from '@/features/settings';
import { FullScreenTouchZone } from '@/shared/components';
import { CameraSurface, useCameraSnapshot } from '@/features/vision-capture';
import { useHapticPulse } from '@/features/sensory-feedback';
import { useSpeechQueue, TTS_MESSAGES } from '@/features/audio-narration';

export default function HomeScreen() {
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
    startAudioPulse,
    stopAudioPulse,
  } = useHapticPulse();

  const { speak, stop: stopSpeech, repeatLast, isSpeaking } = useSpeechQueue();

  const [feedbackText, setFeedbackText] = useState<string>('Dotknij ekranu, aby zbadać otoczenie');

  const handlePress = async () => {
    // REQ-FEAT-003: Natychmiastowe przerywanie trwającej mowy po dotknięciu ekranu
    if (isSpeaking) {
      await stopSpeech();
      await triggerCapture();
      return;
    }

    if (isCapturing) return;

    // T=0 ms: Natychmiastowe potwierdzenie haptyczne dotknięcia ekranu (Medium Impact)
    await triggerCapture();

    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        await triggerError();
        setFeedbackText('Wymagany dostęp do aparatu');
        await speak(TTS_MESSAGES.PERMISSION_DENIED);
        return;
      }
    }

    setFeedbackText('Przechwytywanie kadru do pamięci...');
    // T+50 ms: Uruchomienie powtarzalnego, dyskretnego impulsu audio (co 600 ms)
    await startAudioPulse();

    const result = await captureFrame();

    // Natychmiastowe zatrzymanie pulsu audio po zakończeniu operacji
    await stopAudioPulse();

    if (!result.success) {
      console.error('[Capture Error]', result.error.code, result.error.message);

      // Sprzężenie haptyczne i głosowe TTS w zależności od rodzaju błędu
      if (result.error.code === 'LOW_LIGHT') {
        await triggerWarning();
        await speak(TTS_MESSAGES.LOW_LIGHT);
      } else {
        await triggerError();
        await speak(result.error.userFeedbackPl);
      }

      // Dla bramek biznesowych (np. zbyt ciemny obraz) wyświetlamy czysty polski komunikat WCAG AAA
      // Szczegół techniczny w nawiasie zachowujemy tylko dla nieoczekiwanych błędów technicznych
      const isExpectedGate =
        result.error.code === 'LOW_LIGHT' || result.error.code === 'PERMISSION_DENIED';
      const displayText = isExpectedGate
        ? result.error.userFeedbackPl
        : `${result.error.userFeedbackPl}\n\n[${result.error.message}]`;

      setFeedbackText(displayText);
      // Powrót do gotowości po wyświetleniu błędu
      setTimeout(() => {
        setFeedbackText('Dotknij ekranu, aby spróbować ponownie');
      }, 5000);
      return;
    }

    // Sukces: Wibracja potwierdzająca odebranie/przetworzenie klatki
    await triggerSuccess();

    const { durationMs, sizeBytes, width, height, averageLuminance } = result.frame;
    const spokenSuccess = 'Kadr zarejestrowany w pamięci. Obraz jest gotowy do analizy.';
    await speak(spokenSuccess);

    setFeedbackText(
      `Kadr w RAM: ${width}x${height} (${Math.round(sizeBytes / 1024)} KB, ${durationMs} ms, jasność: ${Math.round(averageLuminance * 100)}%)`
    );

    // Reset po krótkiej chwili (w kolejnych zadaniach nastąpi tu przejście do transmisji i pełnej narracji)
    setTimeout(() => {
      setFeedbackText('Dotknij ekranu, aby zbadać otoczenie');
    }, 4500);
  };

  /**
   * Długie przytrzymanie: powtarza ostatnią audiodeskrypcję z pamięci RAM (Zero-Disk Footprint)
   */
  const handleLongPress = async () => {
    await triggerCapture();
    await repeatLast();
  };

  return (
    <SafeAreaView className="flex-1 bg-a11y-black" edges={['top', 'bottom', 'left', 'right']}>
      {/* Stabilny, żywy podgląd aparatu z delikatną nakładką kontrastową */}
      <CameraSurface
        ref={cameraRef}
        isActive={true}
        dimOverlayOpacity={0.3}
        onCameraReady={onCameraReady}
        onMountError={onMountError}
      />

      <View className="flex-1 justify-between">
        <ModeSelector modeName="Bezpieczeństwo Przestrzenne" />

        <FullScreenTouchZone
          label="Wykonaj audiodeskrypcję otoczenia"
          hint="Dotknij ekranu, aby wykonać analizę lub wyciszyć mowę. Przytrzymaj dłużej, aby powtórzyć opis."
          promptText={feedbackText}
          isProcessing={isCapturing}
          onPress={handlePress}
          onLongPress={handleLongPress}
        />
      </View>
    </SafeAreaView>
  );
}

