import { describe, it, expect, vi } from 'vitest';
import { diagnoseConnectionError } from './useGeminiLiveInterview';

describe('useGeminiLiveInterview - diagnoseConnectionError', () => {
  it('diagnoses microphone permission denied error with action steps', () => {
    const error = new Error('Permission denied');
    error.name = 'NotAllowedError';

    const result = diagnoseConnectionError(error);

    expect(result.type).toBe('mic_denied');
    expect(result.message).toContain('Microphone permission was denied');
    expect(result.actionSteps?.length).toBeGreaterThan(0);
  });

  it('diagnoses missing microphone hardware with action steps', () => {
    const error = new Error('Requested device not found');
    error.name = 'NotFoundError';

    const result = diagnoseConnectionError(error);

    expect(result.type).toBe('no_mic');
    expect(result.message).toContain('No microphone was detected');
    expect(result.actionSteps?.some((s) => s.includes('Continue with text mode'))).toBe(true);
  });

  it('diagnoses microphone busy or in use by another app', () => {
    const error = new Error('Could not start audio source');
    error.name = 'NotReadableError';

    const result = diagnoseConnectionError(error);

    expect(result.type).toBe('mic_busy');
    expect(result.message).toContain('currently in use');
  });

  it('diagnoses connection timeout after 10s', () => {
    const error = { isTimeout: true, message: 'Timed out' };

    const result = diagnoseConnectionError(error);

    expect(result.type).toBe('timeout');
    expect(result.message).toContain('timed out after 10 seconds');
    expect(result.actionSteps?.some((s) => s.includes('Retry Connection'))).toBe(true);
  });

  it('diagnoses API rate limit exceeded (429)', () => {
    const error = {
      response: {
        status: 429,
        data: { error: { code: 'RATE_LIMIT_EXCEEDED' } },
      },
    };

    const result = diagnoseConnectionError(error);

    expect(result.type).toBe('rate_limit');
    expect(result.message).toContain('rate limit');
  });

  it('diagnoses offline network status', () => {
    const originalOnLine = navigator.onLine;
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });

    const result = diagnoseConnectionError(new Error('Network error'));

    expect(result.type).toBe('offline');
    expect(result.message).toContain('offline');

    Object.defineProperty(navigator, 'onLine', { value: originalOnLine, configurable: true });
  });
});

