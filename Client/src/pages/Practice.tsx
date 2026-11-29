import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge, DifficultyBadge, AIBadge } from '@/components/ui/Badge';
import { SkeletonCard } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import {
  Code2, Globe, Layers, Database, Cpu, Users, ChevronRight, Sparkles, BookOpen,
  ArrowLeft, Search, CheckCircle, Circle, Brain, Send,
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
  primary: 'bg-primary/10 text-primary',
  cyan: 'bg-cyan/10 text-cyan',
  sky: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  info: 'bg-info/10 text-info',
};

// Category configuration for icons and colors
const categoryConfig: Record<string, { icon: string; color: string }> = {
  'DSA': { icon: 'code', color: 'primary' },
  'Web Development': { icon: 'globe', color: 'cyan' },
  'System Design': { icon: 'layers', color: 'sky' },
  'DBMS': { icon: 'database', color: 'success' },
  'OOP': { icon: 'cpu', color: 'warning' },
  'HR': { icon: 'users', color: 'info' },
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

  // Interactive drill state when inside a category
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [selectedQuestion, setSelectedQuestion] = useState<QuestionItem | null>(null);
  const [modalMode, setModalMode] = useState<'practice' | 'explanation'>('practice');
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [practiceEvaluation, setPracticeEvaluation] = useState<PracticeEvaluation | null>(null);

  // Fetch all questions to aggregate by category & display category drills
  const { data: questionsData, isLoading } = useQuery({
    queryKey: ['questions', 'all'],
    queryFn: async () => {
      const res = await api.get('/questions?limit=500');
      return res.data;
    },
  });

  // Fetch progress for completion tracking
  const { data: progressData } = useQuery({
    queryKey: ['progress'],
    queryFn: async () => {
      const res = await api.get('/progress');
      return res.data;
    },
  });

  // AI Practice Evaluation Mutation
  const practiceMutation = useMutation({
    mutationFn: async ({ questionId, answer }: { questionId: string; answer: string }) => {
      const res = await api.post(`/questions/${questionId}/practice`, { answer });
      return res.data;
    },
    onSuccess: (data) => {
      setPracticeEvaluation(data.data.evaluation);
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      queryClient.invalidateQueries({ queryKey: ['progress'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('Evaluation Ready', `Scored ${data.data.score}/100 on your practice answer.`);
    },
    onError: () => {
      toast.error('Evaluation Failed', 'Could not evaluate your practice answer. Please try again.');
    },
  });

  // Toggle completed state mutation
  const toggleCompleteMutation = useMutation({
    mutationFn: async (questionId: string) => {
      const res = await api.post(`/questions/${questionId}/toggle-completed`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      queryClient.invalidateQueries({ queryKey: ['progress'] });
    },
    onError: () => {
      toast.error('Action Failed', 'Could not update completion status.');
    },
  });

  const questions: QuestionItem[] = questionsData?.data || [];
  const progressByTopic = (progressData?.data?.byTopic || []).reduce((acc: Record<string, any>, p: any) => {
    acc[p.topic] = p;
    return acc;
  }, {});

  // Aggregate questions by category
  const categoryMap = new Map<string, { topics: Set<string>; total: number; completed: number }>();
  for (const q of questions) {
    const cat = q.category || 'Other';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { topics: new Set(), total: 0, completed: 0 });
    }
    const entry = categoryMap.get(cat)!;
    entry.total++;
    if (q.completed) entry.completed++;
    if (q.topic) entry.topics.add(q.topic);
  }

  // Merge default categories with dynamic categories found in questions
  const allCategoryNames = new Set([
    ...DEFAULT_CATEGORIES.map((c) => c.name),
    ...Array.from(categoryMap.keys()),
  ]);

  const categories = Array.from(allCategoryNames).map((name) => {
    const dynamicData = categoryMap.get(name);
    const defaultData = DEFAULT_CATEGORIES.find((c) => c.name === name);
    const cfg = categoryConfig[name] || { icon: defaultData?.icon || 'book', color: defaultData?.color || 'primary' };
    const completed = dynamicData?.completed || progressByTopic[name]?.questionsCorrect || 0;
    const dynamicTopics = dynamicData ? Array.from(dynamicData.topics) : [];
    const topics = dynamicTopics.length > 0 ? dynamicTopics : (defaultData?.topics || []);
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

  const handleOpenQuestion = (q: QuestionItem, mode: 'practice' | 'explanation' = 'practice') => {
    setSelectedQuestion(q);
    setModalMode(mode);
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

  // Filtered drills for the selected category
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

  // ------------------------------------------------------------------
  // View A: Specific Category Drill Workspace (/practice?category=...)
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <button
              onClick={() => {
                setSearchParams({});
                setSearchQuery('');
                setDifficultyFilter('');
              }}
              className="inline-flex items-center gap-1.5 text-body-sm font-medium text-text-secondary hover:text-primary transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Practice</span>
            </button>

            <div className="flex items-center gap-3">
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', colorMap[catColor])}>
                {iconMap[catIcon]}
              </div>
              <div>
                <h1 className="text-heading-1 text-text-primary">{selectedCategory} Practice</h1>
                <p className="text-body-sm text-text-secondary">
                  Practice concept explanations with instant AI rubric evaluation
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {selectedCategory === 'DSA' && (
              <Link to="/coding">
                <Button variant="secondary" leftIcon={<Code2 className="h-4 w-4" />}>
                  Coding Arena
                </Button>
              </Link>
            )}
            <Link to={voiceInterviewLink}>
              <Button variant="gradient" leftIcon={<Sparkles className="h-4 w-4" />}>
                Live {selectedCategory} Interview
              </Button>
            </Link>
          </div>
        </div>

        {/* Filters Bar */}
        <Card padding="sm" className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <Input
              placeholder={`Search ${selectedCategory} topics or prompts...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-text-muted" />}
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {['', 'Easy', 'Medium', 'Hard'].map((diff) => (
              <button
                key={diff || 'All'}
                onClick={() => setDifficultyFilter(diff)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-caption font-medium transition-colors border',
                  difficultyFilter === diff
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-soft text-text-secondary border-border hover:text-text-primary',
                )}
              >
                {diff || 'All Levels'}
              </button>
            ))}
          </div>
        </Card>

        {/* Category Prompts List */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : categoryQuestions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categoryQuestions.map((q) => (
              <Card key={q._id} variant="interactive" className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <DifficultyBadge difficulty={q.difficulty} />
                      {q.topic && <Badge variant="outline" size="sm">{q.topic}</Badge>}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompleteMutation.mutate(q._id)}
                      className="text-text-muted hover:text-success transition-colors shrink-0"
                      title={q.completed ? 'Completed' : 'Mark as completed'}
                    >
                      {q.completed ? (
                        <CheckCircle className="h-5 w-5 text-success" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  <h3 className="text-body font-semibold text-text-primary mb-1.5">{q.title}</h3>
                  <p className="text-body-sm text-text-secondary line-clamp-2">{q.description}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => handleOpenQuestion(q, 'explanation')}
                    className="text-caption font-medium text-text-secondary hover:text-primary transition-colors"
                  >
                    View Reference Answer
                  </button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenQuestion(q, 'practice')}
                    leftIcon={<Brain className="h-3.5 w-3.5" />}
                  >
                    Practice &rarr;
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title={`Practice ${selectedCategory} with Live AI`}
            description="No filtered written drills match right now. Start a real-time conversational AI interview or clear your search filters."
            action={
              <div className="flex items-center gap-3">
                {(searchQuery || difficultyFilter) && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearchQuery('');
                      setDifficultyFilter('');
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
                <Link to={voiceInterviewLink}>
                  <Button variant="gradient" leftIcon={<Sparkles className="h-4 w-4" />}>
                    Start {selectedCategory} AI Session
                  </Button>
                </Link>
              </div>
            }
          />
        )}

        {/* Interactive Practice Modal */}
        <Modal
          isOpen={!!selectedQuestion}
          onClose={() => {
            setSelectedQuestion(null);
            setPracticeEvaluation(null);
            setPracticeAnswer('');
          }}
          title={selectedQuestion?.title || 'Topic Practice'}
          size="lg"
        >
          {selectedQuestion && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <DifficultyBadge difficulty={selectedQuestion.difficulty} />
                {selectedQuestion.topic && <Badge variant="outline">{selectedQuestion.topic}</Badge>}
                <AIBadge />
              </div>

              <p className="text-body-sm text-text-secondary leading-relaxed bg-surface-soft p-3.5 rounded-xl border border-border">
                {selectedQuestion.description}
              </p>

              {/* Mode Switcher */}
              <div className="flex items-center gap-2 border-b border-border pb-2">
                <button
                  type="button"
                  onClick={() => setModalMode('practice')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors',
                    modalMode === 'practice'
                      ? 'bg-primary/10 text-primary'
                      : 'text-text-muted hover:text-text-primary',
                  )}
                >
                  Practice &amp; AI Evaluation
                </button>
                <button
                  type="button"
                  onClick={() => setModalMode('explanation')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors',
                    modalMode === 'explanation'
                      ? 'bg-primary/10 text-primary'
                      : 'text-text-muted hover:text-text-primary',
                  )}
                >
                  Reference Answer
                </button>
              </div>

              {modalMode === 'practice' ? (
                <div className="space-y-4">
                  <form onSubmit={handleSubmitPractice} className="space-y-3">
                    <textarea
                      rows={5}
                      value={practiceAnswer}
                      onChange={(e) => setPracticeAnswer(e.target.value)}
                      placeholder="Write your technical explanation or structured answer here..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-surface-soft border border-border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary text-body-sm resize-y"
                    />
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        variant="gradient"
                        isLoading={practiceMutation.isPending}
                        disabled={!practiceAnswer.trim()}
                        leftIcon={<Send className="h-4 w-4" />}
                      >
                        Evaluate Answer with AI
                      </Button>
                    </div>
                  </form>

                  {practiceEvaluation && (
                    <div className="space-y-3 pt-3 border-t border-border">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-primary/10 border border-primary/20">
                        <span className="text-body-sm font-semibold text-text-primary">Overall Practice Score</span>
                        <span className="text-heading-3 font-bold text-primary">
                          {practiceEvaluation.overallScore}/100
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                        <div className="p-2 rounded-lg bg-surface-soft border border-border">
                          <span className="text-[11px] text-text-muted block">Correctness</span>
                          <span className="text-body-sm font-bold text-text-primary">
                            {practiceEvaluation.dimensions.correctness}%
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-surface-soft border border-border">
                          <span className="text-[11px] text-text-muted block">Tech Depth</span>
                          <span className="text-body-sm font-bold text-text-primary">
                            {practiceEvaluation.dimensions.technicalDepth}%
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-surface-soft border border-border">
                          <span className="text-[11px] text-text-muted block">Clarity</span>
                          <span className="text-body-sm font-bold text-text-primary">
                            {practiceEvaluation.dimensions.communication}%
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-surface-soft border border-border">
                          <span className="text-[11px] text-text-muted block">Completeness</span>
                          <span className="text-body-sm font-bold text-text-primary">
                            {practiceEvaluation.dimensions.completeness}%
                          </span>
                        </div>
                      </div>

                      {practiceEvaluation.improvedAnswer && (
                        <div className="p-3 rounded-xl bg-surface-soft border border-border text-caption text-text-secondary">
                          <strong className="text-text-primary block mb-1">Suggested Model Refinement:</strong>
                          {practiceEvaluation.improvedAnswer}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-surface-soft border border-border text-body-sm text-text-secondary leading-relaxed">
                    {selectedQuestion.answer || 'No reference answer recorded for this prompt yet. Use Practice mode for an AI-generated model answer.'}
                  </div>
                  <div className="flex justify-end">
                    <Button variant="primary" size="sm" onClick={() => setModalMode('practice')}>
                      Practice This Topic Now
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Modal>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // View B: Default Practice Category Cards Grid (/practice)
  // ------------------------------------------------------------------
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="workspace-heading text-text-primary">Practice</h1>
          <p className="text-body text-text-secondary mt-1">Choose a topic area to practice and improve your skills</p>
        </div>
        <Link to="/ai-interview" className="hidden sm:inline-flex">
          <Button variant="gradient" leftIcon={<Sparkles className="h-4 w-4" />}>
            Quick AI Interview
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))
        ) : categories.length > 0 ? (
          categories.map((cat) => (
<<<<<<< HEAD
            <Link key={cat.id} to={`/practice?category=${encodeURIComponent(cat.name)}`}>
              <Card variant="interactive" padding="none" className="group">
=======
            <Link key={cat.id} to={`/questions?category=${encodeURIComponent(cat.name)}`}>
              <Card variant="interactive" padding="none" className="directory-item group">
>>>>>>> 282a04d (Enhance ARTEM AI UI and interview experience)
                <div className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className={cn('w-10 h-10 rounded-md flex items-center justify-center', colorMap[cat.color])}>
                      {iconMap[cat.icon]}
                    </div>
                    <ChevronRight className="h-4 w-4 text-text-muted group-hover:text-text-primary group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h3 className="text-heading-3 text-text-primary mb-1">{cat.name}</h3>
                  <p className="text-body-sm text-text-secondary mb-4">
                    {cat.completed} of {cat.totalQuestions} completed
                  </p>
                  <ProgressBar
                    value={cat.completed}
                    max={cat.totalQuestions}
                    size="sm"
                    color={`var(--${cat.color})`}
                  />
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {cat.topics.slice(0, 4).map((topic) => (
                      <Badge key={topic} variant="outline" size="sm">{topic}</Badge>
                    ))}
                    {cat.topics.length > 4 && (
                      <Badge variant="outline" size="sm">+{cat.topics.length - 4}</Badge>
                    )}
                  </div>
                </div>
              </Card>
            </Link>
          ))
        ) : (
          <div className="col-span-full">
            <EmptyState
              title="No Practice Categories Found"
              description="Practice categories will appear here once topics are populated."
              action={
                <Link to="/ai-interview">
                  <Button variant="primary" size="md">
                    Start AI Interview
                  </Button>
                </Link>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default Practice;
