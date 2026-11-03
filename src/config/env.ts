/**
 * Konfiguracja środowiskowa aplikacji
 */

export const ENV = {
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'https://api.auravision.local/v1',
  IS_DEV: __DEV__,
} as const;

