import React from 'react';
import { View, Text } from 'react-native';
import {
  OperationalMode,
  OPERATIONAL_MODE_LABELS,
  getNextOperationalMode,
} from '@/shared/types';
import { AccessibleHeader, HighContrastBadge } from '@/shared/components';

interface ModeSelectorProps {
  mode: OperationalMode;
  onToggleMode?: () => void;
  disabled?: boolean;
}

/**
 * Pasek wyboru trybu asysty (WCAG 2.2 AAA, wysoki kontrast, min. 48 dp)
 */
export const ModeSelector: React.FC<ModeSelectorProps> = ({
  mode,
  onToggleMode,
  disabled = false,
}) => {
  const currentLabel = OPERATIONAL_MODE_LABELS[mode];
  const nextMode = getNextOperationalMode(mode);
  const nextLabel = OPERATIONAL_MODE_LABELS[nextMode];

  return (
    <AccessibleHeader
      accessibilityLabel={`AuraVision. Aktywny tryb: ${currentLabel}`}
      accessibilityHint={`Dotknij dwukrotnie, aby przełączyć tryb na: ${nextLabel}`}
      onPress={onToggleMode}
      disabled={disabled}
    >
      <View className="flex-row items-center">
        <Text maxFontSizeMultiplier={2.0} className="text-a11y-yellow font-bold text-lg">AuraVision</Text>
      </View>
      <View className="flex-row items-center">
        <Text maxFontSizeMultiplier={2.0} className="text-a11y-white font-semibold text-base mr-2">
          {currentLabel}
        </Text>
        <HighContrastBadge label="Zmień" variant="yellow" />
      </View>
    </AccessibleHeader>
  );
};
