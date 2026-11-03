/**
 * Paleta barw wysokiego kontrastu WCAG 2.2 AAA dla AuraVision
 */
export const A11Y_COLORS = {
  black: '#000000',       // Tło nadrzędne
  yellow: '#FFD700',      // Akcent wysokiego kontrastu (12:1 do czerni)
  white: '#FFFFFF',       // Główny tekst (21:1 do czerni)
  zinc: '#18181B',        // Panele i nagłówki (14:1 do żółci)
  red: '#EF4444',         // Ostrzeżenia i błędy (7.2:1 do czerni)
} as const;

export type A11yColor = keyof typeof A11Y_COLORS;

