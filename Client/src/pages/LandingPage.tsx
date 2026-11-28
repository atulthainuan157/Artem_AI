import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Code2, FileText, Map, MessageSquare, TrendingUp,
  ArrowRight, ChevronDown, Menu, X, Zap, Target, BarChart3,
  Brain, CheckCircle2, Shield, Clock, Lightbulb,
  Layers, MousePointerClick, GraduationCap, Star, Sparkles
} from 'lucide-react';
import artemLogo from '@/public/Artem_Cosmic_Archer_Logo.png';

/* ------------------------------------------------------------------ */
/* Motion Helpers                                                     */
/* ------------------------------------------------------------------ */

const REDUCED_MOTION =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const fade = (delay = 0) =>
  REDUCED_MOTION
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: '-40px' },
        transition: { duration: 0.4, delay, ease: [0.25, 0.1, 0.25, 1] as const },
      };

const stagger = (i: number) => fade(i * 0.06);

/* ------------------------------------------------------------------ */
/* Background Grid (Decorative, Subtle)                               */
/* ------------------------------------------------------------------ */

const GridPattern: React.FC = () => (
  <div className="landing-grid-pattern opacity-60" aria-hidden="true" />
);

/* ------------------------------------------------------------------ */
/* Navigation Bar                                                     */
/* ------------------------------------------------------------------ */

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
    { label: 'Architecture', href: '#architecture' },
    { label: 'FAQ', href: '#faq' },
  ];

  return (
    <motion.header
      className={`fixed top-0 inset-x-0 z-50 landing-nav ${scrolled ? 'landing-nav-scrolled' : ''}`}
      initial={REDUCED_MOTION ? undefined : { y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between h-16 px-5 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group" aria-label="Artem home">
          <img src={artemLogo} alt="Artem" className="w-8 h-8 rounded-lg object-contain border border-border" />
          <span className="text-xl font-bold tracking-tight text-white">Artem</span>
        </Link>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Landing navigation">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-body-sm text-slate-300 hover:text-white transition-colors font-medium"
            >
              {l.label}
            </a>
          ))}
        </nav>

        {/* Desktop auth */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/login"
            className="text-body-sm font-medium text-slate-300 hover:text-white transition-colors px-3 py-2 rounded-md hover:bg-white/5"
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
          className="md:hidden p-2 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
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
            transition={{ duration: 0.2 }}
          >
            <nav className="flex flex-col gap-1 p-4" aria-label="Mobile navigation">
              {links.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-2.5 rounded-md text-body font-medium text-slate-200 hover:bg-white/5 transition-colors"
                  initial={REDUCED_MOTION ? undefined : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 + i * 0.04 }}
                >
                  {l.label}
                </motion.a>
              ))}
              <hr className="border-white/10 my-2" />
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="block px-4 py-2.5 rounded-md text-body font-medium text-slate-200 hover:bg-white/5 transition-colors"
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

/* ------------------------------------------------------------------ */
/* Section Wrapper & Heading                                          */
/* ------------------------------------------------------------------ */

const Section: React.FC<{
  id?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ id, children, className = '' }) => (
  <section id={id} className={`relative py-20 lg:py-24 px-5 lg:px-8 ${className}`}>
    <div className="max-w-7xl mx-auto">{children}</div>
  </section>
);

const SectionHeading: React.FC<{
  badge?: string;
  title: string;
  subtitle?: string;
}> = ({ badge, title, subtitle }) => (
  <div className="text-center max-w-3xl mx-auto mb-14">
    {badge && (
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md landing-badge mb-4">
        <Sparkles className="h-3.5 w-3.5 text-blue-400" />
        <span className="text-caption text-blue-300 font-semibold tracking-wide uppercase">{badge}</span>
      </div>
    )}
    <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-tight">
      {title}
    </h2>
    {subtitle && (
      <p className="mt-3 text-body-lg text-slate-400 leading-relaxed">
        {subtitle}
      </p>
    )}
  </div>
);

/* ------------------------------------------------------------------ */
/* Feature Card (Clean, standard geometry, no 3D tilt)                */
/* ------------------------------------------------------------------ */

