import { OperationalMode, ClientTelemetry } from './assistanceState.types';

export interface VisionDescribeRequest {
  image_data: string;
  mode: OperationalMode;
  user_locale: 'pl_PL';
  client_telemetry: ClientTelemetry;
}

export interface InferenceMetrics {
  vllm_ttft_ms: number;
  vllm_generation_ms: number;
  server_total_duration_ms: number;
  generated_tokens_count: number;
}

export interface VisionDescribeResponse {
  narration: string;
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
  tts_feedback_pl: string;
}

