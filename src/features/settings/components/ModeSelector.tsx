import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { OperationalMode, OPERATIONAL_MODE_LABELS } from '@/shared/types';

interface ModeSelectorProps {
  mode: OperationalMode;
  onToggleMode?: () => void;
  disabled?: boolean;
}

/**
 * Pasek nagłówka prezentujący bieżący tryb asystenta z możliwością jego natychmiastowego przełączenia
 * Spełnia rygor WCAG 2.2 AAA (kontrast min. 7:1, wysokość min. 48 dp, jasna rola button)
 */
export const ModeSelector: React.FC<ModeSelectorProps> = ({
  mode,
  onToggleMode,
  disabled = false,
}) => {
  const currentLabel = OPERATIONAL_MODE_LABELS[mode];
  const nextMode: OperationalMode =
    mode === 'spatial_safety' ? 'text_detail' : 'spatial_safety';
  const nextLabel = OPERATIONAL_MODE_LABELS[nextMode];

  return (
    <Pressable
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`AuraVision. Aktywny tryb: ${currentLabel}`}
      accessibilityHint={`Dotknij dwukrotnie, aby przełączyć tryb na: ${nextLabel}`}
      onPress={onToggleMode}
      disabled={disabled}
      className="min-h-touch px-4 py-3 bg-a11y-zinc flex-row justify-between items-center border-b-2 border-a11y-yellow active:opacity-80"
    >
      <View className="flex-row items-center">
        <Text className="text-a11y-yellow font-bold text-lg">AuraVision</Text>
      </View>
      <View className="flex-row items-center">
        <Text className="text-a11y-white font-semibold text-base mr-2">
          {currentLabel}
        </Text>
        <Text className="text-a11y-yellow font-bold text-xs border border-a11y-yellow px-2 py-0.5 rounded">
          Zmień
        </Text>
      </View>
    </Pressable>
  );
};
