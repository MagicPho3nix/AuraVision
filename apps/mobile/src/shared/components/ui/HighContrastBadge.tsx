import React from 'react';
import { View, Text } from 'react-native';

export interface HighContrastBadgeProps {
  label: string;
  variant?: 'yellow' | 'zinc' | 'white';
  className?: string;
}

const BADGE_VARIANTS = {
  yellow: { container: 'border-a11y-yellow', text: 'text-a11y-yellow' },
  zinc: { container: 'border-a11y-zinc', text: 'text-a11y-zinc' },
  white: { container: 'border-a11y-white', text: 'text-a11y-white' },
};

/**
 * Reużywalny wskaźnik o wysokim kontraście (WCAG 2.2 AAA)
 */
export const HighContrastBadge: React.FC<HighContrastBadgeProps> = ({
  label,
  variant = 'yellow',
  className = '',
}) => {
  const styles = BADGE_VARIANTS[variant];

  return (
    <View className={`border px-2 py-0.5 rounded ${styles.container} ${className}`.trim()}>
      <Text maxFontSizeMultiplier={2.0} className={`font-bold text-xs ${styles.text}`}>
        {label}
      </Text>
    </View>
  );
};

