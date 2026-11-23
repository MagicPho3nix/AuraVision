/**
 * Globalne definicje stanów asystenta wizyjnego i modeli telemetrycznych
 * Zgodne ze specyfikacją AuraVision i architekturą SDD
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

/**
 * Czytelne dla użytkownika polskie etykiety trybów pracy (WCAG 2.2 AAA)
 */
export const OPERATIONAL_MODE_LABELS: Record<OperationalMode, string> = {
  spatial_safety: 'Bezpieczeństwo Przestrzenne',
  text_detail: 'Czytanie i Detale',
};

/**
 * Deterministyczne teksty statusowe dla osób słabowidzących (żółty tekst o wysokim kontraście)
 */
export const STATE_PROMPT_TEXTS: Record<AssistanceState, Record<OperationalMode, string>> = {
  IDLE: {
    spatial_safety: 'Dotknij ekranu, aby zbadać otoczenie',
    text_detail: 'Dotknij ekranu, aby odczytać tekst',
  },
  CAPTURING: {
    spatial_safety: 'Przechwytywanie kadru do pamięci...',
    text_detail: 'Przechwytywanie tekstu do pamięci...',
  },
  TRANSMITTING: {
    spatial_safety: 'Analizowanie otoczenia przez sztuczną inteligencję...',
    text_detail: 'Rozpoznawanie tekstu przez sztuczną inteligencję...',
  },
  SPEAKING: {
    spatial_safety: 'Odtwarzanie opisu otoczenia. Dotknij, aby wyciszyć.',
    text_detail: 'Odczytywanie tekstu. Dotknij, aby wyciszyć.',
  },
  ERROR: {
    spatial_safety: 'Dotknij ekranu, aby spróbować ponownie',
    text_detail: 'Dotknij ekranu, aby spróbować ponownie',
  },
};

export function getNextOperationalMode(current: OperationalMode): OperationalMode {
  return current === 'spatial_safety' ? 'text_detail' : 'spatial_safety';
}

export function getTouchZoneHint(isSpeaking: boolean, isProcessing: boolean): string {
  if (isSpeaking) {
    return 'Dotknij w dowolnym miejscu, aby natychmiast wyciszyć mowę.';
  }
  if (isProcessing) {
    return 'Trwa analiza otoczenia. Proszę czekać.';
  }
  return 'Dotknij w dowolnym miejscu, aby wykonać analizę. Przytrzymaj dłużej, aby powtórzyć opis.';
}

export function getSpokenSuccessText(mode: OperationalMode): string {
  return mode === 'spatial_safety'
    ? 'Kadr zarejestrowany w pamięci. Obraz jest gotowy do analizy przestrzennej.'
    : 'Kadr zarejestrowany w pamięci. Obraz jest gotowy do odczytu tekstu.';
}

export function formatFrameTelemetry(frame: {
  width: number;
  height: number;
  sizeBytes: number;
  durationMs: number;
  averageLuminance: number;
}): string {
  const kb = Math.round(frame.sizeBytes / 1024);
  const lumPercent = Math.round(frame.averageLuminance * 100);
  return `Kadr w RAM: ${frame.width}x${frame.height} (${kb} KB, ${frame.durationMs} ms, jasność: ${lumPercent}%)`;
}

export function formatPipelineTelemetry(
  frame: {
    width: number;
    height: number;
    sizeBytes: number;
    durationMs: number;
    averageLuminance: number;
  },
  e2eDurationMs: number
): string {
  const kb = Math.round(frame.sizeBytes / 1024);
  const status = e2eDurationMs <= 2000 ? 'OK' : 'PRZEKROCZONO';
  return `RAM: ${kb} KB | Kadr: ${frame.durationMs} ms | E2E: ${e2eDurationMs} ms (${status})`;
}
