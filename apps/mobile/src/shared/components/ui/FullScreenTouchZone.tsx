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
 * Spełnia rygor WCAG 2.2 AAA (min. 48x48 dp, kontrast > 12:1) oraz zasadę idempotentności i ochrony przed wieloklikiem.
 */
export const FullScreenTouchZone: React.FC<FullScreenTouchZoneProps> = ({
  label,
  hint,
  promptText,
  isProcessing = false,
  disabled,
  onPress,
  onLongPress,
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
      onLongPress={onLongPress}
      className={`flex-1 min-h-touch min-w-touch justify-center items-center p-6 ${
        isProcessing ? 'opacity-90' : 'active:bg-a11y-zinc/40'
      }`}
      {...rest}
    >
      <Text className="text-a11y-yellow text-center text-2xl font-bold leading-relaxed px-4">
        {promptText}
      </Text>
    </Pressable>
  );
};
