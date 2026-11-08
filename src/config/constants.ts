/**
 * Globalne stałe i limity systemowe dla AuraVision
 */

export const SYSTEM_CONSTANTS = {
  /**
   * Twardy timeout żądania sieciowego (RFC 7807 Fail-Safe)
   */
  LATENCY_TIMEOUT_MS: 4000,

  /**
   * Cel opóźnienia P90 całego potoku End-to-End
   */
  LATENCY_TARGET_E2E_MS: 2000,

  /**
   * Interwał powtarzalnego pulsu audio podczas oczekiwania
   */
  AUDIO_PULSE_INTERVAL_MS: 600,

  /**
   * Bufor ciszy wybudzający przetwornik DAC słuchawek Bluetooth
   */
  BLUETOOTH_SILENCE_BUFFER_MS: 80,

  /**
   * Maksymalny bok klatki JPEG przesyłanej do serwera vLLM
   */
  MAX_FRAME_DIMENSION_PX: 1024,

  /**
   * Kompresja JPEG klatki w pamięci RAM (0.75 gwarantuje payload < 120 KB nawet przy bogatych w detale kadrach)
   */
  JPEG_COMPRESSION_QUALITY: 0.75,

  /**
   * Próg ciemności kadru (subsampling 32x32)
   */
  MIN_LUMINANCE_THRESHOLD: 0.05,
} as const;

