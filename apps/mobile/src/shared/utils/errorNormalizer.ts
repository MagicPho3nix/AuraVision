import { Rfc7807ProblemDetails } from '../types';
import { TTS_MESSAGES } from '@/features/audio-narration';

export interface NormalizedError {
  code: string;
  status: number;
  ttsFeedbackPl: string;
  isTimeout: boolean;
  isAborted: boolean;
  technicalMessage: string;
}

export const NETWORK_DISCONNECTED_FEEDBACK_PL =
  'Nie udało się połączyć z serwerem asystenta. Sprawdź połączenie sieciowe i spróbuj ponownie.';

export const RATE_LIMIT_FEEDBACK_PL =
  'Wysyłasz zapytania zbyt szybko. Odczekaj chwilę przed kolejną próbą.';

export function normalizeApiError(error: unknown, isTimeoutTriggered = false): NormalizedError {
  // 1. Jawna odpowiedź RFC 7807 zwrócona przez backend
  if (typeof error === 'object' && error !== null && 'tts_feedback_pl' in error) {
    const rfc = error as Rfc7807ProblemDetails;
    return {
      code: rfc.error_code || 'SERVER_ERROR',
      status: rfc.status || 500,
      ttsFeedbackPl: rfc.tts_feedback_pl,
      isTimeout: rfc.error_code === 'NETWORK_TIMEOUT',
      isAborted: false,
      technicalMessage: rfc.detail || rfc.title || 'RFC 7807 Error',
    };
  }

  // 2. Timeout lub przerwanie AbortController
  const isTimeout = isTimeoutTriggered || (error instanceof Error &&
    (error.name === 'TimeoutError' || error.message.toLowerCase().includes('timed out') || error.message.includes('ETIMEDOUT')));
  if (isTimeout) {
    return {
      code: 'NETWORK_TIMEOUT',
      status: 504,
      ttsFeedbackPl: TTS_MESSAGES.NETWORK_TIMEOUT,
      isTimeout: true,
      isAborted: false,
      technicalMessage: 'Request aborted due to timeout',
    };
  }

  if (error instanceof Error && error.name === 'AbortError') {
    return {
      code: 'USER_ABORTED',
      status: 499,
      ttsFeedbackPl: '',
      isTimeout: false,
      isAborted: true,
      technicalMessage: 'Request canceled by user',
    };
  }

  // 3. Statusy HTTP (429, 502, 503) bez pełnego RFC 7807
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = Number((error as { status: unknown }).status);
    if (status === 429) {
      return { code: 'RATE_LIMIT_EXCEEDED', status: 429, ttsFeedbackPl: RATE_LIMIT_FEEDBACK_PL, isTimeout: false, isAborted: false, technicalMessage: 'Too Many Requests (429)' };
    }
    if (status === 502 || status === 503) {
      return { code: 'SERVER_OVERLOAD', status, ttsFeedbackPl: TTS_MESSAGES.SERVER_OVERLOAD, isTimeout: false, isAborted: false, technicalMessage: `Server unavailable (${status})` };
    }
  }

  // 4. Brak połączenia sieciowego lub zerwanie gniazda
  const msg = error instanceof Error ? error.message : String(error);
  const isNetFail = ['Network request failed', 'Failed to fetch', 'fetch failed', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ERR_INTERNET_DISCONNECTED', 'SocketException', 'NetworkError'].some((p) => msg.includes(p));
  if (isNetFail) {
    return { code: 'NETWORK_DISCONNECTED', status: 0, ttsFeedbackPl: NETWORK_DISCONNECTED_FEEDBACK_PL, isTimeout: false, isAborted: false, technicalMessage: msg };
  }

  // 5. Fallback Fail-Safe (Zero-Silence)
  return { code: 'GENERIC_ERROR', status: 500, ttsFeedbackPl: TTS_MESSAGES.GENERIC_ERROR, isTimeout: false, isAborted: false, technicalMessage: msg };
}
