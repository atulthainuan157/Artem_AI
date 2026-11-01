import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  Volume2,
  Clock,
  Sparkles,
  ArrowLeft,
  Settings2,
  AlertCircle,
  Wifi,
  WifiOff,
  ChevronRight,
  Shield,
  Layers,
  HelpCircle,
  RefreshCw,
  MessageSquare,
  Keyboard,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { useGeminiLiveInterview } from '@/hooks/useGeminiLiveInterview';
import InterviewerAvatar from '@/components/voice/InterviewerAvatar';
import AudioWaveform from '@/components/voice/AudioWaveform';
import VoiceControls from '@/components/voice/VoiceControls';
import LiveTranscriptPanel from '@/components/voice/LiveTranscriptPanel';
import VoiceInterviewReport from '@/components/voice/VoiceInterviewReport';

const TARGET_ROLES = [
  'Full Stack Developer',
  'Frontend Engineer',
  'Backend Engineer',
  'System Architect',
  'DevOps & Cloud Engineer',
  'Machine Learning Engineer',
  'Engineering Manager',
];

const INTERVIEW_TYPES = [
  { id: 'Technical', label: 'Technical Interview', desc: 'Core CS, algorithms, framework deep dives' },
  { id: 'System Design', label: 'System Design', desc: 'Scalability, distributed systems, architecture' },
  { id: 'Behavioral', label: 'Behavioral & Leadership', desc: 'STAR method, teamwork, conflict resolution' },
  { id: 'HR', label: 'HR Screening', desc: 'Culture fit, career trajectory, expectations' },
  { id: 'Resume Based', label: 'Resume Deep Dive', desc: 'Project walkthroughs and past achievements' },
];

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

const VOICE_PERSONAS = [
  { id: 'Aoede', name: 'Aoede', tone: 'Balanced & Professional' },
  { id: 'Charon', name: 'Charon', tone: 'Deep & Authoritative' },
  { id: 'Puck', name: 'Puck', tone: 'Engaging & Inquisitive' },
  { id: 'Kore', name: 'Kore', tone: 'Calm & Supportive' },
  { id: 'Fenrir', name: 'Fenrir', tone: 'Dynamic & Direct' },
];

