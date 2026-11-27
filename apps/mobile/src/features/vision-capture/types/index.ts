import { OperationalMode } from '@/shared/types';

/**
 * Kontrakty danych i modele modułu vision-capture
 */

export interface FrameCaptureResult {
  base64: string;           // Czysty ciąg Base64 JPEG (bez zapisu na dysku)
  durationMs: number;       // Czas przechwycenia i weryfikacji w RAM (<= 120 ms)
  width: number;
  height: number;
  sizeBytes: number;        // Rozmiar w bajtach (< 120 KB)
  averageLuminance: number; // Znormalizowana średnia luminancja 0.0 - 1.0
}

export interface LuminanceAnalysisResult {
  averageLuminance: number;  // 0.0 do 1.0 (wartość 0 - 255 przeliczona)
  isLowLight: boolean;       // true jeśli Y < 5% (0.05)
  samplesCount: number;      // 1024 punkty pomiarowe (siatka 32x32)
}

export type CameraCaptureErrorCode =
  | 'CAMERA_NOT_READY'
  | 'PERMISSION_DENIED'
  | 'CAPTURE_FAILED'
  | 'LOW_LIGHT'             // Y < 5% (obiektyw zasłonięty / zbyt ciemno)
  | 'PAYLOAD_TOO_LARGE';     // > 120 KB

export interface CameraCaptureError {
  code: CameraCaptureErrorCode;
  message: string;
  userFeedbackPl: string;    // Deterministyczny komunikat TTS w języku polskim
}

export type CameraCaptureResponse =
  | { success: true; frame: FrameCaptureResult }
  | { success: false; error: CameraCaptureError };

export interface CaptureOptions {
  mode?: OperationalMode;
  quality?: number;          // Domyślnie 0.8
  maxDimension?: number;     // Domyślnie 1024 px
  forceTorch?: boolean;      // Wymuszenie doświetlenia latarką LED
}
