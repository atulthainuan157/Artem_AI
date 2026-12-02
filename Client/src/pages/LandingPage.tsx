import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AudioLines,
  Code2,
  FileText,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Menu,
  X,
  Plus,
  Check,
  MessageSquare,
  Sun,
  Moon,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useThemeStore } from '@/stores/themeStore';
import { fadeUp, staggerContainer, transitions } from '@/lib/motion';
import { applyTilt3D, resetTilt3D } from '@/lib/tilt3d';
import SpatialScene4D from '@/components/ui/SpatialScene4D';

/* ------------------------------------------------------------------ */
/* Brand Mark: [A] Artem.                                             */
/* ------------------------------------------------------------------ */

export const ArtemWordmark: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => (
  <span className="inline-flex items-center gap-2.5 select-none">
    <span
      className={`btn-3d btn-3d-primary inline-flex items-center justify-center rounded-md bg-gradient-to-br from-cobalt to-[#0E5CE6] text-white font-display font-bold tracking-tight ${
        size === 'sm' ? 'w-6 h-6 text-xs' : 'w-7 h-7 text-sm'
      }`}
    >
      A
    </span>
    <span
      className={`font-syne font-bold tracking-tight text-text-primary ${
        size === 'sm' ? 'text-base' : 'text-lg'
      }`}
    >
      Artem<span className="text-lime-accent">.</span>
    </span>
  </span>
);

/* ------------------------------------------------------------------ */
/* Sample Preview Cards (Multi-Color Interactive Hero Showcase)       */
/* ------------------------------------------------------------------ */

interface HeroSample {
  id: 'mock' | 'coding' | 'resume';
  tabLabel: string;
  headerTitle: string;
  tag: string;
  category: string;
  prompt: string;
  focusTitle: string;
  focusDescription: string;
  actionLabel: string;
  actionTo: string;
  footerLabel: string;
  offsetBg: string;
  categoryClass: string;
  checkBgClass: string;
  tabActiveClass: string;
  image: string;
  imageAlt: string;
}

const HERO_SAMPLES: Record<HeroSample['id'], HeroSample> = {
  mock: {
    id: 'mock',
    tabLabel: 'Mock',
    headerTitle: 'Mock interview',
    tag: 'VOICE + TEXT',
    category: 'BEHAVIORAL INTERVIEW',
    prompt: 'Tell me about a time you disagreed with a technical decision.',
    focusTitle: 'Feedback focus',
    focusDescription: 'Explain the trade-off, your contribution, and the outcome.',
    actionLabel: 'Explore voice interviewer',
    actionTo: '/ai-interview',
    footerLabel: 'INTERVIEW WORKSPACE',
    offsetBg: 'bg-cobalt',
    categoryClass: 'text-accent',
    checkBgClass: 'bg-lime-accent text-background',
    tabActiveClass: 'bg-cobalt/20 text-accent border-cobalt/40',
    image: '/images/voice-studio.jpg',
    imageAlt: 'Isometric voice interview studio visualization',
  },
  coding: {
    id: 'coding',
    tabLabel: 'Coding',
    headerTitle: 'Coding practice',
    tag: 'LIVE ARENA',
    category: 'ALGORITHMS & DATA STRUCTURES',
    prompt: 'Given an integer array and target sum, return indices of the two numbers.',
    focusTitle: 'Complexity focus',
    focusDescription: 'Optimize from O(n^2) brute force to O(n) hash map lookup.',
    actionLabel: 'Open coding arena',
    actionTo: '/coding',
    footerLabel: 'CODING WORKSPACE',
    offsetBg: 'bg-cyan',
    categoryClass: 'text-cyan',
    checkBgClass: 'bg-cyan text-background',
    tabActiveClass: 'bg-cyan/15 text-cyan border-cyan/40',
    image: '/images/coding-arena.jpg',
    imageAlt: 'Isometric coding graph and algorithm modules',
  },
  resume: {
    id: 'resume',
    tabLabel: 'Resume',
    headerTitle: 'Resume review',
    tag: 'ATS AUDIT',
    category: 'ROLE ALIGNMENT',
    prompt: 'Map your project experience against target engineering role requirements.',
    focusTitle: 'Review focus',
    focusDescription: 'Spot missing technical keywords, action impact, and ATS structure.',
    actionLabel: 'Analyze a resume',
    actionTo: '/resume',
    footerLabel: 'RESUME WORKSPACE',
    offsetBg: 'bg-amber-accent',
    categoryClass: 'text-amber-accent',
    checkBgClass: 'bg-amber-accent text-background',
    tabActiveClass: 'bg-amber-accent/15 text-amber-accent border-amber-accent/40',
    image: '/images/resume-audit.jpg',
    imageAlt: 'Isometric resume alignment blueprint diagram',
  },
};

