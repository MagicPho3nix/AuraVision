import jpeg from 'jpeg-js';
import { SYSTEM_CONSTANTS } from '@/config';
import { LuminanceAnalysisResult } from '../types';

/**
 * Serwis analizy luminancji i detekcji zasłonięcia obiektywu
 * Realizuje wymóg REQ-FEAT-005: Preprocessing Gate na siatce pikseli 32x32
 */
export class LuminanceFilterService {
  public static readonly SAMPLES_PER_AXIS = 32;
  public static readonly TOTAL_SAMPLES = 32 * 32; // 1024 punkty

  /**
   * Deterministyczny komunikat głosowy w przypadku zasłonięcia/ciemności
   */
  public static readonly LOW_LIGHT_FEEDBACK_PL =
    'Obraz jest zbyt ciemny lub obiektyw jest zasłonięty. Upewnij się, że aparat nie jest zakryty.';

  /**
   * Analizuje średnią luminancję klatki JPEG z bufora bajtów Uint8Array
   * Formuła: Y = 0.299*R + 0.587*G + 0.114*B
   */
  public analyzeLuminance(jpegBytes: Uint8Array): LuminanceAnalysisResult {
    try {
      // Dekodowanie JPEG w pamięci RAM bez zapisu na dysku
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
        const rowOffset = y * width * 3; // RGB (3 bajty na piksel)

        for (let xIndex = 0; xIndex < LuminanceFilterService.SAMPLES_PER_AXIS; xIndex++) {
          const x = Math.min(width - 1, xIndex * stepX);
          const pixelOffset = rowOffset + x * 3;

          const r = data[pixelOffset] ?? 0;
          const g = data[pixelOffset + 1] ?? 0;
          const b = data[pixelOffset + 2] ?? 0;

          // Formuła luminancji ITU-R BT.601
          const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
          sumLuminance += luminance;
          samplesCount++;
        }
      }

      const avgRawLuminance = samplesCount > 0 ? sumLuminance / samplesCount : 0;
      // Znormalizowana wartość w przedziale [0.0, 1.0]
      const normalizedLuminance = avgRawLuminance / 255.0;

      const isLowLight = normalizedLuminance < SYSTEM_CONSTANTS.MIN_LUMINANCE_THRESHOLD;

      return {
        averageLuminance: Number(normalizedLuminance.toFixed(4)),
        isLowLight,
        samplesCount,
      };
    } catch {
      // W razie błędu dekodowania, potraktuj jako kadr nieprawidłowy / ciemny
      return {
        averageLuminance: 0,
        isLowLight: true,
        samplesCount: 0,
      };
    }
  }
}

export const luminanceFilterService = new LuminanceFilterService();

