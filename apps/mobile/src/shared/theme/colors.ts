/**
 * Paleta barw wysokiego kontrastu WCAG 2.2 AAA dla AuraVision
 */
export const A11Y_COLORS = {
  black: '#000000',       // Tło nadrzędne
  yellow: '#FFD700',      // Akcent wysokiego kontrastu (15:1 do czerni)
  white: '#FFFFFF',       // Główny tekst (21:1 do czerni)
  zinc: '#18181B',        // Panele i nagłówki (12.6:1 do żółci, 17.7:1 do bieli)
  red: '#FF6B6B',         // Ostrzeżenia i błędy (7.6:1 do czerni - norma AAA dla tekstu)
} as const;

export type A11yColor = keyof typeof A11Y_COLORS;

