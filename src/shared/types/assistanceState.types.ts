/**
 * Globalne definicje stanów asystenta wizyjnego i modeli telemetrycznych
 */

export type OperationalMode = 'spatial_safety' | 'text_detail';

export type AssistanceState =
  | 'IDLE'          // Oczekiwanie na dotknięcie użytkownika
  | 'CAPTURING'     // Przechwytywanie klatki w pamięci RAM i analiza luminancji
  | 'TRANSMITTING'  // Przesyłanie payloadu do backendu AI i oczekiwanie na inferencję
  | 'SPEAKING'      // Odtwarzanie audiodeskrypcji przez natywny silnik TTS
  | 'ERROR';        // Stan deterministycznego komunikatu błędu

export interface ClientTelemetry {
  capture_duration_ms: number;     // Czas od tapnięcia do klatki w RAM (<= 120 ms)
  device_model: string;            // np. "Pixel 8", "iPhone 15 Pro"
  os_version: string;              // Wersja systemu operacyjnego
  network_type: 'wifi' | 'cellular' | 'unknown';
}

