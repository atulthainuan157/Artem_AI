import { useState, useRef, useEffect, useCallback } from 'react';
import api from '@/lib/api';

export type InterviewState =
  | 'idle'
  | 'connecting'
  | 'ready'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'paused'
  | 'ending'
  | 'completed'
  | 'error';

export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'failed';

export type AudioMode = 'voice' | 'text-fallback';

export interface ConnectionErrorDetails {
  type: 'mic_denied' | 'no_mic' | 'mic_busy' | 'timeout' | 'offline' | 'rate_limit' | 'server_error' | 'generic';
  message: string;
  actionSteps?: string[];
}

export interface TranscriptEntry {
  id: string;
  speaker: 'interviewer' | 'candidate' | 'system';
  text: string;
  timestamp: Date;
  isFinal?: boolean;
}

export interface VoiceEvaluationDimension {
  score: number;
  feedback: string;
}

export interface VoiceQuestionFeedback {
  question: string;
  answerSummary: string;
  score: number;
  feedback: string;
}

export interface VoiceEvaluationReport {
  overallScore: number;
  technicalCorrectness: VoiceEvaluationDimension;
  relevance: VoiceEvaluationDimension;
  explanationAndReasoning: VoiceEvaluationDimension;
  communicationClarity: VoiceEvaluationDimension;
  completeness: VoiceEvaluationDimension;
  examplesAndExperience: VoiceEvaluationDimension;
  strengths: string[];
  weaknesses: string[];
  actionableSuggestions: string[];
  questionFeedback: VoiceQuestionFeedback[];
  recommendedPracticeTopics: string[];
  evaluatedAt: string | Date;
}

export interface StartInterviewParams {
  type: string;
  difficulty: string;
  targetRole: string;
  duration?: number;
  voiceName?: string;
}

/**
 * Categorizes connection and media errors into user-friendly descriptions and actionable steps
 */
export function diagnoseConnectionError(err: any): ConnectionErrorDetails {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      type: 'offline',
      message: 'You appear to be offline. Please check your network connection and try again.',
      actionSteps: [
        'Check your Wi-Fi or Ethernet connection',
        'Verify that your internet connection is active',
        'Click "Retry Connection" once you are back online',
      ],
    };
  }

  const errName = err?.name || '';
  const errMsg = (err?.message || '').toLowerCase();

  if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errMsg.includes('permission denied')) {
    return {
      type: 'mic_denied',
      message: 'Microphone permission was denied in your browser.',
      actionSteps: [
        'Click the camera/microphone or lock icon in your browser address bar (left of the URL)',
        'Change the Microphone permission setting to "Allow"',
        'Click "Retry Connection" below, or choose "Continue with text mode" to type your answers',
      ],
    };
  }

  if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError' || errMsg.includes('not found') || errMsg.includes('no audio')) {
    return {
      type: 'no_mic',
      message: 'No microphone was detected on your device.',
      actionSteps: [
        'Ensure an external microphone or headset is plugged in securely',
        'Check your operating system sound settings to confirm a microphone is enabled',
        'Or click "Continue with text mode" to proceed without audio',
      ],
    };
  }

  if (errName === 'NotReadableError' || errName === 'TrackStartError' || errMsg.includes('busy') || errMsg.includes('already in use')) {
    return {
      type: 'mic_busy',
      message: 'Your microphone is currently in use by another application.',
      actionSteps: [
        'Close other applications that might be using the microphone (e.g. Zoom, Teams, Google Meet)',
        'Click "Retry Connection" once the other app is closed',
        'Or click "Continue with text mode" to proceed immediately',
      ],
    };
  }

  if (err?.code === 'ECONNABORTED' || errMsg.includes('timeout') || err?.isTimeout) {
    return {
      type: 'timeout',
      message: 'Audio connection setup timed out after 10 seconds.',
      actionSteps: [
        'Click "Retry Connection" to attempt establishing the audio link again',
        'Or click "Continue with text mode" to begin interviewing immediately via keyboard',
      ],
    };
  }

  if (err?.response?.status === 429 || err?.response?.data?.error?.code === 'RATE_LIMIT_EXCEEDED' || errMsg.includes('quota') || errMsg.includes('rate limit')) {
    return {
      type: 'rate_limit',
      message: 'API rate limit or quota exceeded. Please wait a moment before retrying.',
      actionSteps: [
        'Wait a few seconds for the request quota to replenish',
        'Click "Retry Connection" to try again',
        'Or proceed with text mode',
      ],
    };
  }

  return {
    type: 'generic',
    message: err?.response?.data?.error?.message || err?.message || 'Failed to establish voice session with the interviewer.',
    actionSteps: [
      'Click "Retry Connection" to re-attempt the connection',
      'Or click "Continue with text mode" to continue without audio',
    ],
  };
}

