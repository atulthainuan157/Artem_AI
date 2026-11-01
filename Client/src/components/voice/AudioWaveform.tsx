import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { InterviewState } from '@/hooks/useGeminiLiveInterview';

interface AudioWaveformProps {
  state: InterviewState;
  candidateVolume: number;
  interviewerVolume: number;
  className?: string;
  barCount?: number;
}

export const AudioWaveform: React.FC<AudioWaveformProps> = ({
  state,
  candidateVolume,
  interviewerVolume,
  className,
  barCount = 28,
}) => {
  const isInterviewerSpeaking = state === 'speaking';
  const isCandidateSpeaking = state === 'listening' && candidateVolume > 0.05;
  const activeVolume = isInterviewerSpeaking ? interviewerVolume : isCandidateSpeaking ? candidateVolume : 0.05;

  return (
    <div className={cn('flex items-center justify-center gap-1.5 h-12 px-4 py-2 rounded-2xl bg-surface/40 border border-border/40 backdrop-blur-md', className)}>
      {Array.from({ length: barCount }).map((_, i) => {
        // Distribute curve (higher in middle, lower on ends)
        const distanceCenter = Math.abs(i - barCount / 2) / (barCount / 2);
        const curveFactor = Math.max(0.2, 1 - distanceCenter * 0.65);

        // Height based on volume and random jitter for audio-wave feel
        const targetHeight = Math.max(
          6,
          Math.min(42, activeVolume * 45 * curveFactor + (activeVolume > 0.1 ? (i % 3) * 4 : 2))
        );

        return (
          <motion.div
            key={i}
            animate={{
              height: targetHeight,
            }}
            transition={{
              duration: 0.1,
              ease: 'easeOut',
            }}
            className={cn(
              'w-1 rounded-full transition-colors duration-200',
              isInterviewerSpeaking
                ? 'bg-gradient-to-t from-emerald-500 to-cyan-400'
                : isCandidateSpeaking
                ? 'bg-gradient-to-t from-blue-600 to-indigo-400'
                : 'bg-border-strong/70'
            )}
          />
        );
      })}
    </div>
  );
};

export default AudioWaveform;
