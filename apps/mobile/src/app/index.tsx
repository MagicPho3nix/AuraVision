import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ModeSelector } from '@/features/settings';
import { FullScreenTouchZone } from '@/shared/components';
import { CameraSurface } from '@/features/vision-capture';
import { useAssistanceMachine } from '@/shared/hooks';
import { getTouchZoneHint } from '@/shared/types';

/**
 * Główny ekran asystenta wizyjnego AuraVision (HomeScreen)
 */
export default function HomeScreen() {
  const {
    mode,
    statusPromptText,
    isProcessing,
    isSpeaking,
    isTorchOn,
    handleScreenTap,
    handleScreenLongPress,
    toggleMode,
    cameraRef,
    onCameraReady,
    onMountError,
  } = useAssistanceMachine();

  const touchZoneHint = getTouchZoneHint(isSpeaking, isProcessing);

  return (
    <SafeAreaView className="flex-1 bg-a11y-black" edges={['top', 'bottom', 'left', 'right']}>
      {/* 1. Podgląd kamery w tle (ukryty przed TalkBack/VoiceOver) */}
      <CameraSurface
        ref={cameraRef}
        isActive={true}
        enableTorch={isTorchOn}
        dimOverlayOpacity={0.3}
        onCameraReady={onCameraReady}
        onMountError={onMountError}
      />

      <View className="flex-1 justify-between">
        {/* 2. Nagłówek przełączania trybów asystenta */}
        <ModeSelector
          mode={mode}
          onToggleMode={toggleMode}
          disabled={isProcessing}
        />

        {/* 3. Pełnoekranowa strefa dotykowa (Single-Surface Hitbox) */}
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
