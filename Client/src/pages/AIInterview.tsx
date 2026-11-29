import { ArrowUpRight, MessagesSquare } from 'lucide-react';
import { Link } from 'react-router-dom';

<<<<<<< HEAD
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

// Animated AI Orb
const AIOrb: React.FC<{ size?: 'sm' | 'md' | 'lg'; pulsing?: boolean }> = ({
  size = 'lg',
  pulsing = true,
}) => {
  const s = { sm: 48, md: 80, lg: 120 }[size];
  return (
    <div className="relative group mx-auto" style={{ width: s, height: s }}>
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
              background: 'radial-gradient(circle, rgba(6,182,212,0.1) 0%, transparent 60%)',
              animation: 'pulseSoft 4s ease-in-out infinite',
            }}
          />
        </>
      )}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            'conic-gradient(from 180deg at 50% 50%, #2563EB 0deg, #06B6D4 120deg, #38BDF8 240deg, #2563EB 360deg)',
          filter: `blur(${s * 0.08}px)`,
          animation: 'spin 6s linear infinite',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          inset: '12%',
          background:
            'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.25) 0%, transparent 60%), radial-gradient(circle, #090D16 0%, #111827 100%)',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          inset: '20%',
          background:
            'radial-gradient(circle at 40% 30%, rgba(59,130,246,0.55) 0%, rgba(6,182,212,0.3) 40%, transparent 70%)',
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
              'radial-gradient(circle, rgba(59,130,246,0.08) 0%, rgba(6,182,212,0.035) 40%, transparent 65%)',
          }}
        />
      </div>

      {/* Full-page centered hero container */}
      <div className="flex-1 flex flex-col items-center justify-center gap-6 relative z-10 px-4 py-8 max-w-2xl mx-auto w-full text-center animate-fade-in">
        {/* Glowing Cosmic AI Orb */}
        <div className="transition-transform duration-700 hover:scale-105">
          <AIOrb size="lg" />
        </div>

        {/* Hero Title & Subtitle */}
        <div className="space-y-2.5">
          <h1 className="text-heading-2 sm:text-heading-1 text-text-primary font-bold tracking-tight">
            Your AI Interview <span className="artem-gradient-text">Starts Here</span>
          </h1>
          <p className="text-body-sm sm:text-body text-text-secondary max-w-lg mx-auto leading-relaxed">
            Let's get you interview-ready with real-time feedback, custom question tracks, and deep rubric evaluation.
          </p>
        </div>

        {/* Real-Time Voice AI Interviewer Card */}
        <div className="w-full max-w-xl p-5 sm:p-6 rounded-2xl bg-surface border border-border shadow-card hover:border-border-active/60 transition-all flex flex-col sm:flex-row items-center justify-between gap-5 text-left mt-1">
          <div className="flex items-center gap-4">
            <div className="relative p-3.5 rounded-xl bg-primary text-white shrink-0 shadow-soft">
              <Mic className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-electric ring-2 ring-surface" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-body-sm font-bold text-text-primary">
                  Real-Time Voice AI Interviewer
                </span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-electric/15 text-electric border border-electric/30">
                  NEW
                </span>
              </div>
              <p className="text-caption text-text-secondary mt-1 leading-relaxed">
                Natural spoken conversation, human-like animated avatar, audio interruption & live transcripts.
              </p>
            </div>
          </div>

          <Link
            to="/ai-interview/live"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-body-sm font-bold flex items-center justify-center gap-2 shadow-soft transition-all active:scale-95 shrink-0"
          >
            <Mic className="w-4 h-4" />
            <span>Launch Voice Mode</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AIInterview;
=======
export default function AIInterview() {
  return <div className="interview-hub">
    <header><span className="work-label">Interview preparation</span><h1>AI mock <em>interviews.</em></h1>
      <p>Choose a role, set the difficulty, and practice answering technical or behavioral questions with an AI interviewer.</p></header>
    <section className="interview-launch"><div><MessagesSquare size={30} aria-hidden="true" /><h2>Real-time voice interview</h2>
      <p>Talk through your answers, follow the live transcript, and review feedback when the interview ends.</p></div>
      <Link to="/ai-interview/live">Launch Voice Mode <ArrowUpRight size={17}/></Link></section>
    <Link className="report-back mt-5" to="/progress?tab=interviews">View interview history <ArrowUpRight size={16} /></Link>
  </div>;
}
>>>>>>> 282a04d (Enhance ARTEM AI UI and interview experience)
