import { describe, it, expect, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import api from '@/lib/api';
import { diagnoseConnectionError, useGeminiLiveInterview } from './useGeminiLiveInterview';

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


describe('text interview fallback', () => {
  it('reuses an in-flight session, persists each answer once and opens the final report', async () => {
    let releaseStart!: () => void;
    const started = new Promise<void>((resolve) => { releaseStart = resolve; });
    const post = vi.spyOn(api, 'post').mockImplementation(async (url) => {
      if (url.endsWith('/start')) {
        await started;
        return { data: { data: { interview: { _id: 'interview' }, openingTurn: { responseText: 'Tell me about your work.' } } } };
      }
      if (url.endsWith('/message')) {
        const last = post.mock.calls.filter(([path]) => path.endsWith('/message')).length === 2;
        return { data: { data: { responseText: last ? 'Thank you.' : 'What did you learn?', questionNumber: 2, isFinalQuestion: last } } };
      }
      if (url.endsWith('/end')) return { data: { data: { interview: { _id: 'interview', status: 'completed' }, evaluation: { overallScore: 80 } } } };
      throw new Error(`Unexpected request to ${url}`);
    });
    const hook = renderHook(useGeminiLiveInterview);
    try {
      let start!: Promise<void>;
      act(() => {
        start = hook.result.current.startInterview({ type: 'Technical', difficulty: 'Intermediate', targetRole: 'Developer' });
      });
      act(() => hook.result.current.continueWithTextMode());
      await act(async () => { releaseStart(); await start; });
      expect(hook.result.current.connectionStatus).toBe('connected');
      expect(hook.result.current.audioMode).toBe('text-fallback');
      await act(async () => { await hook.result.current.sendCandidateTurn('I measured response time.'); });
      expect(post.mock.calls.map(([url]) => url)).toEqual(['/interviews/voice/start', '/interviews/voice/interview/message']);
      expect(hook.result.current.transcript.map((turn) => turn.speaker)).toEqual(['interviewer', 'candidate', 'interviewer']);
      expect(hook.result.current.state).toBe('listening');
      await act(async () => { await hook.result.current.sendCandidateTurn('I retested using the same workload.'); });
      expect(hook.result.current.state).toBe('completed');
      expect(hook.result.current.evaluationReport?.overallScore).toBe(80);
      expect(post.mock.calls.filter(([url]) => url.endsWith('/end'))).toHaveLength(1);
    } finally {
      hook.unmount();
      post.mockRestore();
    }
  });
});
