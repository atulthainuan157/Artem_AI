import { Link } from 'react-router-dom';
import { ArrowUpRight, Printer } from 'lucide-react';
import Button from '@/components/ui/Button';

<<<<<<< HEAD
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
                to={`/practice?category=${encodeURIComponent(topic)}`}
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
=======
type Dimension = { score?: number; feedback?: string };
type Review = { question?: string; answerSummary?: string; score?: number; feedback?: string };
type Evaluation = {
  source?: string;
  overallScore?: number;
  summary?: string;
  strengths?: string[];
  weaknesses?: string[];
  areasForImprovement?: string[];
  recommendations?: string[];
  actionableSuggestions?: string[];
  actionableRecommendations?: string[];
  recommendedPracticeTopics?: string[];
  questionFeedback?: Review[];
  perQuestionFeedback?: Review[];
  dimensions?: Record<string, number | Dimension>;
  dimensionScores?: Record<string, number | Dimension>;
  technicalCorrectness?: Dimension;
  explanationAndReasoning?: Dimension;
  completeness?: Dimension;
  relevance?: Dimension;
  communicationClarity?: Dimension;
  examplesAndExperience?: Dimension;
>>>>>>> 282a04d (Enhance ARTEM AI UI and interview experience)
};

export interface SavedInterview {
  _id: string;
  type: string;
  mode?: string;
  difficulty: string;
  targetRole?: string;
  status: string;
  createdAt: string;
  completedAt?: string;
  score?: number;
  evaluation?: Evaluation;
  feedback?: Evaluation | string;
  transcript?: { speaker: string; text: string }[];
  questions?: { question: string }[];
  answers?: { questionIndex: number; answer: string; evaluation?: { overallScore?: number } }[];
}

export function isPracticeEstimate(interview: SavedInterview) {
  const report = interview.evaluation ?? (typeof interview.feedback === 'object' ? interview.feedback : undefined);
  return report?.source === 'practice-estimate' || report?.technicalCorrectness?.feedback === 'Evaluated based on recorded candidate turns.';
}

function recordedAnswers(interview: SavedInterview) {
  let question = '';
  const turns: { question: string; answer: string; score?: number }[] = [];
  for (const entry of interview.transcript || []) {
    if (entry.speaker === 'interviewer') question = entry.text;
    if (entry.speaker === 'candidate' && entry.text?.trim()) turns.push({ question, answer: entry.text });
  }
  if (turns.length) return turns;
  return (interview.answers || []).filter((item) => item.answer?.trim()).map((item) => ({
    question: interview.questions?.[item.questionIndex]?.question || '',
    answer: item.answer,
    score: item.evaluation?.overallScore,
  }));
}

export default function VoiceInterviewReport({ interview }: { interview: SavedInterview }) {
  const report: Evaluation = interview.evaluation ?? (typeof interview.feedback === 'object' ? interview.feedback : {}) ?? {};
  const answers = recordedAnswers(interview);
  const complete = interview.status === 'completed';
  const estimate = isPracticeEstimate(interview);
  const score = report.overallScore ?? interview.score;
  const feedback = report.questionFeedback || report.perQuestionFeedback || [];
  const rubric: [string, Dimension | number | undefined][] = [
    ['Technical correctness', report.technicalCorrectness], ['Explanation and reasoning', report.explanationAndReasoning],
    ['Completeness', report.completeness], ['Relevance', report.relevance],
    ['Communication clarity', report.communicationClarity], ['Practical experience', report.examplesAndExperience],
  ];
  const dimensions = rubric.some(([, item]) => item != null) ? rubric : Object.entries(report.dimensions || report.dimensionScores || {});
  const notes = [
    { title: 'Strengths', items: report.strengths },
    { title: 'Areas for improvement', items: report.weaknesses || report.areasForImprovement },
    { title: 'Next steps', items: report.actionableSuggestions || report.recommendations || report.actionableRecommendations },
  ];
  return (
    <article className="saved-report">
      <header className="report-intro">
        <div><span className="work-label">{complete ? 'Interview complete' : 'Session summary'}</span>
          <h1>{complete ? 'Interview report' : interview.status === 'active' ? 'Interview in progress' : 'Session ended early'}</h1>
          <p>{[interview.type, interview.targetRole, interview.difficulty].filter(Boolean).join(' · ')}</p>
          <p>{new Date(interview.completedAt || interview.createdAt).toLocaleDateString()} · {answers.length} {answers.length === 1 ? 'answer' : 'answers'} recorded</p>
        </div>
        {complete && typeof score === 'number' && <div className="report-score">
          <span className="work-label">{estimate ? 'Practice estimate' : 'Overall score'}</span>
          <strong>{score}<small>/100</small></strong>
        </div>}
      </header>
      {estimate && complete && <p className="report-notice">AI grading was unavailable. This practice estimate uses the length of your recorded answers.</p>}
      {!complete && <p className="report-notice">{interview.status === 'active' ? 'This session has not been finalized.' : 'A scored report requires at least two substantive answers.'}</p>}
      {report.summary && <p className="report-notice">{report.summary}</p>}
      {typeof interview.feedback === 'string' && <p className="report-notice">{interview.feedback}</p>}

      <section aria-labelledby="answers-heading"><h2 id="answers-heading">Your questions and answers</h2>
        {answers.length ? answers.map((turn, index) => {
          const detail = feedback.find((item) => item.question === turn.question) ?? feedback[index];
          const grade = estimate ? undefined : detail?.score ?? turn.score;
          return <details className="report-answer" key={index} open={index === 0}>
            <summary><span className="work-label">Question {index + 1}</span>{turn.question || 'Recorded response'}</summary>
            <p className="recorded-answer">{turn.answer}</p>
            {!estimate && detail?.feedback && <p><strong>Feedback</strong> · {detail.feedback}</p>}
            {complete && typeof grade === 'number' && <p>Answer score · {grade}/100</p>}
          </details>;
        }) : <p>{feedback.length ? 'Only the evaluation was saved for this session.' : 'No submitted answers were saved for this session.'}</p>}
        {!answers.length && !estimate && feedback.map((item, index) => <div className="report-answer" key={index}>
          <strong>{item.question}</strong><p>{item.answerSummary}</p><p>{item.feedback}</p>
        </div>)}
      </section>

      {complete && !estimate && dimensions.some(([, item]) => item != null) && <section><h2>Scoring breakdown</h2>
        <div className="report-dimensions">{dimensions.map(([label, value]) => {
          if (value == null) return null;
          const result = typeof value === 'number' ? { score: value } : value;
          return <div key={label}><strong>{label}</strong>{typeof result.score === 'number' && <b>{result.score}/100</b>}<p>{result.feedback}</p></div>;
        })}</div></section>}
      {complete && !estimate && notes.map(({ title, items }) => Array.isArray(items) && items.length > 0 &&
        <section key={title}><h2>{title}</h2><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul></section>)}
      {complete && !estimate && Boolean(report.recommendedPracticeTopics?.length) && <section><h2>Recommended topics</h2>
        <div className="report-actions">{report.recommendedPracticeTopics?.map((topic) =>
          <Link key={topic} to={`/questions?search=${encodeURIComponent(topic)}`}>{topic}</Link>)}</div></section>}
      <footer className="report-actions">
        <Link className="report-primary" to="/ai-interview/live">Start another interview <ArrowUpRight size={16} /></Link>
        <Link className="report-secondary" to="/progress?tab=interviews">Interview history</Link>
        <Button variant="secondary" onClick={() => window.print()} leftIcon={<Printer size={15} />}>Print report</Button>
      </footer>
    </article>
  );
}
