import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Code2, FileText, Map, MessageSquare, TrendingUp,
  ArrowRight, ChevronDown, Menu, X, Zap, Target, BarChart3,
  Brain, CheckCircle2, Shield, Clock, Lightbulb,
  Layers, MousePointerClick, GraduationCap, Star,
} from 'lucide-react';
import TiltCard from '@/components/ui/TiltCard';
import artemLogo from '@/public/Artem_Cosmic_Archer_Logo.png';
import Magnetic from '@/components/ui/Magnetic';
import CursorSpotlight from '@/components/ui/CursorSpotlight';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const REDUCED_MOTION =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const fade = (delay = 0) =>
  REDUCED_MOTION
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: '-60px' },
        transition: { duration: 0.55, delay, ease: [0.25, 0.1, 0.25, 1] as const },
      };

const stagger = (i: number) => fade(i * 0.08);

const scaleIn = (delay = 0) =>
  REDUCED_MOTION
    ? {}
    : {
        initial: { opacity: 0, scale: 0.92 },
        whileInView: { opacity: 1, scale: 1 },
        viewport: { once: true, margin: '-40px' },
        transition: { duration: 0.5, delay, ease: [0.25, 0.1, 0.25, 1] as const },
      };

/* ------------------------------------------------------------------ */
/* Animated background grid — decorative                               */
/* ------------------------------------------------------------------ */

const GridPattern: React.FC = () => (
  <div className="landing-grid-pattern" aria-hidden="true" />
);

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

/* — Navbar — */
const Navbar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const links = [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'FAQ', href: '#faq' },
  ];

  return (
    <motion.header
      className={`fixed top-0 inset-x-0 z-50 landing-nav ${scrolled ? 'landing-nav-scrolled' : ''}`}
      initial={REDUCED_MOTION ? undefined : { y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between h-16 px-5 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group" aria-label="Artem home">
          <img src={artemLogo} alt="Artem" className="w-9 h-9 rounded-xl object-contain shadow-lg shadow-violet-500/20 group-hover:shadow-violet-500/30 transition-shadow" />
          <span className="text-heading-3 font-bold artem-gradient-text">Artem</span>
        </Link>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Landing navigation">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-body text-slate-300 hover:text-white transition-colors font-medium relative after:absolute after:-bottom-1 after:left-0 after:w-0 after:h-[2px] after:bg-gradient-to-r after:from-violet-400 after:to-cyan-400 hover:after:w-full after:transition-all after:duration-300"
            >
              {l.label}
            </a>
          ))}
        </nav>

        {/* Desktop auth */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/login"
            className="text-body font-medium text-slate-300 hover:text-white transition-colors px-4 py-2 rounded-lg hover:bg-white/5"
          >
            Log In
          </Link>
          <Link to="/register" className="landing-btn-primary" id="nav-get-started">
            Get Started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="md:hidden landing-mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <nav className="flex flex-col gap-1 p-4" aria-label="Mobile navigation">
              {links.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 rounded-lg text-body font-medium text-slate-200 hover:bg-white/5 transition-colors"
                  initial={REDUCED_MOTION ? undefined : { opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.05 }}
                >
                  {l.label}
                </motion.a>
              ))}
              <hr className="border-white/10 my-2" />
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="block px-4 py-3 rounded-lg text-body font-medium text-slate-200 hover:bg-white/5 transition-colors"
              >
                Log In
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="landing-btn-primary justify-center mt-1"
              >
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

/* — Section wrapper — */
const Section: React.FC<{
  id?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ id, children, className = '' }) => (
  <section id={id} className={`relative py-24 lg:py-32 px-5 lg:px-8 ${className}`}>
    <div className="max-w-7xl mx-auto">{children}</div>
  </section>
);

