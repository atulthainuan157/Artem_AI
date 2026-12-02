import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { staggerContainer, fadeUp } from '@/lib/motion';
import api from '@/lib/api';
import { fetchAllQuestions } from '@/lib/questions';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge, DifficultyBadge, AIBadge } from '@/components/ui/Badge';
import { SkeletonCard } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { usePrepGoalStore } from '@/stores/prepGoalStore';
import {
  Code2,
  Globe,
  Layers,
  Database,
  Cpu,
  Users,
  ChevronRight,
  Sparkles,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Search,
  CheckCircle,
  Circle,
  Send,
  RotateCcw,
  Award,
  Check,
  AlertCircle,
  Clock,
  Play,
  Pause,
  Lightbulb,
} from 'lucide-react';

interface QuestionItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  answer?: string;
  tags?: string[];
  company?: string;
  completed?: boolean;
}

interface PracticeEvaluation {
  overallScore: number;
  dimensions: {
    correctness: number;
    communication: number;
    technicalDepth: number;
    completeness: number;
  };
  strengths: string[];
  weaknesses: string[];
  improvedAnswer: string;
  followUp?: string;
}

const iconMap: Record<string, React.ReactNode> = {
  code: <Code2 className="h-5 w-5" />,
  globe: <Globe className="h-5 w-5" />,
  layers: <Layers className="h-5 w-5" />,
  database: <Database className="h-5 w-5" />,
  cpu: <Cpu className="h-5 w-5" />,
  users: <Users className="h-5 w-5" />,
  book: <BookOpen className="h-5 w-5" />,
};

const colorMap: Record<string, string> = {
  primary: 'bg-cobalt/15 text-accent border border-cobalt/35',
  cyan: 'bg-cyan/15 text-cyan border border-cyan/35',
  sky: 'bg-teal/15 text-teal border border-teal/35',
  success: 'bg-emerald/15 text-emerald border border-emerald/35',
  warning: 'bg-amber-accent/15 text-amber-accent border border-amber-accent/35',
  info: 'bg-coral/15 text-coral border border-coral/35',
};

const topBarMap: Record<string, string> = {
  primary: 'bg-gradient-to-r from-cobalt to-accent',
  cyan: 'bg-gradient-to-r from-cyan to-teal',
  sky: 'bg-gradient-to-r from-teal to-emerald',
  success: 'bg-gradient-to-r from-emerald to-lime-accent',
  warning: 'bg-gradient-to-r from-amber-accent to-coral',
  info: 'bg-gradient-to-r from-coral to-amber-accent',
};

const cssColorMap: Record<string, string> = {
  primary: 'var(--accent)',
  cyan: 'var(--cyan)',
  sky: 'var(--teal)',
  success: 'var(--emerald)',
  warning: 'var(--amber)',
  info: 'var(--coral)',
};

const categoryConfig: Record<string, { icon: string; color: string }> = {
  DSA: { icon: 'code', color: 'primary' },
  'Web Development': { icon: 'globe', color: 'cyan' },
  'System Design': { icon: 'layers', color: 'sky' },
  DBMS: { icon: 'database', color: 'success' },
  'Database Management': { icon: 'database', color: 'success' },
  OOP: { icon: 'cpu', color: 'warning' },
  HR: { icon: 'users', color: 'info' },
  'Computer Networks': { icon: 'layers', color: 'cyan' },
};

const DEFAULT_CATEGORIES = [
  { name: 'DSA', icon: 'code', color: 'primary', topics: ['Arrays', 'Trees', 'Graphs', 'Dynamic Programming'] },
  { name: 'System Design', icon: 'layers', color: 'sky', topics: ['Scalability', 'Microservices', 'Caching', 'Trade-offs'] },
  { name: 'DBMS', icon: 'database', color: 'success', topics: ['SQL', 'Transactions', 'Indexing', 'NoSQL'] },
  { name: 'Web Development', icon: 'globe', color: 'cyan', topics: ['React', 'Node.js', 'REST APIs', 'Security'] },
  { name: 'OOP', icon: 'cpu', color: 'warning', topics: ['Design Patterns', 'Polymorphism', 'Inheritance', 'SOLID'] },
  { name: 'HR', icon: 'users', color: 'info', topics: ['STAR Method', 'Culture Fit', 'Leadership', 'Communication'] },
];