interface FeatureCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
  index: number;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, description, index }) => (
  <motion.div {...stagger(index)}>
    <div className="landing-card h-full flex flex-col justify-between border border-white/10 bg-surface hover:border-blue-500/40 transition-colors p-6 rounded-xl">
      <div>
        <div className="w-11 h-11 rounded-lg flex items-center justify-center mb-5 bg-blue-600/10 border border-blue-500/20 text-blue-400">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
        <p className="text-body-sm text-slate-400 leading-relaxed">{description}</p>
      </div>
      <div className="mt-5 pt-4 border-t border-white/5 flex items-center gap-1.5 text-caption font-medium text-blue-400">
        <span>Detailed module specs</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </div>
    </div>
  </motion.div>
);

/* ------------------------------------------------------------------ */
/* Step Card                                                          */
/* ------------------------------------------------------------------ */

const StepCard: React.FC<{
  step: number;
  title: string;
  description: string;
  icon: React.ElementType;
  index: number;
}> = ({ step, title, description, icon: Icon, index }) => (
  <motion.div {...stagger(index)} className="relative flex flex-col items-center text-center">
    {index > 0 && (
      <div className="hidden lg:block absolute -left-1/2 top-7 w-full h-px bg-white/10" />
    )}
    <div className="relative z-10 w-14 h-14 rounded-xl bg-surface border border-white/15 flex items-center justify-center mb-5 landing-step-icon">
      <Icon className="h-6 w-6 text-blue-400" />
      <span className="absolute -top-2 -right-2 w-6 h-6 rounded-md bg-blue-600 text-white text-caption font-bold flex items-center justify-center shadow">
        {step}
      </span>
    </div>
    <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
    <p className="text-body-sm text-slate-400 leading-relaxed max-w-xs mx-auto">{description}</p>
  </motion.div>
);

/* ------------------------------------------------------------------ */
/* FAQ Item                                                           */
/* ------------------------------------------------------------------ */

