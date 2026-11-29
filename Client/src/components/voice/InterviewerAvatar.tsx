import React from 'react';
import { Sparkles, Mic, Volume2, Pause, WifiOff, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { InterviewState, ConnectionStatus, AudioMode } from '@/hooks/useGeminiLiveInterview';

interface InterviewerAvatarProps {
  state: InterviewState;
  connectionStatus?: ConnectionStatus;
  connectionAttempt?: number;
  audioMode?: AudioMode;
  interviewerVolume: number;
  interviewerName?: string;
  role?: string;
  className?: string;
}

export const InterviewerAvatar: React.FC<InterviewerAvatarProps> = ({
  state,
  connectionStatus,
  connectionAttempt,
  audioMode,
  interviewerVolume,
  interviewerName = 'Artem AI Interviewer',
  role = 'Senior Technical Interviewer',
  className,
}) => {
  const getStatusBadge = () => {
    if (connectionStatus === 'reconnecting') {
      return {
        icon: <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />,
        label: `Reconnecting (Attempt ${connectionAttempt || 2}/3)...`,
        color: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
      };
    }

    if (connectionStatus === 'connecting') {
      return {
        icon: <div className="w-2.5 h-2.5 rounded-full bg-cyan-500" />,
        label: 'Connecting audio channel...',
        color: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
      };
    }

    if (connectionStatus === 'failed' || state === 'error') {
      return {
        icon: <WifiOff className="w-3.5 h-3.5 text-error" />,
        label: 'Connection Failed',
        color: 'bg-error/15 text-error border-error/30',
      };
    }

    if (audioMode === 'text-fallback' && state === 'listening') {
      return {
        icon: <MessageSquare className="w-3.5 h-3.5 text-primary" />,
        label: 'Awaiting your typed response...',
        color: 'bg-primary/15 text-primary border-primary/30',
      };
    }

    switch (state) {
      case 'speaking':
        return {
          icon: <Volume2 className="w-3.5 h-3.5 text-emerald-500" />,
          label: 'Speaking...',
          color: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
        };
      case 'processing':
        return {
          icon: <Sparkles className="w-3.5 h-3.5 text-cyan-500" />,
          label: 'Thinking & analyzing...',
          color: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
        };
      case 'listening':
        return {
          icon: <Mic className="w-3.5 h-3.5 text-primary" />,
          label: 'Listening to your answer...',
          color: 'bg-primary/15 text-primary border-primary/30',
        };
      case 'paused':
        return {
          icon: <Pause className="w-3.5 h-3.5 text-amber-500" />,
          label: 'Interview Paused',
          color: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
        };
      case 'connecting':
        return {
          icon: <div className="w-2.5 h-2.5 rounded-full bg-cyan-500" />,
          label: 'Connecting audio channel...',
          color: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30',
        };
      case 'completed':
        return {
          icon: <Sparkles className="w-3.5 h-3.5 text-primary" />,
          label: 'Interview Concluded',
          color: 'bg-primary/15 text-primary border-primary/30',
        };
      default:
        return {
          icon: <div className="w-2 h-2 rounded-full bg-text-muted" />,
          label: 'Ready',
          color: 'bg-surface-soft text-text-secondary border-border',
        };
    }
  };

  const badge = getStatusBadge();
<<<<<<< HEAD

  return (
    <div className={cn('relative flex flex-col items-center justify-center select-none', className)}>
      {/* Outer Glow Halo responsive to state */}
      <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
        {/* Animated ambient background ring 1 */}
        <motion.div
          animate={{
            scale: state === 'speaking' ? [1, 1.14 + interviewerVolume * 0.2, 1] : [1, 1.05, 1],
            opacity: state === 'speaking' ? 0.7 : state === 'listening' ? 0.45 : 0.2,
          }}
          transition={{
            duration: state === 'speaking' ? 0.8 : 3.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className={cn(
            'absolute inset-0 rounded-full blur-2xl transition-colors duration-500',
            state === 'speaking'
              ? 'bg-gradient-to-r from-emerald-500/40 via-cyan-500/40 to-blue-600/40'
              : state === 'processing'
              ? 'bg-gradient-to-r from-amber-500/30 via-cyan-500/30 to-sky-500/30'
              : state === 'listening'
              ? 'bg-gradient-to-r from-blue-600/30 via-sky-500/30 to-cyan-500/30'
              : state === 'error'
              ? 'bg-rose-600/25'
              : 'bg-blue-600/15'
          )}
        />

        {/* Animated ripple wave for active speaking */}
        {state === 'speaking' && (
          <>
            <motion.div
              animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
              className="absolute inset-4 rounded-full border-2 border-emerald-400/50 pointer-events-none"
            />
            <motion.div
              animate={{ scale: [1, 1.5], opacity: [0.4, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut', delay: 0.3 }}
              className="absolute inset-4 rounded-full border border-cyan-400/30 pointer-events-none"
            />
          </>
        )}

        {/* Listening ripple */}
        {state === 'listening' && (
          <motion.div
            animate={{ scale: [1, 1.15], opacity: [0.35, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-2 rounded-full border-2 border-primary/40 pointer-events-none"
          />
        )}

        {/* Avatar Container with subtle idle floating / breathing */}
        <motion.div
          animate={{
            y: state === 'speaking' ? [0, -3, 0] : [0, -6, 0],
            scale: state === 'speaking' ? speechScale : 1,
          }}
          transition={{
            y: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
            scale: { duration: 0.15, ease: 'easeOut' },
          }}
          className={cn(
            'relative w-56 h-56 md:w-72 md:h-72 rounded-full p-1.5 backdrop-blur-md transition-all duration-300',
            'shadow-[0_0_50px_rgba(37,99,235,0.25)]',
            state === 'speaking'
              ? 'ring-4 ring-emerald-500/60 shadow-[0_0_60px_rgba(16,185,129,0.35)]'
              : state === 'processing'
              ? 'ring-4 ring-cyan-500/50 shadow-[0_0_50px_rgba(6,182,212,0.3)]'
              : state === 'listening'
              ? 'ring-4 ring-primary/60 shadow-[0_0_50px_rgba(59,130,246,0.3)]'
              : 'ring-2 ring-border/50'
          )}
        >
          {/* Avatar Image */}
          <div className="w-full h-full rounded-full overflow-hidden relative bg-surface-dark border border-white/10">
            <img
              src="/interviewer_avatar.jpg"
              alt={interviewerName}
              className={cn(
                'w-full h-full object-cover object-top transition-transform duration-500',
                state === 'speaking' ? 'scale-105' : 'scale-100'
              )}
            />

            {/* Speaking audio modulation overlay (subtle lighting shimmer when talking) */}
            {state === 'speaking' && (
              <motion.div
                animate={{ opacity: [0.1, 0.25 + interviewerVolume * 0.35, 0.1] }}
                transition={{ duration: 0.25, repeat: Infinity }}
                className="absolute inset-0 bg-gradient-to-t from-emerald-500/20 via-transparent to-cyan-500/10 pointer-events-none"
              />
            )}

            {/* Thinking modulation overlay */}
            {state === 'processing' && (
              <motion.div
                animate={{ opacity: [0.1, 0.3, 0.1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute inset-0 bg-gradient-to-t from-cyan-500/25 via-transparent to-blue-500/15 pointer-events-none"
              />
            )}

            {/* Paused darkened veil */}
            {state === 'paused' && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
                <div className="p-3 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300">
                  <Pause className="w-8 h-8" />
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Name and State Status Pill */}
      <div className="mt-5 flex flex-col items-center gap-2 text-center">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-text-primary text-body-lg tracking-wide">
            {interviewerName}
          </span>
          <span className="text-text-muted text-caption bg-surface/80 border border-border/50 px-2.5 py-0.5 rounded-full">
            {role}
          </span>
        </div>

        {/* Dynamic status pill */}
        <motion.div
          key={state}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            'flex items-center gap-2 px-3.5 py-1.5 rounded-full text-caption font-medium border backdrop-blur-sm transition-all',
            badge.color
          )}
        >
          {badge.icon}
          <span>{badge.label}</span>
        </motion.div>
      </div>
    </div>
  );
=======
  return <div className={cn('flex flex-col items-center gap-3 text-center', className)}>
    <div className="interviewer-portrait"><img src="/interviewer_avatar.jpg" alt={interviewerName} />
      {state === 'speaking' && <meter className="absolute inset-x-2 bottom-2" min={0} max={1} value={Math.min(1,Math.max(0,interviewerVolume))} aria-label="Interviewer volume" />}</div>
    <div><strong className="block text-text-primary">{interviewerName}</strong><span className="text-caption text-text-secondary">{role}</span></div>
    <div role="status" className={cn('inline-flex items-center gap-2 rounded-md px-3 py-1 text-caption border',badge.color)}>{badge.icon}{badge.label}</div>
  </div>;
>>>>>>> 282a04d (Enhance ARTEM AI UI and interview experience)
};

export default InterviewerAvatar;
