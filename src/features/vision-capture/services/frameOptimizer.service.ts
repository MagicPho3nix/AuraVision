import { SYSTEM_CONSTANTS } from '@/config';

/**
 * Serwis optymalizacji i weryfikacji parametrów klatki JPEG w pamięci RAM
 * Zgodny z Artykułem II Konstytucji (Zero-Disk Footprint)
 */
export class FrameOptimizerService {
  /**
   * Usuwa opcjonalny prefiks Data URI z ciągu Base64
   */
  public cleanBase64Prefix(base64: string): string {
    const commaIndex = base64.indexOf(',');
    if (commaIndex !== -1 && base64.startsWith('data:')) {
      return base64.substring(commaIndex + 1);
    }
    return base64;
  }

  /**
   * Oblicza rzeczywisty rozmiar danych binarnych na podstawie ciągu Base64
   */
  public calculateByteSize(cleanBase64: string): number {
    const padding = (cleanBase64.endsWith('==') ? 2 : cleanBase64.endsWith('=') ? 1 : 0);
    return Math.floor((cleanBase64.length * 3) / 4) - padding;
  }

  /**
   * Konwertuje ciąg Base64 na tablicę bajtów Uint8Array bezpośrednio w pamięci RAM
   * Nie korzysta z systemu plików
   */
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
   * Sprawdza czy wymiary klatki nie przekraczają założonego limitu
   */
  public validateDimensions(
    width: number,
    height: number,
    maxDimension: number = SYSTEM_CONSTANTS.MAX_FRAME_DIMENSION_PX
  ): boolean {
    return Math.max(width, height) <= maxDimension;
  }

  /**
   * Sprawdza czy waga klatki mieści się w budżecie przesyłu (< 120 KB)
   */
  public validatePayloadWeight(sizeBytes: number, maxBytes: number = 120 * 1024): boolean {
    return sizeBytes <= maxBytes;
  }

  /**
   * Jawnie zeruje referencje do bufora w pamięci, aby wspomóc Garbage Collector
   */
  public disposeBuffer(target: { base64?: string | null }): void {
    target.base64 = null;
  }
}

export const frameOptimizerService = new FrameOptimizerService();