/* ------------------------------------------------------------------ */
/* Live Preview Widget inside Hero Showcase                           */
/* ------------------------------------------------------------------ */

const HeroLivePreview: React.FC<{ id: HeroSample['id'] }> = ({ id }) => {
  if (id === 'mock') {
    const barHeights = [38, 72, 54, 92, 64, 86, 48, 78, 60, 88, 42, 70];
    return (
      <div className="mb-6 p-3.5 rounded-md bg-surface-soft border border-border flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-md bg-cobalt/15 border border-cobalt/35 text-accent flex items-center justify-center shrink-0">
            <AudioLines className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent font-semibold">
              Live Audio Stream
            </p>
            <p className="text-xs text-text-secondary truncate">
              Follow-up calibration &amp; clarity scoring active
            </p>
          </div>
        </div>
        <div className="flex items-end gap-1 h-7 shrink-0" aria-hidden="true">
          {barHeights.map((h, i) => (
            <span
              key={i}
              className={`w-1 rounded-sm animate-wave-bar ${
                i % 3 === 0 ? 'bg-cobalt' : i % 3 === 1 ? 'bg-cyan' : 'bg-lime-accent'
              }`}
              style={{
                height: `${h}%`,
                animationDelay: `${i * 0.09}s`,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (id === 'coding') {
    return (
      <div className="mb-6 rounded-md bg-[#161614] border border-[#2D2D29] overflow-hidden text-left">
        <div className="px-3 py-1.5 bg-[#1F1F1C] border-b border-[#2D2D29] flex items-center justify-between">
          <span className="font-mono text-[10px] text-[#22D3EE]">two_sum.ts</span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#34D399]">
            <CheckCircle2 className="w-3 h-3" /> 3 / 3 Passed
          </span>
        </div>
        <pre className="p-3 font-mono text-[11px] leading-relaxed text-[#E7E5DF] overflow-x-auto">
          <code>
            <span className="text-[#5B73FF]">const</span> map ={' '}
            <span className="text-[#22D3EE]">new Map</span>&lt;number, number&gt;();{'\n'}
            <span className="text-[#5B73FF]">for</span> (<span className="text-[#5B73FF]">let</span> i = 0; i &lt; nums.length; i++) {'{\n'}
            {'  '}<span className="text-[#D4F379]">if</span> (map.has(target - nums[i])){' '}
            <span className="text-[#5B73FF]">return</span> [map.get(target - nums[i])!, i];{'\n'}
            {'}'}
          </code>
        </pre>
      </div>
    );
  }

  return (
    <div className="mb-6 p-3.5 rounded-md bg-surface-soft border border-border space-y-2.5">
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-text-secondary">ATS PARSE &amp; STRUCTURE</span>
          <span className="text-emerald font-semibold">94%</span>
        </div>
        <div className="h-1.5 w-full rounded bg-surface overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: '94%' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-cobalt to-cyan"
          />
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-text-secondary">TARGET ROLE KEYWORDS</span>
          <span className="text-amber-accent font-semibold">88%</span>
        </div>
        <div className="h-1.5 w-full rounded bg-surface overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: '88%' }}
            transition={{ duration: 0.7, delay: 0.1, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-amber-accent to-emerald"
          />
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Visual Workspace Gallery Cards                                     */
/* ------------------------------------------------------------------ */

const VISUAL_MODULES = [
  {
    kicker: 'VOICE STUDIO',
    title: 'Real-Time Mock Rounds',
    metric: 'Adaptive Prompts',
    description:
      'Practice speaking through technical architecture and behavioral rounds with live transcript capture.',
    image: '/images/voice-studio.jpg',
    alt: 'Voice interview studio 3D console artwork',
    to: '/ai-interview',
    barCls: 'bg-gradient-to-r from-cobalt to-cyan',
    tagCls: 'text-accent',
  },
  {
    kicker: 'CODE WORKSPACE',
    title: 'Interactive Test Arena',
    metric: '4 Languages',
    description:
      'Solve data structures & algorithm challenges with instant runtime metrics and AI complexity reviews.',
    image: '/images/coding-arena.jpg',
    alt: 'Algorithmic graph cubes 3D artwork',
    to: '/coding',
    barCls: 'bg-gradient-to-r from-cyan to-emerald',
    tagCls: 'text-cyan',
  },
  {
    kicker: 'ATS INTELLIGENCE',
    title: 'Role Alignment Audit',
    metric: 'JD Matcher',
    description:
      'Measure resume clarity, missing skills against target roles, and rewrite weak bullet descriptions.',
    image: '/images/resume-audit.jpg',
    alt: 'Resume blueprint structural audit artwork',
    to: '/resume',
    barCls: 'bg-gradient-to-r from-amber-accent to-coral',
    tagCls: 'text-amber-accent',
  },
];

/* ------------------------------------------------------------------ */
/* Practice Tools Data                                                */
/* ------------------------------------------------------------------ */

interface PracticeTool {
  id: 'mock' | 'coding' | 'resume';
  num: string;
  title: string;
  tag: string;
  description: string;
  linkLabel: string;
  to: string;
  outlineClass: string;
  tagClass: string;
  linkAccentClass: string;
  image: string;
  alt: string;
}

const PRACTICE_TOOLS: PracticeTool[] = [
  {
    id: 'mock',
    num: '01',
    title: 'Mock interviews',
    tag: 'VOICE & TEXT',
    description:
      'Talk through a technical problem or rehearse a behavioral answer. Artem asks follow-up questions about the choices you make and scores your response against clear criteria.',
    linkLabel: 'Explore a session',
    to: '/ai-interview',
    outlineClass: 'text-outline-cobalt',
    tagClass: 'bg-cobalt/15 text-accent border border-cobalt/35',
    linkAccentClass: 'text-accent border-accent/50 hover:border-accent',
    image: '/images/voice-studio.jpg',
    alt: 'Mock interview voice console',
  },
  {
    id: 'coding',
    num: '02',
    title: 'Coding practice',
    tag: 'EDITOR & TEST CASES',
    description:
      'Solve curated algorithmic problems in an integrated Monaco editor. Run test suites across multiple languages and inspect time and space complexity feedback.',
    linkLabel: 'Open coding arena',
    to: '/coding',
    outlineClass: 'text-outline-cyan',
    tagClass: 'bg-cyan/15 text-cyan border border-cyan/35',
    linkAccentClass: 'text-cyan border-cyan/50 hover:border-cyan',
    image: '/images/coding-arena.jpg',
    alt: 'Algorithm coding arena illustration',
  },
  {
    id: 'resume',
    num: '03',
    title: 'Resume review',
    tag: 'ROLE ALIGNMENT',
    description:
      'Upload your PDF or DOCX resume to evaluate clarity, technical keyword alignment, and concrete action points before your next application.',
    linkLabel: 'Analyze your resume',
    to: '/resume',
    outlineClass: 'text-outline-amber',
    tagClass: 'bg-amber-accent/15 text-amber-accent border border-amber-accent/35',
    linkAccentClass: 'text-amber-accent border-amber-accent/50 hover:border-amber-accent',
    image: '/images/resume-audit.jpg',
    alt: 'Resume audit blueprint illustration',
  },
];

/* ------------------------------------------------------------------ */
/* How It Works Steps                                                 */
/* ------------------------------------------------------------------ */

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Pick your role',
    description:
      'Set up your profile and add your resume so your practice reflects the work you want to do.',
    numGradient: 'text-gradient-cobalt-cyan',
    dotColor: 'text-cyan',
    barColor: 'bg-gradient-to-r from-cobalt to-cyan',
  },
  {
    num: '02',
    title: 'Work through a round',
    description:
      'Choose a topic, try a coding problem, or take a mock interview by voice or text.',
    numGradient: 'text-gradient-lime-emerald',
    dotColor: 'text-lime-accent',
    barColor: 'bg-gradient-to-r from-lime-accent to-emerald',
  },
  {
    num: '03',
    title: 'Review and repeat',
    description:
      'Read your feedback, track your progress, and choose your next topic from your roadmap.',
    numGradient: 'text-gradient-amber-coral',
    dotColor: 'text-coral',
    barColor: 'bg-gradient-to-r from-amber-accent to-coral',
  },
];

/* ------------------------------------------------------------------ */
/* FAQ Items                                                          */
/* ------------------------------------------------------------------ */

const FAQ_ITEMS = [
  {
    q: 'Can I practice without a microphone?',
    a: 'Yes. You can type your answers in a text-fallback interview, study questions and answers in the question bank, or practice written answers evaluated by AI in the practice and coding workspaces.',
    accent: 'border-cobalt',
    iconColor: 'text-accent',
  },
  {
    q: 'What can I practice?',
    a: 'Practice behavioral and technical interviews, coding problems, and core engineering topics including databases, networks, system design, and object-oriented programming.',
    accent: 'border-cyan',
    iconColor: 'text-cyan',
  },
  {
    q: 'Where can I see my feedback?',
    a: 'Open a completed interview to review your answers and feedback. Your dashboard and Progress page track performance across sessions.',
    accent: 'border-amber-accent',
    iconColor: 'text-amber-accent',
  },
];

/* ------------------------------------------------------------------ */
/* Navbar                                                             */
/* ------------------------------------------------------------------ */

const Navbar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { theme, toggleTheme } = useThemeStore();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const navLinks = [
    { label: 'Practice tools', href: '#practice-tools', hover: 'hover:text-cyan' },
    { label: 'Workspaces', href: '#workspaces', hover: 'hover:text-emerald' },
    { label: 'How it works', href: '#how-it-works', hover: 'hover:text-lime-accent' },
    { label: 'FAQ', href: '#faq', hover: 'hover:text-amber-accent' },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 landing-nav ${
        scrolled ? 'landing-nav-scrolled' : ''
      }`}
    >
      <div className="h-[2px] w-full bg-gradient-to-r from-cobalt via-cyan to-lime-accent" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="shrink-0" aria-label="Artem home">
          <ArtemWordmark />
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`text-[13px] font-medium text-text-secondary transition-colors ${item.hover}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="btn-3d btn-3d-secondary w-9 h-9 rounded-md border border-border-strong bg-surface hover:bg-surface-hover hover:border-cyan text-amber-accent inline-flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-accent" />}
          </button>

          <Link
            to="/login"
            className="text-[13px] font-medium text-text-primary hover:text-cyan transition-colors px-2 py-1"
          >
            Log in
          </Link>

          <Link
            to="/register"
            className="btn-3d btn-3d-primary inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white font-semibold text-[13px] hover:opacity-95"
          >
            <span>Start practicing</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="md:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="btn-3d btn-3d-secondary w-9 h-9 rounded-md border border-border-strong bg-surface text-amber-accent inline-flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-accent" />}
          </button>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="btn-3d btn-3d-secondary w-9 h-9 rounded-md border border-border-strong bg-surface text-text-primary inline-flex items-center justify-center"
          >
            {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden landing-mobile-menu"
          >
            <div className="px-4 py-4 space-y-2">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block py-2 text-sm text-text-secondary hover:text-text-primary"
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-3 border-t border-border flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="landing-btn-secondary w-full justify-center"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="landing-btn-primary w-full justify-center"
                >
                  <span>Start practicing</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

/* ------------------------------------------------------------------ */
/* Main Landing Page                                                  */
/* ------------------------------------------------------------------ */

export const LandingPage: React.FC = () => {
  const [activeSampleId, setActiveSampleId] = useState<HeroSample['id']>('mock');
  const [openToolId, setOpenToolId] = useState<PracticeTool['id'] | null>('mock');
  const [openFaqIndices, setOpenFaqIndices] = useState<number[]>([0]);

  const activeSample = HERO_SAMPLES[activeSampleId];

  const handleIndexSelect = (id: PracticeTool['id']) => {
    setActiveSampleId(id);
    setOpenToolId(id);
    const el = document.getElementById('practice-tools');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleFaq = (idx: number) => {
    setOpenFaqIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  return (
    <div className="landing-root">
      <Navbar />

      <main className="pt-16">
        {/* ==================== HERO ==================== */}
        <section className="relative pt-12 sm:pt-20 pb-14 sm:pb-20 overflow-hidden">
          <SpatialScene4D variant="hero" className="absolute inset-0 z-0" />
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Column */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={transitions.smooth}
                className="lg:col-span-6 space-y-6"
              >
                <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-md bg-surface border border-border-strong">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="w-2 h-2 rounded-full bg-cobalt" />
                    <span className="w-2 h-2 rounded-full bg-cyan" />
                    <span className="w-2 h-2 rounded-full bg-lime-accent" />
                  </span>
                  <span className="landing-mono-label text-text-secondary">
                    AI INTERVIEW PREPARATION
                  </span>
                </div>

                <h1 className="font-display text-hero font-bold text-text-primary">
                  Your next
                  <br />
                  <span className="font-syne text-gradient-cobalt-cyan">interview,</span>
                  <br />
                  <span className="font-editorial-serif text-lime-accent font-normal text-[1.12em]">
                    rehearsed.
                  </span>
                </h1>

                <p className="text-[16px] sm:text-[18px] text-text-secondary max-w-md leading-relaxed">
                  Rehearse{' '}
                  <span className="text-text-primary text-underline-cyan font-medium">
                    real interview questions
                  </span>
                  , talk through your thinking, and get{' '}
                  <span className="text-text-primary text-underline-amber font-medium">
                    feedback you can use
                  </span>{' '}
                  in your next round.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-6">
                  <Link
                    to="/register"
                    className="btn-3d btn-3d-primary inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-md bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white font-semibold text-sm hover:opacity-95"
                  >
                    <Sparkles className="w-4 h-4 text-[#D4F379]" />
                    <span>Start practicing</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>

                  <a
                    href="#workspaces"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-text-primary border-b-2 border-lime-accent pb-1 hover:opacity-80 transition-opacity"
                  >
                    <span>Explore workspaces</span>
                    <ArrowRight className="w-3.5 h-3.5 text-lime-accent" />
                  </a>
                </div>
              </motion.div>

              {/* Right Column: Sample Card with Interactive Tab Crossfade + Offset Shadow */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...transitions.smooth, delay: 0.08 }}
                className="lg:col-span-6 lg:pl-4"
              >
                <div
                  className="hero-stage-3d"
                  onPointerMove={(e) => applyTilt3D(e, 4.5)}
                  onPointerLeave={(e) => resetTilt3D(e.currentTarget)}
                >
                  <div className="hero-stage-3d-inner relative">
                    <div
                      className={`hero-backplate-3d absolute inset-0 rounded-md pointer-events-none ${activeSample.offsetBg}`}
                      aria-hidden="true"
                    />

                    <div className="hero-card-3d card-4d-rim bg-surface border border-border-strong rounded-md overflow-hidden">
                    {/* Card Header with Interactive Workspace Tabs */}
                    <div className="px-4 sm:px-5 py-3 bg-surface-soft border-b border-border flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        {(Object.values(HERO_SAMPLES) as HeroSample[]).map((sample) => {
                          const isSelected = sample.id === activeSample.id;
                          return (
                            <button
                              key={sample.id}
                              type="button"
                              onClick={() => setActiveSampleId(sample.id)}
                              className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                                isSelected
                                  ? sample.tabActiveClass
                                  : 'border-transparent text-text-secondary hover:text-text-primary'
                              }`}
                            >
                              {sample.tabLabel}
                            </button>
                          );
                        })}
                      </div>
                      <span className="landing-mono-label text-lime-accent font-semibold">
                        {activeSample.tag}
                      </span>
                    </div>

                    {/* Animated Card Body */}
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeSample.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="p-6 sm:p-8"
                      >
                        <div className="flex items-center gap-2 mb-3.5">
                          <MessageSquare className={`w-3.5 h-3.5 ${activeSample.categoryClass}`} />
                          <p className={`landing-mono-label ${activeSample.categoryClass}`}>
                            {activeSample.category}
                          </p>
                        </div>

                        <h2 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.025em] leading-[1.18] text-text-primary mb-6">
                          {activeSample.prompt}
                        </h2>

                        <HeroLivePreview id={activeSample.id} />

                        <div className="border-t border-border pt-5 flex items-start gap-3">
                          <span
                            className={`w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5 ${activeSample.checkBgClass}`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-text-primary">
                              {activeSample.focusTitle}
                            </p>
                            <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                              {activeSample.focusDescription}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    {/* Card Footer */}
                    <Link
                      to={activeSample.actionTo}
                      className={`px-5 py-3.5 bg-surface-soft border-t border-border flex items-center justify-between text-xs font-semibold hover:bg-surface-hover transition-colors ${activeSample.categoryClass}`}
                    >
                      <span>{activeSample.actionLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                    </div>
                  </div>
                </div>

                {/* Below-card workspace label */}
                <div className="mt-3.5 flex items-center justify-between px-0.5">
                  <span className="landing-mono-label text-text-muted">
                    {activeSample.footerLabel}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-text-muted" />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ==================== PRACTICE INDEX STRIP ==================== */}
        <section className="border-t border-b border-border bg-surface/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
              <div className="py-5 pr-6 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-gradient-to-r from-cobalt to-cyan" />
                <span className="landing-mono-label text-gradient-spectrum font-semibold">
                  PRACTICE INDEX
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleIndexSelect('mock')}
                className="py-5 sm:px-6 flex items-center justify-between gap-3 text-left hover:bg-cobalt/10 transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5 font-display text-sm font-semibold text-text-primary">
                  <AudioLines className="w-4 h-4 text-accent shrink-0" />
                  <span>Mock interviews</span>
                </span>
                <ArrowDown className="w-3.5 h-3.5 text-accent group-hover:translate-y-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => handleIndexSelect('coding')}
                className="py-5 sm:px-6 flex items-center justify-between gap-3 text-left hover:bg-cyan/10 transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5 font-display text-sm font-semibold text-text-primary">
                  <Code2 className="w-4 h-4 text-cyan shrink-0" />
                  <span>Coding practice</span>
                </span>
                <ArrowDown className="w-3.5 h-3.5 text-cyan group-hover:translate-y-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => handleIndexSelect('resume')}
                className="py-5 sm:pl-6 flex items-center justify-between gap-3 text-left hover:bg-amber-accent/10 transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5 font-display text-sm font-semibold text-text-primary">
                  <FileText className="w-4 h-4 text-amber-accent shrink-0" />
                  <span>Resume review</span>
                </span>
                <ArrowDown className="w-3.5 h-3.5 text-amber-accent group-hover:translate-y-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </section>

        {/* ==================== VISUAL WORKSPACE SHOWCASE ==================== */}
        <section id="workspaces" className="py-16 sm:py-24 scroll-mt-16 border-b border-border bg-surface/35">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="landing-mono-label text-emerald mb-3">WORKSPACES IN ACTION</p>
                <h2 className="font-display text-3xl sm:text-[3rem] font-bold tracking-[-0.03em] leading-[1.02] text-text-primary">
                  Focused rooms for{' '}
                  <span className="font-editorial-serif text-gradient-lime-emerald font-normal text-[1.14em]">
                    every round.
                  </span>
                </h2>
              </div>
              <p className="text-sm text-text-secondary max-w-xs leading-relaxed">
                Switch effortlessly between voice interviews, coding challenges, Q&amp;A study, and resume scoring.
              </p>
            </div>

            <motion.div
              variants={staggerContainer(0.08)}
              initial="initial"
              whileInView="animate"
              viewport={{ once: true, margin: '-40px' }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
              {VISUAL_MODULES.map((mod) => (
                <motion.div key={mod.kicker} variants={fadeUp}>
                  <Link
                    to={mod.to}
                    onPointerMove={(e) => applyTilt3D(e, 4.5)}
                    onPointerLeave={(e) => resetTilt3D(e.currentTarget)}
                    className="group block h-full card-interactive card-4d-rim border-border-strong hover:border-cyan"
                  >
                    <div className={`h-[3px] w-full ${mod.barCls}`} />
                    <div className="aspect-video w-full overflow-hidden bg-[#161614] border-b border-border">
                      <img
                        src={mod.image}
                        alt={mod.alt}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-5 sm:p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`landing-mono-label font-semibold ${mod.tagCls}`}>
                          {mod.kicker}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-surface-soft border border-border text-text-secondary">
                          {mod.metric}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-text-primary group-hover:text-cyan transition-colors">
                        {mod.title}
                      </h3>
                      <p className="text-sm text-text-secondary leading-relaxed">
                        {mod.description}
                      </p>
                      <div className={`pt-2 inline-flex items-center gap-1.5 text-xs font-semibold ${mod.tagCls}`}>
                        <span>Open workspace</span>
                        <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ==================== PRACTICE TOOLS ACCORDION ==================== */}
        <section id="practice-tools" className="py-20 sm:py-24 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div>
                <p className="landing-mono-label text-cyan mb-3">
                  INTERVIEW PREPARATION
                </p>
                <h2 className="font-display text-3xl sm:text-[3rem] font-bold tracking-[-0.03em] leading-none text-text-primary">
                  Your practice{' '}
                  <span className="font-editorial-serif text-gradient-cobalt-cyan font-normal text-[1.12em]">
                    tools.
                  </span>
                </h2>
              </div>

              <p className="text-sm text-text-secondary max-w-[260px] leading-relaxed">
                Pick the part of the interview you want to{' '}
                <span className="text-marker-lime font-medium">sharpen today</span>.
              </p>
            </div>

            <div className="border-t border-b border-border divide-y divide-border">
              {PRACTICE_TOOLS.map((tool) => {
                const isOpen = openToolId === tool.id;
                return (
                  <div key={tool.id} className="py-7 sm:py-8">
                    <button
                      type="button"
                      onClick={() => setOpenToolId(isOpen ? null : tool.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left group"
                    >
                      <div className="flex items-center gap-5 sm:gap-9 min-w-0">
                        <span
                          className={`font-display text-3xl sm:text-4xl font-bold shrink-0 w-12 ${tool.outlineClass}`}
                        >
                          {tool.num}
                        </span>
                        <span className="font-display text-2xl sm:text-[2rem] font-bold tracking-[-0.025em] text-text-primary group-hover:text-accent transition-colors">
                          {tool.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <span
                          className={`hidden sm:inline-block landing-mono-label px-2.5 py-1.5 rounded ${tool.tagClass}`}
                        >
                          {tool.tag}
                        </span>
                        <span
                          className={`w-8 h-8 rounded-full inline-flex items-center justify-center border transition-colors ${
                            isOpen
                              ? 'bg-text-primary text-background border-text-primary'
                              : 'bg-transparent text-text-secondary border-border-strong group-hover:border-text-primary group-hover:text-text-primary'
                          }`}
                        >
                          {isOpen ? (
                            <X className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24 }}
                          className="overflow-hidden"
                        >
                          <div className="pt-5 pl-4 sm:pl-[5.25rem] pr-4 sm:pr-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            <div className="md:col-span-8 space-y-4">
                              <p className="text-sm sm:text-base text-text-secondary leading-relaxed">
                                {tool.description}
                              </p>
                              <Link
                                to={tool.to}
                                onClick={() => setActiveSampleId(tool.id)}
                                className={`inline-flex items-center gap-2 text-xs font-semibold border-b pb-1 transition-colors ${tool.linkAccentClass}`}
                              >
                                <span>{tool.linkLabel}</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                            <div className="md:col-span-4 rounded-md overflow-hidden border border-border-strong bg-[#161614] aspect-video">
                              <img
                                src={tool.image}
                                alt={tool.alt}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== HOW IT WORKS ==================== */}
        <section id="how-it-works" className="py-16 sm:py-24 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10">
              <p className="landing-mono-label text-emerald mb-3">HOW IT WORKS</p>
              <h2 className="font-syne text-3xl sm:text-[3rem] font-bold tracking-[-0.03em] leading-none text-text-primary">
                Prepare for your{' '}
                <span className="font-editorial-serif text-gradient-lime-emerald font-normal text-[1.12em]">
                  next round.
                </span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.num}
                  onPointerMove={(e) => applyTilt3D(e, 4)}
                  onPointerLeave={(e) => resetTilt3D(e.currentTarget)}
                  className="card-interactive card-4d-rim p-7 rounded-md"
                >
                  <div className={`w-12 h-1 rounded-sm mb-5 ${step.barColor}`} />
                  <div className="font-display text-5xl sm:text-[3.5rem] font-bold tracking-[-0.04em] mb-5">
                    <span className={step.numGradient}>{step.num}</span>
                    <span className={step.dotColor}>.</span>
                  </div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-text-primary mb-2.5">
                    {step.title}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== FAQ ==================== */}
        <section id="faq" className="py-16 sm:py-24 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5">
                <p className="landing-mono-label text-amber-accent mb-3">FAQ</p>
                <h2 className="font-display text-3xl sm:text-[3rem] font-bold tracking-[-0.03em] leading-none text-text-primary">
                  Before you{' '}
                  <span className="font-editorial-serif text-gradient-amber-coral font-normal text-[1.12em]">
                    start.
                  </span>
                </h2>
              </div>

              <div className="lg:col-span-7 border-t border-b border-border divide-y divide-border">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIndices.includes(idx);
                  return (
                    <div
                      key={item.q}
                      className={`py-5 transition-colors ${isOpen ? `pl-4 border-l-2 ${item.accent}` : ''}`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleFaq(idx)}
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between gap-4 text-left"
                      >
                        <span className="font-display text-base sm:text-lg font-semibold text-text-primary">
                          {item.q}
                        </span>
                        <span className={`shrink-0 ${isOpen ? item.iconColor : 'text-text-secondary'}`}>
                          {isOpen ? (
                            <X className="w-4 h-4" />
                          ) : (
                            <Plus className="w-4 h-4" />
                          )}
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <p className="pt-3 pr-6 text-sm text-text-secondary leading-relaxed">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ==================== FULL-BLEED SPECTRUM CTA BANNER ==================== */}
        <section className="banner-spectrum text-white py-14 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-8">
            <h2 className="font-syne text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-[-0.03em] leading-none">
              Ready to{' '}
              <span className="font-editorial-serif text-[#D4F379] font-normal text-[1.1em]">
                practice?
              </span>
            </h2>

            <Link
              to="/register"
              className="btn-3d btn-3d-lime inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-md bg-[#D4F379] text-[#111110] hover:bg-white font-semibold text-sm shrink-0 self-start sm:self-auto"
            >
              <span>Start practicing</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="border-t border-border bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" aria-label="Artem home">
              <ArtemWordmark size="sm" />
            </Link>
            <span className="text-xs font-mono text-text-muted">© 2026 Artem</span>
          </div>

          <div className="flex items-center gap-6 text-xs text-text-secondary">
            <Link to="/privacy" className="hover:text-cyan transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-lime-accent transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
