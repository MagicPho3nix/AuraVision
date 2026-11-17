import { httpClient, API_ENDPOINTS } from '@/shared/services/api';
import {
  ClientTelemetry,
  OperationalMode,
  VisionDescribeRequest,
  VisionDescribeResponse,
} from '@/shared/types';

export interface UploadFrameParams {
  imageData: string;
  mode: OperationalMode;
  telemetry: ClientTelemetry;
  signal?: AbortSignal;
}

export async function uploadFrame({
  imageData,
  mode,
  telemetry,
  signal,
}: UploadFrameParams): Promise<VisionDescribeResponse> {
  const payload: VisionDescribeRequest = {
    image_data: imageData,
    mode,
    user_locale: 'pl_PL',
    client_telemetry: telemetry,
  };

  return await httpClient.post<VisionDescribeResponse>(
    API_ENDPOINTS.VISION_DESCRIBE,
    payload,
    { signal }
  );
}
