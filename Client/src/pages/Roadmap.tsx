import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { cn, getReadinessClass } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import { AIBadge, Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import {
  CheckCircle,
  Circle,
  Sparkles,
  FileText,
  Clock,
  Target,
  ExternalLink,
  Code,
  Briefcase,
  RefreshCw,
  AlertCircle,
  Sliders,
  ChevronDown,
  ChevronUp,
  Brain,
  Layers,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface IRoadmapTask {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  completed: boolean;
  completionCriteria: string;
  practiceArena?: 'questions' | 'coding' | 'interview' | 'resume';
  practiceQuery?: string;
  resourceLinks: Array<{ label: string; url: string }>;
}

interface IRoadmapWeek {
  weekNumber: number;
  focusTitle: string;
  focusSummary: string;
  targetSkills: string[];
  tasks: IRoadmapTask[];
}

interface ISkillGap {
  skill: string;
  category: string;
  importance: 'Critical' | 'High' | 'Medium';
  currentProficiency: 'Missing Evidence' | 'Developing' | 'Practicing' | 'Proficient';
  evidenceReason: string;
}

interface IRoadmapData {
  _id: string;
  userId: string;
  targetRole: string;
  targetJobDescription?: string;
  skillGaps: ISkillGap[];
  weeks: IRoadmapWeek[];
  totalTasks: number;
  completedTasks: number;
  overallProgress: number;
  lastGeneratedAt: string;
  evidenceSnapshot: {
    resumeId?: string;
    resumeScore?: number;
    interviewsCount: number;
    averageInterviewScore: number;
    codingSolved: number;
    practiceQuestionsAttempted: number;
  };
}

const importanceStyles: Record<string, string> = {
  Critical: 'bg-error/10 text-error border-error/20',
  High: 'bg-warning/10 text-warning border-warning/20',
  Medium: 'bg-primary/10 text-primary border-primary/20',
};

const proficiencyStyles: Record<string, string> = {
  'Missing Evidence': 'bg-surface-soft text-text-muted border-border',
  Developing: 'bg-warning/10 text-warning border-warning/20',
  Practicing: 'bg-cyan/10 text-cyan border-cyan/20',
  Proficient: 'bg-success/10 text-success border-success/20',
};

const categoryStyles: Record<string, string> = {
  DSA: 'bg-cyan/10 text-cyan border-cyan/20',
  'System Design': 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  Backend: 'bg-primary/10 text-primary border-primary/20',
  Frontend: 'bg-info/10 text-info border-info/20',
  Database: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  DevOps: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  Technical: 'bg-primary/10 text-primary border-primary/20',
  HR: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
};

const arenaConfig: Record<string, { label: string; icon: React.ReactNode; link: string; color: string }> = {
  coding: {
    label: 'Solve in Coding Arena',
    icon: <Code className="h-3.5 w-3.5" />,
    link: '/coding',
    color: 'text-cyan border-cyan/30 hover:bg-cyan/10',
  },
  questions: {
    label: 'Practice in Question Bank',
    icon: <Brain className="h-3.5 w-3.5" />,
    link: '/questions',
    color: 'text-primary border-primary/30 hover:bg-primary/10',
  },
  interview: {
    label: 'Launch AI Mock Interview',
    icon: <Sparkles className="h-3.5 w-3.5 text-ai-text" />,
    link: '/ai-interview',
    color: 'text-primary border-primary/30 hover:bg-primary/10',
  },
  resume: {
    label: 'Review in Resume Analyzer',
    icon: <FileText className="h-3.5 w-3.5" />,
    link: '/resume',
    color: 'text-success border-success/30 hover:bg-success/10',
  },
};

const Roadmap: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  // Role & Job Description Modal State
  const [isCustomizeModalOpen, setIsCustomizeModalOpen] = useState(false);
  const [targetRoleInput, setTargetRoleInput] = useState(user?.targetRole || 'Full Stack Developer');
  const [jobDescriptionInput, setJobDescriptionInput] = useState('');

  // Collapsible weeks state (all expanded by default)
  const [expandedWeeks, setExpandedWeeks] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
  });

  const toggleWeek = (weekNumber: number) => {
    setExpandedWeeks((prev) => ({
      ...prev,
      [weekNumber]: !prev[weekNumber],
    }));
  };

  // Fetch roadmap data
  const { data: roadmapResponse, isLoading, isError } = useQuery({
    queryKey: ['roadmap'],
    queryFn: async () => {
      const res = await api.get('/roadmap');
      return res.data;
    },
  });

  const roadmap: IRoadmapData | null = roadmapResponse?.data || null;
  const hasNewPerformanceData: boolean = !!roadmapResponse?.hasNewPerformanceData;
  const currentEvidence = roadmapResponse?.currentEvidence || null;

  // Toggle Task Completion Mutation
  const toggleTaskMutation = useMutation({
    mutationFn: async ({ taskId, completed }: { taskId: string; completed: boolean }) => {
      const res = await api.patch(`/roadmap/tasks/${taskId}`, { completed });
      return res.data;
    },
    onMutate: async ({ taskId, completed }) => {
      await queryClient.cancelQueries({ queryKey: ['roadmap'] });
      const previous = queryClient.getQueryData<any>(['roadmap']);

      if (previous?.data?.weeks) {
        const updatedWeeks = previous.data.weeks.map((w: IRoadmapWeek) => ({
          ...w,
          tasks: w.tasks.map((t) => (t.id === taskId ? { ...t, completed } : t)),
        }));
        const total = updatedWeeks.reduce((acc: number, w: IRoadmapWeek) => acc + w.tasks.length, 0);
        const done = updatedWeeks.reduce(
          (acc: number, w: IRoadmapWeek) => acc + w.tasks.filter((t) => t.completed).length,
          0,
        );
        const progress = total > 0 ? Math.round((done / total) * 100) : 0;

        queryClient.setQueryData(['roadmap'], {
          ...previous,
          data: {
            ...previous.data,
            weeks: updatedWeeks,
            completedTasks: done,
            totalTasks: total,
            overallProgress: progress,
          },
        });
      }

      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['roadmap'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['roadmap'] });
    },
  });

  // Re-generate Roadmap Mutation
  const generateRoadmapMutation = useMutation({
    mutationFn: async (payload: { targetRole: string; targetJobDescription?: string }) => {
      const res = await api.post('/roadmap/generate', payload);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['roadmap'], {
        success: true,
        data: data.data,
        hasNewPerformanceData: false,
        currentEvidence,
      });
      setIsCustomizeModalOpen(false);
    },
  });

  const handleOpenCustomize = () => {
    setTargetRoleInput(roadmap?.targetRole || user?.targetRole || 'Full Stack Developer');
    setJobDescriptionInput(roadmap?.targetJobDescription || '');
    setIsCustomizeModalOpen(true);
  };

  const handleRegenerate = () => {
    generateRoadmapMutation.mutate({
      targetRole: roadmap?.targetRole || user?.targetRole || 'Full Stack Developer',
      targetJobDescription: roadmap?.targetJobDescription || '',
    });
  };

  const handleSaveCustomize = (e: React.FormEvent) => {
    e.preventDefault();
    generateRoadmapMutation.mutate({
      targetRole: targetRoleInput.trim() || 'Full Stack Developer',
      targetJobDescription: jobDescriptionInput.trim(),
    });
  };

  // Compute total hours across remaining tasks
  const remainingHours = roadmap?.weeks
    ? roadmap.weeks.reduce(
        (sum, w) => sum + w.tasks.filter((t) => !t.completed).reduce((s, t) => s + (t.estimatedHours || 2), 0),
        0,
      )
    : 0;

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-start justify-between">
          <div>
            <div className="h-8 w-64 bg-surface-soft rounded-lg animate-pulse mb-2" />
            <div className="h-4 w-96 bg-surface-soft rounded-lg animate-pulse" />
          </div>
          <div className="h-6 w-20 bg-surface-soft rounded-lg animate-pulse" />
        </div>
        <Card padding="lg">
          <div className="h-24 bg-surface-soft rounded-lg animate-pulse" />
        </Card>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} padding="lg">
              <div className="h-32 bg-surface-soft rounded-lg animate-pulse" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (isError || !roadmap) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-heading-1 text-text-primary">Personalized Learning Roadmap</h1>
            <p className="text-body text-text-secondary mt-1">
              Could not load your roadmap. Please try generating a new one.
            </p>
          </div>
        </div>
        <Card padding="lg" className="text-center py-12">
          <AlertCircle className="h-10 w-10 text-warning mx-auto mb-3" />
          <h3 className="text-heading-3 text-text-primary mb-2">No active roadmap found</h3>
          <p className="text-body-sm text-text-secondary max-w-md mx-auto mb-6">
            Generate an evidence-based roadmap tailored to your target role and real platform activity.
          </p>
          <Button
            variant="gradient"
            onClick={() => generateRoadmapMutation.mutate({ targetRole: user?.targetRole || 'Full Stack Developer' })}
            isLoading={generateRoadmapMutation.isPending}
          >
            Generate Personalized Roadmap
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-heading-1 text-text-primary">Personalized Learning Roadmap</h1>
            <AIBadge />
            <Badge variant="outline" className="border-primary/30 text-primary bg-primary/5">
              <Briefcase className="h-3 w-3 mr-1" />
              {roadmap.targetRole}
            </Badge>
          </div>
          <p className="text-body text-text-secondary mt-1">
            Prioritized skill-gap curriculum grounded in evidence from your uploaded resume, coding submissions, and interview scores.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleOpenCustomize}
            leftIcon={<Sliders className="h-4 w-4" />}
          >
            Role & JD Target
          </Button>
          <Button
            variant="gradient"
            size="sm"
            onClick={handleRegenerate}
            isLoading={generateRoadmapMutation.isPending}
            leftIcon={<RefreshCw className={cn('h-4 w-4', generateRoadmapMutation.isPending && 'animate-spin')} />}
          >
            Refresh Plan
          </Button>
        </div>
      </div>

      {/* Dynamic Performance Update Banner */}
      {hasNewPerformanceData && (
        <div className="bg-surface border border-primary/30 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/20 text-primary shrink-0 mt-0.5">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-body-sm font-semibold text-text-primary">
                New candidate performance data detected!
              </p>
              <p className="text-caption text-text-secondary">
                You completed new mock interviews or coding problems since this roadmap was built. Click refresh to recalculate your skill gaps.
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleRegenerate}
            isLoading={generateRoadmapMutation.isPending}
            className="shrink-0"
          >
            Update Recommendations
          </Button>
        </div>
      )}

      {/* Target JD indicator if supplied */}
      {roadmap.targetJobDescription && (
        <div className="bg-surface-soft/60 border border-border p-3.5 rounded-xl flex items-center justify-between text-body-sm">
          <div className="flex items-center gap-2 overflow-hidden">
            <Briefcase className="h-4 w-4 text-primary shrink-0" />
            <span className="text-text-muted shrink-0">Target JD:</span>
            <span className="text-text-primary truncate font-medium">
              {roadmap.targetJobDescription.slice(0, 110)}...
            </span>
          </div>
          <button
            onClick={handleOpenCustomize}
            className="text-primary hover:underline text-caption font-semibold shrink-0 ml-3"
          >
            Edit JD
          </button>
        </div>
      )}

      {/* Evidence & Overall Progress Stats Card */}
      <Card padding="lg" className="border-border">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Progress gauge */}
          <div className="md:col-span-2 border-b md:border-b-0 md:border-r border-border pb-5 md:pb-0 md:pr-6">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-body font-semibold text-text-primary">Overall Roadmap Progress</p>
                <p className="text-caption text-text-muted">
                  {roadmap.completedTasks} of {roadmap.totalTasks} actionable milestones completed
                </p>
              </div>
              <span className={cn('text-heading-2 font-bold', getReadinessClass(roadmap.overallProgress))}>
                {roadmap.overallProgress}%
              </span>
            </div>
            <ProgressBar value={roadmap.overallProgress} size="md" className="mb-3" />
            <div className="flex items-center justify-between text-caption text-text-muted">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                ~{remainingHours} estimated hours remaining
              </span>
              <span>
                {roadmap.weeks.reduce((acc, w) => acc + (w.tasks.every((t) => t.completed) ? 1 : 0), 0)} of 4 weeks complete
              </span>
            </div>
          </div>

          {/* Evidence Baseline snapshot */}
          <div className="md:col-span-2 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-caption font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Grounded Candidate Evidence
              </span>
              <span className="text-caption text-text-muted">
                Last analyzed: {new Date(roadmap.lastGeneratedAt).toLocaleDateString()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-caption">
              <div className="bg-surface-soft p-2.5 rounded-lg border border-border">
                <span className="text-text-muted block">Resume Status</span>
                {roadmap.evidenceSnapshot?.resumeScore ? (
                  <span className="font-semibold text-text-primary">
                    Analyzed (Score: {roadmap.evidenceSnapshot.resumeScore}/100)
                  </span>
                ) : (
                  <Link to="/resume" className="text-primary hover:underline font-medium">
                    Upload Resume &rarr;
                  </Link>
                )}
              </div>

              <div className="bg-surface-soft p-2.5 rounded-lg border border-border">
                <span className="text-text-muted block">Mock Interviews</span>
                <span className="font-semibold text-text-primary">
                  {roadmap.evidenceSnapshot?.interviewsCount || 0} completed{' '}
                  {roadmap.evidenceSnapshot?.interviewsCount ? `(avg: ${roadmap.evidenceSnapshot.averageInterviewScore}%)` : ''}
                </span>
              </div>

              <div className="bg-surface-soft p-2.5 rounded-lg border border-border">
                <span className="text-text-muted block">Coding Arena</span>
                <span className="font-semibold text-text-primary">
                  {roadmap.evidenceSnapshot?.codingSolved || 0} problems solved
                </span>
              </div>

              <div className="bg-surface-soft p-2.5 rounded-lg border border-border">
                <span className="text-text-muted block">Question Bank Drills</span>
                <span className="font-semibold text-text-primary">
                  {roadmap.evidenceSnapshot?.practiceQuestionsAttempted || 0} questions attempted
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Skill-Gap Matrix (Ranked by Importance, Current Proficiency, and Evidence) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-heading-3 text-text-primary flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Prioritized Skill-Gap Matrix
            </h2>
            <p className="text-caption text-text-secondary mt-0.5">
              Ranked by importance for {roadmap.targetRole}, verified proficiency, and evidence observed.
            </p>
          </div>
          <span className="text-caption text-text-muted">
            {roadmap.skillGaps.length} prioritized competencies
          </span>
        </div>

        <Card padding="none" className="overflow-hidden border-border">
          <div className="divide-y divide-border">
            {roadmap.skillGaps.map((gap, index) => (
              <div
                key={index}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-surface-soft/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-surface-soft border border-border flex items-center justify-center font-bold text-caption text-text-muted shrink-0 mt-0.5">
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-body font-semibold text-text-primary">{gap.skill}</span>
                      <Badge variant="outline" className={categoryStyles[gap.category] || categoryStyles.Technical} size="sm">
                        {gap.category}
                      </Badge>
                      <Badge variant="outline" className={importanceStyles[gap.importance] || ''} size="sm">
                        {gap.importance} Priority
                      </Badge>
                      <Badge variant="outline" className={proficiencyStyles[gap.currentProficiency] || ''} size="sm">
                        {gap.currentProficiency}
                      </Badge>
                    </div>
                    <p className="text-body-sm text-text-secondary flex items-start gap-1.5">
                      <span className="text-text-muted font-medium shrink-0">Evidence:</span>
                      <span>{gap.evidenceReason}</span>
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 4-Week Actionable Plan */}
      <div className="space-y-4">
        <div>
          <h2 className="text-heading-3 text-text-primary flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            4-Week Milestone Action Plan
          </h2>
          <p className="text-caption text-text-secondary mt-0.5">
            Structured weekly milestones with estimated time, verified learning references, and measurable completion criteria.
          </p>
        </div>

        <div className="space-y-4">
          {roadmap.weeks.map((week) => {
            const isExpanded = !!expandedWeeks[week.weekNumber];
            const weekDoneTasks = week.tasks.filter((t) => t.completed).length;
            const weekTotalTasks = week.tasks.length;
            const weekProgress = weekTotalTasks > 0 ? Math.round((weekDoneTasks / weekTotalTasks) * 100) : 0;
            const isWeekComplete = weekDoneTasks === weekTotalTasks && weekTotalTasks > 0;

            return (
              <Card
                key={week.weekNumber}
                padding="none"
                className={cn('border-border overflow-hidden transition-all', isWeekComplete && 'border-success/30')}
              >
                {/* Week Header / Toggle Bar */}
                <div
                  onClick={() => toggleWeek(week.weekNumber)}
                  className="p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-surface-soft/40 transition-colors select-none"
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center font-bold text-body shrink-0 transition-colors',
                        isWeekComplete
                          ? 'bg-success/20 text-success border border-success/30'
                          : 'artem-gradient text-white',
                      )}
                    >
                      {isWeekComplete ? <CheckCircle className="h-5 w-5" /> : `W${week.weekNumber}`}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5 flex-wrap mb-1">
                        <h3 className="text-heading-3 text-text-primary truncate">{week.focusTitle}</h3>
                        {isWeekComplete && (
                          <Badge variant="outline" className="bg-success/10 text-success border-success/20">
                            Completed
                          </Badge>
                        )}
                      </div>
                      <p className="text-body-sm text-text-secondary line-clamp-1">{week.focusSummary}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="hidden sm:flex flex-col items-end gap-1 min-w-[90px]">
                      <span className="text-caption font-semibold text-text-primary">
                        {weekDoneTasks}/{weekTotalTasks} Tasks
                      </span>
                      <ProgressBar value={weekProgress} size="sm" className="w-20" />
                    </div>

                    <div className="p-1.5 rounded-lg text-text-muted hover:text-text-primary bg-surface-soft">
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </div>
                  </div>
                </div>

                {/* Collapsible Content */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-1 border-t border-border/60 space-y-4">
                    {/* Target skills tags */}
                    <div className="flex items-center gap-2 flex-wrap pt-2">
                      <span className="text-caption text-text-muted font-medium">Targeted Skills:</span>
                      {week.targetSkills.map((skill, sIdx) => (
                        <Badge key={sIdx} variant="outline" size="sm" className="bg-surface-soft text-text-secondary">
                          {skill}
                        </Badge>
                      ))}
                    </div>

                    {/* Tasks list */}
                    <div className="space-y-3">
                      {week.tasks.map((task) => {
                        const arena = task.practiceArena ? arenaConfig[task.practiceArena] : null;

                        return (
                          <div
                            key={task.id}
                            className={cn(
                              'p-4 rounded-xl border transition-all',
                              task.completed
                                ? 'bg-surface-soft/40 border-border/50 opacity-80'
                                : 'bg-surface border-border hover:border-border-strong shadow-sm',
                            )}
                          >
                            <div className="flex items-start gap-3.5">
                              {/* Completion checkbox button */}
                              <button
                                type="button"
                                onClick={() =>
                                  toggleTaskMutation.mutate({
                                    taskId: task.id,
                                    completed: !task.completed,
                                  })
                                }
                                disabled={toggleTaskMutation.isPending}
                                className="mt-0.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
                                aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
                              >
                                {task.completed ? (
                                  <CheckCircle className="h-5 w-5 text-success hover:text-success/80 transition-colors" />
                                ) : (
                                  <Circle className="h-5 w-5 text-text-muted hover:text-primary transition-colors" />
                                )}
                              </button>

                              {/* Task details */}
                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <h4
                                    className={cn(
                                      'text-body font-semibold text-text-primary',
                                      task.completed && 'line-through text-text-muted',
                                    )}
                                  >
                                    {task.title}
                                  </h4>
                                  <span className="flex items-center gap-1 text-caption text-text-muted shrink-0 bg-surface-soft px-2 py-0.5 rounded-md border border-border">
                                    <Clock className="h-3 w-3" />
                                    {task.estimatedHours} hrs
                                  </span>
                                </div>

                                <p className="text-body-sm text-text-secondary">{task.description}</p>

                                {/* Measurable Completion Criteria */}
                                <div className="bg-primary/5 border border-primary/20 rounded-lg p-2.5 flex items-start gap-2">
                                  <Target className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                                  <div className="text-caption">
                                    <span className="font-semibold text-text-primary">
                                      Measurable Completion Criteria:
                                    </span>{' '}
                                    <span className="text-text-secondary">{task.completionCriteria}</span>
                                  </div>
                                </div>

                                {/* Resource links & Direct Arena Action */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                                  <div className="flex items-center gap-3 flex-wrap">
                                    {task.resourceLinks && task.resourceLinks.length > 0 && (
                                      <div className="flex items-center gap-2 text-caption">
                                        <span className="text-text-muted">Resources:</span>
                                        {task.resourceLinks.map((link, lIdx) => (
                                          <a
                                            key={lIdx}
                                            href={link.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline inline-flex items-center gap-1 font-medium"
                                          >
                                            {link.label}
                                            <ExternalLink className="h-3 w-3" />
                                          </a>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  {arena && (
                                    <Link to={arena.link} className="shrink-0">
                                      <button
                                        type="button"
                                        className={cn(
                                          'inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-caption font-semibold border transition-all',
                                          arena.color,
                                        )}
                                      >
                                        {arena.icon}
                                        <span>{arena.label}</span>
                                        <ArrowRight className="h-3 w-3" />
                                      </button>
                                    </Link>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Customize Target Role & JD Modal */}
      <Modal
        isOpen={isCustomizeModalOpen}
        onClose={() => setIsCustomizeModalOpen(false)}
        title="Customize Target Role & Job Description"
        size="lg"
      >
        <form onSubmit={handleSaveCustomize} className="space-y-4">
          <p className="text-body-sm text-text-secondary">
            Provide your exact target position or paste a specific job description. Artem will rank missing skills and tailor weekly milestones to align with hiring expectations.
          </p>

          <div>
            <label className="block text-body-sm font-medium text-text-primary mb-1.5">
              Target Role Title
            </label>
            <input
              type="text"
              required
              value={targetRoleInput}
              onChange={(e) => setTargetRoleInput(e.target.value)}
              placeholder="e.g. Senior Backend Engineer, Full Stack Developer, DevOps Specialist"
              className="w-full px-3.5 py-2.5 rounded-lg bg-surface-soft border border-border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary text-body-sm"
            />
          </div>

          <div>
            <label className="block text-body-sm font-medium text-text-primary mb-1.5">
              Job Description / Requirements (Optional)
            </label>
            <textarea
              rows={6}
              value={jobDescriptionInput}
              onChange={(e) => setJobDescriptionInput(e.target.value)}
              placeholder="Paste the job description or requirements from LinkedIn, Greenhouse, etc. (e.g. 'Must have experience with PostgreSQL, distributed microservices, Redis caching...')"
              className="w-full px-3.5 py-2.5 rounded-lg bg-surface-soft border border-border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary text-body-sm resize-none font-mono text-caption"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsCustomizeModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="gradient"
              isLoading={generateRoadmapMutation.isPending}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              Generate Personalized Roadmap
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Roadmap;
