import { OperationalMode } from '@/shared/types';

export interface FrameCaptureResult {
  base64: string;
  durationMs: number;
  width: number;
  height: number;
  sizeBytes: number;
  averageLuminance: number;
}

export interface LuminanceAnalysisResult {
  averageLuminance: number;
  isLowLight: boolean;
  samplesCount: number;
}

export type CameraCaptureErrorCode =
  | 'CAMERA_NOT_READY'
  | 'PERMISSION_DENIED'
  | 'CAPTURE_FAILED'
  | 'LOW_LIGHT'
  | 'PAYLOAD_TOO_LARGE';

export interface CameraCaptureError {
  code: CameraCaptureErrorCode;
  message: string;
  userFeedbackPl: string;
}

export type CameraCaptureResponse =
  | { success: true; frame: FrameCaptureResult }
  | { success: false; error: CameraCaptureError };

export interface CaptureOptions {
  mode?: OperationalMode;
  quality?: number;
  maxDimension?: number;
  forceTorch?: boolean;
}

export function createCaptureError(
  code: CameraCaptureErrorCode,
  message: string,
  userFeedbackPl: string
): CameraCaptureResponse {
  return {
    success: false,
    error: { code, message, userFeedbackPl },
  };
}
