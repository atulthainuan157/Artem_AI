import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn, getReadinessClass } from '@/lib/utils';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { CircularProgress, ProgressBar } from '@/components/ui/ProgressBar';
import { ScoreCard, LoadingState } from '@/components/ui/StateDisplay';
import { Tabs } from '@/components/ui/Tabs';
import { Modal } from '@/components/ui/Modal';
import {
  TrendingUp, TrendingDown, Minus, Target, BookOpen, Code2, MessageSquare, Brain,
  Sparkles, Info, ChevronRight, HelpCircle, AlertCircle, Download,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';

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

const Progress: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [showReadinessModal, setShowReadinessModal] = useState(false);

  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: async () => {
      const res = await api.get('/progress/analytics');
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
    hasTopicData: false,
    weakAreasCount: null,
    topicPerformance: [],
    recentInterviews: [],
  };

  // Sort interviews in chronological order (valid completed sessions)
  const chronologicalInterviews = useMemo(() => {
    return [...(analytics.recentInterviews || [])]
      .filter((i: any) => (i.status === undefined || i.status === 'completed') && (typeof i.score === 'number' && i.score > 1))
      .sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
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

  const hasInterviews = (analytics.completedInterviewsCount ?? analytics.interviewsCompleted ?? 0) > 0;
  const readinessScore = analytics.readinessScore !== undefined
    ? analytics.readinessScore
    : (hasInterviews ? analytics.averageInterviewScore : 0);
  const prepProgress = analytics.preparationProgress !== undefined ? analytics.preparationProgress : 0;

  // Weak areas determination: only evaluate if topics exist
  const hasTopicData = analytics.hasTopicData ?? (analytics.topicPerformance && analytics.topicPerformance.length > 0);
  const weakAreasCount = hasTopicData
    ? (analytics.weakAreasCount !== null && analytics.weakAreasCount !== undefined
        ? analytics.weakAreasCount
        : (analytics.topicPerformance || []).filter((t: any) => t.score < 60).length)
    : null;

  // Compute progress delta compared to previous progress
  const interviewTrend = useMemo(() => {
    if (chronologicalInterviews.length < 2) return null;
    const latest = chronologicalInterviews[chronologicalInterviews.length - 1];
    const previous = chronologicalInterviews[chronologicalInterviews.length - 2];
    const latestScore = typeof latest.score === 'number' ? latest.score : 0;
    const previousScore = typeof previous.score === 'number' ? previous.score : 0;
    const diff = latestScore - previousScore;
    return {
      diff,
      isPositive: diff >= 0,
      latestScore,
      previousScore,
      latestDate: latest.createdAt,
    };
  }, [chronologicalInterviews]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'topics', label: 'Topics', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'interviews', label: 'Interviews', icon: <MessageSquare className="h-4 w-4" /> },
  ];

  const handleExportReport = () => {
    const topicsSection = (analytics.topicPerformance || [])
      .map((tp: any) => `- **${tp.topic}**: ${tp.correct}/${tp.attempted} (${tp.score}%)`)
      .join('\n');

    const markdown = [
      '# Artem AI Interview Readiness Report',
      `Generated: ${new Date().toLocaleString()}`,
      '',
      '## Key Metrics',
      `- **Job Readiness**: ${hasInterviews ? `${readinessScore}%` : 'Not scored yet'}`,
      `- **Mock Interviews Completed**: ${analytics.interviewsCompleted || 0}`,
      `- **Interview Average Score**: ${hasInterviews ? `${analytics.averageInterviewScore}/100` : 'N/A'}`,
      `- **Coding Problems Solved**: ${analytics.codingProblemsSolved || 0}`,
      `- **Preparation Progress**: ${prepProgress}%`,
      '',
      '## Topic Mastery',
      topicsSection || 'No topic mastery metrics recorded yet.',
    ].join('\n');

    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `artem-progress-report-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <LoadingState text="Loading progress analytics..." />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="landing-mono-label text-teal mb-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald" />
            <span>PERFORMANCE ANALYTICS</span>
          </p>
          <h1 className="font-display text-heading-1 text-text-primary">
            Progress &amp;{' '}
            <span className="font-editorial-serif text-gradient-lime-emerald font-normal text-[1.12em]">
              Analytics.
            </span>
          </h1>
          <p className="text-body text-text-secondary mt-1">
            Track your multi-factor improvement across mock interviews, coding, and readiness
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleExportReport}
            leftIcon={<Download className="h-3.5 w-3.5 text-lime-accent" />}
          >
            Export Report
          </Button>
          <button
            onClick={() => setShowReadinessModal(true)}
            className="btn-3d btn-3d-secondary text-caption font-medium text-cyan hover:underline flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan/15 border border-cyan/30 transition-colors"
          >
            <Info className="h-3.5 w-3.5" />
            <span>How readiness is calculated</span>
          </button>
        </div>
      </div>

      {/* Overall Readiness + Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {/* Overall Readiness Card */}
        <Card padding="lg" className="md:col-span-1 flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5 mb-2">
            <p className="text-body-sm font-semibold text-text-secondary">Overall Readiness</p>
            <button
              onClick={() => setShowReadinessModal(true)}
              className="p-1 text-text-muted hover:text-primary transition-colors"
              title="View readiness factor breakdown"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>

          <CircularProgress value={readinessScore} size={120} strokeWidth={9} label="score" />

          <p className={cn('text-body-sm font-semibold mt-2.5', hasInterviews ? getReadinessClass(readinessScore) : 'text-text-muted')}>
            {hasInterviews ? `${readinessScore}% Ready` : 'No scored interviews yet'}
          </p>

          {/* Progress Delta vs Previous Interview */}
          {interviewTrend && (
            <div
              className={cn(
                'flex items-center gap-1.5 text-caption font-semibold mt-2.5 px-2.5 py-1 rounded-md border transition-all',
                interviewTrend.diff > 0
                  ? 'bg-success/10 text-success border-success/20'
                  : interviewTrend.diff < 0
                    ? 'bg-error/10 text-error border-error/20'
                    : 'bg-surface-soft text-text-muted border-border',
              )}
            >
              {interviewTrend.diff > 0 ? (
                <TrendingUp className="h-3.5 w-3.5 shrink-0" />
              ) : interviewTrend.diff < 0 ? (
                <TrendingDown className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Minus className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {interviewTrend.diff > 0
                  ? `+${interviewTrend.diff}% vs prev`
                  : interviewTrend.diff < 0
                    ? `${interviewTrend.diff}% vs prev`
                    : '0% vs prev'}
              </span>
            </div>
          )}

          <button
            onClick={() => setShowReadinessModal(true)}
            className="text-[0.75rem] text-text-muted hover:text-primary hover:underline mt-2 flex items-center gap-1"
          >
            <span>View 4 readiness factors</span>
            <ChevronRight className="h-3 w-3" />
          </button>
        </Card>

        {/* Key Metric Cards with Defined Meanings */}
        <div className="md:col-span-3 grid grid-cols-2 lg:grid-cols-3 gap-4">
          <ScoreCard
            accent="cobalt"
            label="Mock Interviews"
            value={analytics.interviewsCompleted || 0}
            subtitle={analytics.interviewQuestionsAnswered ? `${analytics.interviewQuestionsAnswered} responses recorded` : 'Simulated rounds'}
            icon={<MessageSquare className="h-4 w-4" />}
          />
          <ScoreCard
            accent="cyan"
            label="Coding Problems"
            value={analytics.codingProblemsSolved || 0}
            subtitle="Accepted solutions"
            icon={<Code2 className="h-4 w-4" />}
          />
          <ScoreCard
            accent="amber"
            label="Interview Avg Score"
            value={hasInterviews ? `${analytics.averageInterviewScore}/100` : '-'}
            subtitle={hasInterviews ? 'Conversational AI score' : 'No scored interviews yet'}
            icon={<Target className="h-4 w-4" />}
            trend={
              interviewTrend
                ? {
                    value: interviewTrend.diff,
                    isPositive: interviewTrend.isPositive,
                    label: `${interviewTrend.diff > 0 ? '+' : ''}${interviewTrend.diff} pts`,
                  }
                : undefined
            }
          />
          <ScoreCard
            accent="coral"
            label="Weak Areas"
            value={hasTopicData ? (weakAreasCount === 0 ? '0 (All ≥60%)' : `${weakAreasCount} topics`) : 'Not enough data'}
            subtitle={hasTopicData ? 'Topics scoring below 60%' : 'Complete interviews or coding to diagnose'}
            icon={<Brain className="h-4 w-4" />}
          />
          <ScoreCard
            accent="emerald"
            label="Preparation Progress"
            value={`${prepProgress}%`}
            subtitle="Target milestones achieved"
            icon={<TrendingUp className="h-4 w-4" />}
            trend={
              interviewTrend
                ? {
                    value: interviewTrend.diff,
                    isPositive: interviewTrend.isPositive,
                    label: interviewTrend.diff > 0 ? 'Increasing' : interviewTrend.diff < 0 ? 'Decreasing' : 'Steady',
                  }
                : undefined
            }
          />
        </div>
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Performance Progression with Real Dates */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
              <div>
                <CardTitle>Performance Progression</CardTitle>
                <span className="text-caption text-text-muted">Interview scores by date</span>
              </div>
              {interviewTrend && (
                <div
                  className={cn(
                    'flex items-center gap-1.5 text-caption font-semibold px-2.5 py-1 rounded-md border',
                    interviewTrend.diff > 0
                      ? 'bg-success/10 text-success border-success/20'
                      : interviewTrend.diff < 0
                        ? 'bg-error/10 text-error border-error/20'
                        : 'bg-surface-soft text-text-muted border-border',
                  )}
                >
                  {interviewTrend.diff > 0 ? (
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                  ) : interviewTrend.diff < 0 ? (
                    <TrendingDown className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Minus className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    {interviewTrend.diff > 0
                      ? `+${interviewTrend.diff} pts (Increasing)`
                      : interviewTrend.diff < 0
                        ? `${interviewTrend.diff} pts (Decreasing)`
                        : 'Steady (No change)'}
                  </span>
                </div>
              )}
            </CardHeader>
            <div className="h-[220px] -mx-2 flex-1 flex flex-col justify-center">
              {chronologicalInterviews.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chronologicalInterviews.map((i: any, idx: number) => {
                      const prevScore = idx > 0 ? (typeof chronologicalInterviews[idx - 1].score === 'number' ? chronologicalInterviews[idx - 1].score : 0) : null;
                      const currentScore = typeof i.score === 'number' ? i.score : 0;
                      const diff = prevScore !== null ? currentScore - prevScore : 0;
                      return {
                        interview: formatChartDate(i.createdAt, idx, allDateBases),
                        fullDate: i.createdAt ? new Date(i.createdAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        }) : `Session #${idx + 1}`,
                        score: currentScore,
                        diff,
                        type: i.type || 'Technical',
                        difficulty: i.difficulty || 'Standard',
                        hasPrev: prevScore !== null,
                      };
                    })}
                  >
                    <defs>
                      <linearGradient id="overallGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={interviewTrend && !interviewTrend.isPositive ? 'var(--error)' : 'var(--primary)'}
                          stopOpacity={0.2}
                        />
                        <stop
                          offset="95%"
                          stopColor={interviewTrend && !interviewTrend.isPositive ? 'var(--error)' : 'var(--primary)'}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="interview" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="p-3 bg-surface border border-border rounded-xl shadow-modal text-body-sm">
                              <p className="font-semibold text-text-primary mb-0.5">
                                {data.type} Interview ({data.difficulty})
                              </p>
                              <p className="text-caption text-text-secondary mb-1">{data.fullDate}</p>
                              <p className="text-primary font-bold">Score: {data.score}/100</p>
                              {data.hasPrev && (
                                <p
                                  className={cn(
                                    'text-caption font-semibold mt-1 flex items-center gap-1',
                                    data.diff >= 0 ? 'text-success' : 'text-error',
                                  )}
                                >
                                  {data.diff >= 0 ? '↑ +' : '↓ '}
                                  {data.diff} pts compared to previous
                                </p>
                              )}
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke={interviewTrend && !interviewTrend.isPositive ? 'var(--error)' : 'var(--primary)'}
                      strokeWidth={2.5}
                      fill="url(#overallGrad)"
                      name="Score"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center p-4 text-center my-auto">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-2">
                    <MessageSquare className="h-5 w-5 text-primary" />
                  </div>
                  <p className="text-body-sm font-semibold text-text-primary">No Mock Interviews Recorded Yet</p>
                  <p className="text-caption text-text-muted max-w-xs mt-0.5 mb-2.5">
                    Complete your first AI mock interview to start tracking your performance progression.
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

          {/* Skill Profile Radar with Actionable Empty State */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Skill Profile</CardTitle>
                <span className="text-caption text-text-muted">By interview &amp; coding topic mastery</span>
              </div>
              {hasTopicData && (
                <Badge variant="success" size="sm">{(analytics.topicPerformance || []).length} topics</Badge>
              )}
            </CardHeader>
            <div className="h-[220px] flex flex-col justify-center">
              {(analytics.topicPerformance || []).length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    data={(analytics.topicPerformance || []).map((tp: any) => ({
                      skill: tp.topic,
                      score: tp.score || 0,
                      fullMark: 100,
                    }))}
                    cx="50%"
                    cy="50%"
                    outerRadius="70%"
                  >
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                      name="Score"
                      dataKey="score"
                      stroke="var(--primary)"
                      fill="var(--primary)"
                      fillOpacity={0.15}
                      strokeWidth={2}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center p-4 text-center my-auto">
                  <div className="w-10 h-10 rounded-xl bg-surface-soft flex items-center justify-center mb-2">
                    <Brain className="h-5 w-5 text-text-muted" />
                  </div>
                  <p className="text-body-sm font-semibold text-text-primary">Not Enough Data Yet</p>
                  <p className="text-caption text-text-muted max-w-xs mt-0.5 mb-2.5">
                    Skill profiles and weakness diagnostics require completed mock interviews or coding challenges.
                  </p>
                  <div className="flex items-center gap-2">
                    <Link to="/ai-interview">
                      <Button variant="primary" size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />}>
                        Start AI Interview
                      </Button>
                    </Link>
                    <Link to="/coding">
                      <Button variant="secondary" size="sm" leftIcon={<Code2 className="h-3.5 w-3.5" />}>
                        Solve Coding Problem
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'topics' && (
        <div className="space-y-5">
          {/* Topic Bar Chart */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Topic Performance</CardTitle>
                <span className="text-caption text-text-muted">Average score by category</span>
              </div>
            </CardHeader>
            <div className="h-[300px] -mx-2">
              {(analytics.topicPerformance || []).length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.topicPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="topic" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }} />
                    <Bar dataKey="score" fill="var(--primary)" radius={[4, 4, 0, 0]} barSize={32} name="Score %" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                  <BookOpen className="h-8 w-8 text-text-muted mb-2 opacity-50" />
                  <p className="text-body-sm font-medium text-text-secondary">No topic performance data yet</p>
                  <p className="text-caption text-text-muted max-w-xs mt-1 mb-4">
                    Practice topic drills or complete mock interviews to track accuracy across topics.
                  </p>
                  <Link to="/practice">
                    <Button variant="primary" size="sm" leftIcon={<BookOpen className="h-3.5 w-3.5" />}>
                      Explore Practice Arena
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </Card>

          {/* Topic Table */}
          <Card padding="none">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-5 py-3 text-caption font-semibold text-text-muted uppercase tracking-wider">Topic</th>
                    <th className="px-5 py-3 text-caption font-semibold text-text-muted uppercase tracking-wider">Score</th>
                    <th className="px-5 py-3 text-caption font-semibold text-text-muted uppercase tracking-wider">Attempted</th>
                    <th className="px-5 py-3 text-caption font-semibold text-text-muted uppercase tracking-wider">Correct</th>
                    <th className="px-5 py-3 text-caption font-semibold text-text-muted uppercase tracking-wider">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(analytics.topicPerformance || []).length > 0 ? (
                    (analytics.topicPerformance || []).map((t: any) => (
                      <tr key={t.topic} className="hover:bg-surface-soft transition-colors">
                        <td className="px-5 py-3.5 text-body-sm font-medium text-text-primary">{t.topic}</td>
                        <td className="px-5 py-3.5"><span className={cn('text-body-sm font-semibold', getReadinessClass(t.score))}>{t.score}%</span></td>
                        <td className="px-5 py-3.5 text-body-sm text-text-secondary">{t.attempted}</td>
                        <td className="px-5 py-3.5 text-body-sm text-text-secondary">{t.correct}</td>
                        <td className="px-5 py-3.5 text-body-sm text-text-secondary">{t.attempted > 0 ? Math.round((t.correct / t.attempted) * 100) : 0}%</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-text-secondary text-body-sm">
                        <div className="max-w-sm mx-auto space-y-3">
                          <p>No topic performance data yet. Start practicing topics to track progress!</p>
                          <Link to="/practice">
                            <Button variant="secondary" size="sm" leftIcon={<BookOpen className="h-3.5 w-3.5" />}>
                              Open Topic Practice
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'interviews' && (
        <div className="space-y-4">
          {chronologicalInterviews.length > 0 ? (
            [...chronologicalInterviews].reverse().map((interview: any, idx: number, arr: any[]) => {
              const previousInTime = arr[idx + 1];
              const diff = previousInTime ? (interview.score || 0) - (previousInTime.score || 0) : null;

              return (
                <Card key={interview._id} variant="interactive" padding="md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center font-bold text-body-lg',
                        getReadinessClass(interview.score),
                        'bg-surface-soft',
                      )}>
                        {interview.score}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-body font-medium text-text-primary">{interview.type} Interview</h3>
                          {diff !== null ? (
                            <span
                              className={cn(
                                'inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-caption font-semibold',
                                diff > 0
                                  ? 'bg-success/10 text-success'
                                  : diff < 0
                                    ? 'bg-error/10 text-error'
                                    : 'bg-surface-soft text-text-muted',
                              )}
                            >
                              {diff > 0 ? <TrendingUp className="h-3 w-3" /> : diff < 0 ? <TrendingDown className="h-3 w-3" /> : null}
                              {diff > 0 ? `+${diff} pts (Increasing)` : diff < 0 ? `${diff} pts (Decreasing)` : '0 pts'}
                            </span>
                          ) : (
                            <span className="text-caption text-text-muted bg-surface-soft px-2 py-0.5 rounded-md">
                              Initial interview
                            </span>
                          )}
                        </div>
                        <p className="text-body-sm text-text-secondary">
                          {interview.difficulty || 'Standard'} • {interview.questionsCount || 0} questions evaluated
                        </p>
                      </div>
                    </div>
                    <div className="text-right hidden sm:block">
                      <p className="text-body-sm text-text-primary font-medium">
                        {new Date(interview.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                      <p className="text-caption text-text-muted">
                        {new Date(interview.createdAt).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })
          ) : (
            <div className="text-center py-12 card-base rounded-lg border border-border space-y-3">
              <p className="text-body text-text-secondary">No mock interviews completed yet.</p>
              <Link to="/ai-interview">
                <Button variant="gradient" size="md" leftIcon={<Sparkles className="h-4 w-4" />}>
                  Start Your First Mock Interview
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}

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

export default Progress;
