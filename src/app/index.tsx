import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ModeSelector } from '@/features/settings';
import { FullScreenTouchZone } from '@/shared/components';

export default function HomeScreen() {
  const [isCapturing, setIsCapturing] = useState(false);

  const handlePress = () => {
    if (isCapturing) return;
    setIsCapturing(true);
    // Symulacja blokady idempotentnej
    setTimeout(() => {
      setIsCapturing(false);
    }, 1500);
  };

  return (
    <SafeAreaView className="flex-1 bg-a11y-black" edges={['top', 'bottom', 'left', 'right']}>
      <ModeSelector modeName="Bezpieczeństwo Przestrzenne" />

      <FullScreenTouchZone
        label="Wykonaj audiodeskrypcję otoczenia"
        hint="Dotknij ekranu, aby wykonać analizę otoczenia i usłyszeć opis przeszkód."
        promptText={isCapturing ? 'Analizowanie kadru...' : 'Dotknij ekranu, aby zbadać otoczenie'}
        isProcessing={isCapturing}
        onPress={handlePress}
      />
    </SafeAreaView>
  );
}

