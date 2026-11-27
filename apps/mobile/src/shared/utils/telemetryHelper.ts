import { Platform } from 'react-native';
import { ClientTelemetry } from '../types';

export function createClientTelemetry(captureDurationMs: number): ClientTelemetry {
  return {
    capture_duration_ms: captureDurationMs,
    device_model: Platform.select({
      ios: 'Apple Device',
      android: 'Android Device',
      default: 'Mobile Device',
    }),
    os_version: `${Platform.OS} ${Platform.Version}`,
    network_type: 'wifi',
  };
}
