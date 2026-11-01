import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import { DifficultyBadge, Badge, AIBadge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Tabs';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { EmptyState, LoadingState } from '@/components/ui/StateDisplay';
import { useToast } from '@/components/ui/Toast';
import {
  Search, Bookmark, BookmarkCheck, CheckCircle, Circle,
  Building2, BookOpen, Sparkles, Brain, ArrowLeft, ArrowRight,
  Wifi, Database, Code2, Users, Boxes, Layers, Globe,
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
  bookmarked?: boolean;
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

const subjectMetadata: Record<string, {
  icon: React.ReactNode;
  desc: string;
  gradient: string;
  badgeColor: string;
}> = {
  'Computer Networks': {
    icon: <Wifi className="h-6 w-6 text-cyan" />,
    desc: 'Protocols, TCP/UDP sockets, OSI reference model, HTTP/HTTPS, DNS, and IP routing.',
    gradient: 'from-cyan/15 via-cyan/5 to-transparent',
    badgeColor: 'border-cyan/30 text-cyan bg-cyan/10',
  },
  'DBMS': {
    icon: <Database className="h-6 w-6 text-primary" />,
    desc: 'ACID transactions, relational indexing, SQL vs NoSQL, normalization, and concurrency control.',
    gradient: 'from-primary/15 via-primary/5 to-transparent',
    badgeColor: 'border-primary/30 text-primary bg-primary/10',
  },
  'DSA': {
    icon: <Code2 className="h-6 w-6 text-sky-600 dark:text-sky-400" />,
    desc: 'Data structures, BST, linked lists, graphs, dynamic programming, and asymptotic analysis.',
    gradient: 'from-sky-500/15 via-sky-500/5 to-transparent',
    badgeColor: 'border-sky-500/30 text-sky-600 dark:text-sky-400 bg-sky-500/10',
  },
  'HR': {
    icon: <Users className="h-6 w-6 text-warning" />,
    desc: 'Behavioral rounds, STAR stories, leadership principles, conflict management, and workplace ethics.',
    gradient: 'from-warning/15 via-warning/5 to-transparent',
    badgeColor: 'border-warning/30 text-warning bg-warning/10',
  },
  'OOP': {
    icon: <Boxes className="h-6 w-6 text-success" />,
    desc: 'Encapsulation, abstraction, inheritance, polymorphism, and SOLID design patterns.',
    gradient: 'from-success/15 via-success/5 to-transparent',
    badgeColor: 'border-success/30 text-success bg-success/10',
  },
  'System Design': {
    icon: <Layers className="h-6 w-6 text-primary" />,
    desc: 'High-level architectures, rate limiters, caching layers, URL shorteners, and distributed scale.',
    gradient: 'from-primary/15 via-primary/5 to-transparent',
    badgeColor: 'border-primary/30 text-primary bg-primary/10',
  },
  'Web Development': {
    icon: <Globe className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />,
    desc: 'React Virtual DOM, hooks, Node.js event loop, asynchronous concurrency, and modern web APIs.',
    gradient: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
    badgeColor: 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
  },
};

const getSubjectMeta = (cat: string) =>
  subjectMetadata[cat] || {
    icon: <BookOpen className="h-6 w-6 text-primary" />,
    desc: `${cat} technical interview questions, core concepts, and model answers.`,
    gradient: 'from-primary/15 via-primary/5 to-transparent',
    badgeColor: 'border-primary/30 text-primary bg-primary/10',
  };

const QuestionBank: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // Subject selected via URL parameter (?subject=... or ?category=...)
  const selectedSubject = searchParams.get('subject') || searchParams.get('category') || '';

  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [activeTabFilter, setActiveTabFilter] = useState<'all' | 'bookmarked' | 'completed' | 'uncompleted'>('all');

  // Persistent local bookmark and completion state
  const [localState, setLocalState] = useState<Record<string, { bookmarked?: boolean; completed?: boolean }>>(() => {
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
      // ignore
    }
  }, [localState]);

  // Selected question for modal view & practice flow
  const [selectedQuestion, setSelectedQuestion] = useState<QuestionItem | null>(null);
  const [modalMode, setModalMode] = useState<'explanation' | 'practice'>('explanation');
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [practiceEvaluation, setPracticeEvaluation] = useState<PracticeEvaluation | null>(null);

  // Query all question bank data
  const { data: questionsData, isLoading } = useQuery({
    queryKey: ['questions-bank-all'],
    queryFn: async () => {
      const res = await api.get('/questions', { params: { limit: '100' } });
      return res.data;
    },
  });

  // Query persisted user bookmarks and completed state from MongoDB
  const { data: userStateData } = useQuery({
    queryKey: ['question-user-state'],
    queryFn: async () => {
      const res = await api.get('/questions/user/state');
      return res.data;
    },
  });

  // Sync server state to local state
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

  // Bookmark mutation with real MongoDB persistence
  const bookmarkMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/questions/${id}/bookmark`);
      return res.data;
    },
    onSuccess: (data, id) => {
      queryClient.invalidateQueries({ queryKey: ['question-user-state'] });
      queryClient.invalidateQueries({ queryKey: ['questions-bank-all'] });
    },
    onError: () => {
      toast.error('Sync Error', 'Could not sync bookmark with server.');
    },
  });

  // Toggle completed mutation with real MongoDB persistence
  const toggleCompletedMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/questions/${id}/toggle-completed`);
      return res.data;
    },
    onSuccess: (data, id) => {
      queryClient.invalidateQueries({ queryKey: ['question-user-state'] });
      queryClient.invalidateQueries({ queryKey: ['questions-bank-all'] });
    },
    onError: () => {
      toast.error('Sync Error', 'Could not sync completed state with server.');
    },
  });

  // Practice evaluation mutation
  const practiceMutation = useMutation({
    mutationFn: async ({ questionId, answer }: { questionId: string; answer: string }) => {
      const res = await api.post(`/questions/${questionId}/practice`, { answer });
      return res.data;
    },
    onSuccess: (data) => {
      setPracticeEvaluation(data.data.evaluation);
      // Mark as completed upon passing score
      if (selectedQuestion && data.data.evaluation.overallScore >= 70) {
        setLocalState((prev) => ({
          ...prev,
          [selectedQuestion._id]: { ...prev[selectedQuestion._id], completed: true },
        }));
        queryClient.invalidateQueries({ queryKey: ['question-user-state'] });
      }
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('Evaluation Complete', `Score: ${data.data.evaluation.overallScore}/100 recorded to your topic progress!`);
    },
    onError: () => {
      toast.error('Evaluation Failed', 'Could not evaluate your practice answer. Please try again.');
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
    setLocalState((prev) => ({
      ...prev,
      [id]: { ...prev[id], completed: !prev[id]?.completed },
    }));
    toggleCompletedMutation.mutate(id);
  };

  const handleOpenQuestion = (question: QuestionItem, mode: 'explanation' | 'practice' = 'explanation') => {
    setSelectedQuestion(question);
    setModalMode(mode);
    setPracticeAnswer('');
    setPracticeEvaluation(null);
  };

  const handleCloseModal = () => {
    setSelectedQuestion(null);
    setPracticeAnswer('');
    setPracticeEvaluation(null);
  };

  const handleSubmitPractice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuestion || !practiceAnswer.trim()) return;
    practiceMutation.mutate({
      questionId: selectedQuestion._id,
      answer: practiceAnswer.trim(),
    });
  };

  const handleSelectSubject = (subject: string) => {
    if (subject) {
      setSearchParams({ subject });
    } else {
      setSearchParams({});
    }
    setSearchQuery('');
    setDifficultyFilter('');
    setActiveTabFilter('all');
  };

  // Derive subjects & stats
  const categories: string[] = Array.from(
    new Set(rawQuestions.map((q) => q.category).filter(Boolean)),
  );

  const subjectCards = categories.map((category) => {
    const catQuestions = rawQuestions.filter((q) => q.category === category);
    return {
      category,
      total: catQuestions.length,
      completed: catQuestions.filter((q) => q.completed).length,
      bookmarked: catQuestions.filter((q) => q.bookmarked).length,
      easy: catQuestions.filter((q) => q.difficulty === 'Easy').length,
      medium: catQuestions.filter((q) => q.difficulty === 'Medium').length,
      hard: catQuestions.filter((q) => q.difficulty === 'Hard').length,
      topics: Array.from(new Set(catQuestions.map((q) => q.topic).filter(Boolean))),
    };
  });

  const totalQuestionsCount = rawQuestions.length;
  const bookmarkedCount = rawQuestions.filter((q) => q.bookmarked).length;
  const completedCount = rawQuestions.filter((q) => q.completed).length;

  if (isLoading) return <LoadingState text="Loading question bank..." />;

  // ------------------------------------------------------------------
  // Helper: Filter questions based on search query, difficulty, tabs
  // ------------------------------------------------------------------
  const filterQuestionList = (list: QuestionItem[]) => {
    const qLower = (searchQuery || '').trim().toLowerCase();
    return list.filter((q) => {
      const qTitle = (q.title || '').toLowerCase();
      const qDesc = (q.description || '').toLowerCase();
      const qTopic = (q.topic || '').toLowerCase();
      const qCompany = (q.company || '').toLowerCase();
      const qTags = (q.tags || []).map((t) => (typeof t === 'string' ? t.toLowerCase() : ''));

      const matchesSearch =
        !qLower ||
        qTitle.includes(qLower) ||
        qDesc.includes(qLower) ||
        qTopic.includes(qLower) ||
        qCompany.includes(qLower) ||
        qTags.some((t) => t.includes(qLower));

      const matchesDifficulty = !difficultyFilter || q.difficulty === difficultyFilter;

      let matchesTab = true;
      if (activeTabFilter === 'bookmarked') matchesTab = !!q.bookmarked;
      else if (activeTabFilter === 'completed') matchesTab = !!q.completed;
      else if (activeTabFilter === 'uncompleted') matchesTab = !q.completed;

      return matchesSearch && matchesDifficulty && matchesTab;
    });
  };

  // Questions specific to the currently selected subject (if any)
  const currentSubjectQuestions = selectedSubject
    ? rawQuestions.filter((q) => (q.category || '').toLowerCase() === selectedSubject.toLowerCase())
    : [];

  const subjectFilteredQuestions = filterQuestionList(currentSubjectQuestions);
  const globalFilteredQuestions = filterQuestionList(rawQuestions);

  const isGlobalFilterActive =
    !selectedSubject && (Boolean(searchQuery.trim()) || activeTabFilter !== 'all' || Boolean(difficultyFilter));

  const currentSubjectMeta = getSubjectMeta(selectedSubject);
  const subjectCompletedCount = currentSubjectQuestions.filter((q) => q.completed).length;
  const subjectBookmarkedCount = currentSubjectQuestions.filter((q) => q.bookmarked).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ────────────────────────────────────────────────────────────────── */}
      {/* CASE A: SUBJECT DETAIL VIEW (Questions placed inside the subject) */}
      {/* ────────────────────────────────────────────────────────────────── */}
      {selectedSubject ? (
        <div className="space-y-5 animate-fade-in">
          {/* Breadcrumb & Navigation Topbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => handleSelectSubject('')}
              >
                All Subjects
              </Button>
              <div className="h-5 w-px bg-border" />
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-surface-soft border border-border flex items-center justify-center shrink-0">
                  {currentSubjectMeta.icon}
                </div>
                <div>
                  <h1 className="text-heading-2 text-text-primary font-bold">
                    {selectedSubject} Questions
                  </h1>
                  <p className="text-caption text-text-muted hidden sm:block">
                    {currentSubjectMeta.desc}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Badge variant="outline" size="md">
                {subjectFilteredQuestions.length} of {currentSubjectQuestions.length} Questions
              </Badge>
              <span className="text-caption text-text-muted">
                • {subjectCompletedCount} Mastered
              </span>
            </div>
          </div>

          {/* Subject Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder={`Search in ${selectedSubject} (e.g. concept, keyword, company)...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <Dropdown
              label=""
              placeholder="All Difficulties"
              options={[
                { value: '', label: 'All Difficulties' },
                { value: 'Easy', label: 'Easy' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Hard', label: 'Hard' },
              ]}
              value={difficultyFilter}
              onChange={setDifficultyFilter}
              className="w-full sm:w-44"
            />
          </div>

          {/* Subject Status Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-body-sm">
            <button
              onClick={() => setActiveTabFilter('all')}
              className={cn(
                'px-3.5 py-1.5 rounded-lg font-medium transition-all shrink-0',
                activeTabFilter === 'all'
                  ? 'bg-primary text-white shadow-soft'
                  : 'bg-surface-soft text-text-secondary hover:text-text-primary hover:bg-surface-soft/80',
              )}
            >
              All Questions ({currentSubjectQuestions.length})
            </button>
            <button
              onClick={() => setActiveTabFilter('bookmarked')}
              className={cn(
                'px-3.5 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 shrink-0',
                activeTabFilter === 'bookmarked'
                  ? 'bg-primary text-white shadow-soft'
                  : 'bg-surface-soft text-text-secondary hover:text-text-primary hover:bg-surface-soft/80',
              )}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Bookmarked ({subjectBookmarkedCount})
            </button>
            <button
              onClick={() => setActiveTabFilter('completed')}
              className={cn(
                'px-3.5 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 shrink-0',
                activeTabFilter === 'completed'
                  ? 'bg-primary text-white shadow-soft'
                  : 'bg-surface-soft text-text-secondary hover:text-text-primary hover:bg-surface-soft/80',
              )}
            >
              <CheckCircle className="h-3.5 w-3.5" />
              Completed ({subjectCompletedCount})
            </button>
            <button
              onClick={() => setActiveTabFilter('uncompleted')}
              className={cn(
                'px-3.5 py-1.5 rounded-lg font-medium transition-all shrink-0',
                activeTabFilter === 'uncompleted'
                  ? 'bg-primary text-white shadow-soft'
                  : 'bg-surface-soft text-text-secondary hover:text-text-primary hover:bg-surface-soft/80',
              )}
            >
              Needs Practice ({currentSubjectQuestions.length - subjectCompletedCount})
            </button>
          </div>

          {/* Questions Grid for Selected Subject */}
          {subjectFilteredQuestions.length === 0 ? (
            <EmptyState
              title={`No ${selectedSubject} questions found`}
              description="Try adjusting your search query, difficulty, or status filter."
              action={{
                label: 'Reset filters',
                onClick: () => {
                  setSearchQuery('');
                  setDifficultyFilter('');
                  setActiveTabFilter('all');
                },
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {subjectFilteredQuestions.map((q) => (
                <Card
                  key={q._id}
                  variant="interactive"
                  padding="none"
                  className="h-full border-border hover:border-border-strong flex flex-col justify-between"
                  onClick={() => handleOpenQuestion(q, 'explanation')}
                >
                  <div className="p-4 flex flex-col flex-1">
                    {/* Header toggles */}
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={(e) => toggleComplete(q._id, e)}
                        className="mt-0.5 shrink-0 focus:outline-none"
                        aria-label={q.completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {q.completed ? (
                          <CheckCircle className="h-5 w-5 text-success" />
                        ) : (
                          <Circle className="h-5 w-5 text-text-muted hover:text-primary transition-colors" />
                        )}
                      </button>
                      <button
                        onClick={(e) => toggleBookmark(q._id, e)}
                        className="shrink-0 p-1 rounded-md hover:bg-surface-soft text-text-muted hover:text-primary transition-colors"
                        aria-label={q.bookmarked ? 'Remove bookmark' : 'Add bookmark'}
                      >
                        {q.bookmarked ? (
                          <BookmarkCheck className="h-4 w-4 text-primary fill-primary/20" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 mt-3">
                      <h3
                        className={cn(
                          'text-body font-semibold text-text-primary line-clamp-2',
                          q.completed && 'text-text-muted line-through',
                        )}
                      >
                        {q.title}
                      </h3>
                      <p className="text-body-sm text-text-secondary mt-1.5 line-clamp-3">
                        {q.description}
                      </p>
                    </div>

                    {/* Badges */}
                    <div className="flex items-center flex-wrap gap-1.5 mt-4 pt-3 border-t border-border/50">
                      <DifficultyBadge difficulty={q.difficulty} />
                      <Badge variant="outline">{q.topic}</Badge>
                      {q.company && (
                        <Badge variant="default" size="sm">
                          <Building2 className="h-3 w-3 mr-1" />
                          {q.company}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Bottom Quick Action Bar */}
                  <div className="px-4 py-2.5 bg-surface-soft/40 border-t border-border flex items-center justify-between text-caption">
                    <span className="text-text-muted flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      Model Answer
                    </span>
                    <span className="text-primary font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      Practice &rarr;
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : isGlobalFilterActive ? (
        /* ────────────────────────────────────────────────────────────────── */
        /* CASE B: GLOBAL SEARCH / FILTER OVERLAY                            */
        /* ────────────────────────────────────────────────────────────────── */
        <div className="space-y-5 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
            <div>
              <h1 className="text-heading-2 text-text-primary">Search & Filter Results</h1>
              <p className="text-body-sm text-text-secondary mt-0.5">
                {searchQuery ? `Matching "${searchQuery}"` : `Filtered by ${activeTabFilter}`} across all subjects
                {' • '}
                <strong className="text-text-primary">{globalFilteredQuestions.length}</strong> questions found
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => {
                setSearchQuery('');
                setActiveTabFilter('all');
                setDifficultyFilter('');
              }}
            >
              Back to Subject Directory
            </Button>
          </div>

          {/* Search bar & filter pills */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Search by topic, concept, tag, or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <Dropdown
              label=""
              placeholder="All Difficulties"
              options={[
                { value: '', label: 'All Difficulties' },
                { value: 'Easy', label: 'Easy' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Hard', label: 'Hard' },
              ]}
              value={difficultyFilter}
              onChange={setDifficultyFilter}
              className="w-full sm:w-44"
            />
          </div>

          {globalFilteredQuestions.length === 0 ? (
            <EmptyState
              title="No questions found"
              description="No questions match your current search or status filter."
              action={{
                label: 'Clear search and return to subjects',
                onClick: () => {
                  setSearchQuery('');
                  setActiveTabFilter('all');
                  setDifficultyFilter('');
                },
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {globalFilteredQuestions.map((q) => (
                <Card
                  key={q._id}
                  variant="interactive"
                  padding="none"
                  className="h-full border-border hover:border-border-strong flex flex-col justify-between"
                  onClick={() => handleOpenQuestion(q, 'explanation')}
                >
                  <div className="p-4 flex flex-col flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={(e) => toggleComplete(q._id, e)}
                        className="mt-0.5 shrink-0 focus:outline-none"
                        aria-label={q.completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {q.completed ? (
                          <CheckCircle className="h-5 w-5 text-success" />
                        ) : (
                          <Circle className="h-5 w-5 text-text-muted hover:text-primary transition-colors" />
                        )}
                      </button>
                      <button
                        onClick={(e) => toggleBookmark(q._id, e)}
                        className="shrink-0 p-1 rounded-md hover:bg-surface-soft text-text-muted hover:text-primary transition-colors"
                        aria-label={q.bookmarked ? 'Remove bookmark' : 'Add bookmark'}
                      >
                        {q.bookmarked ? (
                          <BookmarkCheck className="h-4 w-4 text-primary fill-primary/20" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div className="flex-1 min-w-0 mt-3">
                      <h3
                        className={cn(
                          'text-body font-semibold text-text-primary line-clamp-2',
                          q.completed && 'text-text-muted line-through',
                        )}
                      >
                        {q.title}
                      </h3>
                      <p className="text-body-sm text-text-secondary mt-1.5 line-clamp-3">
                        {q.description}
                      </p>
                    </div>

                    <div className="flex items-center flex-wrap gap-1.5 mt-4 pt-3 border-t border-border/50">
                      <DifficultyBadge difficulty={q.difficulty} />
                      <Badge variant="outline">{q.category}</Badge>
                      <Badge variant="outline">{q.topic}</Badge>
                      {q.company && (
                        <Badge variant="default" size="sm">
                          <Building2 className="h-3 w-3 mr-1" />
                          {q.company}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-2.5 bg-surface-soft/40 border-t border-border flex items-center justify-between text-caption">
                    <span className="text-text-muted flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      Model Answer
                    </span>
                    <span className="text-primary font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      Practice &rarr;
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ────────────────────────────────────────────────────────────────── */
        /* CASE C: SUBJECT DIRECTORY (DEFAULT QUESTION BANK LANDING PAGE)     */
        /* ────────────────────────────────────────────────────────────────── */
        <div className="space-y-6 animate-fade-in">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-heading-1 text-text-primary">Question Bank</h1>
              <p className="text-body text-text-secondary mt-1">
                Browse questions by subject. Select a subject below to explore its questions, study model answers, and practice with instant AI feedback.
              </p>
            </div>
          </div>

          {/* Top Search & Filter Bar */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input
                  placeholder="Search across all subjects by concept, tag, company (e.g. React, SQL, Amazon)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-4 w-4" />}
                />
              </div>
            </div>

            {/* Quick Access Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-body-sm">
              <button
                onClick={() => setActiveTabFilter('all')}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg font-medium transition-all shrink-0',
                  activeTabFilter === 'all'
                    ? 'bg-primary text-white shadow-soft'
                    : 'bg-surface-soft text-text-secondary hover:text-text-primary hover:bg-surface-soft/80',
                )}
              >
                All Subjects ({categories.length} Subjects • {totalQuestionsCount} Questions)
              </button>
              <button
                onClick={() => setActiveTabFilter('bookmarked')}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 shrink-0',
                  activeTabFilter === 'bookmarked'
                    ? 'bg-primary text-white shadow-soft'
                    : 'bg-surface-soft text-text-secondary hover:text-text-primary hover:bg-surface-soft/80',
                )}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Bookmarked ({bookmarkedCount})
              </button>
              <button
                onClick={() => setActiveTabFilter('completed')}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 shrink-0',
                  activeTabFilter === 'completed'
                    ? 'bg-primary text-white shadow-soft'
                    : 'bg-surface-soft text-text-secondary hover:text-text-primary hover:bg-surface-soft/80',
                )}
              >
                <CheckCircle className="h-3.5 w-3.5" />
                Completed ({completedCount})
              </button>
              <button
                onClick={() => setActiveTabFilter('uncompleted')}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg font-medium transition-all shrink-0',
                  activeTabFilter === 'uncompleted'
                    ? 'bg-primary text-white shadow-soft'
                    : 'bg-surface-soft text-text-secondary hover:text-text-primary hover:bg-surface-soft/80',
                )}
              >
                Needs Practice ({totalQuestionsCount - completedCount})
              </button>
            </div>
          </div>

          {/* Subjects Directory Grid (No direct questions list) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pt-1">
            {subjectCards.map((subj) => {
              const meta = getSubjectMeta(subj.category);
              const pct = subj.total > 0 ? Math.round((subj.completed / subj.total) * 100) : 0;
              return (
                <Card
                  key={subj.category}
                  variant="interactive"
                  padding="none"
                  className="group relative overflow-hidden border-border hover:border-border-strong flex flex-col justify-between transition-all duration-300 hover:shadow-card-hover hover:-translate-y-0.5"
                  onClick={() => handleSelectSubject(subj.category)}
                >
                  {/* Subtle decorative gradient glow at top */}
                  <div
                    className={cn(
                      'absolute inset-x-0 top-0 h-28 bg-gradient-to-b opacity-50 pointer-events-none transition-opacity group-hover:opacity-100',
                      meta.gradient,
                    )}
                  />

                  <div className="p-5 flex flex-col flex-1 relative z-10">
                    {/* Top row: Icon and count */}
                    <div className="flex items-start justify-between mb-3.5">
                      <div className="w-12 h-12 rounded-xl bg-surface-soft border border-border flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform duration-200">
                        {meta.icon}
                      </div>
                      <span className={cn('px-2.5 py-1 rounded-md text-caption font-semibold border', meta.badgeColor)}>
                        {subj.total} {subj.total === 1 ? 'Question' : 'Questions'}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <h3 className="text-heading-3 font-semibold text-text-primary group-hover:text-primary transition-colors mb-1.5">
                      {subj.category}
                    </h3>
                    <p className="text-body-sm text-text-secondary leading-relaxed line-clamp-2 mb-4">
                      {meta.desc}
                    </p>

                    {/* Difficulty breakdown chips */}
                    <div className="flex items-center gap-2 mt-auto text-caption">
                      {subj.easy > 0 && (
                        <span className="px-2 py-0.5 rounded bg-success/10 text-success font-medium border border-success/20">
                          {subj.easy} Easy
                        </span>
                      )}
                      {subj.medium > 0 && (
                        <span className="px-2 py-0.5 rounded bg-warning/10 text-warning font-medium border border-warning/20">
                          {subj.medium} Med
                        </span>
                      )}
                      {subj.hard > 0 && (
                        <span className="px-2 py-0.5 rounded bg-error/10 text-error font-medium border border-error/20">
                          {subj.hard} Hard
                        </span>
                      )}
                    </div>

                    {/* Progress bar */}
                    <div className="mt-4 pt-3 border-t border-border/50">
                      <div className="flex items-center justify-between text-caption mb-1.5">
                        <span className="text-text-muted font-medium">Topic Mastery</span>
                        <span className="text-text-secondary font-semibold">
                          {subj.completed}/{subj.total} completed ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface-soft overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card footer CTA */}
                  <div className="px-5 py-3 bg-surface-soft/60 border-t border-border flex items-center justify-between text-body-sm font-medium text-text-secondary group-hover:text-primary transition-colors">
                    <span>Explore {subj.category} Questions</span>
                    <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────── */}
      {/* Model Answer & "Practice this Question" Modal                     */}
      {/* ────────────────────────────────────────────────────────────────── */}
      {selectedQuestion && (
        <Modal
          isOpen={!!selectedQuestion}
          onClose={handleCloseModal}
          title={selectedQuestion.title}
          size="lg"
        >
          <div className="space-y-4">
            {/* Meta tags */}
            <div className="flex items-center gap-2 flex-wrap pb-2 border-b border-border">
              <DifficultyBadge difficulty={selectedQuestion.difficulty} />
              <Badge variant="outline">{selectedQuestion.category}</Badge>
              <Badge variant="outline">{selectedQuestion.topic}</Badge>
              {selectedQuestion.company && (
                <Badge variant="default" size="sm">
                  <Building2 className="h-3 w-3 mr-1" />
                  {selectedQuestion.company}
                </Badge>
              )}
            </div>

            {/* Question prompt */}
            <div className="p-3.5 rounded-xl bg-surface-soft/60 border border-border">
              <p className="text-caption font-semibold uppercase text-text-muted tracking-wider mb-1">
                Question Prompt:
              </p>
              <p className="text-body text-text-primary whitespace-pre-line">
                {selectedQuestion.description}
              </p>
            </div>

            {/* Mode Switcher Buttons */}
            <div className="flex items-center gap-2 border-b border-border pb-2 text-body-sm">
              <button
                type="button"
                onClick={() => setModalMode('explanation')}
                className={cn(
                  'px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5',
                  modalMode === 'explanation'
                    ? 'bg-primary text-white shadow-soft'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-soft',
                )}
              >
                <BookOpen className="h-4 w-4" />
                Model Answer & Explanation
              </button>
              <button
                type="button"
                onClick={() => setModalMode('practice')}
                className={cn(
                  'px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5',
                  modalMode === 'practice'
                    ? 'bg-primary text-white shadow-soft'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-soft',
                )}
              >
                <Brain className="h-4 w-4" />
                Practice & AI Evaluation
              </button>
            </div>

            {/* Mode 1: Model Answer & Explanation */}
            {modalMode === 'explanation' && (
              <div className="space-y-4 animate-fade-in">
                {selectedQuestion.answer ? (
                  <div className="space-y-2">
                    <p className="text-caption font-semibold uppercase text-text-muted tracking-wider flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      Model Answer:
                    </p>
                    <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-body text-text-primary whitespace-pre-line leading-relaxed">
                      {selectedQuestion.answer}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-surface-soft border border-border text-body-sm text-text-secondary">
                    Practice answering this question to test your knowledge. Artem AI will evaluate your response on technical correctness, completeness, and communication depth.
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-surface-soft/40 border border-border text-caption text-text-secondary space-y-1">
                  <p className="font-semibold text-text-primary">What Evaluators Look For:</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Clear definition of core architectural and algorithmic primitives.</li>
                    <li>Concrete examples demonstrating practical experience vs textbook memorization.</li>
                    <li>Addressing edge cases, scalability tradeoffs, and performance considerations.</li>
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => toggleComplete(selectedQuestion._id)}
                    className="flex items-center gap-2 text-body-sm font-medium text-text-secondary hover:text-text-primary"
                  >
                    {localState[selectedQuestion._id]?.completed ? (
                      <>
                        <CheckCircle className="h-4 w-4 text-success" />
                        <span>Marked as Completed</span>
                      </>
                    ) : (
                      <>
                        <Circle className="h-4 w-4" />
                        <span>Mark as Mastered</span>
                      </>
                    )}
                  </button>

                  <Button
                    variant="gradient"
                    size="sm"
                    onClick={() => setModalMode('practice')}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Practice This Question Now
                  </Button>
                </div>
              </div>
            )}

            {/* Mode 2: Interactive Practice Workspace */}
            {modalMode === 'practice' && (
              <div className="space-y-4 animate-fade-in">
                <form onSubmit={handleSubmitPractice} className="space-y-3">
                  <div>
                    <label className="block text-body-sm font-medium text-text-primary mb-1">
                      Your Response:
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={practiceAnswer}
                      onChange={(e) => setPracticeAnswer(e.target.value)}
                      placeholder="Type your explanation as you would in a real interview..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-soft border border-border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary text-body-sm resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-caption text-text-muted">
                      Evaluates correctness, communication, and technical depth.
                    </span>
                    <Button
                      type="submit"
                      variant="gradient"
                      size="sm"
                      isLoading={practiceMutation.isPending}
                      disabled={!practiceAnswer.trim()}
                      leftIcon={<Sparkles className="h-4 w-4" />}
                    >
                      Evaluate Answer
                    </Button>
                  </div>
                </form>

                {/* AI Evaluation Result */}
                {practiceEvaluation && (
                  <div className="p-4 rounded-xl bg-surface-soft/80 border border-primary/20 space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AIBadge />
                        <span className="text-body font-semibold text-text-primary">
                          AI Evaluation Score:
                        </span>
                      </div>
                      <span className="text-heading-3 font-bold text-primary">
                        {practiceEvaluation.overallScore}/100
                      </span>
                    </div>

                    {/* Dimensions */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-caption">
                      <div className="bg-surface p-2 rounded-lg border border-border">
                        <span className="text-text-muted block">Correctness</span>
                        <span className="font-bold text-text-primary">
                          {practiceEvaluation.dimensions.correctness}%
                        </span>
                      </div>
                      <div className="bg-surface p-2 rounded-lg border border-border">
                        <span className="text-text-muted block">Depth</span>
                        <span className="font-bold text-text-primary">
                          {practiceEvaluation.dimensions.technicalDepth}%
                        </span>
                      </div>
                      <div className="bg-surface p-2 rounded-lg border border-border">
                        <span className="text-text-muted block">Clarity</span>
                        <span className="font-bold text-text-primary">
                          {practiceEvaluation.dimensions.communication}%
                        </span>
                      </div>
                      <div className="bg-surface p-2 rounded-lg border border-border">
                        <span className="text-text-muted block">Completeness</span>
                        <span className="font-bold text-text-primary">
                          {practiceEvaluation.dimensions.completeness}%
                        </span>
                      </div>
                    </div>

                    {/* Strengths & Weaknesses */}
                    <div className="space-y-2 text-caption">
                      {practiceEvaluation.strengths.length > 0 && (
                        <div>
                          <span className="font-semibold text-success block">Strengths:</span>
                          <ul className="list-disc pl-4 text-text-secondary space-y-0.5">
                            {practiceEvaluation.strengths.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {practiceEvaluation.weaknesses.length > 0 && (
                        <div>
                          <span className="font-semibold text-warning block">Areas to Improve:</span>
                          <ul className="list-disc pl-4 text-text-secondary space-y-0.5">
                            {practiceEvaluation.weaknesses.map((w, i) => (
                              <li key={i}>{w}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {practiceEvaluation.improvedAnswer && (
                        <div>
                          <span className="font-semibold text-primary block">Recommended Phrasing:</span>
                          <p className="text-text-primary bg-surface p-2.5 rounded-lg border border-border italic mt-1">
                            "{practiceEvaluation.improvedAnswer}"
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default QuestionBank;
