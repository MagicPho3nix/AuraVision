import React, { forwardRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { CameraView } from 'expo-camera';

export interface CameraSurfaceProps {
  isActive?: boolean;
  enableTorch?: boolean;
  dimOverlayOpacity?: number;
  onCameraReady?: () => void;
  onMountError?: (error: { message: string }) => void;
}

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
