import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { staggerContainer, fadeUp } from '@/lib/motion';
import api from '@/lib/api';
import { fetchAllQuestions, type BankQuestionItem } from '@/lib/questions';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { DifficultyBadge, Badge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateDisplay';
import { useToast } from '@/components/ui/Toast';
import FlashcardDeck3D from '@/components/question/FlashcardDeck3D';
import { usePrepGoalStore } from '@/stores/prepGoalStore';
import {
  Search,
  Bookmark,
  BookmarkCheck,
  CheckCircle,
  Circle,
  Building2,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Wifi,
  Database,
  Code2,
  Users,
  Boxes,
  Layers,
  Globe,
  PenLine,
  Eye,
  EyeOff,
  List,
} from 'lucide-react';

type QuestionItem = BankQuestionItem;

const subjectMetadata: Record<
  string,
  {
    icon: React.ReactNode;
    desc: string;
    topBar: string;
    iconBox: string;
    badgeCls: string;
    answerBorder: string;
  }
> = {
  'Computer Networks': {
    icon: <Wifi className="h-5 w-5" />,
    desc: 'Protocols, TCP/UDP sockets, OSI reference model, HTTP/HTTPS, DNS, and IP routing.',
    topBar: 'bg-gradient-to-r from-cyan to-teal',
    iconBox: 'bg-cyan/15 text-cyan border-cyan/35',
    badgeCls: 'border-cyan/35 text-cyan bg-cyan/10',
    answerBorder: 'border-l-cyan',
  },
  DBMS: {
    icon: <Database className="h-5 w-5" />,
    desc: 'ACID transactions, relational indexing, SQL vs NoSQL, normalization, and concurrency control.',
    topBar: 'bg-gradient-to-r from-emerald to-lime-accent',
    iconBox: 'bg-emerald/15 text-emerald border-emerald/35',
    badgeCls: 'border-emerald/35 text-emerald bg-emerald/10',
    answerBorder: 'border-l-emerald',
  },
  'Database Management': {
    icon: <Database className="h-5 w-5" />,
    desc: 'ACID transactions, relational indexing, SQL queries, normalization, and concurrency control.',
    topBar: 'bg-gradient-to-r from-emerald to-lime-accent',
    iconBox: 'bg-emerald/15 text-emerald border-emerald/35',
    badgeCls: 'border-emerald/35 text-emerald bg-emerald/10',
    answerBorder: 'border-l-emerald',
  },
  DSA: {
    icon: <Code2 className="h-5 w-5" />,
    desc: 'Data structures, trees, graphs, dynamic programming, and asymptotic complexity analysis.',
    topBar: 'bg-gradient-to-r from-cobalt to-cyan',
    iconBox: 'bg-cobalt/15 text-accent border-cobalt/35',
    badgeCls: 'border-cobalt/35 text-accent bg-cobalt/10',
    answerBorder: 'border-l-cobalt',
  },
  HR: {
    icon: <Users className="h-5 w-5" />,
    desc: 'Behavioral rounds, STAR stories, leadership principles, conflict resolution, and team culture.',
    topBar: 'bg-gradient-to-r from-coral to-amber-accent',
    iconBox: 'bg-coral/15 text-coral border-coral/35',
    badgeCls: 'border-coral/35 text-coral bg-coral/10',
    answerBorder: 'border-l-coral',
  },
  OOP: {
    icon: <Boxes className="h-5 w-5" />,
    desc: 'Encapsulation, abstraction, inheritance, polymorphism, and SOLID design principles.',
    topBar: 'bg-gradient-to-r from-amber-accent to-coral',
    iconBox: 'bg-amber-accent/15 text-amber-accent border-amber-accent/35',
    badgeCls: 'border-amber-accent/35 text-amber-accent bg-amber-accent/10',
    answerBorder: 'border-l-amber-accent',
  },
  'System Design': {
    icon: <Layers className="h-5 w-5" />,
    desc: 'Scalability architectures, rate limiters, caching tiers, load balancers, and distributed systems.',
    topBar: 'bg-gradient-to-r from-teal to-cyan',
    iconBox: 'bg-teal/15 text-teal border-teal/35',
    badgeCls: 'border-teal/35 text-teal bg-teal/10',
    answerBorder: 'border-l-teal',
  },
  'Web Development': {
    icon: <Globe className="h-5 w-5" />,
    desc: 'React rendering, hooks, Node.js event loop, browser security, and REST API design.',
    topBar: 'bg-gradient-to-r from-lime-accent to-emerald',
    iconBox: 'bg-lime-accent/15 text-lime-accent border-lime-accent/35',
    badgeCls: 'border-lime-accent/35 text-lime-accent bg-lime-accent/10',
    answerBorder: 'border-l-lime-accent',
  },
};

const getSubjectMeta = (cat: string) =>
  subjectMetadata[cat] || {
    icon: <BookOpen className="h-5 w-5" />,
    desc: `${cat} interview questions paired with structured reference answers.`,
    topBar: 'bg-gradient-to-r from-cobalt to-cyan',
    iconBox: 'bg-cobalt/15 text-accent border-cobalt/35',
    badgeCls: 'border-cobalt/35 text-accent bg-cobalt/10',
    answerBorder: 'border-l-accent',
  };

const QuestionBank: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedSubject = searchParams.get('subject') || searchParams.get('category') || '';
  const initialMode = searchParams.get('mode') === 'flashcards' ? 'flashcards' : 'list';

  const [viewMode, setViewMode] = useState<'list' | 'flashcards'>(initialMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [activeTabFilter, setActiveTabFilter] = useState<
    'all' | 'bookmarked' | 'completed' | 'uncompleted'
  >('all');
  const [expandedAnswerIds, setExpandedAnswerIds] = useState<Record<string, boolean>>({});
  const [showAllAnswers, setShowAllAnswers] = useState(true);
  const recordPrepActivity = usePrepGoalStore((s) => s.recordActivity);

  useEffect(() => {
    if (searchParams.get('mode') === 'flashcards') {
      setViewMode('flashcards');
    }
  }, [searchParams]);

  const [localState, setLocalState] = useState<
    Record<string, { bookmarked?: boolean; completed?: boolean }>
  >(() => {
    try {
      const saved = localStorage.getItem('artem_question_bank_state');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('artem_question_bank_state', JSON.stringify(localState));
    } catch {
      // Ignore storage write errors
    }
  }, [localState]);

  const { data: questionsData, isLoading, isError, refetch } = useQuery({
    queryKey: ['questions', 'all'],
    queryFn: fetchAllQuestions,
  });

  const { data: userStateData } = useQuery({
    queryKey: ['question-user-state'],
    queryFn: async () => {
      const res = await api.get('/questions/user/state');
      return res.data;
    },
  });

  useEffect(() => {
    if (userStateData?.data) {
      const stateObj: Record<string, { bookmarked?: boolean; completed?: boolean }> = {};
      (userStateData.data.bookmarked || []).forEach((id: string) => {
        stateObj[id] = { ...stateObj[id], bookmarked: true };
      });
      (userStateData.data.completed || []).forEach((id: string) => {
        stateObj[id] = { ...stateObj[id], completed: true };
      });
      setLocalState((prev) => ({ ...prev, ...stateObj }));
    }
  }, [userStateData]);

  const bookmarkMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/questions/${id}/bookmark`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['question-user-state'] });
      queryClient.invalidateQueries({ queryKey: ['questions'] });
    },
    onError: () => {
      toast.error('Sync Error', 'Could not sync bookmark with server.');
    },
  });

  const toggleCompletedMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/questions/${id}/toggle-completed`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['question-user-state'] });
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      queryClient.invalidateQueries({ queryKey: ['progress'] });
    },
    onError: () => {
      toast.error('Sync Error', 'Could not sync completed state with server.');
    },
  });

  const rawQuestions: QuestionItem[] = (questionsData?.data || []).map((q: any) => ({
    ...q,
    bookmarked: localState[q._id]?.bookmarked || q.bookmarked || false,
    completed: localState[q._id]?.completed || q.completed || false,
  }));

  const toggleBookmark = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLocalState((prev) => ({
      ...prev,
      [id]: { ...prev[id], bookmarked: !prev[id]?.bookmarked },
    }));
    bookmarkMutation.mutate(id);
  };

  const toggleComplete = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const nextCompleted = !localState[id]?.completed;
    setLocalState((prev) => ({
      ...prev,
      [id]: { ...prev[id], completed: !prev[id]?.completed },
    }));
    if (nextCompleted) recordPrepActivity(1);
    toggleCompletedMutation.mutate(id);
  };

  const isAnswerOpen = (id: string) =>
    expandedAnswerIds[id] !== undefined ? expandedAnswerIds[id] : showAllAnswers;

  const toggleAnswer = (id: string) => {
    const currentlyOpen = isAnswerOpen(id);
    setExpandedAnswerIds((prev) => ({ ...prev, [id]: !currentlyOpen }));
  };

  const handleToggleAllAnswers = () => {
    const nextState = !showAllAnswers;
    setShowAllAnswers(nextState);
    setExpandedAnswerIds({});
  };

  // Aggregate subject cards from real MongoDB questions
  const subjectsMap = new Map<
    string,
    { name: string; total: number; easy: number; medium: number; hard: number; completed: number }
  >();
  for (const q of rawQuestions) {
    const cat = q.category || 'General';
    if (!subjectsMap.has(cat)) {
      subjectsMap.set(cat, { name: cat, total: 0, easy: 0, medium: 0, hard: 0, completed: 0 });
    }
    const entry = subjectsMap.get(cat)!;
    entry.total += 1;
    if (q.difficulty === 'Easy') entry.easy += 1;
    else if (q.difficulty === 'Medium') entry.medium += 1;
    else if (q.difficulty === 'Hard') entry.hard += 1;
    if (q.completed) entry.completed += 1;
  }
  const subjects = Array.from(subjectsMap.values());

  // Filtered questions inside selected subject or global search
  const filteredQuestions = rawQuestions.filter((q) => {
    if (selectedSubject && (q.category || '').toLowerCase() !== selectedSubject.toLowerCase()) {
      return false;
    }
    if (difficultyFilter && q.difficulty !== difficultyFilter) {
      return false;
    }
    if (activeTabFilter === 'bookmarked' && !q.bookmarked) return false;
    if (activeTabFilter === 'completed' && !q.completed) return false;
    if (activeTabFilter === 'uncompleted' && q.completed) return false;

    if (searchQuery.trim()) {
      const needle = searchQuery.toLowerCase();
      const haystack = `${q.title} ${q.description} ${q.answer || ''} ${q.topic || ''} ${(q.tags || []).join(' ')}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  if (isLoading) {
    return <LoadingState text="Loading question bank & reference answers..." />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Could not load Question Bank"
        message="Unable to fetch the interview questions and answers right now."
        onRetry={() => refetch()}
      />
    );
  }

  const resetAllFilters = () => {
    setSearchParams({});
    setViewMode('list');
    setSearchQuery('');
    setDifficultyFilter('');
    setActiveTabFilter('all');
  };

  const hasNarrowingFilter = Boolean(searchQuery.trim() || difficultyFilter || activeTabFilter !== 'all');
  const isShowingDeckOrQuestions = Boolean(selectedSubject || hasNarrowingFilter || viewMode === 'flashcards' || subjects.length === 0);
  const selectedMeta = getSubjectMeta(selectedSubject || 'All Subjects');
  const practiceCategoryParam = selectedSubject ? `?category=${encodeURIComponent(selectedSubject)}` : '';

  const renderFilterBar = () => (
    <Card padding="sm" className="space-y-3">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder={
              selectedSubject
                ? `Search ${selectedSubject} questions, answers, or concepts...`
                : 'Search all questions and answers across subjects...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-text-muted" />}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {['', 'Easy', 'Medium', 'Hard'].map((diff) => (
            <button
              key={diff || 'All'}
              type="button"
              onClick={() => setDifficultyFilter(diff)}
              className={cn(
                'btn-3d px-3 py-1.5 rounded-md text-caption font-medium border transition-colors',
                difficultyFilter === diff
                  ? 'btn-3d-primary bg-cobalt text-white border-cobalt'
                  : 'btn-3d-secondary bg-surface-soft text-text-secondary border-border hover:text-text-primary',
              )}
            >
              {diff || 'All Levels'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-border/70">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all' as const, label: `All Q&A (${selectedSubject ? rawQuestions.filter((q) => (q.category || '').toLowerCase() === selectedSubject.toLowerCase()).length : rawQuestions.length})` },
            { id: 'bookmarked' as const, label: `Bookmarked (${rawQuestions.filter((q) => (!selectedSubject || (q.category || '').toLowerCase() === selectedSubject.toLowerCase()) && q.bookmarked).length})` },
            { id: 'completed' as const, label: 'Reviewed' },
            { id: 'uncompleted' as const, label: 'Unreviewed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTabFilter(tab.id)}
              className={cn(
                'px-2.5 py-1 rounded text-caption font-mono transition-colors',
                activeTabFilter === tab.id
                  ? 'bg-cyan/15 text-cyan border border-cyan/35'
                  : 'text-text-muted hover:text-text-primary border border-transparent',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="font-mono text-caption text-text-muted">
          Showing {filteredQuestions.length} question{filteredQuestions.length === 1 ? '' : 's'}
        </span>
      </div>

      {(selectedSubject || hasNarrowingFilter || viewMode === 'flashcards') && subjects.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-border/50">
          <button
            type="button"
            onClick={() => setSearchParams(viewMode === 'flashcards' ? { mode: 'flashcards' } : {})}
            className={cn(
              'px-2.5 py-1 rounded text-[11px] font-mono border transition-colors',
              !selectedSubject
                ? 'bg-cobalt/15 text-accent border-cobalt/35 font-semibold'
                : 'bg-surface-soft text-text-muted border-border hover:text-text-primary',
            )}
          >
            All Subjects ({rawQuestions.length})
          </button>
          {subjects.map((sub) => (
            <button
              key={sub.name}
              type="button"
              onClick={() =>
                setSearchParams(
                  viewMode === 'flashcards'
                    ? { subject: sub.name, mode: 'flashcards' }
                    : { subject: sub.name },
                )
              }
              className={cn(
                'px-2.5 py-1 rounded text-[11px] font-mono border transition-colors',
                selectedSubject.toLowerCase() === sub.name.toLowerCase()
                  ? 'bg-cyan/15 text-cyan border-cyan/35 font-semibold'
                  : 'bg-surface-soft text-text-muted border-border hover:text-text-primary',
              )}
            >
              {sub.name} ({sub.total})
            </button>
          ))}
        </div>
      )}
    </Card>
  );

  const renderQuestionList = () =>
    filteredQuestions.length > 0 ? (
      <div className="space-y-4">
        {filteredQuestions.map((q, idx) => {
          const qMeta = getSubjectMeta(q.category);
          const open = isAnswerOpen(q._id);

          return (
            <Card key={q._id} padding="none" className="overflow-hidden relative">
              <div className={cn('h-[2px] w-full', qMeta.topBar)} />
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-text-muted">
                      Q{String(idx + 1).padStart(2, '0')}
                    </span>
                    <DifficultyBadge difficulty={q.difficulty} />
                    <span className={cn('badge-3d px-2 py-0.5 rounded text-[11px] font-medium border', qMeta.badgeCls)}>
                      {q.category}
                    </span>
                    {q.topic && <Badge variant="outline" size="sm">{q.topic}</Badge>}
                    {q.company && (
                      <Badge variant="outline" size="sm">
                        <Building2 className="h-3 w-3 mr-1" />
                        {q.company}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => toggleBookmark(q._id, e)}
                      className={cn(
                        'p-1.5 rounded-md border transition-colors',
                        q.bookmarked
                          ? 'bg-amber-accent/15 text-amber-accent border-amber-accent/35'
                          : 'border-border text-text-muted hover:text-text-primary',
                      )}
                      title={q.bookmarked ? 'Remove bookmark' : 'Bookmark question'}
                      aria-label="Toggle bookmark"
                    >
                      {q.bookmarked ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => toggleComplete(q._id, e)}
                      className={cn(
                        'p-1.5 rounded-md border transition-colors',
                        q.completed
                          ? 'bg-emerald/15 text-emerald border-emerald/35'
                          : 'border-border text-text-muted hover:text-emerald',
                      )}
                      title={q.completed ? 'Reviewed' : 'Mark as reviewed'}
                      aria-label="Toggle reviewed status"
                    >
                      {q.completed ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-heading-3 font-bold text-text-primary mb-1.5">
                    {q.title}
                  </h2>
                  <p className="text-body-sm text-text-secondary leading-relaxed">
                    {q.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => toggleAnswer(q._id)}
                    className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.08em] font-semibold text-cyan hover:underline"
                  >
                    {open ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        <span>Hide Answer</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        <span>Show Reference Answer</span>
                      </>
                    )}
                  </button>

                  <Link
                    to={`/practice?category=${encodeURIComponent(q.category)}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-accent hover:underline"
                  >
                    <span>Try writing your own answer</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div
                        className={cn(
                          'p-4 rounded-md bg-surface-soft border border-border border-l-2 space-y-2',
                          qMeta.answerBorder,
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-lime-accent font-semibold">
                            Reference Answer
                          </span>
                          {q.tags && q.tags.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {q.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="px-1.5 py-0.5 rounded bg-surface border border-border text-[10px] font-mono text-text-muted"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <p className="text-body-sm text-text-primary leading-relaxed whitespace-pre-line">
                          {q.answer?.trim() ||
                            'Focus on defining the core mechanism cleanly, walking through trade-offs and edge cases, and backing it with a concrete real-world example.'}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Card>
          );
        })}
      </div>
    ) : (
      <EmptyState
        icon={<BookOpen className="h-6 w-6 text-cyan" />}
        title={rawQuestions.length === 0 ? 'No Question Bank Entries Yet' : 'No matching questions found'}
        description={
          rawQuestions.length === 0
            ? 'Seeded interview questions and reference answers will appear here.'
            : 'Adjust your search query, difficulty filter, or view status.'
        }
        action={
          rawQuestions.length > 0
            ? { label: 'Reset Filters', onClick: resetAllFilters }
            : undefined
        }
      />
    );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          {selectedSubject ? (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1.5 text-body-sm font-medium text-text-secondary hover:text-cyan transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>All Subjects</span>
            </button>
          ) : (
            <p className="landing-mono-label text-teal flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan" />
              <span>STUDY Q&amp;A REPOSITORY</span>
            </p>
          )}

          <div className="flex items-center gap-3">
            {selectedSubject && (
              <div className={cn('w-10 h-10 rounded-md border flex items-center justify-center shrink-0', selectedMeta.iconBox)}>
                {selectedMeta.icon}
              </div>
            )}
            <div>
              <h1 className="font-display text-heading-1 text-text-primary">
                {selectedSubject ? selectedSubject : 'Question'}{' '}
                <span className="font-editorial-serif text-gradient-cobalt-cyan font-normal text-[1.12em]">
                  {selectedSubject ? 'Q&A.' : 'Bank.'}
                </span>
              </h1>
              <p className="text-body-sm text-text-secondary mt-0.5">
                {selectedSubject
                  ? 'Browse interview questions paired with complete model answers and key concepts'
                  : 'Review all curated interview questions paired with model answers across engineering subjects'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {rawQuestions.length > 0 && (
            <div className="inline-flex items-center rounded-md bg-surface-soft border border-border p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-caption font-medium transition-colors',
                  viewMode === 'list'
                    ? 'bg-surface text-text-primary shadow-soft border border-border'
                    : 'text-text-muted hover:text-text-primary',
                )}
              >
                <List className="w-3.5 h-3.5" />
                <span>{selectedSubject || hasNarrowingFilter ? 'List' : 'Subjects'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('flashcards')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-caption font-medium transition-colors',
                  viewMode === 'flashcards'
                    ? 'bg-cobalt text-white shadow-soft'
                    : 'text-text-muted hover:text-text-primary',
                )}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>3D Flashcards</span>
              </button>
            </div>
          )}

          {rawQuestions.length > 0 && (selectedSubject || hasNarrowingFilter) && viewMode === 'list' && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleToggleAllAnswers}
              leftIcon={showAllAnswers ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            >
              {showAllAnswers ? 'Hide All Answers' : 'Show All Answers'}
            </Button>
          )}

          <Link to={`/practice${practiceCategoryParam}`}>
            <Button
              variant="primary"
              size={selectedSubject ? 'sm' : 'md'}
              className="bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white border-0 font-semibold hover:opacity-95"
              leftIcon={<PenLine className={cn('h-4 w-4', !selectedSubject && 'text-lime-accent')} />}
            >
              {selectedSubject ? 'Write & Evaluate in Practice' : 'Open AI Writing Practice'}
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      {renderFilterBar()}

      {/* Subject Directory Cards on top-level Question Bank view when browsing subjects */}
      {!selectedSubject && !hasNarrowingFilter && viewMode === 'list' && subjects.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-heading-3 font-semibold text-text-primary">
              Browse by Subject
            </h2>
            <span className="font-mono text-caption text-text-muted">
              {subjects.length} subjects
            </span>
          </div>
          <motion.div
            variants={staggerContainer(0.05)}
            initial="initial"
            animate="animate"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {subjects.map((sub) => {
              const meta = getSubjectMeta(sub.name);
              return (
                <motion.div key={sub.name} variants={fadeUp} className="h-full">
                  <button
                    type="button"
                    onClick={() => setSearchParams({ subject: sub.name })}
                    className="w-full h-full text-left group block"
                  >
                    <Card variant="interactive" padding="none" className="h-full overflow-hidden interactive-lift">
                      <div className={cn('h-[3px] w-full', meta.topBar)} />
                      <div className="p-5 flex flex-col justify-between h-full gap-4">
                        <div>
                          <div className="flex items-start justify-between mb-3.5">
                            <div className={cn('w-11 h-11 rounded-md border flex items-center justify-center', meta.iconBox)}>
                              {meta.icon}
                            </div>
                            <span className={cn('badge-3d px-2 py-0.5 rounded text-[11px] font-mono border', meta.badgeCls)}>
                              {sub.total} Q&amp;A
                            </span>
                          </div>

                          <h3 className="font-display text-heading-3 font-bold text-text-primary mb-1 group-hover:text-accent transition-colors">
                            {sub.name}
                          </h3>
                          <p className="text-body-sm text-text-secondary leading-relaxed">
                            {meta.desc}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-border/70 flex items-center justify-between text-xs">
                          <span className="font-mono text-text-muted">
                            {sub.completed}/{sub.total} reviewed
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-cyan group-hover:translate-x-0.5 transition-transform">
                            <span>Read Q&amp;As</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </Card>
                  </button>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      )}

      {/* 3D Flashcards Deck OR Question & Reference Answer List */}
      {isShowingDeckOrQuestions &&
        (viewMode === 'flashcards' ? (
          filteredQuestions.length > 0 ? (
            <FlashcardDeck3D
              questions={filteredQuestions}
              onToggleBookmark={toggleBookmark}
              onToggleComplete={toggleComplete}
              getBadgeCls={(cat) => getSubjectMeta(cat).badgeCls}
              getAnswerBorder={(cat) => getSubjectMeta(cat).answerBorder}
            />
          ) : (
            renderQuestionList()
          )
        ) : (
          renderQuestionList()
        ))}
    </div>
  );
};

export default QuestionBank;
