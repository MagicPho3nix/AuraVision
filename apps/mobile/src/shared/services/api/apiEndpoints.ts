import { ENV } from '@/config';

export const API_ENDPOINTS = {
  VISION_DESCRIBE: '/v1/vision/describe',
  HEALTH: '/health',
} as const;

export function getApiUrl(endpoint: string): string {
  const base = ENV.getApiBaseUrl().replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${base}${path}`;
}
