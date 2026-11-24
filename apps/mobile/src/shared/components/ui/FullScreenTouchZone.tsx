import React from 'react';
import { Text, PressableProps } from 'react-native';
import { AccessiblePressable } from './AccessiblePressable';

export interface FullScreenTouchZoneProps extends Omit<PressableProps, 'children'> {
  label: string;
  hint?: string;
  promptText: string;
  isProcessing?: boolean;
}

/**
 * Pełnoekranowa strefa dotykowa (Single-Surface Hitbox) WCAG 2.2 AAA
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
    <AccessiblePressable
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityRole="button"
      accessibilityLiveRegion="polite"
      disabled={disabled || isProcessing}
      onPress={onPress}
      onLongPress={onLongPress}
      className={`flex-1 justify-center items-center p-6 ${
        isProcessing ? 'opacity-90' : 'active:bg-a11y-zinc/40'
      }`}
      {...rest}
    >
      <Text
        maxFontSizeMultiplier={2.0}
        className="text-a11y-yellow text-center text-2xl font-bold leading-relaxed px-4"
      >
        {promptText}
      </Text>
    </AccessiblePressable>
  );
};
