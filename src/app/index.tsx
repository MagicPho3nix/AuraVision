import React, { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ModeSelector } from '@/features/settings';
import { FullScreenTouchZone } from '@/shared/components';
import { CameraSurface, useCameraSnapshot } from '@/features/vision-capture';
import { useHapticPulse } from '@/features/sensory-feedback';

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

  const [feedbackText, setFeedbackText] = useState<string>('Dotknij ekranu, aby zbadać otoczenie');

  const handlePress = async () => {
    if (isCapturing) return;

    // T=0 ms: Natychmiastowe potwierdzenie haptyczne dotknięcia ekranu (Medium Impact)
    await triggerCapture();

    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        await triggerError();
        setFeedbackText('Wymagany dostęp do aparatu');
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

      // Sprzężenie haptyczne w zależności od rodzaju błędu
      if (result.error.code === 'LOW_LIGHT') {
        await triggerWarning();
      } else {
        await triggerError();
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
      }, 4000);
      return;
    }

    // Sukces: Wibracja potwierdzająca odebranie/przetworzenie klatki
    await triggerSuccess();

    const { durationMs, sizeBytes, width, height, averageLuminance } = result.frame;
    setFeedbackText(
      `Kadr w RAM: ${width}x${height} (${Math.round(sizeBytes / 1024)} KB, ${durationMs} ms, jasność: ${Math.round(averageLuminance * 100)}%)`
    );

    // Reset po krótkiej chwili (w kolejnych zadaniach nastąpi tu przejście do transmisji i TTS)
    setTimeout(() => {
      setFeedbackText('Dotknij ekranu, aby zbadać otoczenie');
    }, 3500);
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
          hint="Dotknij ekranu, aby wykonać analizę otoczenia i usłyszeć opis przeszkód."
          promptText={feedbackText}
          isProcessing={isCapturing}
          onPress={handlePress}
        />
      </View>
    </SafeAreaView>
  );
}

