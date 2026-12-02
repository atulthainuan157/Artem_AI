import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { staggerContainer, fadeUp } from '@/lib/motion';
import api from '@/lib/api';
import { cn, getReadinessClass, formatTimeAgo } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { DailyStudyWidget } from '@/components/dashboard/DailyStudyWidget';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { AIBadge, Badge } from '@/components/ui/Badge';
import { CircularProgress, ProgressBar } from '@/components/ui/ProgressBar';
import { ScoreCard } from '@/components/ui/StateDisplay';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { SkeletonCard, SkeletonStat, SkeletonChart, SkeletonList } from '@/components/ui/Skeleton';
import { Modal } from '@/components/ui/Modal';
import {
  Sparkles, BookOpen, Code2, Target, TrendingUp,
  MessageSquare, FileText, ChevronRight, CheckCircle, Clock,
  Brain, Info, Sliders, AlertCircle,
} from 'lucide-react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';

const activityIcons: Record<string, React.ReactNode> = {
  interview: <MessageSquare className="h-4 w-4" />,
  coding: <Code2 className="h-4 w-4" />,
  resume: <FileText className="h-4 w-4" />,
};

function formatChartDate(dateStr: string | undefined, index: number, allDateBases?: string[]): string {
  if (!dateStr) return `Session #${index + 1}`;
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return `Session #${index + 1}`;
    const base = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (allDateBases && allDateBases.filter((x) => x === base).length > 1) {
      return `${base} (#${index + 1})`;
    }
    return base;
  } catch {
    return `Session #${index + 1}`;
  }
}

