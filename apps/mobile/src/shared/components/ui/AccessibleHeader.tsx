import React from 'react';
import { View } from 'react-native';
import { AccessiblePressable } from './AccessiblePressable';

export interface AccessibleHeaderProps {
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Reużywalny pasek nagłówka o wysokim kontraście WCAG 2.2 AAA (min. 48 dp)
 */
export const AccessibleHeader: React.FC<AccessibleHeaderProps> = ({
  accessibilityLabel,
  accessibilityHint,
  onPress,
  disabled = false,
  children,
  className = '',
}) => {
  const containerClasses =
    `min-h-touch px-4 py-3 bg-a11y-zinc flex-row justify-between items-center border-b-2 border-a11y-yellow ${className}`.trim();

  if (onPress) {
    return (
      <AccessiblePressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        disabled={disabled}
        minTouchTarget={false}
        className={containerClasses}
      >
        {children}
      </AccessiblePressable>
    );
  }

  return (
    <View
      accessible={true}
      accessibilityRole="header"
      accessibilityLabel={accessibilityLabel}
      className={containerClasses}
    >
      {children}
    </View>
  );
};

