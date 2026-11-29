import React, { useState } from 'react';
import {
  Mic,
  MicOff,
  Square,
  RotateCcw,
  Hand,
  Pause,
  Play,
} from 'lucide-react';
import { Dialog } from '@/components/ui/Modal';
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
  onToggleMute,
  onTogglePause,
  onInterrupt,
  onRepeatQuestion,
  onEndInterview,
  className,
}) => {
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const isSpeaking = state === 'speaking';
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

  const busy = state === 'processing' || isEnding;
  return (
    <div className={cn('session-controls', className)}>
      {audioMode === 'voice' && <>
        <button type="button" onClick={onRepeatQuestion} disabled={!isConnectionReady || busy || isPaused}><RotateCcw size={17} /> Repeat</button>
        <button type="button" onClick={onInterrupt} disabled={!isSpeaking || !isConnectionReady}><Hand size={17} /> Interrupt</button>
        <button type="button" onClick={onToggleMute} disabled={isMicDisabled} aria-pressed={isMuted} title={getMicTooltip()}>
          {isMuted ? <MicOff size={17} /> : <Mic size={17} />}{isMuted ? 'Unmute' : 'Mute'}
        </button>
      </>}
      <button type="button" disabled={!isConnectionReady || busy} onClick={onTogglePause}>
        {isPaused ? <Play size={17} /> : <Pause size={17} />}{isPaused ? 'Resume' : 'Pause'}
      </button>
      <button type="button" className="finish-interview" disabled={!isConnectionReady || busy} onClick={() => setShowEndConfirm(true)}>
        <Square size={14} />{isEnding ? 'Preparing report…' : 'Finish interview'}
      </button>
      <Dialog isOpen={showEndConfirm} onClose={() => setShowEndConfirm(false)} onConfirm={onEndInterview}
        title="Finish this interview?" message="Your submitted answers will be saved in interview history. You can open the report again at any time."
        confirmText="Finish & view report" cancelText="Keep practicing" />
    </div>
  );
};

export default VoiceControls;
