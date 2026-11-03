import React from 'react';
import { Pressable, Text, PressableProps } from 'react-native';

interface FullScreenTouchZoneProps extends Omit<PressableProps, 'children'> {
  label: string;
  hint?: string;
  promptText: string;
  isProcessing?: boolean;
}

/**
 * Pełnoekranowa strefa dotykowa (Single-Surface Hitbox) dla osób niewidomych i słabowidzących
 * Spełnia rygor WCAG 2.2 AAA oraz zasadę idempotentności.
 */
export const FullScreenTouchZone: React.FC<FullScreenTouchZoneProps> = ({
  label,
  hint,
  promptText,
  isProcessing = false,
  disabled,
  onPress,
  ...rest
}) => {
  return (
    <Pressable
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      disabled={disabled || isProcessing}
      onPress={onPress}
      className="flex-1 min-h-touch min-w-touch justify-center items-center active:bg-a11y-zinc/50 p-6"
      {...rest}
    >
      <Text className="text-a11y-yellow text-center text-2xl font-bold">
        {promptText}
      </Text>
    </Pressable>
  );
};