export const LiveVoiceInterview: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Setup configuration state
  const [selectedRole, setSelectedRole] = useState(searchParams.get('role') || 'Full Stack Developer');
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || 'Technical');
  const [selectedDifficulty, setSelectedDifficulty] = useState(searchParams.get('difficulty') || 'Intermediate');
  const [selectedDuration, setSelectedDuration] = useState(15);
  const [selectedVoice, setSelectedVoice] = useState('Aoede');
  const [showConfigModal, setShowConfigModal] = useState(!searchParams.get('autostart'));

  // Elapsed time state
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const {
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
    interviewDetails,
    evaluationReport,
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
  } = useGeminiLiveInterview();

  // Session elapsed timer
  useEffect(() => {
    let timer: any = null;
    if (state !== 'idle' && state !== 'connecting' && state !== 'completed' && state !== 'paused' && state !== 'error') {
      timer = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [state]);

  // Handle Autostart if query params are present
  useEffect(() => {
    if (searchParams.get('autostart') === 'true' && state === 'idle') {
      startInterview({
        type: selectedType,
        difficulty: selectedDifficulty,
        targetRole: selectedRole,
        duration: selectedDuration,
        voiceName: selectedVoice,
      });
      setShowConfigModal(false);
    }
  }, [searchParams, startInterview, state, selectedType, selectedDifficulty, selectedRole, selectedDuration, selectedVoice]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'i' && state === 'speaking') {
        e.preventDefault();
        interrupt();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        repeatQuestion();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        togglePause();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleMute, interrupt, repeatQuestion, togglePause, state]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleStartSession = () => {
    setShowConfigModal(false);
    setElapsedSeconds(0);
    startInterview({
      type: selectedType,
      difficulty: selectedDifficulty,
      targetRole: selectedRole,
      duration: selectedDuration,
      voiceName: selectedVoice,
    });
  };

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col font-sans select-none overflow-x-hidden">
      {/* Top Video-Call Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-4 bg-surface/90 border-b border-border backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <Link
            to="/ai-interview"
            className="p-2 rounded-xl bg-surface/80 hover:bg-surface border border-border/60 text-text-muted hover:text-text-primary transition-all"
            title="Back to Interview Hub"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <h1 className="text-body-md font-bold text-text-primary tracking-tight">
                Live AI Technical Interview
              </h1>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary/20 text-primary border border-primary/30">
                {selectedDifficulty}
              </span>
            </div>
            <p className="text-[12px] text-text-muted">
              {selectedRole} • {selectedType}
            </p>
          </div>
        </div>

        {/* Center Indicators: Question Tracker & Timer */}
        {state !== 'idle' && state !== 'completed' && (
          <div className="hidden md:flex items-center gap-6">
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-surface/70 border border-border/60">
              <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">Round</span>
              <span className="font-bold text-body-sm text-primary">
                {questionNumber} <span className="text-text-muted font-normal">/ {totalQuestions}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-surface/70 border border-border/60 font-mono text-body-sm text-text-secondary">
              <Clock className="w-4 h-4 text-primary" />
              <span>{formatTime(elapsedSeconds)}</span>
            </div>
          </div>
        )}

        {/* Right Status Pill & Fast Actions */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-border text-[12px] text-text-muted">
            {connectionStatus === 'connecting' ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 animate-ping" />
                <span className="hidden sm:inline text-cyan-600 dark:text-cyan-300 font-medium">Connecting... (Attempt 1/3)</span>
              </>
            ) : connectionStatus === 'reconnecting' ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                <span className="hidden sm:inline text-amber-600 dark:text-amber-300 font-medium">Reconnecting... (Attempt {connectionAttempt}/3)</span>
              </>
            ) : connectionStatus === 'connected' ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="hidden sm:inline text-emerald-600 dark:text-emerald-300 font-medium">
                  {audioMode === 'text-fallback' ? 'Connected (Text Mode)' : 'Connected'}
                </span>
              </>
            ) : connectionStatus === 'failed' || state === 'error' ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span className="hidden sm:inline text-rose-600 dark:text-rose-300 font-medium">Connection Failed</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-text-muted" />
                <span className="hidden sm:inline">Ready</span>
              </>
            )}
          </div>

          {state !== 'idle' && state !== 'completed' && (
            <Button
              variant="danger"
              size="sm"
              onClick={endInterview}
              className="rounded-xl px-4 text-caption font-semibold"
            >
              End Call
            </Button>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col p-4 md:p-6 max-w-7xl w-full mx-auto">
        {/* Completed State: Render Structured Report */}
        {state === 'completed' && evaluationReport && (
          <VoiceInterviewReport
            report={evaluationReport}
            interviewDetails={{
              targetRole: selectedRole,
              difficulty: selectedDifficulty,
              type: selectedType,
            }}
            onRetake={() => {
              setShowConfigModal(true);
            }}
          />
        )}

        {/* Informational banner when connecting or reconnecting with instant skip to text option */}
        {(connectionStatus === 'connecting' || connectionStatus === 'reconnecting') && (
          <div className="mb-4 px-4 py-2.5 rounded-2xl bg-surface border border-border flex items-center justify-between gap-3 text-caption animate-fade-in">
            <div className="flex items-center gap-2.5 text-text-secondary">
              <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
              <span>
                {connectionStatus === 'connecting'
                  ? 'Connecting audio channel (10s timeout)...'
                  : `Reconnecting audio channel (Attempt ${connectionAttempt}/3)...`}
              </span>
            </div>
            <button
              onClick={continueWithTextMode}
              className="text-primary hover:text-primary-hover font-semibold hover:underline flex items-center gap-1"
            >
              <span>Skip audio and continue with text mode</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Connection Failure Error Card with Recovery Actions */}
        {(connectionStatus === 'failed' || (state === 'error' && errorMessage)) && (
          <div className="mb-6 p-6 rounded-3xl bg-surface border border-error/40 shadow-modal backdrop-blur-xl animate-fade-in">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-2xl bg-error/15 text-error border border-error/30 shrink-0 mt-0.5">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-body-md font-bold text-text-primary">
                    Connection Unavailable
                  </h3>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-error/15 text-error border border-error/30">
                    Failed after {connectionAttempt >= 3 ? '3 attempts' : 'timeout'}
                  </span>
                </div>
                <p className="mt-1 text-body-sm text-text-secondary leading-relaxed">
                  {errorDetails?.message || errorMessage || 'We were unable to connect to the live audio channel.'}
                </p>

                {/* Specific Action Steps if applicable */}
                {errorDetails?.actionSteps && errorDetails.actionSteps.length > 0 && (
                  <div className="mt-3.5 p-3.5 rounded-2xl bg-surface/60 border border-border/60">
                    <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block mb-1.5">
                      Recommended steps to resolve:
                    </span>
                    <ul className="text-caption text-text-secondary space-y-1 list-disc list-inside">
                      {errorDetails.actionSteps.map((step, idx) => (
                        <li key={idx} className="leading-normal">{step}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Recovery Action Buttons */}
                <div className="mt-5 flex items-center gap-3 flex-wrap">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={retryConnection}
                    leftIcon={<RefreshCw className="w-4 h-4" />}
                    className="rounded-xl font-semibold"
                  >
                    Retry
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={continueWithTextMode}
                    leftIcon={<MessageSquare className="w-4 h-4" />}
                    className="rounded-xl font-semibold border-border hover:bg-surface text-text-primary"
                  >
                    Continue with text mode
                  </Button>
                  {transcript.length > 0 && (
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={retryEvaluation}
                      className="rounded-xl text-text-muted hover:text-text-primary"
                    >
                      Evaluate Saved Responses
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Live Video-Call Stage */}
        {state !== 'completed' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left/Center Stage: Avatar + Waveform + Controls (8 Cols) */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col items-center justify-between p-6 rounded-3xl bg-surface border border-border backdrop-blur-xl relative overflow-hidden shadow-card min-h-[540px]">
              {/* Ambient backdrop glow */}
              <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full bg-primary/10 blur-[100px] pointer-events-none" />

              {/* Top Subtitle / Question Prompt Bar */}
              <div className="w-full max-w-2xl text-center py-2 px-4 rounded-2xl bg-surface/60 border border-border/50 backdrop-blur-md">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary block mb-1">
                  Active Interview Question
                </span>
                <p className="text-body-sm font-medium text-text-primary leading-snug line-clamp-3">
                  {currentQuestion || "Press 'Start Interview' to initiate speech and live audio exchange."}
                </p>
              </div>

              {/* Central Animated Avatar */}
              <div className="my-auto py-6">
                <InterviewerAvatar
                  state={state}
                  connectionStatus={connectionStatus}
                  connectionAttempt={connectionAttempt}
                  audioMode={audioMode}
                  interviewerVolume={interviewerVolume}
                  interviewerName="Artem AI Interviewer"
                  role={`Senior ${selectedRole} Evaluator`}
                />
              </div>

              {/* Bottom Visualizer & Controls */}
              <div className="w-full max-w-xl space-y-4">
                <AudioWaveform
                  state={state}
                  candidateVolume={candidateVolume}
                  interviewerVolume={interviewerVolume}
                />

                <VoiceControls
                  state={state}
                  connectionStatus={connectionStatus}
                  audioMode={audioMode}
                  isMicAvailable={isMicAvailable}
                  isMuted={isMuted}
                  isPaused={isPaused}
                  candidateVolume={candidateVolume}
                  onToggleMute={toggleMute}
                  onTogglePause={togglePause}
                  onInterrupt={interrupt}
                  onRepeatQuestion={repeatQuestion}
                  onEndInterview={endInterview}
                />

                <div className="text-center text-[11px] text-text-muted flex items-center justify-center gap-4">
                  <span>Keyboard shortcuts:</span>
                  <span><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">Space</kbd> Mute</span>
                  <span><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">I</kbd> Interrupt</span>
                  <span><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">R</kbd> Repeat</span>
                  <span><kbd className="px-1.5 py-0.5 rounded bg-surface border border-border font-mono text-[10px]">Esc</kbd> Pause</span>
                </div>
              </div>
            </div>

            {/* Right Stage: Live Transcript & Typed Response Rail (5 Cols) */}
            <div className="lg:col-span-5 xl:col-span-4 h-full min-h-[500px]">
              <LiveTranscriptPanel
                transcript={transcript}
                state={state}
                connectionStatus={connectionStatus}
                audioMode={audioMode}
                onSendTextMessage={sendCandidateTurn}
              />
            </div>
          </div>
        )}
      </main>

      {/* Setup & Persona Configuration Modal */}
      <AnimatePresence>
        {showConfigModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-2xl p-8 rounded-3xl bg-surface border border-border shadow-modal max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-border/60">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-primary/20 text-primary border border-primary/30">
                    <Mic className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-heading-2 font-bold text-text-primary">
                      Configure Real-Time Voice Interview
                    </h2>
                    <p className="text-body-sm text-text-secondary">
                      Spoken AI interview with human-like animated interviewer & live feedback
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-6">
                {/* Target Role Selection */}
                <div>
                  <label className="block text-body-sm font-semibold text-text-primary mb-2">
                    Target Role
                  </label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-surface border border-border text-text-primary text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    {TARGET_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Interview Type Selection */}
                <div>
                  <label className="block text-body-sm font-semibold text-text-primary mb-2">
                    Interview Type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {INTERVIEW_TYPES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedType(t.id)}
                        className={cn(
                          'p-3 rounded-2xl text-left border transition-all',
                          selectedType === t.id
                            ? 'bg-primary/15 border-primary text-primary shadow-sm'
                            : 'bg-surface/50 border-border/60 text-text-secondary hover:border-primary/40'
                        )}
                      >
                        <span className="font-semibold text-body-sm block text-text-primary">
                          {t.label}
                        </span>
                        <span className="text-[11px] text-text-muted mt-0.5 block">
                          {t.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty & Duration */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-body-sm font-semibold text-text-primary mb-2">
                      Difficulty Level
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {DIFFICULTIES.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSelectedDifficulty(d)}
                          className={cn(
                            'py-2.5 rounded-xl text-center text-body-sm font-medium border transition-all',
                            selectedDifficulty === d
                              ? 'bg-primary/20 border-primary text-primary font-bold'
                              : 'bg-surface border-border text-text-secondary hover:border-primary/40'
                          )}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-body-sm font-semibold text-text-primary mb-2">
                      Planned Duration
                    </label>
                    <select
                      value={selectedDuration}
                      onChange={(e) => setSelectedDuration(parseInt(e.target.value))}
                      className="w-full px-4 py-3 rounded-xl bg-surface border border-border text-text-primary text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    >
                      <option value={10}>10 Minutes (Quick 3-Question Probe)</option>
                      <option value={15}>15 Minutes (Standard Technical Round)</option>
                      <option value={20}>20 Minutes (Comprehensive Deep Dive)</option>
                      <option value={30}>30 Minutes (Full Length Mock Interview)</option>
                    </select>
                  </div>
                </div>

                {/* Interviewer Voice Persona */}
                <div>
                  <label className="block text-body-sm font-semibold text-text-primary mb-2">
                    Interviewer Voice Persona
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {VOICE_PERSONAS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVoice(v.id)}
                        className={cn(
                          'p-2.5 rounded-xl text-left border transition-all',
                          selectedVoice === v.id
                            ? 'bg-primary/20 border-primary text-primary font-bold'
                            : 'bg-surface/50 border-border text-text-secondary hover:border-primary/40'
                        )}
                      >
                        <span className="text-body-sm block text-text-primary">{v.name}</span>
                        <span className="text-[10px] text-text-muted">{v.tone}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Start Button */}
              <div className="mt-8 pt-4 border-t border-border/60 flex items-center justify-between">
                <Link to="/ai-interview">
                  <Button variant="secondary" className="rounded-xl border-border">
                    Cancel
                  </Button>
                </Link>

                <Button
                  variant="primary"
                  onClick={handleStartSession}
                  className="rounded-xl px-8 py-3 text-body-md font-bold flex items-center gap-2 shadow-[0_0_30px_rgba(37,99,235,0.4)]"
                >
                  <Mic className="w-5 h-5" />
                  <span>Start Live Voice Interview</span>
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LiveVoiceInterview;
