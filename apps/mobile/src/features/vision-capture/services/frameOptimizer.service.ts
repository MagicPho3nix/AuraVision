import * as FileSystem from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { SYSTEM_CONSTANTS } from '@/config';
import {
  CameraCaptureResponse,
  CaptureOptions,
  FrameCaptureResult,
} from '../types';
import { luminanceFilterService, LuminanceFilterService } from './luminanceFilter.service';

/**
 * Optymalizacja klatek JPEG i Zero-Disk Footprint w pamięci RAM
 */
export class FrameOptimizerService {
  public cleanBase64Prefix(base64: string): string {
    const commaIndex = base64.indexOf(',');
    return commaIndex !== -1 && base64.startsWith('data:')
      ? base64.substring(commaIndex + 1)
      : base64;
  }

  public calculateByteSize(cleanBase64: string): number {
    const padding = cleanBase64.endsWith('==') ? 2 : cleanBase64.endsWith('=') ? 1 : 0;
    return Math.floor((cleanBase64.length * 3) / 4) - padding;
  }

  public base64ToUint8Array(cleanBase64: string): Uint8Array {
    const binaryChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const lookup = new Uint8Array(256);
    for (let i = 0; i < binaryChars.length; i++) {
      lookup[binaryChars.charCodeAt(i)] = i;
    }

    const len = cleanBase64.length;
    let placeHolders = 0;
    if (cleanBase64.charAt(len - 1) === '=') placeHolders++;
    if (cleanBase64.charAt(len - 2) === '=') placeHolders++;

    const byteLength = (len * 3) / 4 - placeHolders;
    const bytes = new Uint8Array(byteLength);

    let cur = 0;
    for (let i = 0; i < len; i += 4) {
      const a = lookup[cleanBase64.charCodeAt(i)];
      const b = lookup[cleanBase64.charCodeAt(i + 1)];
      const c = lookup[cleanBase64.charCodeAt(i + 2)];
      const d = lookup[cleanBase64.charCodeAt(i + 3)];

      bytes[cur++] = (a << 2) | (b >> 4);
      if (cur < byteLength) bytes[cur++] = ((b & 15) << 4) | (c >> 2);
      if (cur < byteLength) bytes[cur++] = ((c & 3) << 6) | (d & 63);
    }
    return bytes;
  }

  /**
   * Preprocessing, analiza luminancji oraz natywne skalowanie z czyszczeniem plików tymczasowych
   */
  public async processFrameSnapshot(
    photo: { uri: string; width?: number; height?: number },
    options?: CaptureOptions
  ): Promise<CameraCaptureResponse> {
    const startTime = Date.now();
    let thumbUri: string | null = null;
    let resizedUri: string | null = null;

    try {
      // 1. Miniaturka 32x32 do analizy luminancji (Zero-Disk Preprocessing)
      const thumb = await manipulateAsync(
        photo.uri,
        [{ resize: { width: 32, height: 32 } }],
        { compress: 0.5, format: SaveFormat.JPEG, base64: true }
      );
      thumbUri = thumb.uri;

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

      // 2. Skalowanie dłuższego boku do max 1024 px i kompresja JPEG
      const maxDim = options?.maxDimension ?? SYSTEM_CONSTANTS.MAX_FRAME_DIMENSION_PX;
      const rawWidth = typeof photo.width === 'number' && !Number.isNaN(photo.width) ? photo.width : 0;
      const rawHeight = typeof photo.height === 'number' && !Number.isNaN(photo.height) ? photo.height : 0;

      const resizeAction =
        rawWidth > 0 && rawHeight > 0
          ? rawWidth > rawHeight
            ? { resize: { width: Math.min(rawWidth, maxDim) } }
            : { resize: { height: Math.min(rawHeight, maxDim) } }
          : { resize: { width: maxDim } };

      const resized = await manipulateAsync(photo.uri, [resizeAction], {
        compress: options?.quality ?? SYSTEM_CONSTANTS.JPEG_COMPRESSION_QUALITY,
        format: SaveFormat.JPEG,
        base64: true,
      });
      resizedUri = resized.uri;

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
      // 3. Artykuł II: Zero-Disk Footprint - usuwanie plików z pamięci masowej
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