export function useGeminiLiveInterview() {
  const [state, setState] = useState<InterviewState>('idle');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [connectionAttempt, setConnectionAttempt] = useState<number>(1);
  const [audioMode, setAudioMode] = useState<AudioMode>('voice');
  const [isMicAvailable, setIsMicAvailable] = useState<boolean>(false);
  const [errorDetails, setErrorDetails] = useState<ConnectionErrorDetails | null>(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [questionNumber, setQuestionNumber] = useState<number>(1);
  const [totalQuestions, setTotalQuestions] = useState<number>(5);
  const [candidateVolume, setCandidateVolume] = useState<number>(0);
  const [interviewerVolume, setInterviewerVolume] = useState<number>(0);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [evaluationReport, setEvaluationReport] = useState<VoiceEvaluationReport | null>(null);
  const [interviewDetails, setInterviewDetails] = useState<any>(null);

  // References to keep lifecycle clean
  const stateRef = useRef<InterviewState>(state);
  stateRef.current = state;

  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  const interviewIdRef = useRef<string | null>(interviewId);
  interviewIdRef.current = interviewId;

  const interviewDetailsRef = useRef<any>(null);
  interviewDetailsRef.current = interviewDetails;

  const currentParamsRef = useRef<StartInterviewParams | null>(null);
  const audioModeRef = useRef<AudioMode>('voice');
  audioModeRef.current = audioMode;

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const speakerAnalyserRef = useRef<AnalyserNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const websocketRef = useRef<WebSocket | null>(null);
  const recognitionRef = useRef<any>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Connection and backoff timers
  const connectionAbortControllerRef = useRef<AbortController | null>(null);
  const connectionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backoffTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechFallbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Audio queue for 24kHz PCM chunks
  const audioQueueRef = useRef<AudioBufferSourceNode[]>([]);
  const nextPlayTimeRef = useRef<number>(0);

  // Fallback engine flag
  const useFallbackBridgeRef = useRef(false);
  const systemEventRef = useRef<Promise<void>>(Promise.resolve());
  const submittingRef = useRef(false);

  // Helper to append transcript message
  const appendTranscript = useCallback((speaker: 'interviewer' | 'candidate' | 'system', text: string, turnId?: string) => {
    if (!text.trim()) return;
    const entry: TranscriptEntry = {
      id: turnId || `turn-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      speaker,
      text: text.trim(),
      timestamp: new Date(),
      isFinal: true,
    };

    setTranscript((prev) => {
      // Avoid duplicate turn IDs
      if (prev.some((p) => p.id === entry.id)) return prev;
      return [...prev, entry];
    });

    // The start and message endpoints persist both speakers. Only UI notices use the event endpoint.
    const activeId = interviewIdRef.current;
    if (activeId && speaker === 'system') {
      systemEventRef.current = systemEventRef.current.then(async () => {
        await api.post(`/interviews/voice/${activeId}/events`, {
          events: [{ speaker, text: entry.text, turnId: entry.id, isFinal: true }],
        });
      }).catch((err) => console.warn('[Voice Interview] Failed to sync system event:', err));
    }
  }, []);

  // Flush and cancel any playing interviewer audio (barge-in interruption)
  const speechGenerationRef = useRef(0);
  const stopAudioPlayback = useCallback(() => {
    speechGenerationRef.current++;
    if (speechFallbackTimeoutRef.current) clearTimeout(speechFallbackTimeoutRef.current);
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      audioQueueRef.current.forEach((node) => {
        try {
          node.stop();
          node.disconnect();
        } catch {
          // ignore
        }
      });
      audioQueueRef.current = [];
      nextPlayTimeRef.current = 0;
      setInterviewerVolume(0);
    } catch (err) {
      console.warn('[Voice Interview] Error stopping audio playback:', err);
    }
  }, []);

  // Play spoken text through Web Speech API (fallback synthesizer) with safety timeout
  const speakWithSynthesis = useCallback((text: string, onEnd?: () => void) => {
    if (audioModeRef.current === 'text-fallback' || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setState('listening');
      onEnd?.();
      return;
    }

    stopAudioPlayback();
    const generation = speechGenerationRef.current;
    setState('speaking');

    let finished = false;
    const safeEnd = () => {
      if (finished || generation !== speechGenerationRef.current) return;
      finished = true;
      if (speechFallbackTimeoutRef.current) {
        clearTimeout(speechFallbackTimeoutRef.current);
        speechFallbackTimeoutRef.current = null;
      }
      setInterviewerVolume(0);
      if (stateRef.current !== 'completed' && stateRef.current !== 'paused' && stateRef.current !== 'error') {
        setState('listening');
      }
      if (onEnd) onEnd();
    };

    // Safety timeout: prevent synthesis engine from stalling on background tabs or blocked speech
    const expectedDurationMs = Math.min(20000, Math.max(3500, text.length * 80));
    speechFallbackTimeoutRef.current = setTimeout(() => {
      console.warn('[Voice Interview] Speech synthesis safety timeout triggered.');
      safeEnd();
    }, expectedDurationMs);

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      // Pick best English voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(
        (v) => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Ava'))
      ) || voices.find((v) => v.lang.startsWith('en'));

      if (preferredVoice) utterance.voice = preferredVoice;

      let volInterval: any = null;
      utterance.onstart = () => {
        volInterval = setInterval(() => {
          if (stateRef.current === 'speaking') {
            setInterviewerVolume(0.35 + Math.random() * 0.45);
          }
        }, 100);
      };

      utterance.onend = () => {
        if (volInterval) clearInterval(volInterval);
        safeEnd();
      };

      utterance.onerror = (err) => {
        console.warn('[Voice Interview] Speech synthesis utterance error:', err);
        if (volInterval) clearInterval(volInterval);
        safeEnd();
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('[Voice Interview] Speech synthesis invocation failed:', err);
      safeEnd();
    }
  }, [stopAudioPlayback]);

  // Release audio hardware resources specifically (streams, audio contexts, analysers)
  const cleanupAudioHardware = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    if (scriptProcessorRef.current) {
      try {
        scriptProcessorRef.current.disconnect();
      } catch {
        // ignore
      }
      scriptProcessorRef.current = null;
    }

    if (micAnalyserRef.current) {
      try {
        micAnalyserRef.current.disconnect();
      } catch {
        // ignore
      }
      micAnalyserRef.current = null;
    }

    if (speakerAnalyserRef.current) {
      try {
        speakerAnalyserRef.current.disconnect();
      } catch {
        // ignore
      }
      speakerAnalyserRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        track.stop();
        track.enabled = false;
      });
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore
      }
      audioContextRef.current = null;
    }

    setCandidateVolume(0);
    setIsMicAvailable(false);
    console.log('[Voice Interview] Audio hardware released.');
  }, []);

  // Teardown all resources and background timers
  const cleanupResources = useCallback(() => {
    stopAudioPlayback();
    cleanupAudioHardware();

    if (connectionTimeoutRef.current) {
      clearTimeout(connectionTimeoutRef.current);
      connectionTimeoutRef.current = null;
    }

    if (backoffTimeoutRef.current) {
      clearTimeout(backoffTimeoutRef.current);
      backoffTimeoutRef.current = null;
    }

    if (speechFallbackTimeoutRef.current) {
      clearTimeout(speechFallbackTimeoutRef.current);
      speechFallbackTimeoutRef.current = null;
    }

    if (connectionAbortControllerRef.current) {
      connectionAbortControllerRef.current.abort();
      connectionAbortControllerRef.current = null;
    }

    if (websocketRef.current) {
      try {
        websocketRef.current.close();
      } catch {
        // ignore
      }
      websocketRef.current = null;
    }

    setInterviewerVolume(0);
    console.log('[Voice Interview] All interview resources cleaned up.');
  }, [stopAudioPlayback, cleanupAudioHardware]);

  const finalizingRef = useRef(false);
  const roundRef = useRef({ questionNumber, totalQuestions });
  roundRef.current = { questionNumber, totalQuestions };

  // End Interview & request structured evaluation
  const endInterview = useCallback(async () => {
    const activeId = interviewIdRef.current;
    if (!activeId || submittingRef.current || finalizingRef.current) return;
    finalizingRef.current = true;

    stopAudioPlayback();
    setState('ending');

    try {
      await systemEventRef.current;
      const response = await api.post(`/interviews/voice/${activeId}/end`);
      const report = response.data?.data?.evaluation;
      const updatedInterview = response.data?.data?.interview;

      setEvaluationReport(report);
      setInterviewDetails(updatedInterview);
      setState('completed');
    } catch (err: any) {
      console.error('[Voice Interview] End interview evaluation error:', err);
      setErrorMessage('Could not generate full evaluation. You can retry scoring below.');
      setState('error');
    } finally {
      finalizingRef.current = false;
      cleanupResources();
    }
  }, [stopAudioPlayback, cleanupResources]);

  // Submit candidate input (spoken or typed) to the backend turn generator
  const sendCandidateTurn = useCallback(async (text: string) => {
    const activeId = interviewIdRef.current;
    if (!activeId || !text.trim() || submittingRef.current || finalizingRef.current || !['listening', 'speaking'].includes(stateRef.current)) {
      return;
    }

    submittingRef.current = true;
    stopAudioPlayback();
    setState('processing');
    appendTranscript('candidate', text);

    try {
      await systemEventRef.current;
      const response = await api.post(`/interviews/voice/${activeId}/message`, {
        message: text.trim(),
        ...roundRef.current,
      });

      const data = response.data?.data;
      if (data?.responseText) {
        appendTranscript('interviewer', data.responseText);
        setCurrentQuestion(data.responseText);
        if (typeof data.questionNumber === 'number') setQuestionNumber(data.questionNumber);
        if (typeof data.totalQuestions === 'number') setTotalQuestions(data.totalQuestions);

        if (data.isFinalQuestion) {
          submittingRef.current = false;
          await endInterview();
        } else {
          speakWithSynthesis(data.responseText);
        }
      } else {
        setState('listening');
      }
    } catch (err: any) {
      console.error('[Voice Interview] Message submission error:', err);
      setTranscript((entries) => [...entries, { id: crypto.randomUUID(), speaker: 'system', text: 'Your answer could not be saved. Please submit it again.', timestamp: new Date() }]);
      setState('listening');
    } finally {
      submittingRef.current = false;
    }
  }, [appendTranscript, endInterview, stopAudioPlayback, speakWithSynthesis]);

  // Setup local continuous speech recognition for speech-to-text
  const initSpeechRecognition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      let silenceTimer: any = null;
      let finalAccumulator = '';

      recognition.onresult = (event: any) => {
        if (isPausedRef.current || isMutedRef.current) return;

        let interimText = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalAccumulator += ' ' + event.results[i][0].transcript;
          } else {
            interimText += event.results[i][0].transcript;
          }
        }

        const spokenContent = (finalAccumulator + ' ' + interimText).trim();

        // Barge-in: If candidate starts speaking while interviewer is speaking, interrupt immediately
        if (stateRef.current === 'speaking' && spokenContent.length > 2) {
          stopAudioPlayback();
          setState('listening');
        }

        // Reset silence detection timer (1.5 seconds of silence = candidate finished turn)
        if (silenceTimer) clearTimeout(silenceTimer);
        if (spokenContent.length > 3) {
          silenceTimer = setTimeout(() => {
            const turnText = spokenContent.trim();
            finalAccumulator = '';
            if (turnText && stateRef.current === 'listening') {
              sendCandidateTurn(turnText);
            }
          }, 1500);
        }
      };

      recognition.onerror = (err: any) => {
        if (err.error !== 'no-speech' && err.error !== 'aborted') {
          console.warn('[Voice Interview] Speech recognition error event:', err.error);
        }
      };

      recognition.onend = () => {
        // Auto-restart if session is still active
        if (
          stateRef.current !== 'completed' &&
          stateRef.current !== 'ending' &&
          stateRef.current !== 'idle' &&
          recognitionRef.current &&
          audioModeRef.current === 'voice'
        ) {
          try {
            recognition.start();
          } catch {
            // ignore
          }
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (err) {
      console.warn('[Voice Interview] Speech recognition init failed:', err);
    }
  }, [stopAudioPlayback, sendCandidateTurn]);

  // Start microphone stream & setup audio analyser for live volume
  const initAudioMedia = useCallback(async (signal: AbortSignal) => {
    try {
      const acquisition = navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      }).then((stream) => {
        if (signal.aborted) {
          stream.getTracks().forEach((track) => track.stop());
          throw new DOMException('Microphone request cancelled', 'AbortError');
        }
        return stream;
      });
      const stream = await new Promise<MediaStream>((resolve, reject) => {
        const cancel = () => reject(new DOMException('Microphone request cancelled', 'AbortError'));
        signal.addEventListener('abort', cancel, { once: true });
        acquisition.then(resolve, reject).finally(() => signal.removeEventListener('abort', cancel));
      });
      mediaStreamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000,
      });
      audioContextRef.current = audioCtx;

      const sourceNode = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.4;
      sourceNode.connect(analyser);
      micAnalyserRef.current = analyser;

      // Monitor mic volume with requestAnimationFrame
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateVolume = () => {
        if (!micAnalyserRef.current || isPausedRef.current || isMutedRef.current) {
          setCandidateVolume(0);
        } else {
          micAnalyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          const normalized = Math.min(1, avg / 128);
          setCandidateVolume(normalized);
        }
        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };
      animationFrameRef.current = requestAnimationFrame(updateVolume);

      return { stream, audioCtx, sourceNode };
    } catch (err: any) {
      if (!signal.aborted) console.warn('[Voice Interview] Microphone acquisition error:', err);
      throw err;
    }
  }, []);

  // Single connection attempt with strict 10s timeout and exponential backoff retry logic
  const attemptConnection = useCallback(async (attempt: number, mode: AudioMode) => {
    const params = currentParamsRef.current;
    if (!params) return;

    if (attempt === 1) {
      setConnectionStatus('connecting');
    } else {
      setConnectionStatus('reconnecting');
    }
    setConnectionAttempt(attempt);
    setState('connecting');
    setErrorMessage(null);
    setErrorDetails(null);

    console.log(`[Voice Interview] Attempting connection (Attempt ${attempt}/3)...`, {
      mode,
      targetRole: params.targetRole,
      type: params.type,
      difficulty: params.difficulty,
    });

    // Create 10-second timeout controller
    if (connectionAbortControllerRef.current) {
      connectionAbortControllerRef.current.abort();
    }
    const abortController = new AbortController();
    connectionAbortControllerRef.current = abortController;

    let isTimedOut = false;
    if (connectionTimeoutRef.current) clearTimeout(connectionTimeoutRef.current);
    connectionTimeoutRef.current = setTimeout(() => {
      isTimedOut = true;
      console.warn(`[Voice Interview] Connection attempt ${attempt} timed out after 10,000ms.`);
      abortController.abort();
    }, 10000);

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('Network offline');
      }

      // Step 1: Start voice session on server (or reuse existing session)
      let activeInterview = interviewDetailsRef.current;
      let openingText = '';

      if (!activeInterview || !activeInterview._id) {
        const startRes = await api.post(
          '/interviews/voice/start',
          {
            type: params.type,
            difficulty: params.difficulty,
            targetRole: params.targetRole,
            duration: params.duration || 15,
            voiceName: params.voiceName || 'Aoede',
          },
          { signal: abortController.signal }
        );

        if (connectionAbortControllerRef.current !== abortController) return;
        activeInterview = startRes.data?.data?.interview;
        const openingTurn = startRes.data?.data?.openingTurn;
        setTotalQuestions(openingTurn?.totalQuestions || Math.max(3, Math.min(8, Math.floor((params.duration || 15) / 3))));

        if (!activeInterview?._id) {
          throw new Error('Failed to create interview session on server');
        }

        setInterviewId(activeInterview._id);
        interviewIdRef.current = activeInterview._id;
        setInterviewDetails(activeInterview);
        interviewDetailsRef.current = activeInterview;

        openingText = openingTurn?.responseText || activeInterview.transcript?.[0]?.text || '';
        if (openingText) {
          setCurrentQuestion(openingText);
          appendTranscript('interviewer', openingText, 'turn-opening-0');
        }
      } else {
        openingText = currentQuestion || activeInterview.transcript?.[0]?.text || '';
      }

      // A user can choose text mode while the server is creating this session.
      const needsAudio = audioModeRef.current === 'voice';
      if (needsAudio) {
        try {
          await initAudioMedia(abortController.signal);
          if (abortController.signal.aborted) throw new DOMException('Connection cancelled', 'AbortError');
          initSpeechRecognition();
          setIsMicAvailable(true);
          setIsMuted(false);
        } catch (audioErr: any) {
          if (abortController.signal.aborted) throw audioErr;
          console.warn('[Voice Interview] Microphone initialization failed:', audioErr.message);
          setIsMicAvailable(false);
          setIsMuted(true);

          // If permission was denied or device not found, throw error to trigger diagnosis/reconnect or text fallback
          const diagnosed = diagnoseConnectionError(audioErr);
          if (diagnosed.type === 'mic_denied' || diagnosed.type === 'no_mic') {
            throw audioErr;
          }
        }
      } else {
        // Text mode: mute mic and skip recording
        setIsMicAvailable(false);
        setIsMuted(true);
      }

      // Text sessions exchange turns through the message endpoint.
      if (needsAudio) {
        try {
          const sessionRes = await api.post(
            '/interviews/voice/session',
            { interviewId: activeInterview._id },
            { signal: abortController.signal }
          );
          if (connectionAbortControllerRef.current !== abortController) return;
          const sessionData = sessionRes.data?.data;
          if (sessionData?.token && !sessionData?.fallback) {
            const wsUrl = `${sessionData.wsEndpoint}?access_token=${sessionData.token}`;
            const ws = new WebSocket(wsUrl);
            websocketRef.current = ws;
            ws.onopen = () => {
              console.log('[Voice Interview] Connected to Gemini Live WebSocket');
              ws.send(JSON.stringify({
                setup: {
                  model: sessionData.model || 'models/gemini-2.0-flash-exp',
                  generationConfig: {
                    responseModalities: ['AUDIO'],
                    speechConfig: {
                      voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: params.voiceName || 'Aoede' },
                      },
                    },
                  },
                },
              }));
            };
            ws.onerror = (err) => {
              console.warn('[Voice Interview] Live WS error, fallback bridge active:', err);
              useFallbackBridgeRef.current = true;
            };
            ws.onclose = () => {
              useFallbackBridgeRef.current = true;
            };
          } else {
            useFallbackBridgeRef.current = true;
          }
        } catch {
          useFallbackBridgeRef.current = true;
        }
      }
      if (connectionAbortControllerRef.current !== abortController) return;
      if (abortController.signal.aborted) throw new DOMException('Connection cancelled', 'AbortError');

      // Clear connection timeout since all setup calls succeeded
      if (connectionTimeoutRef.current) {
        clearTimeout(connectionTimeoutRef.current);
        connectionTimeoutRef.current = null;
      }

      // Successfully connected!
      setConnectionStatus('connected');
      console.log(`[Voice Interview] Connection established successfully (Attempt ${attempt}/3) [Mode: ${audioModeRef.current}].`);

      // Step 4: Play opening prompt or transition to listening
      if (openingText) {
        speakWithSynthesis(openingText, () => {
          setState('listening');
        });
      } else {
        setState('listening');
      }
    } catch (err: any) {
      if (connectionAbortControllerRef.current !== abortController) return;
      if (connectionTimeoutRef.current) {
        clearTimeout(connectionTimeoutRef.current);
        connectionTimeoutRef.current = null;
      }

      const diagnosis = diagnoseConnectionError(isTimedOut ? { isTimeout: true } : err);
      console.warn(`[Voice Interview] Connection attempt ${attempt}/3 failed:`, {
        errorName: err.name,
        errorMessage: err.message,
        diagnosisType: diagnosis.type,
      });

      // If user denied mic permission or no mic was detected, do not retry blindly
      const isFatalImmediate = diagnosis.type === 'mic_denied' || diagnosis.type === 'no_mic';

      if (!isFatalImmediate && attempt < 3 && !abortController.signal.aborted) {
        const backoffDelay = Math.pow(2, attempt - 1) * 1000; // 1000ms, 2000ms
        setConnectionStatus('reconnecting');
        setConnectionAttempt(attempt + 1);
        console.log(`[Voice Interview] Scheduling retry ${attempt + 1}/3 in ${backoffDelay}ms...`);

        backoffTimeoutRef.current = setTimeout(() => {
          attemptConnection(attempt + 1, mode);
        }, backoffDelay);
      } else {
        // Exceeded retries or immediate failure
        setConnectionStatus('failed');
        setState('error');
        setErrorMessage(diagnosis.message);
        setErrorDetails(diagnosis);
        console.warn('[Voice Interview] Connection unavailable:', diagnosis.type);
        cleanupAudioHardware();
      }
    }
  }, [cleanupAudioHardware, initAudioMedia, initSpeechRecognition, appendTranscript, currentQuestion, speakWithSynthesis]);

  // Main entry point: Start Interview
  const startInterview = useCallback(async (params: StartInterviewParams) => {
    cleanupResources();
    currentParamsRef.current = params;
    interviewIdRef.current = null;
    interviewDetailsRef.current = null;
    setInterviewId(null);
    setInterviewDetails(null);
    setIsPaused(false);
    setCurrentQuestion('');
    setTranscript([]);
    setEvaluationReport(null);
    setQuestionNumber(1);
    setAudioMode('voice');
    audioModeRef.current = 'voice';

    await attemptConnection(1, 'voice');
  }, [cleanupResources, attemptConnection]);

  // Fallback to text-only mode
  const continueWithTextMode = useCallback(() => {
    console.log('[Voice Interview] Switching to text-only fallback mode.');
    audioModeRef.current = 'text-fallback';
    setAudioMode('text-fallback');
    setIsMicAvailable(false);
    setIsMuted(true);
    setErrorDetails(null);
    setErrorMessage(null);

    if (interviewIdRef.current) {
      cleanupResources();
      setConnectionStatus('connected');
      setState('listening');
      appendTranscript('system', 'Text mode enabled. You can type your responses in the box below.');
      console.log('[Voice Interview] Text mode activated for existing session.');
    } else if (currentParamsRef.current && stateRef.current === 'error') {
      attemptConnection(1, 'text-fallback');
    }
  }, [cleanupResources, appendTranscript, attemptConnection]);

  // Manual retry connection
  const retryConnection = useCallback(async () => {
    console.log('[Voice Interview] User requested manual connection retry.');
    if (backoffTimeoutRef.current) clearTimeout(backoffTimeoutRef.current);
    if (connectionTimeoutRef.current) clearTimeout(connectionTimeoutRef.current);
    cleanupResources();
    setConnectionAttempt(1);
    setErrorDetails(null);
    setErrorMessage(null);

    if (currentParamsRef.current) {
      await attemptConnection(1, audioModeRef.current);
    }
  }, [cleanupResources, attemptConnection]);

  // Toggle Mute
  const toggleMute = useCallback(() => {
    if (audioModeRef.current === 'text-fallback') return;
    setIsMuted((prev) => {
      const next = !prev;
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      return next;
    });
  }, []);

  // Toggle Pause/Resume
  const togglePause = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        stopAudioPlayback();
        setState('paused');
      } else {
        setState('listening');
      }
      return next;
    });
  }, [stopAudioPlayback]);

  // Repeat the last asked question
  const repeatQuestion = useCallback(() => {
    if (!currentQuestion) return;
    speakWithSynthesis(currentQuestion);
  }, [currentQuestion, speakWithSynthesis]);

  // Interruption button action
  const interrupt = useCallback(() => {
    stopAudioPlayback();
    setState('listening');
  }, [stopAudioPlayback]);

  // Retry evaluation if end failed
  const retryEvaluation = useCallback(async () => {
    const activeId = interviewIdRef.current;
    if (!activeId) return;
    setState('ending');
    setErrorMessage(null);
    try {
      const response = await api.post(`/interviews/voice/${activeId}/end`);
      const report = response.data?.data?.evaluation;
      const updatedInterview = response.data?.data?.interview;
      setEvaluationReport(report);
      setInterviewDetails(updatedInterview);
      setState('completed');
    } catch (err: any) {
      console.error('[Voice Interview] Retry evaluation failed:', err);
      setState('error');
      setErrorMessage('Failed to evaluate session. Please try again.');
    }
  }, []);

  // Comprehensive cleanup on unmount and beforeunload
  useEffect(() => {
    const handleBeforeUnload = () => {
      cleanupResources();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    state,
    connectionStatus,
    connectionAttempt,
    audioMode,
    isMicAvailable,
    errorDetails,
    isMuted,
    isPaused,
    errorMessage,
    transcript,
    currentQuestion,
    questionNumber,
    totalQuestions,
    candidateVolume,
    interviewerVolume,
    interviewId,
    evaluationReport,
    interviewDetails,
    startInterview,
    endInterview,
    retryConnection,
    continueWithTextMode,
    toggleMute,
    togglePause,
    repeatQuestion,
    interrupt,
    sendCandidateTurn,
    retryEvaluation,
  };
}
