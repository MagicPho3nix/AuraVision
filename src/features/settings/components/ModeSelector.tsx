import React from 'react';
import { View, Text } from 'react-native';

interface ModeSelectorProps {
  modeName: string;
}

/**
 * Pasek nagłówka prezentujący bieżący tryb asystenta
 * Spełnia wymóg WCAG 2.2 AAA (kontrast min. 7:1, wysokość min. 48 dp)
 */
export const ModeSelector: React.FC<ModeSelectorProps> = ({ modeName }) => {
  return (
    <View
      accessible={true}
      accessibilityRole="header"
      accessibilityLabel={`AuraVision. Aktywny tryb: ${modeName}`}
      className="min-h-touch px-4 py-3 bg-a11y-zinc flex-row justify-between items-center border-b-2 border-a11y-yellow"
    >
      <Text className="text-a11y-yellow font-bold text-lg">AuraVision</Text>
      <Text className="text-a11y-white font-semibold text-base">{modeName}</Text>
    </View>
  );
};

