import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, MessageSquare, Sparkles, Volume2, Keyboard } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TranscriptEntry, InterviewState, ConnectionStatus, AudioMode } from '@/hooks/useGeminiLiveInterview';

interface LiveTranscriptPanelProps {
  transcript: TranscriptEntry[];
  state: InterviewState;
  connectionStatus?: ConnectionStatus;
  audioMode?: AudioMode;
  onSendTextMessage: (text: string) => void;
  className?: string;
}

export const LiveTranscriptPanel: React.FC<LiveTranscriptPanelProps> = ({
  transcript,
  state,
  connectionStatus = 'connected',
  audioMode = 'voice',
  onSendTextMessage,
  className,
}) => {
  const [typedMessage, setTypedMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript, state]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim() || state === 'processing' || state === 'ending') return;
    onSendTextMessage(typedMessage.trim());
    setTypedMessage('');
  };

  const isInputDisabled =
    connectionStatus === 'connecting' ||
    connectionStatus === 'reconnecting' ||
    connectionStatus === 'failed' ||
    state === 'processing' ||
    state === 'ending' ||
    state === 'completed';

  return (
    <div className={cn('flex flex-col h-full rounded-3xl bg-surface-dark/95 border border-border/80 backdrop-blur-xl overflow-hidden shadow-2xl', className)}>
      {/* Panel Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border/60 bg-surface/30">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary/15 text-primary border border-primary/20">
            {audioMode === 'text-fallback' ? (
              <Keyboard className="w-4 h-4" />
            ) : (
              <MessageSquare className="w-4 h-4" />
            )}
          </div>
          <div>
            <h3 className="text-body-sm font-semibold text-text-primary">
              {audioMode === 'text-fallback' ? 'Interactive Transcript (Text Mode)' : 'Live Transcript'}
            </h3>
            <p className="text-[11px] text-text-muted">
              {audioMode === 'text-fallback'
                ? 'Type answers to complete the interview'
                : 'Real-time speech & captions'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface/80 border border-border/40 text-[11px] text-text-muted">
          {audioMode === 'text-fallback' ? (
            <>
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span>Text Mode</span>
            </>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Sync</span>
            </>
          )}
        </div>
      </div>

      {/* Transcript Scroll Area */}
      <div ref={scrollRef} className="flex-1 p-5 overflow-y-auto space-y-4 scroll-smooth">
        {transcript.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-text-muted">
            <Bot className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-body-sm font-medium text-text-secondary">Conversation will appear here</p>
            <p className="text-caption mt-1">
              {audioMode === 'text-fallback'
                ? 'Your interview questions will appear here. Type your answers below.'
                : 'Speak into your microphone or type a response below.'}
            </p>
          </div>
        ) : (
          transcript.map((msg) => {
            const isInterviewer = msg.speaker === 'interviewer';
            const isCandidate = msg.speaker === 'candidate';

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={cn(
                  'flex gap-3',
                  isCandidate ? 'justify-end' : 'justify-start'
                )}
              >
                {isInterviewer && (
                  <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-3 text-body-sm leading-relaxed shadow-sm',
                    isInterviewer
                      ? 'bg-surface/80 text-text-primary border border-border/60 rounded-tl-sm'
                      : isCandidate
                      ? 'bg-gradient-to-r from-primary to-blue-600 text-white rounded-tr-sm shadow-[0_0_20px_rgba(37,99,235,0.2)]'
                      : 'bg-surface/40 text-text-muted border border-border/30 text-caption italic text-center w-full'
                  )}
                >
                  <div className="flex items-center justify-between gap-3 mb-1 text-[11px] opacity-75 font-medium">
                    <span>{isInterviewer ? 'AI Interviewer' : isCandidate ? 'You' : 'System'}</span>
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>

                {isCandidate && (
                  <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-cyan-400 shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </motion.div>
            );
          })
        )}

        {/* Live Processing Indicator */}
        {state === 'processing' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-surface border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 text-caption w-fit"
          >
            <Sparkles className="w-3.5 h-3.5 animate-spin text-primary" />
            <span>Analyzing your answer & preparing next question...</span>
          </motion.div>
        )}

        {/* Active Speaking Indicator */}
        {state === 'speaking' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-surface border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-caption w-fit"
          >
            <Volume2 className="w-3.5 h-3.5 animate-pulse text-success" />
            <span>Interviewer is speaking...</span>
          </motion.div>
        )}
      </div>

      {/* Alternative Typed Input Box */}
      <form onSubmit={handleSubmit} className="p-3 bg-surface/40 border-t border-border/60">
        <div className="relative flex items-center">
          <input
            type="text"
            value={typedMessage}
            onChange={(e) => setTypedMessage(e.target.value)}
            placeholder={
              audioMode === 'text-fallback'
                ? 'Type your answer here and press Enter to submit...'
                : state === 'speaking'
                ? 'Type to respond (or speak aloud)...'
                : 'Type your answer here or speak via microphone...'
            }
            disabled={isInputDisabled}
            className={cn(
              'w-full pl-4 pr-12 py-3 rounded-2xl bg-surface-dark border border-border/70 text-text-primary text-body-sm',
              'placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary',
              'transition-all disabled:opacity-50'
            )}
          />
          <button
            type="submit"
            disabled={!typedMessage.trim() || state === 'processing' || state === 'ending' || isInputDisabled}
            className={cn(
              'absolute right-1.5 p-2 rounded-xl transition-all',
              typedMessage.trim() && !isInputDisabled
                ? 'bg-primary text-white hover:bg-primary-hover shadow-md active:scale-95'
                : 'text-text-muted opacity-40 cursor-not-allowed'
            )}
            title="Send response"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-text-muted">
          {audioMode === 'text-fallback'
            ? 'Text mode active. Submit responses by pressing Enter or clicking Send.'
            : 'Continuous microphone streaming active. You can speak or type anytime.'}
        </p>
      </form>
    </div>
  );
};

export default LiveTranscriptPanel;
