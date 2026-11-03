import { OperationalMode } from '@/shared/types';

export interface FrameCaptureResult {
  base64: string;
  durationMs: number;
  width: number;
  height: number;
}

export interface CaptureOptions {
  mode: OperationalMode;
  quality?: number;
}

