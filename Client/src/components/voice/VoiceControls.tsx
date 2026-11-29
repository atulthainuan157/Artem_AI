import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  Square,
  RotateCcw,
  Hand,
  Pause,
  Play,
  Volume2,
  AlertTriangle,
  X,
  Loader2,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import type { InterviewState, ConnectionStatus, AudioMode } from '@/hooks/useGeminiLiveInterview';

interface VoiceControlsProps {
  state: InterviewState;
  connectionStatus?: ConnectionStatus;
  audioMode?: AudioMode;
  isMicAvailable?: boolean;
  isMuted: boolean;
  isPaused: boolean;
  candidateVolume: number;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onInterrupt: () => void;
  onRepeatQuestion: () => void;
  onEndInterview: () => void;
  className?: string;
}

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  state,
  connectionStatus = 'connected',
  audioMode = 'voice',
  isMicAvailable = true,
  isMuted,
  isPaused,
  candidateVolume,
  onToggleMute,
  onTogglePause,
  onInterrupt,
  onRepeatQuestion,
  onEndInterview,
  className,
}) => {
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';
  const isEnding = state === 'ending';
  const isConnectionReady = connectionStatus === 'connected';

  const isMicDisabled = !isConnectionReady || isEnding || audioMode === 'text-fallback' || !isMicAvailable;

  const getMicTooltip = () => {
    if (isEnding) return 'Ending interview session...';
    if (connectionStatus === 'connecting') return 'Connecting audio channel... please wait before speaking';
    if (connectionStatus === 'reconnecting') return 'Reconnecting audio channel... please wait';
    if (connectionStatus === 'failed') return 'Connection failed. Please retry or continue in text mode above.';
    if (audioMode === 'text-fallback' || !isMicAvailable) {
      return 'Microphone is disabled in text mode. Type your answer in the transcript panel.';
    }
    return isMuted ? 'Unmute Microphone (Space)' : 'Mute Microphone (Space)';
  };

  // Pulsing scale based on live microphone level
  const micPulseScale = isListening && !isMuted && isConnectionReady ? 1 + candidateVolume * 0.4 : 1;

  return (
    <>
      <div className={cn('flex items-center justify-center gap-4 p-4 rounded-3xl bg-surface-elevated/95 border border-border/60 backdrop-blur-xl shadow-2xl', className)}>
        {/* Repeat Question Button */}
        <button
          onClick={onRepeatQuestion}
          title={!isConnectionReady ? 'Waiting for connection...' : 'Repeat Question'}
          disabled={!isConnectionReady || isEnding}
          className="group relative p-3 rounded-2xl bg-surface/60 hover:bg-surface border border-border/60 hover:border-primary/40 text-text-secondary hover:text-text-primary transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RotateCcw className="w-5 h-5 transition-transform group-hover:-rotate-45" />
          <span className="sr-only">Repeat Question</span>
        </button>

        {/* Interrupt AI Button (visible/prominent when AI is talking) */}
        <button
          onClick={onInterrupt}
          title="Interrupt Interviewer (Barge-in)"
          disabled={!isSpeaking || !isConnectionReady}
          className={cn(
            'flex items-center gap-2 px-4 py-3 rounded-2xl border transition-all active:scale-95',
            isSpeaking && isConnectionReady
              ? 'bg-amber-500/15 border-amber-500/50 text-amber-600 dark:text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.2)] animate-pulse'
              : 'bg-surface/30 border-border/40 text-text-muted opacity-40 cursor-not-allowed'
          )}
        >
          <Hand className="w-4 h-4" />
          <span className="text-body-sm font-medium hidden sm:inline">Interrupt</span>
        </button>

        {/* Central Primary Microphone Button with Audio-Reactive Ring */}
        <div className="relative flex items-center justify-center mx-2">
          {/* Animated voice activity wave */}
          {isListening && !isMuted && candidateVolume > 0.05 && isConnectionReady && (
            <motion.div
              animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0.1, 0.6] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full bg-primary/30 blur-md pointer-events-none"
            />
          )}

          <motion.button
            animate={{ scale: micPulseScale }}
            transition={{ duration: 0.1 }}
            onClick={onToggleMute}
            title={getMicTooltip()}
            disabled={isMicDisabled}
            className={cn(
              'relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300',
              'shadow-xl active:scale-95 focus:outline-none focus:ring-4',
              isMicDisabled
                ? 'bg-surface-soft/60 border-2 border-border/60 text-text-muted cursor-not-allowed opacity-50'
                : isMuted
                ? 'bg-error/15 border-2 border-error/60 text-error focus:ring-error/30'
                : 'bg-primary hover:bg-primary-hover text-white shadow-[0_0_30px_rgba(37,99,235,0.4)] focus:ring-primary/40'
            )}
          >
            {connectionStatus === 'connecting' || connectionStatus === 'reconnecting' ? (
              <Loader2 className="w-6 h-6 animate-spin text-text-muted" />
            ) : isMuted || audioMode === 'text-fallback' || !isMicAvailable ? (
              <MicOff className="w-7 h-7" />
            ) : (
              <Mic className="w-7 h-7" />
            )}
          </motion.button>
        </div>

        {/* Pause / Resume Button */}
        <button
          onClick={onTogglePause}
          title={!isConnectionReady ? 'Waiting for connection...' : isPaused ? 'Resume Interview' : 'Pause Interview'}
          disabled={!isConnectionReady || isEnding}
          className={cn(
            'group relative p-3 rounded-2xl border transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed',
            isPaused
              ? 'bg-amber-500/15 border-amber-500/50 text-amber-600 dark:text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
              : 'bg-surface/60 hover:bg-surface border-border/60 hover:border-primary/40 text-text-secondary hover:text-text-primary'
          )}
        >
          {isPaused ? <Play className="w-5 h-5 text-amber-600 dark:text-amber-300" /> : <Pause className="w-5 h-5" />}
          <span className="sr-only">{isPaused ? 'Resume' : 'Pause'}</span>
        </button>

        {/* End Interview Action */}
        <button
          onClick={() => setShowEndConfirm(true)}
          title="End Interview and View Report"
          disabled={isEnding}
          className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-error/15 hover:bg-error/25 border border-error/30 text-error transition-all active:scale-95 disabled:opacity-40"
        >
          <Square className="w-4 h-4 fill-current" />
          <span className="text-body-sm font-semibold hidden sm:inline">End Interview</span>
        </button>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showEndConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md p-6 rounded-3xl bg-surface-elevated border border-border/80 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <div className="flex items-center gap-2.5 text-rose-400">
                  <AlertTriangle className="w-5 h-5" />
                  <h3 className="text-heading-3 font-semibold text-text-primary">End Interview?</h3>
                </div>
                <button
                  onClick={() => setShowEndConfirm(false)}
                  className="p-1 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="mt-4 text-body-sm text-text-secondary leading-relaxed">
                Ending the interview will finalize your session. Our AI evaluator will analyze all your spoken answers and generate your comprehensive performance score, rubric breakdown, and practice suggestions.
              </p>

              <div className="mt-6 flex items-center justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setShowEndConfirm(false)}
                  className="rounded-xl border-border"
                >
                  Continue Interview
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    setShowEndConfirm(false);
                    onEndInterview();
                  }}
                  className="rounded-xl"
                >
                  End & Generate Report
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default VoiceControls;
