export type OperationalMode = 'spatial_safety' | 'text_detail';

export type AssistanceState =
  | 'IDLE'
  | 'CAPTURING'
  | 'TRANSMITTING'
  | 'SPEAKING'
  | 'ERROR';

export interface ClientTelemetry {
  capture_duration_ms: number;
  device_model: string;
  os_version: string;
  network_type: 'wifi' | 'cellular' | 'unknown';
}

export const OPERATIONAL_MODE_LABELS: Record<OperationalMode, string> = {
  spatial_safety: 'Bezpieczeństwo Przestrzenne',
  text_detail: 'Czytanie i Detale',
};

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
