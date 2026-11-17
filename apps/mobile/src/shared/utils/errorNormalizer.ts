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

export function normalizeApiError(error: unknown, isTimeoutTriggered = false): NormalizedError {
  // Odpowiedź RFC 7807 zwrócona przez bramkę backendową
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

  // Przerwanie zapytania przez AbortController lub timeout
  const isTimeout =
    isTimeoutTriggered ||
    (error instanceof Error &&
      (error.name === 'TimeoutError' || error.message.toLowerCase().includes('timed out')));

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

  // Brak połączenia sieciowego lub odcięcie serwera
  const message = error instanceof Error ? error.message : String(error);
  const isNetworkFailure =
    message.includes('Network request failed') ||
    message.includes('Failed to fetch') ||
    message.includes('fetch failed') ||
    message.includes('ECONNREFUSED') ||
    message.includes('ENOTFOUND') ||
    message.includes('NetworkError');

  if (isNetworkFailure) {
    return {
      code: 'NETWORK_DISCONNECTED',
      status: 0,
      ttsFeedbackPl: 'Nie udało się połączyć z serwerem asystenta. Sprawdź połączenie sieciowe i spróbuj ponownie.',
      isTimeout: false,
      isAborted: false,
      technicalMessage: message,
    };
  }

  return {
    code: 'GENERIC_ERROR',
    status: 500,
    ttsFeedbackPl: TTS_MESSAGES.GENERIC_ERROR,
    isTimeout: false,
    isAborted: false,
    technicalMessage: message,
  };
}
