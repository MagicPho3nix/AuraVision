import { SYSTEM_CONSTANTS } from '@/config';
import { TtsEngineOptions } from '../types';

/**
 * Ustandaryzowane, deterministyczne komunikaty głosowe w języku polskim
 * Zgodne ze specyfikacją WCAG 2.2 AAA i procedurami Fail-Safe
 */
export const TTS_MESSAGES = {
  // Błędy lokalnego preprocessingu
  LOW_LIGHT: 'Obraz jest zbyt ciemny lub obiektyw jest zasłonięty. Upewnij się, że aparat nie jest zakryty.',
  PERMISSION_DENIED: 'Brak uprawnień do korzystania z aparatu. Zezwól na dostęp do kamery w ustawieniach telefonu.',
  
  // Błędy sieciowe i serwera AI (RFC 7807 Fail-Safe)
  NETWORK_TIMEOUT: 'Przekroczono czas oczekiwania na odpowiedź serwera. Sprawdź połączenie z internetem i spróbuj ponownie.',
  SERVER_OVERLOAD: 'Serwer sztucznej inteligencji jest chwilowo przeciążony. Spróbuj ponownie za moment.',
  GENERIC_ERROR: 'Wystąpił błąd podczas analizy obrazu. Spróbuj ponownie.',
  
  // Komunikaty trybów pracy
  MODE_SPATIAL_SAFETY: 'Aktywny tryb: Bezpieczeństwo Przestrzenne.',
  MODE_TEXT_DETAIL: 'Aktywny tryb: Czytanie i Detale.',
  
  // Bufor historii
  NO_PREVIOUS_NARRATION: 'Brak wcześniejszego opisu do powtórzenia.',
} as const;

/**
 * Domyślna konfiguracja silnika syntezy mowy dla AuraVision
 */
export const DEFAULT_TTS_CONFIG: TtsEngineOptions = {
  language: 'pl-PL',
  rate: 1.0,
  pitch: 1.0,
  silenceBufferMs: SYSTEM_CONSTANTS.BLUETOOTH_SILENCE_BUFFER_MS, // 80 ms bufor DAC Bluetooth
};