const Dashboard: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const [showReadinessModal, setShowReadinessModal] = useState(false);

  // Fetch analytics (progress + interviews + submissions)
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: async () => {
      const res = await api.get('/progress/analytics');
      return res.data;
    },
  });

  // Fetch recent interviews for activity feed
  const { data: interviewsData } = useQuery({
    queryKey: ['interviews', 'recent'],
    queryFn: async () => {
      const res = await api.get('/interviews?limit=5');
      return res.data;
    },
  });

  const analytics = analyticsData?.data || {
    questionsAttempted: 0,
    practiceQuestionsAttempted: 0,
    interviewQuestionsAnswered: 0,
    interviewsCompleted: 0,
    codingProblemsSolved: 0,
    averageInterviewScore: 0,
    preparationProgress: 0,
    readinessScore: 0,
    topicPerformance: [],
    recentInterviews: [],
  };

  // Build skill radar from topic performance data
  const skillRadarData = (analytics.topicPerformance || []).map((tp: any) => ({
    skill: tp.topic,
    score: tp.score || 0,
    fullMark: 100,
  }));

  // Build recent activity from interview data with session status validation
  const recentActivity = (interviewsData?.data || []).slice(0, 5).map((interview: any) => {
    const isExplicitlyIncomplete = interview.status === 'incomplete' || interview.status === 'abandoned';
    const isCorruptedScore = typeof interview.score !== 'number' || interview.score <= 1;
    const isIncomplete = isExplicitlyIncomplete || (interview.status !== 'completed') || (interview.status === 'completed' && isCorruptedScore);
    const scoreVal = typeof interview.score === 'number' ? interview.score : 0;

    return {
      id: interview._id,
      type: 'interview' as const,
      title: `${interview.type} Interview: ${interview.difficulty || 'Standard'}`,
      score: isIncomplete ? 0 : scoreVal,
      status: isIncomplete ? ('incomplete' as const) : ('completed' as const),
      date: interview.createdAt,
    };
  });

  // Chronological interviews for performance trend
  const chronologicalInterviews = useMemo(() => {
    return [...(analytics.recentInterviews || [])].sort(
      (a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  }, [analytics.recentInterviews]);

  const allDateBases = useMemo(() => {
    return chronologicalInterviews.map((i: any) => {
      try {
        return new Date(i.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      } catch {
        return '';
      }
    });
  }, [chronologicalInterviews]);

  const recentInterviewScores = useMemo(() => {
    return chronologicalInterviews.map((interview: any, i: number) => ({
      date: formatChartDate(interview.createdAt, i, allDateBases),
      score: typeof interview.score === 'number' ? interview.score : 0,
      fullDate: interview.createdAt ? new Date(interview.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }) : `Session #${i + 1}`,
      type: interview.type || 'Technical',
      difficulty: interview.difficulty || 'Standard',
    }));
  }, [chronologicalInterviews, allDateBases]);

  const hasInterviews = analytics.interviewsCompleted > 0;
  const readinessScore = analytics.readinessScore !== undefined
    ? analytics.readinessScore
    : (hasInterviews ? analytics.averageInterviewScore : 0);
  const prepProgress = analytics.preparationProgress !== undefined ? analytics.preparationProgress : 0;

  if (analyticsLoading) {
    return (
      <div className="space-y-6">
        {/* Top Section Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <SkeletonCard className="h-full min-h-[190px]" />
          </div>
          <SkeletonCard className="h-full min-h-[190px]" />
        </div>

        {/* Metric Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <SkeletonStat />
          <SkeletonStat />
          <SkeletonStat />
        </div>

        {/* Middle Section Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <SkeletonChart />
          <SkeletonChart />
        </div>

        {/* Bottom Section Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <SkeletonList rows={5} />
          <SkeletonList rows={5} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Section: Greeting, Readiness, CTA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Greeting + CTA */}
        <div className="lg:col-span-2">
          <Card padding="lg" className="h-full flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-cobalt via-cyan to-lime-accent" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="landing-mono-label text-cyan mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-lime-accent" />
                  <span>WORKSPACE OVERVIEW</span>
                </p>
                <h2 className="font-display text-3xl sm:text-[2.25rem] font-bold text-text-primary mb-1.5 tracking-tight">
                  Welcome back,{' '}
                  <span className="font-editorial-serif text-gradient-lime-emerald font-normal text-[1.15em]">
                    {user?.name?.split(' ')[0] || 'there'}.
                  </span>
                </h2>
                <p className="text-body text-text-secondary leading-relaxed">
                  {hasInterviews ? (
                    <>
                      Your calculated Job Readiness is{' '}
                      <span className={cn('font-semibold', getReadinessClass(readinessScore))}>
                        {readinessScore}% ({readinessScore >= 80 ? 'Strong' : readinessScore >= 65 ? 'Competitive' : 'Developing'})
                      </span>
                      . Interview average is{' '}
                      <span className="font-semibold text-cyan">{analytics.averageInterviewScore}/100</span> across{' '}
                      {analytics.interviewsCompleted} completed session{analytics.interviewsCompleted > 1 ? 's' : ''}.
                    </>
                  ) : (
                    'Start your interview prep by simulating an AI interview or solving coding challenges.'
                  )}
                </p>
              </div>
              <Link to="/ai-interview" className="shrink-0">
                <Button
                  variant="primary"
                  size="lg"
                  className="bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white border-0 hover:opacity-95"
                  leftIcon={<Sparkles className="h-4 w-4 text-lime-accent" />}
                >
                  Start AI Interview
                </Button>
              </Link>
            </div>

            {/* Preparation Milestone Progress Bar */}
            <div className="mt-5 pt-4 border-t border-border">
              <div className="flex items-center justify-between text-caption mb-1.5">
                <span className="font-medium text-text-secondary">
                  Preparation Progress: <strong className="text-text-primary">{prepProgress}%</strong> of target milestones
                </span>
                <span className="text-text-muted">Target: 5 Interviews • 10 Coding Problems</span>
              </div>
              <ProgressBar value={prepProgress} size="sm" />
            </div>
          </Card>
        </div>

        {/* Readiness Score Card */}
        <Card padding="lg" className="flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 mb-2">
            <p className="text-body-sm font-semibold text-text-primary">Job Readiness Score</p>
            <button
              onClick={() => setShowReadinessModal(true)}
              className="p-1 text-text-muted hover:text-primary transition-colors"
              title="Learn how readiness is calculated"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>

          <CircularProgress value={readinessScore} size={120} strokeWidth={9} />

          <p className={cn('text-body-sm font-semibold mt-2.5', hasInterviews ? getReadinessClass(readinessScore) : 'text-text-muted')}>
            {hasInterviews
              ? readinessScore >= 80
                ? 'Strong Readiness'
                : readinessScore >= 65
                  ? 'Competitive'
                  : readinessScore >= 50
                    ? 'Moderate'
                    : 'Action Needed'
              : 'No scored interviews yet'}
          </p>

          <button
            onClick={() => setShowReadinessModal(true)}
            className="text-caption text-primary hover:underline mt-2 font-medium flex items-center gap-1"
          >
            <span>How is this calculated?</span>
            <ChevronRight className="h-3 w-3" />
          </button>
        </Card>
      </div>

      {/* Metric Cards with Disambiguated Labels */}
      <motion.div
        variants={staggerContainer(0.06)}
        initial="initial"
        animate="animate"
        className="grid grid-cols-1 sm:grid-cols-3 gap-5"
      >
        <motion.div variants={fadeUp}>
          <ScoreCard
            accent="cobalt"
            label="Mock Interviews"
            value={<AnimatedNumber value={analytics.interviewsCompleted || 0} />}
            subtitle={analytics.interviewQuestionsAnswered ? `${analytics.interviewQuestionsAnswered} responses recorded` : 'Simulated rounds'}
            icon={<MessageSquare className="h-4 w-4" />}
            className="interactive-lift h-full"
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <ScoreCard
            accent="cyan"
            label="Coding Problems"
            value={<AnimatedNumber value={analytics.codingProblemsSolved || 0} />}
            subtitle="Accepted solutions"
            icon={<Code2 className="h-4 w-4" />}
            className="interactive-lift h-full"
          />
        </motion.div>
        <motion.div variants={fadeUp}>
          <ScoreCard
            accent="amber"
            label="Interview Avg Score"
            value={hasInterviews ? (
              <span>
                <AnimatedNumber value={analytics.averageInterviewScore || 0} />
                <span className="text-body-sm font-normal text-text-muted">/100</span>
              </span>
            ) : '-'}
            subtitle={hasInterviews ? 'Conversational AI score' : 'No scored interviews yet'}
            icon={<Target className="h-4 w-4" />}
            className="interactive-lift h-full"
          />
        </motion.div>
      </motion.div>

      {/* Middle Section: Performance Trend + Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Performance Trend with Real Dates */}
        <Card className="flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Performance Trend</CardTitle>
              <span className="text-caption text-text-muted">Interview scores by date</span>
            </div>
            {hasInterviews && (
              <Badge variant="info" size="sm">{chronologicalInterviews.length} session{chronologicalInterviews.length > 1 ? 's' : ''}</Badge>
            )}
          </CardHeader>
          <div className="h-[210px] -mx-2 flex-1 flex flex-col justify-center">
            {recentInterviewScores.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={recentInterviewScores}>
                  <defs>
                    <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--cyan)" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="var(--cobalt)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="p-3 bg-surface border border-cyan/35 rounded-md shadow-modal text-body-sm">
                            <p className="font-semibold text-text-primary mb-0.5">{data.fullDate}</p>
                            <p className="text-caption text-text-secondary mb-1.5">{data.type} Interview ({data.difficulty})</p>
                            <p className="text-cyan font-mono font-bold">Score: {data.score}/100</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area type="monotone" dataKey="score" stroke="var(--cyan)" strokeWidth={2.5} fill="url(#scoreGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center p-4 text-center my-auto">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-2">
                  <MessageSquare className="h-4.5 w-4.5 text-primary" />
                </div>
                <p className="text-body-sm font-semibold text-text-primary">No Mock Interviews Yet</p>
                <p className="text-caption text-text-muted max-w-xs mt-0.5 mb-2.5">
                  Complete your first AI mock interview to generate your progression chart.
                </p>
                <Link to="/ai-interview">
                  <Button variant="gradient" size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />}>
                    Start First Interview
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </Card>

        {/* Skill Analysis with Actionable Empty State */}
        <Card className="flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Skill Analysis</CardTitle>
              <span className="text-caption text-text-muted">Interview &amp; coding topic performance</span>
            </div>
            {skillRadarData.length > 0 && (
              <Badge variant="success" size="sm">{skillRadarData.length} topics</Badge>
            )}
          </CardHeader>
          <div className="h-[210px] flex-1 flex flex-col justify-center">
            {skillRadarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={skillRadarData} cx="50%" cy="50%" outerRadius="70%">
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Score" dataKey="score" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.15} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center p-4 text-center my-auto">
                <div className="w-10 h-10 rounded-xl bg-surface-soft flex items-center justify-center mb-2">
                  <Brain className="h-4.5 w-4.5 text-text-muted" />
                </div>
                <p className="text-body-sm font-semibold text-text-primary">Not Enough Data Yet</p>
                <p className="text-caption text-text-muted max-w-xs mt-0.5 mb-2.5">
                  Skill profiles require completed mock interviews or coding challenges to map your technical proficiencies.
                </p>
                <div className="flex items-center gap-2">
                  <Link to="/ai-interview">
                    <Button variant="primary" size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />}>
                      Start AI Interview
                    </Button>
                  </Link>
                  <Link to="/coding">
                    <Button variant="secondary" size="sm" leftIcon={<Code2 className="h-3.5 w-3.5" />}>
                      Coding Problem
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>Preparation Arenas</CardTitle>
            <AIBadge />
          </div>
        </CardHeader>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link to="/ai-interview" className="card-ai p-4 rounded-lg hover:scale-[1.02] transition-transform">
            <div className="flex items-start justify-between mb-2">
              <span className="text-caption font-medium text-ai-text uppercase tracking-wider">Interview</span>
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <h4 className="text-body font-medium text-text-primary mb-1.5">Start AI Mock Interview</h4>
            <p className="text-body-sm text-text-secondary line-clamp-2">Practice with adaptive AI questions tailored to your target position</p>
          </Link>
          <Link to="/coding" className="card-ai p-4 rounded-lg hover:scale-[1.02] transition-transform">
            <div className="flex items-start justify-between mb-2">
              <span className="text-caption font-medium text-ai-text uppercase tracking-wider">Coding</span>
              <Code2 className="h-4 w-4 text-cyan" />
            </div>
            <h4 className="text-body font-medium text-text-primary mb-1.5">Solve Coding Problems</h4>
            <p className="text-body-sm text-text-secondary line-clamp-2">Algorithmic challenges with interactive test cases and code editor</p>
          </Link>
          <Link to="/practice" className="card-ai p-4 rounded-lg hover:scale-[1.02] transition-transform">
            <div className="flex items-start justify-between mb-2">
              <span className="text-caption font-medium text-ai-text uppercase tracking-wider">Practice</span>
              <BookOpen className="h-4 w-4 text-warning" />
            </div>
            <h4 className="text-body font-medium text-text-primary mb-1.5">Topic Practice</h4>
            <p className="text-body-sm text-text-secondary line-clamp-2">Focused topic drills across DSA, System Design, DBMS, OOP, and HR</p>
          </Link>
        </div>
      </Card>

      {/* Daily Focus Goal & 7-Day Activity Tracker */}
      <DailyStudyWidget />

      {/* Bottom Section: Activity + Topic Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity: any) => (
                <div key={activity.id} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-primary/10 text-primary">
                    {activityIcons[activity.type] || <MessageSquare className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-body-sm font-medium text-text-primary truncate">{activity.title}</p>
                    <p className="text-caption text-text-muted">{formatTimeAgo(activity.date)}</p>
                  </div>
                  {activity.status === 'incomplete' ? (
                    <span className="text-caption font-medium px-2 py-0.5 rounded-md bg-surface-soft text-text-muted border border-border">
                      Incomplete
                    </span>
                  ) : activity.score > 0 ? (
                    <span className={cn('text-body-sm font-semibold', getReadinessClass(activity.score))}>
                      {activity.score}%
                    </span>
                  ) : (
                    <span className="text-caption font-medium px-2 py-0.5 rounded-md bg-surface-soft text-text-muted border border-border">
                      Incomplete
                    </span>
                  )}
                </div>
              ))
            ) : (
              <div className="py-8 text-center space-y-3">
                <p className="text-body-sm text-text-muted">No activity recorded yet.</p>
                <Link to="/ai-interview">
                  <Button variant="secondary" size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />}>
                    Start AI Mock Interview
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </Card>

        {/* Topic Progress */}
        <Card>
          <CardHeader>
            <CardTitle>Topic Progress</CardTitle>
            <span className="text-caption text-text-muted">Accuracy across topics</span>
          </CardHeader>
          <div className="space-y-4">
            {(analytics.topicPerformance || []).length > 0 ? (
              (analytics.topicPerformance || []).map((tp: any) => (
                <div key={tp.topic}>
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-body-sm font-medium text-text-primary">{tp.topic}</p>
                    <span className="text-caption text-text-muted">{tp.correct}/{tp.attempted} ({tp.score}%)</span>
                  </div>
                  <ProgressBar value={tp.score} size="sm" />
                </div>
              ))
            ) : (
              <div className="py-8 text-center space-y-3">
                <p className="text-body-sm text-text-muted">No topic evaluations yet.</p>
                <p className="text-caption text-text-muted max-w-xs mx-auto">
                  Practice topics or complete mock interviews to evaluate your strengths by category.
                </p>
                <Link to="/practice">
                  <Button variant="secondary" size="sm" leftIcon={<BookOpen className="h-3.5 w-3.5" />}>
                    Open Topic Practice
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Job Readiness Score Breakdown Modal */}
      <Modal
        isOpen={showReadinessModal}
        onClose={() => setShowReadinessModal(false)}
        title="Job Readiness & Scoring Methodology"
        size="lg"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-surface-soft border border-border flex items-center justify-between">
            <div>
              <p className="text-body-sm font-semibold text-text-primary">
                Current Readiness: <span className={cn('font-bold', getReadinessClass(readinessScore))}>{hasInterviews ? `${readinessScore}%` : 'Not scored'}</span>
              </p>
              <p className="text-caption text-text-secondary mt-0.5">
                Composite employability index estimating overall interview readiness
              </p>
            </div>
            <Badge variant={hasInterviews ? (readinessScore >= 80 ? 'success' : readinessScore >= 65 ? 'info' : 'warning') : 'default'} size="md">
              {hasInterviews ? (readinessScore >= 80 ? 'Strong' : readinessScore >= 65 ? 'Competitive' : 'Developing') : 'No Scored Interviews'}
            </Badge>
          </div>

          {/* Session Inclusion Criteria */}
          <div className="p-3.5 rounded-xl bg-surface-soft border border-border space-y-1.5">
            <p className="text-caption font-semibold text-text-primary uppercase tracking-wider">
              Which Sessions Count
            </p>
            <p className="text-caption text-text-secondary leading-relaxed">
              Only completed interviews with 2 or more answered questions are included in your Interview Avg Score and Job Readiness metrics. Sessions ended early (fewer than 2 questions answered) or left without responses are categorized as Incomplete or Abandoned and are excluded from score calculations to prevent skewed averages.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-caption font-semibold text-text-secondary uppercase tracking-wider">
              Readiness Components & Weights
            </p>

            {/* Factor 1 */}
            <div className="p-3.5 rounded-xl bg-surface-soft border border-border space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-body-sm font-semibold text-text-primary">1. Mock Interview Performance</span>
                  <span className="text-caption text-text-muted ml-2">(Weight: 50%)</span>
                </div>
                <span className={cn('text-body-sm font-bold', hasInterviews ? getReadinessClass(analytics.averageInterviewScore) : 'text-text-muted')}>
                  {hasInterviews ? `${analytics.averageInterviewScore}/100` : 'No scored interviews yet'}
                </span>
              </div>
              <ProgressBar value={analytics.averageInterviewScore} size="sm" />
              <p className="text-caption text-text-secondary">
                {hasInterviews
                  ? `Based on ${analytics.interviewsCompleted} completed interview${analytics.interviewsCompleted > 1 ? 's' : ''}. Dimension weights: Technical Accuracy (25%), Problem Solving (25%), Completeness (20%), Relevance & Structure (15%), Communication (10%), and Experience (5%).`
                  : 'Complete an AI mock interview with at least 2 answered questions to establish your evaluated interview score.'}
              </p>
            </div>

            {/* Factor 2 */}
            <div className="p-3.5 rounded-xl bg-surface-soft border border-border space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-body-sm font-semibold text-text-primary">2. Preparation Milestone Volume</span>
                  <span className="text-caption text-text-muted ml-2">(Weight: 25%)</span>
                </div>
                <span className={cn('text-body-sm font-bold', getReadinessClass(prepProgress))}>
                  {prepProgress}%
                </span>
              </div>
              <ProgressBar value={prepProgress} size="sm" />
              <p className="text-caption text-text-secondary">
                Measures comprehensive preparation coverage: {analytics.interviewsCompleted}/5 mock interviews and {analytics.codingProblemsSolved || 0}/10 coding problems.
              </p>
            </div>

            {/* Factor 3 */}
            <div className="p-3.5 rounded-xl bg-surface-soft border border-border space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-body-sm font-semibold text-text-primary">3. Problem Solving & Coding</span>
                  <span className="text-caption text-text-muted ml-2">(Weight: 15%)</span>
                </div>
                <span className="text-body-sm font-bold text-text-primary">
                  {analytics.codingProblemsSolved} Solved
                </span>
              </div>
              <p className="text-caption text-text-secondary">
                Evaluates algorithmic problem solving accuracy. Solving challenges in the Coding arena proves technical problem-solving ability.
              </p>
            </div>

            {/* Factor 4 */}
            <div className="p-3.5 rounded-xl bg-surface-soft border border-border space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-body-sm font-semibold text-text-primary">4. Resume Optimization</span>
                  <span className="text-caption text-text-muted ml-2">(Weight: 10%)</span>
                </div>
                <span className="text-body-sm font-bold text-text-primary">Audit Score</span>
              </div>
              <p className="text-caption text-text-secondary">
                Evaluates your resume ATS compatibility and role-specific skill alignment analyzed in the Resume Analyzer.
              </p>
            </div>
          </div>

          {/* Actionable Advice */}
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 flex items-start gap-2.5">
            <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <p className="text-caption text-text-primary leading-relaxed">
              {analytics.codingProblemsSolved === 0
                ? 'Tip: You have completed mock interviews, but have not solved any coding problems yet. Solving algorithmic challenges in the Coding arena will give your readiness score a direct boost.'
                : 'Tip: Keep solving coding challenges in weaker topics and complete at least 5 mock interviews to maximize your readiness index.'}
            </p>
          </div>

          <div className="flex justify-end pt-2 border-t border-border">
            <Button variant="primary" size="sm" onClick={() => setShowReadinessModal(false)}>
              Got It
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Dashboard;
