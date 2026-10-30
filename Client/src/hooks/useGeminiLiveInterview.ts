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

export function useGeminiLiveInterview() {
  const [state, setState] = useState<InterviewState>('idle');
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

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const speakerAnalyserRef = useRef<AnalyserNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const websocketRef = useRef<WebSocket | null>(null);
  const recognitionRef = useRef<any>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Audio queue for 24kHz PCM chunks
  const audioQueueRef = useRef<AudioBufferSourceNode[]>([]);
  const nextPlayTimeRef = useRef<number>(0);

  // Fallback engine flag
  const useFallbackBridgeRef = useRef(false);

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

    // Sync with backend if interview session is active
    if (interviewIdRef.current) {
      api.post(`/interviews/voice/${interviewIdRef.current}/events`, {
        events: [{ speaker, text: text.trim(), turnId: entry.id, isFinal: true }],
      }).catch((err) => console.warn('[Voice Hook] Failed to sync transcript event:', err));
    }
  }, []);

  // Flush and cancel any playing interviewer audio (barge-in interruption)
  const stopAudioPlayback = useCallback(() => {
    try {
      // Cancel Web Speech Synthesis if speaking
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      // Stop any scheduled Web Audio buffers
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
      console.warn('[Voice Hook] Error stopping audio playback:', err);
    }
  }, []);

  // Play spoken text through Web Speech API (fallback synthesizer)
  const speakWithSynthesis = useCallback((text: string, onEnd?: () => void) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return;
    }

    stopAudioPlayback();
    setState('speaking');

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Pick best English voice if available
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(
      (v) => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Ava'))
    ) || voices.find((v) => v.lang.startsWith('en'));

    if (preferredVoice) utterance.voice = preferredVoice;

    // Simulate speaker volume fluctuations during speech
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
      setInterviewerVolume(0);
      if (stateRef.current !== 'completed' && stateRef.current !== 'paused' && stateRef.current !== 'error') {
        setState('listening');
      }
      if (onEnd) onEnd();
    };

    utterance.onerror = () => {
      if (volInterval) clearInterval(volInterval);
      setInterviewerVolume(0);
      if (stateRef.current !== 'completed') setState('listening');
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utterance);
  }, [stopAudioPlayback]);

  // Teardown all resources
  const cleanupResources = useCallback(() => {
    stopAudioPlayback();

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
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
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

    if (websocketRef.current) {
      try {
        websocketRef.current.close();
      } catch {
        // ignore
      }
      websocketRef.current = null;
    }

    setCandidateVolume(0);
    setInterviewerVolume(0);
  }, [stopAudioPlayback]);

  // Submit candidate input (spoken or typed) to the backend turn generator
  const sendCandidateTurn = useCallback(async (text: string) => {
    const activeId = interviewIdRef.current;
    if (!activeId || !text.trim() || stateRef.current === 'completed' || stateRef.current === 'ending') {
      return;
    }

    stopAudioPlayback();
    setState('processing');
    appendTranscript('candidate', text);

    try {
      const response = await api.post(`/interviews/voice/${activeId}/message`, {
        message: text.trim(),
        questionNumber,
        totalQuestions,
      });

      const data = response.data?.data;
      if (data?.responseText) {
        appendTranscript('interviewer', data.responseText);
        setCurrentQuestion(data.responseText);
        if (typeof data.questionNumber === 'number') setQuestionNumber(data.questionNumber);
        if (typeof data.totalQuestions === 'number') setTotalQuestions(data.totalQuestions);

        // Speak the response aloud
        speakWithSynthesis(data.responseText, () => {
          if (data.isFinalQuestion) {
            // Reached conclusion
            appendTranscript('system', 'All interview questions completed. Preparing your structured evaluation report...');
          }
        });
      } else {
        setState('listening');
      }
    } catch (err: any) {
      console.error('[Voice Hook] Message submission error:', err);
      setState('listening');
    }
  }, [appendTranscript, questionNumber, totalQuestions, stopAudioPlayback, speakWithSynthesis]);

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

        // Barge-in: If candidate starts speaking while interviewer is speaking, interrupt immediately!
        if (stateRef.current === 'speaking' && spokenContent.length > 2) {
          stopAudioPlayback();
          setState('listening');
        }

        // Reset silence detection timer (1.5 seconds of silence = user finished speaking turn)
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
          console.warn('[Voice Hook] Speech recognition warning:', err.error);
        }
      };

      recognition.onend = () => {
        // Auto-restart if session is still active
        if (
          stateRef.current !== 'completed' &&
          stateRef.current !== 'ending' &&
          stateRef.current !== 'idle' &&
          recognitionRef.current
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
      console.warn('[Voice Hook] Speech recognition init failed:', err);
    }
  }, [stopAudioPlayback, sendCandidateTurn]);

  // Start microphone stream & setup audio analyser for live volume
  const initAudioMedia = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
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
      console.error('[Voice Hook] Microphone permission denied or failed:', err);
      throw new Error(
        err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Microphone permission denied. Please allow microphone access in your browser to speak with the interviewer.'
          : 'Could not access audio recording device.'
      );
    }
  }, []);

  // Main entry point: Start Interview
  const startInterview = useCallback(async (params: StartInterviewParams) => {
    cleanupResources();
    setState('connecting');
    setErrorMessage(null);
    setTranscript([]);
    setEvaluationReport(null);
    setQuestionNumber(1);

    try {
      // 1. Start session on Express backend
      const startRes = await api.post('/interviews/voice/start', {
        type: params.type,
        difficulty: params.difficulty,
        targetRole: params.targetRole,
        duration: params.duration || 15,
        voiceName: params.voiceName || 'Aoede',
      });

      const interview = startRes.data?.data?.interview;
      const openingTurn = startRes.data?.data?.openingTurn;

      if (!interview?._id) {
        throw new Error('Failed to create interview session on server');
      }

      setInterviewId(interview._id);
      interviewIdRef.current = interview._id;
      setInterviewDetails(interview);

      const openingText = openingTurn?.responseText || interview.transcript?.[0]?.text;
      if (openingText) {
        setCurrentQuestion(openingText);
        appendTranscript('interviewer', openingText, 'turn-opening-0');
      }

      // 2. Initialize microphone and audio graph (gracefully degrades if mic hardware unavailable)
      try {
        await initAudioMedia();
        initSpeechRecognition();
      } catch (audioErr: any) {
        console.warn('[Voice Hook] Microphone unavailable, enabling typed response mode:', audioErr.message);
        setIsMuted(true);
        setErrorMessage('Microphone permission not granted or device unavailable. You can respond by typing in the Live Transcript panel below.');
      }

      // 3. Request Gemini Live ephemeral credentials
      try {
        const sessionRes = await api.post('/interviews/voice/session', {
          interviewId: interview._id,
        });

        const sessionData = sessionRes.data?.data;

        // If Gemini Live WebSocket token is returned and not in fallback mode, test Live WebSocket
        if (sessionData?.token && !sessionData?.fallback) {
          const wsUrl = `${sessionData.wsEndpoint}?access_token=${sessionData.token}`;
          const ws = new WebSocket(wsUrl);
          websocketRef.current = ws;

          ws.onopen = () => {
            console.log('[Voice Hook] Connected to Gemini Live WebSocket');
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
            console.warn('[Voice Hook] Live WS error, activating interactive voice bridge:', err);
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

      // 4. Speak opening statement or transition to listening
      if (openingText) {
        speakWithSynthesis(openingText, () => {
          setState('listening');
        });
      } else {
        setState('listening');
      }
    } catch (err: any) {
      console.error('[Voice Hook] Start interview error:', err);
      setState('error');
      setErrorMessage(err.message || 'Failed to start voice interview session.');
      cleanupResources();
    }
  }, [cleanupResources, initAudioMedia, appendTranscript, initSpeechRecognition, speakWithSynthesis]);

  // End Interview & request structured evaluation
  const endInterview = useCallback(async () => {
    const activeId = interviewIdRef.current;
    if (!activeId) return;

    stopAudioPlayback();
    setState('ending');

    try {
      const response = await api.post(`/interviews/voice/${activeId}/end`);
      const report = response.data?.data?.evaluation;
      const updatedInterview = response.data?.data?.interview;

      setEvaluationReport(report);
      setInterviewDetails(updatedInterview);
      setState('completed');
    } catch (err: any) {
      console.error('[Voice Hook] End interview evaluation error:', err);
      setErrorMessage('Could not generate full evaluation. You can retry scoring below.');
      setState('error');
    } finally {
      cleanupResources();
    }
  }, [stopAudioPlayback, cleanupResources]);

  // Toggle Mute
  const toggleMute = useCallback(() => {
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
      console.error('[Voice Hook] Retry evaluation failed:', err);
      setState('error');
      setErrorMessage('Failed to evaluate session. Please try again.');
    }
  }, []);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    state,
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
    toggleMute,
    togglePause,
    repeatQuestion,
    interrupt,
    sendCandidateTurn,
    retryEvaluation,
  };
}