const Practice: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get('category') || '';
  const queryClient = useQueryClient();
  const toast = useToast();

  // Workspace state inside a selected practice category
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [practiceEvaluation, setPracticeEvaluation] = useState<PracticeEvaluation | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [draftsById, setDraftsById] = useState<Record<string, string>>(() => {
    try {
      if (typeof localStorage === 'undefined') return {};
      const raw = localStorage.getItem('artem_practice_drafts');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const recordPrepActivity = usePrepGoalStore((s) => s.recordActivity);

  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('artem_practice_drafts', JSON.stringify(draftsById));
      }
    } catch {
      // Ignore storage quota or sandbox restrictions
    }
  }, [draftsById]);

  useEffect(() => {
    if (!isTimerRunning) return undefined;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isTimerRunning]);

  // Reset stepper & editor when switching categories
  useEffect(() => {
    setActiveIndex(0);
    setPracticeEvaluation(null);
    setShowHint(false);
    setElapsedSeconds(0);
    setIsTimerRunning(false);
  }, [selectedCategory]);

  const { data: questionsData, isLoading } = useQuery({
    queryKey: ['questions', 'all'],
    queryFn: fetchAllQuestions,
  });

  const { data: progressData } = useQuery({
    queryKey: ['progress'],
    queryFn: async () => {
      const res = await api.get('/progress');
      return res.data;
    },
  });

  const practiceMutation = useMutation({
    mutationFn: async ({ questionId, answer }: { questionId: string; answer: string }) => {
      const res = await api.post(`/questions/${questionId}/practice`, { answer });
      return res.data;
    },
    onSuccess: (data) => {
      setIsTimerRunning(false);
      setPracticeEvaluation(data.data.evaluation);
      recordPrepActivity(1);
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      queryClient.invalidateQueries({ queryKey: ['question-user-state'] });
      queryClient.invalidateQueries({ queryKey: ['progress'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('AI Evaluation Complete', `Scored ${data.data.score}/100 on your response.`);
    },
    onError: () => {
      toast.error('Evaluation Failed', 'Could not evaluate your practice answer. Please try again.');
    },
  });

  const toggleCompleteMutation = useMutation({
    mutationFn: async (questionId: string) => {
      const res = await api.post(`/questions/${questionId}/toggle-completed`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      queryClient.invalidateQueries({ queryKey: ['question-user-state'] });
      queryClient.invalidateQueries({ queryKey: ['progress'] });
    },
    onError: () => {
      toast.error('Action Failed', 'Could not update completion status.');
    },
  });

  const questions: QuestionItem[] = questionsData?.data || [];
  const progressByTopic = (progressData?.data?.byTopic || []).reduce(
    (acc: Record<string, any>, p: any) => {
      acc[p.topic] = p;
      return acc;
    },
    {},
  );

  // Aggregate categories dynamically from DB + defaults
  const categoryMap = new Map<string, { topics: Set<string>; total: number; completed: number }>();
  for (const q of questions) {
    const cat = q.category || 'Other';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { topics: new Set(), total: 0, completed: 0 });
    }
    const entry = categoryMap.get(cat)!;
    entry.total += 1;
    if (q.completed) entry.completed += 1;
    if (q.topic) entry.topics.add(q.topic);
  }

  const allCategoryNames =
    categoryMap.size > 0
      ? Array.from(categoryMap.keys())
      : DEFAULT_CATEGORIES.map((c) => c.name);

  const categories = allCategoryNames.map((name) => {
    const dynamicData = categoryMap.get(name);
    const defaultData = DEFAULT_CATEGORIES.find((c) => c.name === name);
    const cfg = categoryConfig[name] || {
      icon: defaultData?.icon || 'book',
      color: defaultData?.color || 'primary',
    };
    const completed = dynamicData?.completed || progressByTopic[name]?.questionsCorrect || 0;
    const dynamicTopics = dynamicData ? Array.from(dynamicData.topics) : [];
    const topics = dynamicTopics.length > 0 ? dynamicTopics : defaultData?.topics || [];
    const totalQuestions = dynamicData ? dynamicData.total : Math.max(topics.length * 3, 10);

    return {
      id: name,
      name,
      icon: cfg.icon,
      color: cfg.color,
      topics,
      totalQuestions,
      completed,
    };
  });

  const categoryQuestions = selectedCategory
    ? questions.filter((q) => {
      const matchesCat = (q.category || '').toLowerCase() === selectedCategory.toLowerCase();
      const matchesDiff = !difficultyFilter || q.difficulty === difficultyFilter;
      const matchesSearch =
        !searchQuery.trim() ||
        q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.topic?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.description?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesDiff && matchesSearch;
    })
    : [];

  const safeIndex =
    categoryQuestions.length > 0 ? Math.min(activeIndex, categoryQuestions.length - 1) : 0;
  const currentQuestion = categoryQuestions[safeIndex] || null;

  const draftsRef = useRef(draftsById);
  draftsRef.current = draftsById;
  const currentQuestionId = currentQuestion?._id;

  useEffect(() => {
    setPracticeAnswer(currentQuestionId ? draftsRef.current[currentQuestionId] || '' : '');
  }, [currentQuestionId]);

  const handleAnswerChange = (nextText: string) => {
    setPracticeAnswer(nextText);
    if (!isTimerRunning && nextText.trim().length > 0 && elapsedSeconds === 0) {
      setIsTimerRunning(true);
    }
    if (currentQuestion) {
      setDraftsById((prev) => {
        if (!nextText) {
          const copy = { ...prev };
          delete copy[currentQuestion._id];
          return copy;
        }
        return { ...prev, [currentQuestion._id]: nextText };
      });
    }
  };

  const selectQuestionByIndex = (idx: number) => {
    setActiveIndex(idx);
    setPracticeEvaluation(null);
    setShowHint(false);
    setElapsedSeconds(0);
    setIsTimerRunning(false);
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleSubmitPractice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || !practiceAnswer.trim()) return;
    practiceMutation.mutate({
      questionId: currentQuestion._id,
      answer: practiceAnswer.trim(),
    });
  };

  // ------------------------------------------------------------------
  // View A: Written Practice & AI Evaluation Workspace (/practice?category=...)
  // ------------------------------------------------------------------
  if (selectedCategory) {
    const activeCatMeta = categories.find(
      (c) => c.name.toLowerCase() === selectedCategory.toLowerCase(),
    );
    const catColor = activeCatMeta?.color || 'primary';
    const catIcon = activeCatMeta?.icon || 'book';

    const voiceInterviewLink =
      selectedCategory === 'System Design'
        ? '/ai-interview/live?type=System%20Design'
        : selectedCategory === 'HR'
          ? '/ai-interview/live?type=HR'
          : '/ai-interview/live?type=Technical';

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Top Navigation Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                setSearchParams({});
                setSearchQuery('');
                setDifficultyFilter('');
              }}
              className="inline-flex items-center gap-1.5 text-body-sm font-medium text-text-secondary hover:text-amber-accent transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>All Practice Categories</span>
            </button>

            <div className="flex items-center gap-3">
              <div className={cn('w-10 h-10 rounded-md flex items-center justify-center shrink-0', colorMap[catColor])}>
                {iconMap[catIcon]}
              </div>
              <div>
                <h1 className="font-display text-heading-1 text-text-primary">
                  {selectedCategory}{' '}
                  <span className="font-editorial-serif text-gradient-amber-coral font-normal text-[1.12em]">
                    Practice.
                  </span>
                </h1>
                <p className="text-body-sm text-text-secondary">
                  Read the prompt, write your own response, and get graded immediately by AI
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link to={`/questions?subject=${encodeURIComponent(selectedCategory)}`}>
              <Button variant="secondary" size="sm" leftIcon={<BookOpen className="h-4 w-4 text-cyan" />}>
                Study Q&amp;A in Bank
              </Button>
            </Link>
            <Link to={voiceInterviewLink}>
              <Button
                variant="primary"
                size="sm"
                className="bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white border-0 hover:opacity-95"
                leftIcon={<Sparkles className="h-4 w-4 text-lime-accent" />}
              >
                Live Voice Round
              </Button>
            </Link>
          </div>
        </div>

        {/* Filter Bar */}
        <Card padding="sm" className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <Input
              placeholder={`Filter ${selectedCategory} questions...`}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveIndex(0);
              }}
              leftIcon={<Search className="h-4 w-4 text-text-muted" />}
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {['', 'Easy', 'Medium', 'Hard'].map((diff) => (
              <button
                key={diff || 'All'}
                type="button"
                onClick={() => {
                  setDifficultyFilter(diff);
                  setActiveIndex(0);
                }}
                className={cn(
                  'px-3 py-1.5 rounded-md text-caption font-medium transition-colors border',
                  difficultyFilter === diff
                    ? 'bg-cobalt text-white border-cobalt font-semibold'
                    : 'bg-surface-soft text-text-secondary border-border hover:text-text-primary',
                )}
              >
                {diff || 'All Levels'}
              </button>
            ))}
          </div>
        </Card>

        {isLoading ? (
          <div className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : currentQuestion ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT / MAIN: Active Question + Answer Textarea + AI Evaluation */}
            <div className="lg:col-span-8 space-y-5">
              <Card padding="none" className="overflow-hidden relative">
                <div className={cn('h-[3px] w-full', topBarMap[catColor] || topBarMap.primary)} />

                <div className="p-5 sm:p-6 space-y-5">
                  {/* Question Header + Stepper */}
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-soft border border-border text-text-secondary">
                        Question {safeIndex + 1} / {categoryQuestions.length}
                      </span>
                      <DifficultyBadge difficulty={currentQuestion.difficulty} />
                      {currentQuestion.topic && (
                        <Badge variant="info" size="sm">{currentQuestion.topic}</Badge>
                      )}
                      <AIBadge />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCompleteMutation.mutate(currentQuestion._id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors',
                          currentQuestion.completed
                            ? 'bg-emerald/15 text-emerald border-emerald/35'
                            : 'border-border text-text-muted hover:text-emerald',
                        )}
                      >
                        {currentQuestion.completed ? (
                          <>
                            <CheckCircle className="h-3.5 w-3.5" />
                            <span>Completed</span>
                          </>
                        ) : (
                          <>
                            <Circle className="h-3.5 w-3.5" />
                            <span>Mark Done</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={safeIndex === 0}
                        onClick={() => selectQuestionByIndex(safeIndex - 1)}
                        className="p-1.5 rounded-md border border-border text-text-secondary hover:text-text-primary disabled:opacity-35 disabled:pointer-events-none"
                        aria-label="Previous question"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={safeIndex >= categoryQuestions.length - 1}
                        onClick={() => selectQuestionByIndex(safeIndex + 1)}
                        className="p-1.5 rounded-md border border-border text-text-secondary hover:text-text-primary disabled:opacity-35 disabled:pointer-events-none"
                        aria-label="Next question"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Question Prompt + Stopwatch + Hint Toggle */}
                  <div>
                    <div className="flex items-center justify-between gap-3 flex-wrap mb-2.5">
                      <h2 className="font-display text-heading-2 font-bold text-text-primary">
                        {currentQuestion.title}
                      </h2>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-soft border border-border font-mono text-xs text-text-primary">
                          <Clock className={cn('w-3.5 h-3.5', isTimerRunning ? 'text-emerald animate-pulse' : 'text-cyan')} />
                          <span>{formatTimer(elapsedSeconds)}</span>
                          <span className="text-[10px] text-text-muted ml-1">
                            {elapsedSeconds === 0 ? 'Target 1-2m' : elapsedSeconds <= 120 ? 'Ideal Pace' : 'Deep Dive'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsTimerRunning((prev) => !prev)}
                          className="btn-3d btn-3d-secondary p-1.5 rounded-md border border-border bg-surface-soft text-text-secondary hover:text-text-primary"
                          aria-label={isTimerRunning ? 'Pause timer' : 'Start timer'}
                          title={isTimerRunning ? 'Pause answer timer' : 'Start answer timer'}
                        >
                          {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsTimerRunning(false);
                            setElapsedSeconds(0);
                          }}
                          className="btn-3d btn-3d-secondary p-1.5 rounded-md border border-border bg-surface-soft text-text-secondary hover:text-text-primary"
                          aria-label="Reset timer"
                          title="Reset answer timer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="p-4 rounded-md bg-surface-soft border border-border text-body-sm text-text-secondary leading-relaxed space-y-3">
                      <p>{currentQuestion.description}</p>

                      <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setShowHint((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-accent hover:underline font-semibold"
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                          <span>{showHint ? 'Hide Guiding Concepts' : 'Show Guiding Concepts'}</span>
                        </button>
                        <span className="font-mono text-[10px] text-text-muted">
                          Press Ctrl+Enter to submit answer
                        </span>
                      </div>

                      {showHint && (
                        <div className="p-3 rounded-md bg-surface border border-amber-accent/35 text-xs text-text-secondary space-y-2 animate-fade-in">
                          <p className="font-semibold text-amber-accent uppercase font-mono text-[10px] tracking-wider">
                            Rubric Focus Areas
                          </p>
                          <p>
                            {currentQuestion.category === 'HR'
                              ? 'Structure cleanly with Situation, Task, your direct Action, and measurable Result.'
                              : 'Define the core mechanism clearly, compare at least two engineering trade-offs, and cite a concrete example or complexity bound.'}
                          </p>
                          {currentQuestion.tags && currentQuestion.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {currentQuestion.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-1.5 py-0.5 rounded bg-surface-soft border border-border font-mono text-[10px] text-cyan"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Written Answer Form */}
                  <form onSubmit={handleSubmitPractice} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="practice-answer-box"
                        className="font-mono text-xs uppercase tracking-[0.08em] text-amber-accent font-semibold"
                      >
                        Your Written Answer
                      </label>
                      <div className="flex items-center gap-3 font-mono text-[11px] text-text-muted">
                        {practiceAnswer && <span className="text-emerald">Draft auto-saved</span>}
                        <span>
                          {practiceAnswer.trim() ? `${practiceAnswer.trim().split(/\s+/).length} words` : '0 words'}
                        </span>
                      </div>
                    </div>

                    <textarea
                      id="practice-answer-box"
                      rows={7}
                      value={practiceAnswer}
                      onChange={(e) => handleAnswerChange(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && practiceAnswer.trim() && !practiceMutation.isPending) {
                          e.preventDefault();
                          practiceMutation.mutate({
                            questionId: currentQuestion._id,
                            answer: practiceAnswer.trim(),
                          });
                        }
                      }}
                      placeholder="Write your clear technical explanation here. Explain the core concept, trade-offs, edge cases, or STAR example..."
                      className="input-3d-well w-full px-4 py-3 rounded-md bg-background border border-border-strong text-text-primary placeholder:text-text-muted focus:outline-none focus:border-cyan focus:ring-1 focus:ring-cyan/30 text-body-sm leading-relaxed resize-y"
                    />

                    <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          handleAnswerChange('');
                          setPracticeEvaluation(null);
                        }}
                        disabled={!practiceAnswer && !practiceEvaluation}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary disabled:opacity-40"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Clear Response</span>
                      </button>

                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        className="bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white border-0 hover:opacity-95"
                        isLoading={practiceMutation.isPending}
                        disabled={!practiceAnswer.trim()}
                        leftIcon={<Send className="h-4 w-4" />}
                      >
                        {practiceMutation.isPending ? 'Evaluating with AI...' : 'Evaluate Answer with AI'}
                      </Button>
                    </div>
                  </form>

                  {/* AI Evaluation Result */}
                  {practiceEvaluation && (
                    <div className="space-y-4 pt-5 border-t border-border animate-fade-in">
                      <div className="flex items-center justify-between p-4 rounded-md bg-gradient-to-r from-cobalt/15 via-surface-soft to-cyan/15 border border-cyan/35">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-md bg-cobalt/20 text-accent border border-cobalt/35 flex items-center justify-center shrink-0">
                            <Award className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-cyan font-semibold">
                              AI Rubric Evaluation
                            </p>
                            <p className="text-body-sm font-semibold text-text-primary">
                              {practiceEvaluation.overallScore >= 70
                                ? 'Strong response recorded to your progress'
                                : 'Review feedback and refine your explanation'}
                            </p>
                          </div>
                        </div>
                        <span className="font-display text-heading-1 font-bold">
                          <span className="text-gradient-lime-emerald">{practiceEvaluation.overallScore}</span>
                          <span className="text-body-sm font-normal text-text-muted">/100</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        {[
                          { label: 'Correctness', val: practiceEvaluation.dimensions.correctness, cls: 'text-accent border-cobalt/30' },
                          { label: 'Tech Depth', val: practiceEvaluation.dimensions.technicalDepth, cls: 'text-cyan border-cyan/30' },
                          { label: 'Clarity', val: practiceEvaluation.dimensions.communication, cls: 'text-emerald border-emerald/30' },
                          { label: 'Completeness', val: practiceEvaluation.dimensions.completeness, cls: 'text-amber-accent border-amber-accent/30' },
                        ].map((dim) => (
                          <div key={dim.label} className={cn('p-3 rounded-md bg-surface-soft border', dim.cls.split(' ')[1])}>
                            <span className="font-mono text-[11px] uppercase text-text-muted block mb-1">
                              {dim.label}
                            </span>
                            <span className={cn('font-display text-heading-3 font-bold', dim.cls.split(' ')[0])}>
                              {dim.val}%
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {practiceEvaluation.strengths?.length > 0 && (
                          <div className="p-3.5 rounded-md bg-emerald/10 border border-emerald/30 space-y-1.5">
                            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald font-semibold flex items-center gap-1.5">
                              <Check className="h-3.5 w-3.5" />
                              <span>What You Covered Well</span>
                            </p>
                            <ul className="space-y-1 text-caption text-text-secondary">
                              {practiceEvaluation.strengths.map((s, idx) => (
                                <li key={idx}>• {s}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {practiceEvaluation.weaknesses?.length > 0 && (
                          <div className="p-3.5 rounded-md bg-amber-accent/10 border border-amber-accent/30 space-y-1.5">
                            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-amber-accent font-semibold flex items-center gap-1.5">
                              <AlertCircle className="h-3.5 w-3.5" />
                              <span>Missing Points to Improve</span>
                            </p>
                            <ul className="space-y-1 text-caption text-text-secondary">
                              {practiceEvaluation.weaknesses.map((w, idx) => (
                                <li key={idx}>• {w}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {practiceEvaluation.improvedAnswer && (
                        <div className="p-4 rounded-md bg-surface-soft border border-border border-l-2 border-l-lime-accent text-body-sm text-text-secondary leading-relaxed">
                          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-lime-accent font-semibold block mb-1.5">
                            AI Suggested Model Refinement
                          </span>
                          {practiceEvaluation.improvedAnswer}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* RIGHT SIDEBAR: Question Selector Queue */}
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="font-mono text-xs uppercase tracking-[0.08em] text-text-muted font-semibold">
                  Topic Questions ({categoryQuestions.length})
                </span>
              </div>

              <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
                {categoryQuestions.map((q, idx) => {
                  const isActive = q._id === currentQuestion._id;
                  return (
                    <button
                      key={q._id}
                      type="button"
                      onClick={() => selectQuestionByIndex(idx)}
                      className={cn(
                        'w-full text-left p-3.5 rounded-md border transition-colors',
                        isActive
                          ? 'bg-cobalt/15 border-cobalt text-text-primary'
                          : 'bg-surface border-border hover:border-border-strong text-text-secondary hover:text-text-primary',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[11px] text-text-muted">
                          #{String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <DifficultyBadge difficulty={q.difficulty} />
                          {q.completed && (
                            <CheckCircle className="h-3.5 w-3.5 text-emerald shrink-0" />
                          )}
                        </div>
                      </div>
                      <p className="font-display text-body-sm font-semibold text-text-primary line-clamp-2">
                        {q.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<BookOpen className="h-6 w-6 text-amber-accent" />}
            title={`Practice ${selectedCategory} with Live AI`}
            description="No written questions match your current filter. Clear filters or launch a live voice AI round."
            action={
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => {
                  setSearchQuery('');
                  setDifficultyFilter('');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // View B: Default Practice Category Grid (/practice)
  // ------------------------------------------------------------------
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="landing-mono-label text-amber-accent mb-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-accent" />
            <span>WRITTEN AI EVALUATION</span>
          </p>
          <h1 className="font-display text-heading-1 text-text-primary">
            Topic{' '}
            <span className="font-editorial-serif text-gradient-amber-coral font-normal text-[1.12em]">
              Practice.
            </span>
          </h1>
          <p className="text-body text-text-secondary mt-1">
            Pick a topic, write your own answer to each question, and receive instant AI rubric grading
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Link to="/questions">
            <Button variant="secondary" leftIcon={<Database className="h-4 w-4 text-teal" />}>
              Question Bank Q&amp;A
            </Button>
          </Link>
          <Link to="/ai-interview" className="hidden sm:inline-flex">
            <Button
              variant="primary"
              className="bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white border-0 hover:opacity-95"
              leftIcon={<Sparkles className="h-4 w-4 text-lime-accent" />}
            >
              Quick AI Interview
            </Button>
          </Link>
        </div>
      </div>

      <motion.div
        variants={staggerContainer(0.05)}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
        ) : categories.length > 0 ? (
          categories.map((cat) => (
            <motion.div key={cat.id} variants={fadeUp}>
              <Link to={`/practice?category=${encodeURIComponent(cat.name)}`} className="block h-full">
                <Card variant="interactive" padding="none" className="group relative overflow-hidden h-full interactive-lift">
                  <div className={cn('h-[3px] w-full', topBarMap[cat.color] || topBarMap.primary)} />
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div
                        className={cn(
                          'w-11 h-11 rounded-md flex items-center justify-center',
                          colorMap[cat.color] || colorMap.primary,
                        )}
                      >
                        {iconMap[cat.icon]}
                      </div>
                      <ChevronRight className="h-4 w-4 text-text-muted group-hover:text-text-primary group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <h3 className="font-display text-heading-3 text-text-primary mb-1 group-hover:text-accent transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-body-sm text-text-secondary mb-4">
                      <span className="font-mono font-semibold text-text-primary">{cat.completed}</span> of{' '}
                      <span className="font-mono">{cat.totalQuestions}</span> completed
                    </p>
                    <ProgressBar
                      value={cat.completed}
                      max={cat.totalQuestions}
                      size="sm"
                      color={cssColorMap[cat.color] || 'var(--cobalt)'}
                    />
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {cat.topics.slice(0, 4).map((topic) => (
                        <Badge key={topic} variant="outline" size="sm">
                          {topic}
                        </Badge>
                      ))}
                      {cat.topics.length > 4 && (
                        <Badge variant="outline" size="sm">
                          +{cat.topics.length - 4}
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>
              </Link>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full">
            <EmptyState
              title="No Practice Categories Found"
              description="Practice categories will appear here once topics are populated."
            />
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Practice;
