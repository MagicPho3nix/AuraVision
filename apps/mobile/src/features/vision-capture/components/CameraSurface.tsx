import React, { forwardRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { CameraView } from 'expo-camera';

export interface CameraSurfaceProps {
  isActive?: boolean;
  enableTorch?: boolean;      // Sterowanie doświetleniem latarką LED
  dimOverlayOpacity?: number; // Stopień przyciemnienia tła dla zachowania kontrastu WCAG AAA (domyślnie 0.4)
  onCameraReady?: () => void;
  onMountError?: (error: { message: string }) => void;
}

/**
 * Podgląd kamery aparatu ukryty przed drzewem dostępności TalkBack / VoiceOver
 * Zapewnia wyraźny, żywy podgląd w tle z delikatną nakładką kontrastową dla żółtego tekstu.
 */
export const CameraSurface = forwardRef<CameraView, CameraSurfaceProps>(
  ({ isActive = true, enableTorch = false, dimOverlayOpacity = 0.4, onCameraReady, onMountError }, ref) => {
    if (!isActive) {
      return null;
    }

    return (
      <View
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
        aria-hidden={true}
        accessibilityElementsHidden={true}
        importantForAccessibility="no-hide-descendants"
        className="overflow-hidden bg-a11y-black"
      >
        {/* 1. Żywy, pełnoekranowy podgląd kamery bez sztucznego przyciemniania modułu */}
        <CameraView
          ref={ref}
          facing="back"
          mode="picture"
          autofocus="on"
          flash="auto"
          enableTorch={enableTorch}
          style={StyleSheet.absoluteFillObject}
          aria-hidden={true}
          accessibilityElementsHidden={true}
          importantForAccessibility="no-hide-descendants"
          onCameraReady={onCameraReady}
          onMountError={onMountError}
        />

        {/* 2. Dedykowana nakładka kontrastowa WCAG AAA dla zapewnienia czytelności żółtego tekstu */}
        <View
          style={[
            StyleSheet.absoluteFillObject,
            { backgroundColor: '#000000', opacity: dimOverlayOpacity },
          ]}
        />
      </View>
    );
  }
);

CameraSurface.displayName = 'CameraSurface';
