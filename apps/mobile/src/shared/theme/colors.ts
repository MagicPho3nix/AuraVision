export const A11Y_COLORS = {
  black: '#000000',
  yellow: '#FFD700',
  white: '#FFFFFF',
  zinc: '#18181B',
  red: '#FF6B6B',
} as const;

export type A11yColor = keyof typeof A11Y_COLORS;

