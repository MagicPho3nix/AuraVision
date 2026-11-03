import { OperationalMode, ClientTelemetry } from './assistanceState.types';

/**
 * Globalne kontrakty komunikacji sieciowej z backendem AI (FastAPI + vLLM)
 */

export interface VisionDescribeRequest {
  image_data: string;              // Obraz JPEG w formacie Base64 (max 1024 px na dłuższym boku)
  mode: OperationalMode;           // Tryb pracy: 'spatial_safety' | 'text_detail'
  user_locale: 'pl_PL';            // Język audiodeskrypcji
  client_telemetry: ClientTelemetry;
}

export interface InferenceMetrics {
  vllm_ttft_ms: number;            // Time to First Token
  vllm_generation_ms: number;      // Czas generowania pełnej odpowiedzi
  server_total_duration_ms: number;// Całkowity czas procesowania zapytania w ASGI
  generated_tokens_count: number;  // Liczba tokenów
}

export interface VisionDescribeResponse {
  narration: string;               // Gotowy opis słowny w języku polskim
  priority_level: 'normal' | 'warning';
  mode: OperationalMode;
  metrics: InferenceMetrics;
}

export interface Rfc7807ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  error_code: string;
  tts_feedback_pl: string;         // Deterministyczny komunikat głosowy w języku polskim
}

