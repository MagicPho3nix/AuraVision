/**
 * Globalne stałe i budżet opóźnień systemowych.
 */

export const SYSTEM_CONSTANTS = {
  /** Twardy timeout żądania sieciowego (zwiększony do 12s na czas testów z lokalną kartą GPU) */
  LATENCY_TIMEOUT_MS: 12000,

  /** Cel opóźnienia P90 całego potoku End-to-End */
  LATENCY_TARGET_E2E_MS: 2000,

  /** Planowany sumaryczny budżet czasu potoku */
  LATENCY_BUDGET_TOTAL_PLANNED_MS: 1540,

  /** Rozbicie budżetu opóźnień na etapy */
  BUDGET: {
    CAPTURE_RAM_MS: 120,   
    UPLINK_NET_MS: 350,    
    BACKEND_ASGI_MS: 50,  
    INFERENCE_AI_MS: 850,  
    DOWNLINK_NET_MS: 80,   
    AUDIO_DAC_MS: 90,      
  },

  /** Interwał powtarzalnego pulsu audio podczas oczekiwania */
  AUDIO_PULSE_INTERVAL_MS: 600,

  /** Bufor ciszy wybudzający przetwornik DAC słuchawek Bluetooth */
  BLUETOOTH_SILENCE_BUFFER_MS: 80,

  /** Maksymalny bok klatki JPEG przesyłanej do serwera vLLM */
  MAX_FRAME_DIMENSION_PX: 1024,

  /** Kompresja JPEG klatki w RAM */
  JPEG_COMPRESSION_QUALITY: 0.75,

  /** Próg ciemności kadru (subsampling 32x32) */
  MIN_LUMINANCE_THRESHOLD: 0.05,
} as const;
