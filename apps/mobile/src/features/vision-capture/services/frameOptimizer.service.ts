import * as FileSystem from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { SYSTEM_CONSTANTS } from '@/config';
import {
  cleanBase64Prefix,
  calculateByteSize,
  base64ToUint8Array,
} from '@/shared/utils';
import {
  CameraCaptureResponse,
  CaptureOptions,
  FrameCaptureResult,
} from '../types';
import { luminanceFilterService, LuminanceFilterService } from './luminanceFilter.service';

/**
 * Optymalizacja klatek JPEG w pamięci RAM z zerowym śladem dyskowym.
 */
export class FrameOptimizerService {
  public cleanBase64Prefix = cleanBase64Prefix;
  public calculateByteSize = calculateByteSize;
  public base64ToUint8Array = base64ToUint8Array;

  public async processFrameSnapshot(
    photo: { uri: string; width?: number; height?: number },
    options?: CaptureOptions
  ): Promise<CameraCaptureResponse> {
    const startTime = Date.now();
    let thumbUri: string | null = null;
    let resizedUri: string | null = null;

    try {
      const isText = options?.mode === 'text_detail';
      const maxDim =
        options?.maxDimension ??
        (isText ? SYSTEM_CONSTANTS.MAX_TEXT_FRAME_DIMENSION_PX : SYSTEM_CONSTANTS.MAX_FRAME_DIMENSION_PX);
      const compressQuality =
        options?.quality ?? (isText ? 0.85 : SYSTEM_CONSTANTS.JPEG_COMPRESSION_QUALITY);
      const rawWidth = typeof photo.width === 'number' && !Number.isNaN(photo.width) ? photo.width : 0;
      const rawHeight = typeof photo.height === 'number' && !Number.isNaN(photo.height) ? photo.height : 0;

      const resizeAction =
        rawWidth > 0 && rawHeight > 0
          ? rawWidth > rawHeight
            ? { resize: { width: Math.min(rawWidth, maxDim) } }
            : { resize: { height: Math.min(rawHeight, maxDim) } }
          : { resize: { width: maxDim } };

      // Równoległe generowanie miniaturki 32x32 do analizy oraz skompresowanego kadru
      const [thumb, resized] = await Promise.all([
        manipulateAsync(
          photo.uri,
          [{ resize: { width: 32, height: 32 } }],
          { compress: 0.5, format: SaveFormat.JPEG, base64: true }
        ),
        manipulateAsync(
          photo.uri,
          [resizeAction],
          {
            compress: compressQuality,
            format: SaveFormat.JPEG,
            base64: true,
          }
        ),
      ]);

      thumbUri = thumb.uri;
      resizedUri = resized.uri;

      let analyzedLuminance = 0.5;
      if (thumb.base64) {
        const thumbBytes = this.base64ToUint8Array(thumb.base64);
        const lumResult = luminanceFilterService.analyzeLuminance(thumbBytes);
        analyzedLuminance = lumResult.averageLuminance;

        if (lumResult.isLowLight) {
          return {
            success: false,
            error: {
              code: 'LOW_LIGHT',
              message: `Frame rejected: Luminance (${lumResult.averageLuminance}) below threshold.`,
              userFeedbackPl: LuminanceFilterService.LOW_LIGHT_FEEDBACK_PL,
            },
          };
        }
      }

      if (!resized.base64) {
        return {
          success: false,
          error: {
            code: 'CAPTURE_FAILED',
            message: 'Failed to generate optimized base64 payload.',
            userFeedbackPl: 'Błąd podczas przetwarzania obrazu. Spróbuj ponownie.',
          },
        };
      }

      const cleanBase64 = this.cleanBase64Prefix(resized.base64);
      const sizeBytes = this.calculateByteSize(cleanBase64);
      const durationMs = Date.now() - startTime;

      const frame: FrameCaptureResult = {
        base64: cleanBase64,
        durationMs,
        width: resized.width,
        height: resized.height,
        sizeBytes,
        averageLuminance: analyzedLuminance,
      };

      return { success: true, frame };
    } catch (err: unknown) {
      const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      return {
        success: false,
        error: {
          code: 'CAPTURE_FAILED',
          message,
          userFeedbackPl: 'Wystąpił błąd podczas próby wykonania zdjęcia. Spróbuj ponownie.',
        },
      };
    } finally {
      // 3. Natychmiastowe usunięcie plików tymczasowych z pamięci masowej
      await this.cleanupTempFiles([photo.uri, thumbUri, resizedUri]);
    }
  }

  public async cleanupTempFiles(uris: (string | null | undefined)[]): Promise<void> {
    const validUris = uris.filter((u): u is string => Boolean(u));
    await Promise.all(
      validUris.map((u) => FileSystem.deleteAsync(u, { idempotent: true }).catch(() => {}))
    );
  }

  public disposeBuffer(target: { base64?: string | null }): void {
    target.base64 = null;
  }
}

export const frameOptimizerService = new FrameOptimizerService();
