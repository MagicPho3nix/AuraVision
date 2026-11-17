import { SYSTEM_CONSTANTS } from '@/config';
import { getApiUrl } from './apiEndpoints';

export interface RequestOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
}

class HttpClient {
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }

  async request<T>(endpoint: string, init: RequestInit, options: RequestOptions = {}): Promise<T> {
    const url = getApiUrl(endpoint);
    const timeoutMs = options.timeoutMs ?? SYSTEM_CONSTANTS.LATENCY_TIMEOUT_MS;

    const controller = new AbortController();
    let isTimeoutTriggered = false;

    const timer = setTimeout(() => {
      isTimeoutTriggered = true;
      controller.abort();
    }, timeoutMs);

    // Połączenie z zewnętrznym sygnałem anulowania
    if (options.signal) {
      options.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Request-ID': this.generateRequestId(),
      ...options.headers,
    };

    try {
      const response = await fetch(url, {
        ...init,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          status: response.status,
          title: response.statusText,
          detail: `HTTP error ${response.status}`,
        }));
        throw errorData;
      }

      return (await response.json()) as T;
    } catch (error) {
      clearTimeout(timer);
      if (isTimeoutTriggered && error instanceof Error && error.name === 'AbortError') {
        const timeoutError = new Error('Request timed out');
        timeoutError.name = 'TimeoutError';
        throw timeoutError;
      }
      throw error;
    }
  }

  post<T>(endpoint: string, body: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body: JSON.stringify(body) }, options);
  }

  get<T>(endpoint: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' }, options);
  }
}

export const httpClient = new HttpClient();
