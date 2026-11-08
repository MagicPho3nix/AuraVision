import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ModeSelector } from '@/features/settings';
import { FullScreenTouchZone } from '@/shared/components';
import { CameraSurface } from '@/features/vision-capture';
import { useAssistanceMachine } from '@/shared/hooks';

/**
 * Główny ekran asystenta wizyjnego AuraVision (HomeScreen)
 * Realizuje wymagania:
 * - TASK-105: Pełnoekranowa dominująca strefa dotykowa (Single-Surface Hitbox >= 48x48 dp)
 * - Maszyna stanów: IDLE -> CAPTURING -> TRANSMITTING -> SPEAKING -> ERROR
 * - Pełna dostępność WCAG 2.2 AAA dla osób niewidomych i słabowidzących
 */
export default function HomeScreen() {
  const {
    mode,
    statusPromptText,
    isProcessing,
    isSpeaking,
    handleScreenTap,
    handleScreenLongPress,
    toggleMode,
    cameraRef,
    onCameraReady,
    onMountError,
  } = useAssistanceMachine();

  const touchZoneHint = isSpeaking
    ? 'Dotknij w dowolnym miejscu, aby natychmiast wyciszyć mowę.'
    : isProcessing
    ? 'Trwa analiza otoczenia. Proszę czekać.'
    : 'Dotknij w dowolnym miejscu, aby wykonać analizę. Przytrzymaj dłużej, aby powtórzyć opis.';

  return (
    <SafeAreaView className="flex-1 bg-a11y-black" edges={['top', 'bottom', 'left', 'right']}>
      {/* 1. Żywy podgląd aparatu w tle z nakładką kontrastową (ukryty przed TalkBack/VoiceOver) */}
      <CameraSurface
        ref={cameraRef}
        isActive={true}
        dimOverlayOpacity={0.3}
        onCameraReady={onCameraReady}
        onMountError={onMountError}
      />

      <View className="flex-1 justify-between">
        {/* 2. Interaktywny nagłówek przełączania trybów asystenta (WCAG 2.2 AAA, >= 48x48 dp) */}
        <ModeSelector
          mode={mode}
          onToggleMode={toggleMode}
          disabled={isProcessing}
        />

        {/* 3. Pełnoekranowa dominująca strefa dotykowa (Single-Surface Hitbox) */}
        <FullScreenTouchZone
          label={`AuraVision. ${statusPromptText}`}
          hint={touchZoneHint}
          promptText={statusPromptText}
          isProcessing={isProcessing}
          onPress={handleScreenTap}
          onLongPress={handleScreenLongPress}
        />
      </View>
    </SafeAreaView>
  );
}