/* — Section heading — */
const SectionHeading: React.FC<{
  badge?: string;
  title: string;
  subtitle?: string;
}> = ({ badge, title, subtitle }) => (
  <div className="text-center max-w-2xl mx-auto mb-16">
    {badge && (
      <motion.div {...fade()} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full landing-badge mb-5">
        <Sparkles className="h-3.5 w-3.5 text-violet-400" />
        <span className="text-caption text-violet-300 font-semibold tracking-wide uppercase">{badge}</span>
      </motion.div>
    )}
    <motion.h2 {...fade(0.05)} className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-white leading-tight">
      {title}
    </motion.h2>
    {subtitle && (
      <motion.p {...fade(0.1)} className="mt-4 text-body-lg text-slate-400 leading-relaxed">
        {subtitle}
      </motion.p>
    )}
  </div>
);

/* — Feature card — */
interface FeatureCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
  gradient: string;
  index: number;
}
const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, description, gradient, index }) => (
  <motion.div {...stagger(index)}>
    <TiltCard className="landing-card group" maxTilt={4} id={`feature-card-${index}`}>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${gradient} shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-3deg]`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-2 group-hover:artem-gradient-text transition-colors duration-300">{title}</h3>
      <p className="text-body text-slate-400 leading-relaxed">{description}</p>
      <div className="mt-4 flex items-center gap-1.5 text-body-sm font-medium text-violet-400 opacity-0 group-hover:opacity-100 transition-all duration-300 group-hover:translate-x-1">
        <span>Learn more</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </div>
    </TiltCard>
  </motion.div>
);

/* — Step card — */
const StepCard: React.FC<{
  step: number;
  title: string;
  description: string;
  icon: React.ElementType;
  index: number;
}> = ({ step, title, description, icon: Icon, index }) => (
  <motion.div {...stagger(index)} className="relative flex flex-col items-center text-center">
    {/* Connector line (hidden on first) */}
    {index > 0 && (
      <div className="hidden lg:block absolute -left-1/2 top-8 w-full h-px bg-gradient-to-r from-violet-500/40 to-cyan-500/40" />
    )}
    <div className="relative z-10 w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center mb-5 shadow-lg shadow-violet-500/20 landing-step-icon">
      <Icon className="h-7 w-7 text-white" />
      <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-gradient-to-br from-cyan-400 to-cyan-600 text-white text-caption font-bold flex items-center justify-center shadow-lg">
        {step}
      </span>
    </div>
    <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
    <p className="text-body text-slate-400 leading-relaxed max-w-xs mx-auto">{description}</p>
  </motion.div>
);

/* — FAQ item — */
const FaqItem: React.FC<{ q: string; a: string; index: number }> = ({ q, a, index }) => {
  const [open, setOpen] = useState(false);
  return (
    <motion.div {...stagger(index)} className="border-b border-white/10">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full py-5 text-left group"
        aria-expanded={open}
        id={`faq-${index}`}
      >
        <span className="text-body-lg font-medium text-white pr-4 group-hover:text-violet-300 transition-colors">{q}</span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 ${open ? 'rotate-180 text-violet-400' : ''}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <p className="pb-5 text-body text-slate-400 leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* — Dashboard mockup — */
const DashboardMockup: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], REDUCED_MOTION ? [0, 0] : [40, -40]);
  const rotate = useTransform(scrollYProgress, [0, 1], REDUCED_MOTION ? [0, 0] : [2, -1]);

  return (
    <motion.div ref={ref} style={{ y, rotateX: rotate }} className="relative mt-16 lg:mt-20 landing-perspective">
      {/* Glow backdrop */}
      <div className="absolute inset-0 -m-8 rounded-3xl bg-gradient-to-br from-violet-600/20 via-indigo-500/10 to-cyan-500/20 blur-3xl" />

      <motion.div
        {...scaleIn(0.1)}
        className="relative landing-mockup-frame p-[2px] rounded-2xl"
      >
        <div className="rounded-[14px] bg-[#0c1222] overflow-hidden">
          {/* Browser chrome */}
          <div className="flex items-center gap-2 px-4 py-3 bg-[#0a0f1e] border-b border-white/5">
            <div className="flex gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-500/70" />
              <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
              <span className="w-3 h-3 rounded-full bg-green-500/70" />
            </div>
            <div className="flex-1 flex justify-center">
              <div className="px-4 py-1 rounded-md bg-white/5 text-caption text-slate-500 w-52 text-center truncate flex items-center justify-center gap-1.5">
                <Shield className="h-3 w-3 text-green-500" />
                app.artem.ai/dashboard
              </div>
            </div>
          </div>

          {/* Mock dashboard content */}
          <div className="p-6 space-y-4">
            {/* Top bar */}
            <div className="flex items-center justify-between">
              <div>
                <div className="h-5 w-40 rounded bg-white/10 mb-2" />
                <div className="h-3 w-56 rounded bg-white/5" />
              </div>
              <div className="h-9 w-28 rounded-lg artem-gradient flex items-center justify-center">
                <span className="text-[0.65rem] font-semibold text-white">Start Practice</span>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Interview Score', value: '82%', color: 'from-violet-500 to-indigo-500', icon: Sparkles },
                { label: 'Problems Solved', value: '47', color: 'from-cyan-500 to-blue-500', icon: Code2 },
                { label: 'Resume Score', value: '91%', color: 'from-emerald-500 to-teal-500', icon: FileText },
                { label: 'Streak', value: '12 days', color: 'from-amber-500 to-orange-500', icon: Zap },
              ].map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={REDUCED_MOTION ? undefined : { opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + i * 0.1, duration: 0.4 }}
                  className="rounded-xl border border-white/5 bg-white/[0.03] p-4"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <s.icon className={`h-3 w-3 bg-gradient-to-r ${s.color} bg-clip-text`} style={{ opacity: 0.6 }} />
                    <p className="text-[0.65rem] text-slate-500 uppercase tracking-wider">{s.label}</p>
                  </div>
                  <p className={`text-xl font-bold bg-gradient-to-r ${s.color} bg-clip-text text-transparent`}>{s.value}</p>
                </motion.div>
              ))}
            </div>

            {/* Chart placeholder */}
            <div className="rounded-xl border border-white/5 bg-white/[0.03] p-4 h-36 flex items-end gap-1.5">
              {[40, 65, 45, 80, 55, 90, 70, 85, 60, 75, 95, 68].map((h, i) => (
                <motion.div
                  key={i}
                  className="flex-1 rounded-t bg-gradient-to-t from-violet-600 to-cyan-500 opacity-60"
                  initial={REDUCED_MOTION ? { height: `${h}%` } : { height: 0 }}
                  whileInView={{ height: `${h}%` }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5 + i * 0.04, duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
                />
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

const features: Omit<FeatureCardProps, 'index'>[] = [
  {
    icon: Sparkles,
    title: 'AI Mock Interviews',
    description:
      'Practice with an AI interviewer that adapts to your target role. Get real-time feedback on your answers, communication, and technical depth.',
    gradient: 'bg-gradient-to-br from-violet-600 to-indigo-700',
  },
  {
    icon: Code2,
    title: 'Coding Practice',
    description:
      'Solve problems in a full-featured code editor with multiple language support. Track your progress across data structures, algorithms, and system design.',
    gradient: 'bg-gradient-to-br from-cyan-600 to-blue-700',
  },
  {
    icon: FileText,
    title: 'Resume Analysis',
    description:
      'Upload your resume and receive AI-driven insights on formatting, keyword optimization, and how well it aligns with your target positions.',
    gradient: 'bg-gradient-to-br from-emerald-600 to-teal-700',
  },
  {
    icon: Map,
    title: 'Personalized Roadmaps',
    description:
      'Get a structured preparation plan tailored to your experience level, target role, and timeline. Never wonder what to study next.',
    gradient: 'bg-gradient-to-br from-amber-600 to-orange-700',
  },
  {
    icon: MessageSquare,
    title: 'AI Feedback & Coaching',
    description:
      'Receive detailed, actionable feedback after every practice session. Understand your strengths and get specific advice for improvement.',
    gradient: 'bg-gradient-to-br from-rose-600 to-pink-700',
  },
  {
    icon: TrendingUp,
    title: 'Progress Analytics',
    description:
      'Visualize your growth with detailed charts and metrics. Track scores, completion rates, and readiness indicators over time.',
    gradient: 'bg-gradient-to-br from-blue-600 to-violet-700',
  },
];

const steps = [
  {
    icon: Target,
    title: 'Set Your Goal',
    description: 'Choose your target role, experience level, and preparation timeline to get a customized plan.',
  },
  {
    icon: Brain,
    title: 'Practice with AI',
    description: 'Run mock interviews, solve coding problems, and analyze your resume with intelligent AI tools.',
  },
  {
    icon: BarChart3,
    title: 'Track & Improve',
    description: 'Review detailed feedback, track your progress analytics, and refine your weak areas.',
  },
  {
    icon: Zap,
    title: 'Land the Interview',
    description: 'Walk into your interviews confident, prepared, and with a clear understanding of your readiness.',
  },
];

const journeyCards = [
  {
    icon: Shield,
    title: 'Structured Preparation',
    description:
      'Follow a clear roadmap with milestones. Know exactly where you stand and what to work on next.',
    gradient: 'from-violet-500/20 to-indigo-500/20',
    border: 'border-violet-500/20',
    glow: 'group-hover:shadow-violet-500/10',
  },
  {
    icon: Clock,
    title: 'Practice at Your Pace',
    description:
      'No rigid schedules. Practice whenever it works for you — mornings, evenings, weekends. Your progress is always saved.',
    gradient: 'from-cyan-500/20 to-blue-500/20',
    border: 'border-cyan-500/20',
    glow: 'group-hover:shadow-cyan-500/10',
  },
  {
    icon: Lightbulb,
    title: 'Intelligent Insights',
    description:
      'After every session, receive targeted feedback. The AI identifies patterns in your performance and highlights areas to focus on.',
    gradient: 'from-emerald-500/20 to-teal-500/20',
    border: 'border-emerald-500/20',
    glow: 'group-hover:shadow-emerald-500/10',
  },
];

const platformHighlights = [
  { icon: Layers, label: 'Multi-format practice', description: 'Technical, behavioral, and system design interviews' },
  { icon: MousePointerClick, label: 'Interactive code editor', description: 'Write, run, and debug code in your browser' },
  { icon: GraduationCap, label: 'Role-specific prep', description: 'Content tailored to your target position' },
  { icon: Star, label: 'Readiness scoring', description: 'Know when you\'re ready for the real thing' },
];

const faqs = [
  {
    q: 'What is Artem and how does it work?',
    a: 'Artem is an AI-powered interview preparation platform. It combines mock interviews, coding practice, resume analysis, and personalized roadmaps to help you prepare systematically for technical and behavioral interviews.',
  },
  {
    q: 'What types of interviews can I prepare for?',
    a: 'Artem supports preparation for software engineering, data science, product management, and other technical roles. The AI adapts its questions and feedback based on your selected target role and experience level.',
  },
  {
    q: 'How does the AI mock interview work?',
    a: 'The AI interviewer conducts realistic interview sessions, asks follow-up questions based on your responses, and provides detailed feedback on your technical accuracy, communication clarity, and areas for improvement.',
  },
  {
    q: 'Can I practice coding problems?',
    a: 'Yes. Artem includes a built-in code editor with multiple language support. You can solve problems across categories like arrays, trees, graphs, dynamic programming, and system design.',
  },
  {
    q: 'What does the resume analyzer do?',
    a: 'Upload your resume and the AI will evaluate its structure, content, keyword relevance, and overall effectiveness. It provides specific suggestions for improving each section.',
  },
  {
    q: 'Is my data secure?',
    a: 'Yes. Your data is encrypted in transit and at rest. We do not share your personal information, resumes, or practice data with third parties.',
  },
];

/* ------------------------------------------------------------------ */
/* Floating orbs — decorative background                               */
/* ------------------------------------------------------------------ */

const Orbs: React.FC = () => (
  <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
    <div className="landing-orb landing-orb-1" />
    <div className="landing-orb landing-orb-2" />
    <div className="landing-orb landing-orb-3" />
  </div>
);

/* ------------------------------------------------------------------ */
/* Animated counter for hero stats                                     */
/* ------------------------------------------------------------------ */

const AnimatedText: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 0 }) => (
  <motion.span
    className="inline-block"
    initial={REDUCED_MOTION ? undefined : { opacity: 0, y: 10 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ delay, duration: 0.4 }}
  >
    {children}
  </motion.span>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const LandingPage: React.FC = () => {
  return (
    <div className="landing-root">
      <CursorSpotlight />
      <Orbs />
      <GridPattern />
      <div className="noise-overlay" aria-hidden="true" />
      <Navbar />

      {/* ─── Hero ─── */}
      <section className="relative pt-32 pb-8 lg:pt-44 lg:pb-16 px-5 lg:px-8 overflow-hidden" id="hero">
        <div className="max-w-7xl mx-auto text-center">
          {/* Badge */}
          <motion.div {...fade()} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full landing-badge mb-8">
            <Sparkles className="h-3.5 w-3.5 text-violet-400" />
            <span className="text-caption text-violet-300 font-semibold tracking-wide">AI-Powered Interview Preparation</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            {...fade(0.05)}
            className="text-4xl sm:text-5xl lg:text-6xl xl:text-[4.25rem] font-bold text-white leading-[1.1] max-w-4xl mx-auto tracking-tight"
          >
            Prepare smarter.{' '}
            <span className="artem-gradient-text">Interview&nbsp;confident.</span>
          </motion.h1>

          {/* Sub-headline */}
          <motion.p
            {...fade(0.1)}
            className="mt-6 text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed"
          >
            AI mock interviews, coding practice, resume analysis, and personalized roadmaps
            — everything you need to land your next role, in one platform.
          </motion.p>

          {/* CTA buttons */}
          <motion.div {...fade(0.15)} className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Magnetic strength={0.2} maxDistance={6}>
              <Link to="/register" className="landing-btn-primary text-base px-8 py-3.5 group" id="hero-cta-primary">
                Start Preparing — Free <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Magnetic>
            <a href="#features" className="landing-btn-secondary text-base px-8 py-3.5 group" id="hero-cta-secondary">
              See Features <ChevronDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
            </a>
          </motion.div>

          {/* Trust signals */}
          <motion.div
            {...fade(0.2)}
            className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3"
          >
            {[
              { icon: CheckCircle2, text: 'Free to get started' },
              { icon: Shield, text: 'Data encrypted & private' },
              { icon: Zap, text: 'AI-powered feedback' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-2 text-body-sm text-slate-500">
                <item.icon className="h-4 w-4 text-emerald-500/70" />
                <span>{item.text}</span>
              </div>
            ))}
          </motion.div>

          {/* Dashboard mockup */}
          <DashboardMockup />
        </div>
      </section>

      {/* ─── Features ─── */}
      <Section id="features">
        <SectionHeading
          badge="Platform Features"
          title="Everything you need to prepare"
          subtitle="A comprehensive suite of AI-driven tools designed to cover every aspect of your interview preparation."
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <FeatureCard key={f.title} {...f} index={i} />
          ))}
        </div>
      </Section>

      {/* ─── How It Works ─── */}
      <Section id="how-it-works" className="landing-section-alt">
        <SectionHeading
          badge="How It Works"
          title="From sign-up to interview-ready"
          subtitle="Four simple steps to transform your preparation workflow."
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-6">
          {steps.map((s, i) => (
            <StepCard key={s.title} step={i + 1} {...s} index={i} />
          ))}
        </div>
      </Section>

      {/* ─── Platform Highlights ─── */}
      <Section>
        <SectionHeading
          badge="Platform Capabilities"
          title="Built for serious preparation"
          subtitle="Everything you need in one place — no switching between tools."
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {platformHighlights.map((item, i) => (
            <motion.div
              key={item.label}
              {...stagger(i)}
              className="landing-highlight-card"
            >
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-600/20 to-indigo-600/20 border border-violet-500/10 flex items-center justify-center mb-4">
                <item.icon className="h-5 w-5 text-violet-400" />
              </div>
              <h3 className="text-body font-semibold text-white mb-1">{item.label}</h3>
              <p className="text-body-sm text-slate-500 leading-relaxed">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* ─── Product Preview / Journey ─── */}
      <Section className="landing-section-alt">
        <SectionHeading
          badge="Your Journey"
          title="A platform that grows with you"
          subtitle="From your first practice session to interview day, Artem adapts to your progress and keeps you on track."
        />
        <div className="grid md:grid-cols-3 gap-6">
          {journeyCards.map((item, i) => (
            <motion.div
              key={item.title}
              {...stagger(i)}
              className={`group relative rounded-2xl border ${item.border} bg-gradient-to-br ${item.gradient} p-8 backdrop-blur-sm transition-all duration-300 hover:shadow-xl ${item.glow}`}
            >
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/[0.03] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative z-10">
                <item.icon className="h-8 w-8 text-white mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-body text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* ─── FAQ ─── */}
      <Section id="faq">
        <SectionHeading
          badge="FAQ"
          title="Frequently asked questions"
          subtitle="Everything you need to know about the platform."
        />
        <div className="max-w-2xl mx-auto">
          {faqs.map((f, i) => (
            <FaqItem key={f.q} {...f} index={i} />
          ))}
        </div>
      </Section>

      {/* ─── Final CTA ─── */}
      <Section>
        <motion.div
          {...scaleIn()}
          className="relative rounded-3xl landing-cta-card p-10 sm:p-16 text-center overflow-hidden"
        >
          {/* Decorative glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/30 via-indigo-600/20 to-cyan-600/30 blur-2xl" aria-hidden="true" />
          <div className="absolute inset-0 landing-cta-grid" aria-hidden="true" />

          <div className="relative z-10">
            <motion.div {...fade()} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full landing-badge mb-6">
              <Zap className="h-3.5 w-3.5 text-cyan-400" />
              <span className="text-caption text-cyan-300 font-semibold tracking-wide">Start today</span>
            </motion.div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-4">
              Ready to ace your next interview?
            </h2>
            <p className="text-lg text-slate-300 max-w-xl mx-auto mb-8 leading-relaxed">
              Join Artem and start preparing with AI-powered tools built to help you succeed.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register" className="landing-btn-primary text-base px-8 py-3.5" id="cta-get-started">
                Get Started — Free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="landing-btn-secondary text-base px-8 py-3.5" id="cta-login">
                Log In <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </motion.div>
      </Section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-white/10 py-12 px-5 lg:px-8" role="contentinfo">
        <div className="max-w-7xl mx-auto">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            {/* Brand */}
            <div className="lg:col-span-1">
              <Link to="/" className="flex items-center gap-2.5 mb-4" aria-label="Artem home">
                <img src={artemLogo} alt="Artem" className="w-8 h-8 rounded-lg object-contain" />
                <span className="text-heading-3 font-bold artem-gradient-text">Artem</span>
              </Link>
              <p className="text-body-sm text-slate-500 leading-relaxed max-w-xs">
                AI-powered interview preparation and assessment platform. Prepare smarter, interview confident.
              </p>
            </div>

            {/* Product */}
            <div>
              <h4 className="text-body font-semibold text-slate-200 mb-4">Product</h4>
              <ul className="space-y-2.5">
                {['AI Interviews', 'Coding Practice', 'Resume Analyzer', 'Roadmaps'].map((l) => (
                  <li key={l}>
                    <a href="#features" className="text-body-sm text-slate-500 hover:text-slate-300 transition-colors">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Resources */}
            <div>
              <h4 className="text-body font-semibold text-slate-200 mb-4">Resources</h4>
              <ul className="space-y-2.5">
                {['How It Works', 'FAQ'].map((l) => (
                  <li key={l}>
                    <a
                      href={l === 'FAQ' ? '#faq' : '#how-it-works'}
                      className="text-body-sm text-slate-500 hover:text-slate-300 transition-colors"
                    >
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Account */}
            <div>
              <h4 className="text-body font-semibold text-slate-200 mb-4">Account</h4>
              <ul className="space-y-2.5">
                <li>
                  <Link to="/login" className="text-body-sm text-slate-500 hover:text-slate-300 transition-colors">
                    Log In
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="text-body-sm text-slate-500 hover:text-slate-300 transition-colors">
                    Create Account
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-caption text-slate-600">
              &copy; {new Date().getFullYear()} Artem. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <a href="#" className="text-caption text-slate-600 hover:text-slate-400 transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="text-caption text-slate-600 hover:text-slate-400 transition-colors">
                Terms of Service
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
