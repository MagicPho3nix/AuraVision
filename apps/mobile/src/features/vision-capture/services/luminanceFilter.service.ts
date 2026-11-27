import jpeg from 'jpeg-js';
import { SYSTEM_CONSTANTS } from '@/config';
import { LuminanceAnalysisResult } from '../types';

/**
 * Analizator jasności kadru sprawdzający przed wysłaniem, czy obiektyw nie jest zasłonięty lub niedoświetlony.
 */
export class LuminanceFilterService {
  public static readonly SAMPLES_PER_AXIS = 32;
  public static readonly TOTAL_SAMPLES = 32 * 32;

  public static readonly LOW_LIGHT_FEEDBACK_PL =
    'Obraz jest zbyt ciemny lub obiektyw jest zasłonięty. Upewnij się, że aparat nie jest zakryty.';

  public analyzeLuminance(jpegBytes: Uint8Array): LuminanceAnalysisResult {
    try {
      const decoded = jpeg.decode(jpegBytes, { useTArray: true, formatAsRGBA: false });
      const { width, height, data } = decoded;

      if (!width || !height || !data || data.length === 0) {
        return {
          averageLuminance: 0,
          isLowLight: true,
          samplesCount: 0,
        };
      }

      const stepX = Math.max(1, Math.floor(width / LuminanceFilterService.SAMPLES_PER_AXIS));
      const stepY = Math.max(1, Math.floor(height / LuminanceFilterService.SAMPLES_PER_AXIS));

      let sumLuminance = 0;
      let samplesCount = 0;

      for (let yIndex = 0; yIndex < LuminanceFilterService.SAMPLES_PER_AXIS; yIndex++) {
        const y = Math.min(height - 1, yIndex * stepY);
        const rowOffset = y * width * 3;

        for (let xIndex = 0; xIndex < LuminanceFilterService.SAMPLES_PER_AXIS; xIndex++) {
          const x = Math.min(width - 1, xIndex * stepX);
          const pixelOffset = rowOffset + x * 3;

          const r = data[pixelOffset] ?? 0;
          const g = data[pixelOffset + 1] ?? 0;
          const b = data[pixelOffset + 2] ?? 0;

          // Luminancja względna ITU-R BT.601
          const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
          sumLuminance += luminance;
          samplesCount++;
        }
      }

      const avgRawLuminance = samplesCount > 0 ? sumLuminance / samplesCount : 0;
      const normalizedLuminance = avgRawLuminance / 255.0;
      const isLowLight = normalizedLuminance < SYSTEM_CONSTANTS.MIN_LUMINANCE_THRESHOLD;

      return {
        averageLuminance: Number(normalizedLuminance.toFixed(4)),
        isLowLight,
        samplesCount,
      };
    } catch {
      return {
        averageLuminance: 0,
        isLowLight: true,
        samplesCount: 0,
      };
    }
  }
}

export const luminanceFilterService = new LuminanceFilterService();

