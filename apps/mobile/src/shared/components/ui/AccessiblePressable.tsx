import React from 'react';
import { Pressable, PressableProps, AccessibilityRole } from 'react-native';

export interface AccessiblePressableProps extends PressableProps {
  accessibilityLabel: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityLiveRegion?: 'none' | 'polite' | 'assertive';
  minTouchTarget?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Bazowy komponent dotykowy spełniający wymóg WCAG 2.2 AAA (min. 48x48 dp)
 */
export const AccessiblePressable: React.FC<AccessiblePressableProps> = ({
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  accessibilityLiveRegion,
  minTouchTarget = true,
  disabled = false,
  className = '',
  children,
  ...rest
}) => {
  const touchTargetClasses = minTouchTarget ? 'min-h-touch min-w-touch' : '';
  const stateClass = disabled ? 'opacity-50' : 'active:opacity-80';

  return (
    <Pressable
      accessible={true}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityLiveRegion={accessibilityLiveRegion}
      aria-live={accessibilityLiveRegion === 'none' ? 'off' : accessibilityLiveRegion}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      className={`${touchTargetClasses} ${stateClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Pressable>
  );
};