const FaqItem: React.FC<{ q: string; a: string; index: number }> = ({ q, a, index }) => {
  const [open, setOpen] = useState(false);
  return (
    <motion.div {...stagger(index)} className="border-b border-white/10">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full py-4 text-left group"
        aria-expanded={open}
        id={`faq-${index}`}
      >
        <span className="text-body font-medium text-white pr-4 group-hover:text-blue-300 transition-colors">{q}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180 text-blue-400' : ''}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="pb-4 text-body-sm text-slate-400 leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* ------------------------------------------------------------------ */
/* Dashboard Mockup (Clean, static, crisp browser frame)              */
/* ------------------------------------------------------------------ */

const DashboardMockup: React.FC = () => {
  return (
    <div className="relative mt-12 lg:mt-16 max-w-5xl mx-auto">
      <div className="relative rounded-xl border border-white/15 bg-[#111827] shadow-2xl overflow-hidden">
        {/* Browser Chrome Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#090D16] border-b border-white/10">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-md bg-red-500/80" />
            <span className="w-3 h-3 rounded-md bg-yellow-500/80" />
            <span className="w-3 h-3 rounded-md bg-green-500/80" />
          </div>
          <div className="px-4 py-1 rounded-md bg-white/5 text-caption text-slate-400 font-mono text-xs w-64 text-center truncate flex items-center justify-center gap-2">
            <Shield className="h-3 w-3 text-emerald-400" />
            https://artem.ai/dashboard
          </div>
          <div className="w-12 text-right text-caption text-slate-500 font-mono text-[10px]">
            TLS 1.3
          </div>
        </div>

        {/* Dashboard Preview Body */}
        <div className="p-6 space-y-5">
          {/* Top Bar Preview */}
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div>
              <div className="h-5 w-44 rounded-md bg-white/15 mb-2" />
              <div className="h-3 w-64 rounded-md bg-white/5" />
            </div>
            <div className="h-9 px-4 rounded-md bg-blue-600 flex items-center justify-center">
              <span className="text-xs font-semibold text-white">Start AI Interview</span>
            </div>
          </div>

          {/* Core Metric Cards (Sample product dashboard indicators) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Technical Score', value: '82%', icon: BarChart3, color: 'text-blue-400' },
              { label: 'Coding Completed', value: '47 Problems', icon: Code2, color: 'text-sky-400' },
              { label: 'Resume Match', value: '91% Score', icon: FileText, color: 'text-emerald-400' },
              { label: 'Interview Streak', value: '12 Days', icon: Zap, color: 'text-amber-400' },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-lg border border-white/10 bg-white/[0.02] p-4"
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <s.icon className={`h-3.5 w-3.5 ${s.color}`} />
                  <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">{s.label}</p>
                </div>
                <p className="text-xl font-bold text-white tracking-tight">{s.value}</p>
              </div>
            ))}
          </div>

          {/* Activity Benchmark Histogram */}
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center justify-between mb-3 text-caption text-slate-400">
              <span className="font-semibold text-slate-300">Readiness Score Progression</span>
              <span>12 Consecutive Sessions Tracked</span>
            </div>
            <div className="h-28 flex items-end gap-2">
              {[42, 55, 48, 62, 58, 70, 68, 74, 72, 80, 85, 82].map((height, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm bg-blue-600/70 hover:bg-blue-500 transition-colors"
                  style={{ height: `${height}%` }}
                  title={`Session ${i + 1}: ${height}%`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Feature Specifications Data                                        */
/* ------------------------------------------------------------------ */

const features: Omit<FeatureCardProps, 'index'>[] = [
  {
    icon: Brain,
    title: 'AI Mock Interviews',
    description:
      'Practice technical and behavioral interviews with contextual follow-up questions. Receive empirical scoring on technical accuracy, structure, and communication clarity.',
  },
  {
    icon: Code2,
    title: 'Integrated Coding Workspace',
    description:
      'Solve algorithmic problems inside a Monaco-powered editor with syntax highlighting, custom test case runners, execution timing, and memory metrics.',
  },
  {
    icon: FileText,
    title: 'Resume Assessment',
    description:
      'Extract text from PDF resumes to analyze keyword coverage, project impact metrics, and target job description alignment with actionable recommendations.',
  },
  {
    icon: Map,
    title: 'Preparation Roadmaps',
    description:
      'Follow structured preparation tracks tailored to specific target positions: Software Engineering, Distributed Systems, DBMS, and Object-Oriented Design.',
  },
  {
    icon: MessageSquare,
    title: 'Detailed Analytical Feedback',
    description:
      'Inspect comprehensive breakdowns after every session. Pinpoint technical gaps, review suggested model answers, and track rubric improvements.',
  },
  {
    icon: TrendingUp,
    title: 'Readiness Metrics',
    description:
      'Evaluate your interview readiness using historical scoring distributions, problem difficulty completion, and topic mastery benchmarks.',
  },
];

const steps = [
  {
    icon: Target,
    title: 'Set Target Role',
    description: 'Select your target engineering level and technical domain to initialize your roadmap.',
  },
  {
    icon: Brain,
    title: 'Execute Practice Sessions',
    description: 'Complete mock interviews, solve coding challenges, and submit your resume for analysis.',
  },
  {
    icon: BarChart3,
    title: 'Review Metric Breakdowns',
    description: 'Analyze automated scoring reports, test case output, and topic-level weak points.',
  },
  {
    icon: CheckCircle2,
    title: 'Reach Readiness Threshold',
    description: 'Track your preparation trajectory until your readiness scores satisfy your target criteria.',
  },
];

const platformHighlights = [
  { icon: Layers, label: 'Real-Time Voice AI Interviewer', description: 'Natural spoken conversation with live transcripts and contextual follow-ups.' },
  { icon: MousePointerClick, label: 'Monaco Code Editor', description: 'In-browser editor with multiple languages, auto-indentation, and test evaluation.' },
  { icon: GraduationCap, label: 'ATS Resume Analyzer', description: 'Detailed keyword coverage, ATS score metrics, and job description matching.' },
  { icon: Star, label: 'Deterministic Scoring Rubrics', description: 'Consistent evaluations based on clarity, correctness, and edge-case handling.' },
];

const faqs = [
  {
    q: 'What is Artem AI and how does it evaluate interview readiness?',
    a: 'Artem AI is a full-stack technical interview preparation platform. It combines coding challenges, AI-driven mock interviews, resume analysis, and structured roadmaps to evaluate readiness across computer science fundamentals, system design, and behavioral questions.',
  },
  {
    q: 'How are coding submissions evaluated?',
    a: 'Coding problems are executed in a Monaco-based editor against standardized test cases. Submissions are assessed for algorithmic correctness, time complexity, and memory utilization.',
  },
  {
    q: 'Is candidate data used to train public AI models?',
    a: 'No. Resumes, code submissions, and interview answers are processed strictly to return feedback to the user. We do not sell user data or train public generative models on user submissions.',
  },
  {
    q: 'What roles does Artem AI cover?',
    a: 'The platform covers Software Engineering (Frontend, Backend, Full-Stack), Systems Engineering, Data Structures and Algorithms, Database Management, and Computer Networks.',
  },
  {
    q: 'Can I export my performance history?',
    a: 'Yes. All interview scores, roadmap milestones, and solved problem histories are saved in your account dashboard and can be reviewed or exported at any time.',
  },
];

/* ------------------------------------------------------------------ */
/* Main Landing Page Component                                        */
/* ------------------------------------------------------------------ */

const LandingPage: React.FC = () => {
  return (
    <div className="landing-root bg-background text-text-primary min-h-screen">
      <GridPattern />
      <Navbar />

      {/* ─── Hero Section ─── */}
      <section className="relative pt-32 pb-12 lg:pt-40 lg:pb-16 px-5 lg:px-8" id="hero">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge (Standard rounded-md, clean blue styling) */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md landing-badge mb-6">
            <Sparkles className="h-4 w-4 text-blue-400" />
            <span className="text-caption text-blue-300 font-semibold tracking-wide">
              Technical Interview Preparation Platform
            </span>
          </div>

          {/* Headline (Direct, concrete, technical) */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.15] max-w-4xl mx-auto">
            Technical interview preparation built on realistic practice.
          </h1>

          {/* Sub-headline (No em dashes, precise value proposition) */}
          <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto leading-relaxed">
            Interactive coding challenges, voice AI interview simulations, automated resume analysis,
            and structured readiness roadmaps designed for software developers.
          </p>

          {/* CTA Buttons (Clean rectangular geometry with 8px radius) */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/register"
              className="landing-btn-primary text-base px-6 py-3"
              id="hero-cta-primary"
            >
              Start Preparing Free <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="landing-btn-secondary text-base px-6 py-3"
              id="hero-cta-secondary"
            >
              Explore Features <ChevronDown className="h-4 w-4" />
            </a>
          </div>

          {/* Trust Guarantees (Concrete facts only) */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {[
              { icon: CheckCircle2, text: 'Free tier with AI mock interviews & coding sandbox' },
              { icon: Shield, text: 'Encrypted user data and private code submissions' },
              { icon: Zap, text: 'Real-time test case verification' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-2 text-body-sm text-slate-400">
                <item.icon className="h-4 w-4 text-blue-400" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>

          {/* Dashboard Preview Mockup */}
          <DashboardMockup />
        </div>
      </section>

      {/* ─── Platform Features ─── */}
      <Section id="features">
        <SectionHeading
          badge="Core Capabilities"
          title="Engineered for developer preparation"
          subtitle="A structured suite of practical assessment modules covering the complete technical interview lifecycle."
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <FeatureCard key={f.title} {...f} index={i} />
          ))}
        </div>
      </Section>

      {/* ─── How It Works ─── */}
      <Section id="how-it-works" className="border-t border-white/5 bg-surface/50">
        <SectionHeading
          badge="Workflow"
          title="Four steps to interview readiness"
          subtitle="Systematic skill progression from initial diagnostic to target confidence."
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((s, i) => (
            <StepCard key={s.title} step={i + 1} {...s} index={i} />
          ))}
        </div>
      </Section>

      {/* ─── Platform Highlights / Architecture ─── */}
      <Section id="architecture">
        <SectionHeading
          badge="Curriculum"
          title="Built for rigorous technical benchmarks"
          subtitle="Structured coverage across computer systems, algorithms, and application design."
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {platformHighlights.map((item, i) => (
            <motion.div
              key={item.label}
              {...stagger(i)}
              className="p-6 rounded-xl border border-white/10 bg-surface"
            >
              <div className="w-10 h-10 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center mb-4 text-blue-400">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="text-body font-semibold text-white mb-1">{item.label}</h3>
              <p className="text-body-sm text-slate-400 leading-relaxed">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* ─── FAQ Section ─── */}
      <Section id="faq" className="border-t border-white/5 bg-surface/50">
        <SectionHeading
          badge="FAQ"
          title="Frequently asked questions"
          subtitle="Detailed specifications regarding our platform, evaluations, and security."
        />
        <div className="max-w-3xl mx-auto">
          {faqs.map((f, i) => (
            <FaqItem key={f.q} {...f} index={i} />
          ))}
        </div>
      </Section>

      {/* ─── Final CTA ─── */}
      <Section>
        <div className="rounded-2xl border border-white/15 bg-surface p-10 sm:p-14 text-center max-w-4xl mx-auto shadow-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md landing-badge mb-5">
            <CheckCircle2 className="h-3.5 w-3.5 text-blue-400" />
            <span className="text-caption text-blue-300 font-semibold tracking-wide">Ready to prepare</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">
            Start technical interview preparation today
          </h2>
          <p className="text-body-lg text-slate-400 max-w-xl mx-auto mb-8 leading-relaxed">
            Create an account to practice coding challenges, test your answers with AI mock interviews, and evaluate your readiness.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="landing-btn-primary text-base px-6 py-3" id="cta-get-started">
              Get Started Free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="landing-btn-secondary text-base px-6 py-3" id="cta-login">
              Log In
            </Link>
          </div>
        </div>
      </Section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-white/10 py-12 px-5 lg:px-8 bg-surface" role="contentinfo">
        <div className="max-w-7xl mx-auto">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            {/* Brand */}
            <div className="lg:col-span-1">
              <Link to="/" className="flex items-center gap-2.5 mb-4" aria-label="Artem home">
                <img src={artemLogo} alt="Artem" className="w-8 h-8 rounded-lg object-contain border border-border" />
                <span className="text-xl font-bold text-white tracking-tight">Artem</span>
              </Link>
              <p className="text-body-sm text-slate-400 leading-relaxed max-w-xs">
                Technical interview preparation and placement readiness platform for software engineers.
              </p>
            </div>

            {/* Product Modules */}
            <div>
              <h4 className="text-body-sm font-semibold text-slate-200 uppercase tracking-wider mb-4">Product</h4>
              <ul className="space-y-2.5">
                {[
                  { label: 'AI Interviews', href: '#features' },
                  { label: 'Coding Practice', href: '#features' },
                  { label: 'Resume Analyzer', href: '#features' },
                  { label: 'Roadmaps', href: '#features' },
                ].map((item) => (
                  <li key={item.label}>
                    <a href={item.href} className="text-body-sm text-slate-400 hover:text-slate-200 transition-colors">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Resources */}
            <div>
              <h4 className="text-body-sm font-semibold text-slate-200 uppercase tracking-wider mb-4">Resources</h4>
              <ul className="space-y-2.5">
                {[
                  { label: 'How It Works', href: '#how-it-works' },
                  { label: 'Architecture', href: '#architecture' },
                  { label: 'FAQ', href: '#faq' },
                ].map((item) => (
                  <li key={item.label}>
                    <a href={item.href} className="text-body-sm text-slate-400 hover:text-slate-200 transition-colors">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal and Account */}
            <div>
              <h4 className="text-body-sm font-semibold text-slate-200 uppercase tracking-wider mb-4">Account & Legal</h4>
              <ul className="space-y-2.5">
                <li>
                  <Link to="/login" className="text-body-sm text-slate-400 hover:text-slate-200 transition-colors">
                    Log In
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="text-body-sm text-slate-400 hover:text-slate-200 transition-colors">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="text-body-sm text-slate-400 hover:text-slate-200 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="text-body-sm text-slate-400 hover:text-slate-200 transition-colors">
                    Terms and Conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-caption text-slate-500">
              &copy; {new Date().getFullYear()} Artem AI. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <Link to="/privacy" className="text-caption text-slate-500 hover:text-slate-300 transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="text-caption text-slate-500 hover:text-slate-300 transition-colors">
                Terms and Conditions
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
