import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Trophy,
  CheckCircle,
  AlertCircle,
  Lightbulb,
  BookOpen,
  ArrowRight,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Download,
  Share2,
  Brain,
  Code2,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { CircularProgress } from '@/components/ui/ProgressBar';
import { cn } from '@/lib/utils';
import type { VoiceEvaluationReport } from '@/hooks/useGeminiLiveInterview';

interface VoiceInterviewReportProps {
  report: VoiceEvaluationReport;
  interviewDetails: any;
  onRetake: () => void;
  className?: string;
}

export const VoiceInterviewReport: React.FC<VoiceInterviewReportProps> = ({
  report,
  interviewDetails,
  onRetake,
  className,
}) => {
  const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({});

  const toggleQuestion = (index: number) => {
    setExpandedQuestions((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 65) return 'text-primary';
    if (score >= 50) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const dimensions = [
    { label: 'Technical Correctness', data: report.technicalCorrectness, weight: '25%' },
    { label: 'Explanation & Reasoning', data: report.explanationAndReasoning, weight: '25%' },
    { label: 'Completeness', data: report.completeness, weight: '20%' },
    { label: 'Relevance to Prompt', data: report.relevance, weight: '15%' },
    { label: 'Communication Clarity', data: report.communicationClarity, weight: '10%' },
    { label: 'Practical Experience', data: report.examplesAndExperience, weight: '5%' },
  ];

  return (
    <div className={cn('max-w-5xl mx-auto space-y-8 animate-fade-in pb-12', className)}>
      {/* Top Banner / Header */}
      <div className="relative overflow-hidden rounded-3xl p-8 bg-surface border border-border shadow-card">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-caption font-semibold">
              <Trophy className="w-3.5 h-3.5" />
              <span>Voice Interview Complete</span>
            </div>
            <h1 className="text-display font-bold text-text-primary tracking-tight">
              Performance Evaluation Report
            </h1>
            <p className="text-body-md text-text-secondary">
              Role: <span className="font-semibold text-text-primary">{interviewDetails?.targetRole || 'Software Engineer'}</span> • Level: <span className="font-semibold text-text-primary">{interviewDetails?.difficulty || 'Intermediate'}</span> • Type: <span className="font-semibold text-text-primary">{interviewDetails?.type || 'Technical'}</span>
            </p>
          </div>

          {/* Overall Score Dial */}
          <div className="flex flex-col items-center p-5 rounded-2xl bg-surface/80 border border-border/60 shadow-lg min-w-[180px]">
            <CircularProgress
              value={report.overallScore}
              size={110}
              strokeWidth={9}
              className="text-primary font-bold text-heading-2"
            />
            <span className="mt-2 text-caption text-text-muted uppercase tracking-wider font-semibold">
              Overall Score
            </span>
            <span className={cn('text-body-sm font-semibold mt-0.5', getScoreColor(report.overallScore))}>
              {report.overallScore >= 80 ? 'Excellent' : report.overallScore >= 65 ? 'Proficient' : report.overallScore >= 50 ? 'Satisfactory' : 'Needs Practice'}
            </span>
          </div>
        </div>
      </div>

      {/* 6 Rubric Dimensions Grid */}
      <div className="space-y-4">
        <h2 className="text-heading-3 font-bold text-text-primary flex items-center gap-2">
          <span>Scoring Rubric Dimensions</span>
          <span className="text-caption text-text-muted font-normal">(Objective evaluation based on recorded spoken transcript)</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dimensions.map((dim, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="p-5 rounded-2xl bg-surface/60 border border-border/60 hover:border-primary/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-body-sm font-semibold text-text-primary">{dim.label}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-dark border border-border text-text-muted">
                    Weight {dim.weight}
                  </span>
                </div>
                <p className="text-caption text-text-secondary leading-relaxed">
                  {dim.data?.feedback || 'Evaluated based on transcript evidence.'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between">
                <span className="text-caption text-text-muted">Dimension Score</span>
                <span className={cn('text-heading-3 font-bold', getScoreColor(dim.data?.score || 0))}>
                  {dim.data?.score || 0}
                  <span className="text-caption font-normal text-text-muted">/100</span>
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Strengths & Weaknesses 2-Column Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        <div className="p-6 rounded-3xl bg-surface border border-emerald-500/30 shadow-card">
          <div className="flex items-center gap-2.5 mb-4 text-emerald-600 dark:text-emerald-400">
            <CheckCircle className="w-5 h-5 text-success" />
            <h3 className="text-heading-3 font-semibold text-text-primary">Key Strengths Demonstrated</h3>
          </div>
          <ul className="space-y-3">
            {report.strengths.map((str, idx) => (
              <li key={idx} className="flex items-start gap-3 text-body-sm text-text-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                <span>{str}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Areas for Improvement */}
        <div className="p-6 rounded-3xl bg-surface border border-amber-500/30 shadow-card">
          <div className="flex items-center gap-2.5 mb-4 text-amber-600 dark:text-amber-400">
            <AlertCircle className="w-5 h-5 text-warning" />
            <h3 className="text-heading-3 font-semibold text-text-primary">Areas for Improvement</h3>
          </div>
          <ul className="space-y-3">
            {report.weaknesses.map((weak, idx) => (
              <li key={idx} className="flex items-start gap-3 text-body-sm text-text-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                <span>{weak}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Actionable Suggestions */}
      {report.actionableSuggestions?.length > 0 && (
        <div className="p-6 rounded-3xl bg-surface border border-cyan-500/30 shadow-card">
          <div className="flex items-center gap-2.5 mb-4 text-cyan-600 dark:text-cyan-400">
            <Lightbulb className="w-5 h-5 text-info" />
            <h3 className="text-heading-3 font-semibold text-text-primary">Actionable Recommendations</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {report.actionableSuggestions.map((sug, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-surface-soft border border-border text-body-sm text-text-secondary leading-relaxed">
                <span className="text-caption font-bold text-cyan-600 dark:text-cyan-400 block mb-1">Step {idx + 1}</span>
                {sug}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question-by-Question Breakdown Accordion */}
      {report.questionFeedback?.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-heading-3 font-bold text-text-primary">
            Question-by-Question Breakdown
          </h2>

          <div className="space-y-3">
            {report.questionFeedback.map((qf, idx) => {
              const isExpanded = expandedQuestions[idx] ?? true;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-surface/60 border border-border/60 overflow-hidden transition-all"
                >
                  <button
                    onClick={() => toggleQuestion(idx)}
                    className="w-full p-4 flex items-center justify-between text-left hover:bg-surface/80 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-xl bg-primary/20 text-primary flex items-center justify-center font-bold text-caption">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-body-sm text-text-primary">
                        {qf.question}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={cn('font-bold text-body-sm', getScoreColor(qf.score))}>
                        {qf.score}/100
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-text-muted" /> : <ChevronDown className="w-4 h-4 text-text-muted" />}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="p-4 pt-1 border-t border-border/40 bg-surface-dark/40 space-y-2 text-body-sm">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-text-muted block">
                          Your Spoken Answer Summary
                        </span>
                        <p className="text-text-secondary italic mt-0.5">"{qf.answerSummary}"</p>
                      </div>
                      <div className="pt-2">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-text-muted block">
                          Evaluator Feedback
                        </span>
                        <p className="text-text-primary mt-0.5">{qf.feedback}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recommended Topics for Next Practice */}
      {report.recommendedPracticeTopics?.length > 0 && (
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5 text-primary">
              <BookOpen className="w-5 h-5 text-primary" />
              <h3 className="text-heading-3 font-semibold text-text-primary">Recommended Next Topics</h3>
            </div>
            <Link to="/practice" className="text-caption font-semibold text-primary hover:underline flex items-center gap-1">
              <span>Explore Practice Arena</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {report.recommendedPracticeTopics.map((topic, idx) => (
              <Link
                key={idx}
                to={`/questions?category=${encodeURIComponent(topic)}`}
                className="px-4 py-2 rounded-xl bg-surface-soft hover:bg-surface-hover border border-border text-text-primary text-body-sm font-medium transition-all hover:scale-105"
              >
                {topic} →
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border/60">
        <Link to="/ai-interview">
          <Button variant="secondary" className="rounded-xl border-border">
            ← Return to Interview Hub
          </Button>
        </Link>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={() => window.print()}
            className="rounded-xl border-border flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Print Report</span>
          </Button>

          <Button
            variant="primary"
            onClick={onRetake}
            className="rounded-xl flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Start Another Voice Interview</span>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default VoiceInterviewReport;
