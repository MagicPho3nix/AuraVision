export const SYSTEM_CONSTANTS = {
  // Timeout sieciowy (dostosowany pod kątem lokalnej inferencji modeli 7B)
  LATENCY_TIMEOUT_MS: 20000,
  LATENCY_TARGET_E2E_MS: 2000,
  LATENCY_BUDGET_TOTAL_PLANNED_MS: 1540,

  BUDGET: {
    CAPTURE_RAM_MS: 120,   
    UPLINK_NET_MS: 350,    
    BACKEND_ASGI_MS: 50,  
    INFERENCE_AI_MS: 850,  
    DOWNLINK_NET_MS: 80,   
    AUDIO_DAC_MS: 90,      
  },

  AUDIO_PULSE_INTERVAL_MS: 600,
  // Bufor ciszy wybudzający przetwornik DAC słuchawek Bluetooth
  BLUETOOTH_SILENCE_BUFFER_MS: 80,

  MAX_FRAME_DIMENSION_PX: 1024,
  MAX_TEXT_FRAME_DIMENSION_PX: 1280,
  JPEG_COMPRESSION_QUALITY: 0.75,
  MIN_LUMINANCE_THRESHOLD: 0.05,
} as const;
