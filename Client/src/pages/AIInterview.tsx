import React from 'react';
import { Link } from 'react-router-dom';
import { Mic } from 'lucide-react';
import { applyTilt3D, resetTilt3D } from '@/lib/tilt3d';

// Floating ambient particles for cosmic background
const FloatingParticles: React.FC = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden">
    {Array.from({ length: 8 }).map((_, i) => (
      <div
        key={i}
        className="absolute rounded-full opacity-20"
        style={{
          width: 4 + (i % 3) * 2,
          height: 4 + (i % 3) * 2,
          left: `${12 + ((i * 23) % 76)}%`,
          top: `${15 + ((i * 37) % 70)}%`,
          background: i % 2 === 0 ? 'var(--primary)' : 'var(--cyan)',
          animation: `floatParticle ${8 + (i % 4) * 3}s ease-in-out infinite`,
          animationDelay: `${i * -1.5}s`,
        }}
      />
    ))}
  </div>
);

// Animated 3D Gyroscopic AI Orb
const AIOrb: React.FC<{ size?: 'sm' | 'md' | 'lg'; pulsing?: boolean }> = ({
  size = 'lg',
  pulsing = true,
}) => {
  const s = { sm: 48, md: 80, lg: 132 }[size];
  return (
    <div className="orb-stage-3d relative group mx-auto" style={{ width: s, height: s }}>
      {pulsing && (
        <>
          <div
            className="absolute inset-0 rounded-full animate-ping opacity-25"
            style={{
              background: 'radial-gradient(circle, rgba(59,130,246,0.22) 0%, transparent 70%)',
              animationDuration: '3s',
            }}
          />
          <div
            className="absolute rounded-full"
            style={{
              inset: '-25%',
              background: 'radial-gradient(circle, rgba(34,211,238,0.12) 0%, transparent 62%)',
              animation: 'pulseSoft 4s ease-in-out infinite',
            }}
          />
        </>
      )}
      <div
        className="orb-ring-3d-1 absolute -inset-3 rounded-full border-2 border-cyan/50 shadow-[0_0_20px_rgba(34,211,238,0.28)] pointer-events-none"
      />
      <div
        className="orb-ring-3d-2 absolute -inset-2 rounded-full border-2 border-cobalt/65 shadow-[0_0_22px_rgba(41,66,255,0.35)] pointer-events-none"
      />
      <div
        className="absolute inset-1 rounded-full"
        style={{
          background:
            'conic-gradient(from 180deg at 50% 50%, #2942FF 0deg, #22D3EE 120deg, #D4F379 240deg, #2942FF 360deg)',
          filter: `blur(${s * 0.08}px)`,
          animation: 'spin 6s linear infinite',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          inset: '14%',
          background:
            'radial-gradient(circle at 35% 35%, rgba(242,241,236,0.22) 0%, transparent 60%), radial-gradient(circle, #111110 0%, #181816 100%)',
          boxShadow: 'inset 0 2px 10px rgba(255,255,255,0.15), 0 12px 28px rgba(0,0,0,0.45)',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          inset: '22%',
          background:
            'radial-gradient(circle at 40% 30%, rgba(41,66,255,0.65) 0%, rgba(34,211,238,0.3) 45%, transparent 70%)',
          animation: 'pulseSoft 3s ease-in-out infinite',
        }}
      />
    </div>
  );
};

const AIInterview: React.FC = () => {
  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] relative overflow-hidden items-center justify-center">
      {/* Ambient background particles & glow */}
      <FloatingParticles />
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(41,66,255,0.1) 0%, rgba(91,115,255,0.03) 40%, transparent 65%)',
          }}
        />
      </div>

      {/* Full-page centered hero container */}
      <div className="flex-1 flex flex-col items-center justify-center gap-6 relative z-10 px-4 py-8 max-w-2xl mx-auto w-full text-center animate-fade-in">
        {/* Glowing AI Orb */}
        <div className="transition-transform duration-700 hover:scale-105">
          <AIOrb size="lg" />
        </div>

        {/* Hero Title & Subtitle */}
        <div className="space-y-3">
          <p className="landing-mono-label text-cyan">LIVE VOICE INTERVIEWER</p>
          <h1 className="font-syne text-heading-2 sm:text-[2.35rem] text-text-primary font-bold tracking-[-0.03em] leading-tight">
            Your AI Interview{' '}
            <span className="font-editorial-serif text-gradient-cobalt-cyan font-normal text-[1.15em]">
              Starts Here.
            </span>
          </h1>
          <p className="text-body-sm sm:text-body text-text-secondary max-w-lg mx-auto leading-relaxed">
            Let&apos;s get you interview-ready with{' '}
            <span className="text-text-primary text-underline-cyan font-medium">real-time feedback</span>,
            custom question tracks, and{' '}
            <span className="text-text-primary text-underline-lime font-medium">deep rubric evaluation</span>.
          </p>
        </div>

        {/* Real-Time Voice AI Interviewer Card */}
        <div
          onPointerMove={(e) => applyTilt3D(e, 3.5)}
          onPointerLeave={(e) => resetTilt3D(e.currentTarget)}
          className="w-full max-w-2xl card-interactive card-4d-rim border-cyan/35 hover:border-cyan mt-1 text-left"
        >
          <div className="h-[3px] w-full bg-gradient-to-r from-cobalt via-cyan to-lime-accent" />
          <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
            <div className="sm:col-span-4 bg-[#161614] border-b sm:border-b-0 sm:border-r border-border overflow-hidden min-h-[140px]">
              <img
                src="/images/voice-studio.jpg"
                alt="Acoustic interview studio illustration"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="relative p-3 rounded-md bg-gradient-to-br from-cobalt to-[#0E5CE6] text-white shrink-0">
                  <Mic className="w-5 h-5" />
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald ring-2 ring-surface" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-display text-body font-bold text-text-primary">
                      Real-Time Voice AI Interviewer
                    </span>
                    <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-lime-accent/15 text-lime-accent border border-lime-accent/35">
                      LIVE
                    </span>
                  </div>
                  <p className="text-caption text-text-secondary mt-1 leading-relaxed">
                    Natural spoken conversation, animated avatar cues, low-latency interruption &amp; transcripts.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-2 border-t border-border/70">
                <div className="flex items-end gap-1 h-5" aria-hidden="true">
                  {[42, 85, 60, 95, 52, 78, 46, 88].map((h, i) => (
                    <span
                      key={i}
                      className={`w-1 rounded-sm animate-wave-bar ${
                        i % 3 === 0 ? 'bg-cobalt' : i % 3 === 1 ? 'bg-cyan' : 'bg-lime-accent'
                      }`}
                      style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }}
                    />
                  ))}
                </div>

                <Link
                  to="/ai-interview/live"
                  className="btn-3d btn-3d-primary px-5 py-2.5 rounded-md bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white hover:opacity-95 text-body-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
                >
                  <Mic className="w-4 h-4" />
                  <span>Launch Voice Mode</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIInterview;
