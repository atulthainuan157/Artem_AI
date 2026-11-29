import React, { useState, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { getAssetUrl } from '@/lib/api';
import { cn, getReadinessClass } from '@/lib/utils';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { AIBadge, Badge } from '@/components/ui/Badge';
import { CircularProgress, ProgressBar } from '@/components/ui/ProgressBar';
import { LoadingState, ErrorState } from '@/components/ui/StateDisplay';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/ui/Toast';
import {
  Upload, FileText, AlertTriangle, Sparkles, MessageSquare,
  ChevronDown, ChevronUp, Trash2, Download, File, X, CheckCircle2,
  ShieldAlert, ShieldCheck, Check, Copy, Sliders, Info, HelpCircle,
  Target, Briefcase, FileCheck, ArrowRight, RotateCcw,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Types matching the expanded backend model                         */
/* ------------------------------------------------------------------ */
export interface ScoreBreakdownItem {
  score: number;
  weight: number;
  feedback: string;
}

export interface ResumeScoreBreakdown {
  impactAndMetrics: ScoreBreakdownItem;
  contentRelevance: ScoreBreakdownItem;
  structureAndFormatting: ScoreBreakdownItem;
  languageAndClarity: ScoreBreakdownItem;
}

export interface AtsScoreBreakdown {
  keywordMatch: ScoreBreakdownItem;
  sectionStructure: ScoreBreakdownItem;
  formattingParsability: ScoreBreakdownItem;
  contactAndEssentials: ScoreBreakdownItem;
}

export interface ScoreMethodology {
  resumeScoreExplanation?: string;
  atsScoreExplanation?: string;
  disclaimer?: string;
}

export interface WeakDescription {
  section: string;
  issue: string;
  suggestion: string;
  isHypothetical?: boolean;
}

export interface JobDescriptionMatch {
  matchScore: number;
  matchLevel: 'High Match' | 'Moderate Match' | 'Low Match';
  scoreBreakdown: {
    requiredSkillsMatch: number;
    experienceAlignment: number;
    domainRelevance: number;
    keywordCoverage: number;
  };
  matchedSkills: string[];
  missingSkills: string[];
  recommendations: Array<{
    area: string;
    suggestion: string;
    isHypothetical?: boolean;
  }>;
  tailoredInterviewQuestions: string[];
  analyzedAt: string;
}

export interface ResumeData {
  _id: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  skills: string[];
  missingSkills: string[];
  weakDescriptions: WeakDescription[];
  grammarIssues: number;
  suggestions: string[];
  interviewQuestions: string[];
  resumeScore: number;
  resumeScoreBreakdown?: ResumeScoreBreakdown;
  atsScore: number;
  atsScoreBreakdown?: AtsScoreBreakdown;
  scoreMethodology?: ScoreMethodology;
  jobDescriptionMatches?: JobDescriptionMatch[];
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getResumeBreakdown(r: ResumeData): ResumeScoreBreakdown {
  const base = typeof r.resumeScore === 'number' ? r.resumeScore : 70;
  const bd = r.resumeScoreBreakdown;
  return {
    impactAndMetrics: {
      score: typeof bd?.impactAndMetrics?.score === 'number' ? bd.impactAndMetrics.score : Math.max(25, base - 8),
      weight: 35,
      feedback: bd?.impactAndMetrics?.feedback || 'Evaluates quantified outcomes, active verbs, and demonstrated metric improvements.',
    },
    contentRelevance: {
      score: typeof bd?.contentRelevance?.score === 'number' ? bd.contentRelevance.score : Math.min(100, base + 4),
      weight: 25,
      feedback: bd?.contentRelevance?.feedback || 'Evaluates depth of relevant technical skills and project domain depth.',
    },
    structureAndFormatting: {
      score: typeof bd?.structureAndFormatting?.score === 'number' ? bd.structureAndFormatting.score : Math.min(100, base + 6),
      weight: 20,
      feedback: bd?.structureAndFormatting?.feedback || 'Evaluates standard chronological flow, section hierarchy, and human readability.',
    },
    languageAndClarity: {
      score: typeof bd?.languageAndClarity?.score === 'number' ? bd.languageAndClarity.score : Math.min(100, base + 3),
      weight: 20,
      feedback: bd?.languageAndClarity?.feedback || 'Evaluates grammatical precision, active voice, and professional tone.',
    },
  };
}

function getAtsBreakdown(r: ResumeData): AtsScoreBreakdown {
  const base = typeof r.atsScore === 'number' ? r.atsScore : 70;
  const bd = r.atsScoreBreakdown;
  return {
    keywordMatch: {
      score: typeof bd?.keywordMatch?.score === 'number' ? bd.keywordMatch.score : Math.max(25, base - 6),
      weight: 40,
      feedback: bd?.keywordMatch?.feedback || 'Core role competencies and technical tool keyword density.',
    },
    sectionStructure: {
      score: typeof bd?.sectionStructure?.score === 'number' ? bd.sectionStructure.score : Math.min(100, base + 8),
      weight: 25,
      feedback: bd?.sectionStructure?.feedback || 'Standard industry section headings recognized by automated ATS parsers.',
    },
    formattingParsability: {
      score: typeof bd?.formattingParsability?.score === 'number' ? bd.formattingParsability.score : Math.min(100, base + 4),
      weight: 20,
      feedback: bd?.formattingParsability?.feedback || 'Clean text structure without tables, columns, or non-standard fonts that obstruct parsers.',
    },
    contactAndEssentials: {
      score: typeof bd?.contactAndEssentials?.score === 'number' ? bd.contactAndEssentials.score : Math.min(100, base + 10),
      weight: 15,
      feedback: bd?.contactAndEssentials?.feedback || 'Presence and extractability of name, email, phone, location, and profiles.',
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Component: PlaceholderText                                        */
/*  Highlights bracketed placeholders [insert ...]                    */
/* ------------------------------------------------------------------ */
const PlaceholderText: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(/(\[[^\]]+\])/g);
  return (
    <span className="leading-relaxed">
      {parts.map((part, index) => {
        if (part.startsWith('[') && part.endsWith(']')) {
          return (
            <span
              key={index}
              className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded font-mono text-xs font-semibold bg-warning/15 text-warning border border-warning/35 shadow-xs"
              title="Replace with your truthful, verified figure before submitting"
            >
              {part}
            </span>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
};

/* ------------------------------------------------------------------ */
/*  State type for Customize/Verify dialog                            */
/* ------------------------------------------------------------------ */
interface CustomizingState {
  section: string;
  originalSuggestion: string;
  placeholders: string[];
  values: Record<string, string>;
}

/* ================================================================== */
/*  MAIN COMPONENT                                                    */
/* ================================================================== */
const ResumeAnalyzer: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const isOnboarding = searchParams.get('onboarding') === 'true' || !user?.hasUploadedResume;

  /* ── Fetch latest resume ────────────────────────────────────────── */
  const {
    data: resumesResponse,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['resumes'],
    queryFn: async () => {
      const res = await api.get('/resumes');
      return res.data;
    },
  });

  const resumes: ResumeData[] = resumesResponse?.data || [];
  const latestResume = resumes.length > 0 ? resumes[0] : null;

  /* ── Local UI state ─────────────────────────────────────────────── */
  const [showUploader, setShowUploader] = useState(false);
  const [expandedSections, setExpandedSections] = useState<string[]>(['skills', 'missing']);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileValidationError, setFileValidationError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Breakdown & Modal state
  const [showScoreExplanation, setShowScoreExplanation] = useState(true);
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [breakdownTab, setBreakdownTab] = useState<'resume' | 'ats' | 'methodology'>('resume');
  const [customizingState, setCustomizingState] = useState<CustomizingState | null>(null);
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Job Description Matcher State
  const [jdRole, setJdRole] = useState(user?.targetRole || '');
  const [jdText, setJdText] = useState('');
  const [jdMatchResult, setJdMatchResult] = useState<JobDescriptionMatch | null>(null);
  const [isDownloadingReport, setIsDownloadingReport] = useState(false);

  const toggleSection = (section: string) => {
    setExpandedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section],
    );
  };

  const copyToClipboard = async (text: string, noticeMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyNotice(noticeMsg);
      setTimeout(() => setCopyNotice(null), 3500);
    } catch {
      // Clipboard write failed
    }
  };

  const openCustomizeModal = (section: string, suggestion: string) => {
    const matches = Array.from(new Set(suggestion.match(/\[[^\]]+\]/g) || []));
    const initialValues: Record<string, string> = {};
    matches.forEach((p) => {
      initialValues[p] = '';
    });
    setCustomizingState({
      section,
      originalSuggestion: suggestion,
      placeholders: matches,
      values: initialValues,
    });
  };

  const getCustomizedPreview = () => {
    if (!customizingState) return '';
    let text = customizingState.originalSuggestion;
    Object.entries(customizingState.values).forEach(([placeholder, val]) => {
      if (val.trim()) {
        text = text.split(placeholder).join(val.trim());
      }
    });
    return text;
  };

  /* ── Upload mutation ────────────────────────────────────────────── */
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      setUploadError(null);
      const formData = new FormData();
      formData.append('resume', file);

      const res = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => {
          if (event.total) {
            setUploadProgress(Math.round((event.loaded / event.total) * 100));
          }
        },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      updateUser({ hasUploadedResume: true });
      setShowUploader(false);
      setSelectedFile(null);
      setUploadProgress(0);
      setUploadError(null);
      setFileValidationError(null);
      toast.success('Resume Uploaded & Analyzed!', 'AI evaluation complete. All platform features are now unlocked.');
      if (isOnboarding) {
        setTimeout(() => {
          navigate('/dashboard');
        }, 800);
      }
    },
    onError: (err: any) => {
      setUploadProgress(0);
      const msg =
        err?.response?.data?.error?.message ||
        'Could not upload or analyze resume file. Please verify file format and try again.';
      setUploadError(msg);
      toast.error('Upload Failed', msg);
    },
  });

  /* ── Match JD Mutation ─────────────────────────────────────────── */
  const matchJdMutation = useMutation({
    mutationFn: async ({ resumeId, jobDescription, targetRole }: { resumeId: string; jobDescription: string; targetRole?: string }) => {
      const res = await api.post(`/resumes/${resumeId}/match-jd`, {
        jobDescription,
        targetRole,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setJdMatchResult(data.data);
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      toast.success('JD Match Completed', `Match Score: ${data.data.matchScore}% (${data.data.matchLevel})`);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to match job description';
      toast.error('Matching Failed', msg);
    },
  });

  /* ── Download Audit Report ──────────────────────────────────────── */
  const handleDownloadReport = async (resumeId: string) => {
    try {
      setIsDownloadingReport(true);
      const res = await api.get(`/resumes/${resumeId}/report`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/markdown;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Artem_Resume_Audit_Report.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Report Downloaded', 'Audit report saved as Artem_Resume_Audit_Report.md');
    } catch {
      toast.error('Download Failed', 'Could not generate report.');
    } finally {
      setIsDownloadingReport(false);
    }
  };

  /* ── Delete mutation ────────────────────────────────────────────── */
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/resumes/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
    },
  });

  /* ── Re-analyze mutation ────────────────────────────────────────── */
  const reanalyzeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/resumes/${id}/reanalyze`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
    },
  });

  /* ── Drag and drop handlers ─────────────────────────────────────── */
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSetFile(file);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndSetFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validateAndSetFile = (file: File) => {
    setFileValidationError(null);
    setUploadError(null);
    if (!file) return;

    if (file.size === 0) {
      setFileValidationError('The selected file is empty (0 bytes). Please choose a valid resume document.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileValidationError('File exceeds the 5 MB limit. Please choose a file under 5 MB.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    const isPdf = ext === 'pdf' || file.type === 'application/pdf';
    const isDocx =
      ext === 'docx' ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (!isPdf && !isDocx) {
      setFileValidationError('Invalid file type. Only PDF and DOCX files are accepted.');
      return;
    }

    setSelectedFile(file);
  };

  /* ── Loading / Error ────────────────────────────────────────────── */
  if (isLoading) return <LoadingState text="Loading resume data..." />;
  if (isError) return <ErrorState message="Failed to load resume data." onRetry={() => refetch()} />;

  /* ================================================================ */
  /*  UPLOAD VIEW: shown when no resume exists or user clicks Upload  */
  /* ================================================================ */
  if (!latestResume || showUploader) {
    return (
      <div className="max-w-xl mx-auto animate-fade-in">
        {isOnboarding && (
          <div className="mb-6 p-4 rounded-xl border border-primary/40 bg-primary/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in text-left">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center text-primary font-bold shrink-0">
                2/2
              </div>
              <div>
                <h3 className="text-body font-semibold text-text-primary">Step 2 of 2: Upload Your Resume</h3>
                <p className="text-body-sm text-text-secondary">
                  Upload your PDF resume to complete setup and unlock your Dashboard, AI mock interviews, and personalized roadmap.
                </p>
              </div>
            </div>
            <div className="text-caption font-semibold text-success px-3 py-1 bg-success/10 rounded-md border border-success/30 shrink-0">
              Final Step
            </div>
          </div>
        )}

        <div className="text-center mb-6">
          <p className="landing-mono-label text-amber-accent mb-2">ATS &amp; ROLE ALIGNMENT</p>
          <h1 className="font-display text-3xl sm:text-[2.4rem] font-bold tracking-tight text-text-primary">
            Resume{' '}
            <span className="font-editorial-serif text-gradient-amber-coral font-normal text-[1.12em]">
              Analyzer.
            </span>
          </h1>
          <p className="text-body text-text-secondary mt-1">
            Upload your resume for AI-powered analysis and transparent scoring
          </p>
        </div>

        {latestResume && (
          <div className="mb-4">
            <button
              onClick={() => {
                setShowUploader(false);
                setSelectedFile(null);
                setUploadError(null);
                setFileValidationError(null);
                setUploadProgress(0);
              }}
              className="text-body-sm text-accent hover:text-cyan font-medium transition-colors flex items-center gap-1.5"
            >
              ← Back to current analysis
            </button>
          </div>
        )}

        <Card padding="none" className="overflow-hidden">
          <div className="h-[2px] w-full bg-gradient-to-r from-amber-accent via-coral to-emerald" />
          <div className="aspect-[21/7] w-full bg-[#161614] border-b border-border overflow-hidden">
            <img
              src="/images/resume-audit.jpg"
              alt="Resume analysis visual blueprint"
              className="w-full h-full object-cover"
            />
          </div>
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => !selectedFile && !uploadMutation.isPending && fileInputRef.current?.click()}
            className={cn(
              'border-2 border-dashed rounded-xl p-10 text-center transition-all duration-200 m-5',
              dragActive
                ? 'border-primary bg-primary/5'
                : selectedFile
                  ? uploadError
                    ? 'border-error/40 bg-error/5'
                    : 'border-success/50 bg-success/5'
                  : 'border-border hover:border-primary/50 cursor-pointer',
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!selectedFile && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Upload className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-heading-3 text-text-primary mb-1">
                  {dragActive ? 'Drop your resume here' : 'Upload Resume'}
                </h3>
                <p className="text-body-sm text-text-secondary mb-3">
                  Drag and drop or click to select
                </p>
                <p className="text-caption text-text-muted">PDF or DOCX : Max 5 MB</p>

                {fileValidationError && (
                  <div className="mt-4 p-3 rounded-xl bg-error/10 border border-error/25 flex items-center justify-center gap-2 text-body-sm text-error animate-fade-in text-left">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-error" />
                    <span>{fileValidationError}</span>
                  </div>
                )}
              </>
            )}

            {selectedFile && (
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-success/10 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-7 w-7 text-success" />
                </div>
                <div className="flex items-center justify-center gap-3">
                  <File className="h-5 w-5 text-text-muted shrink-0" />
                  <div className="text-left">
                    <p className="text-body-sm font-medium text-text-primary truncate max-w-[280px]">
                      {selectedFile.name}
                    </p>
                    <p className="text-caption text-text-muted">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                  {!uploadMutation.isPending && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                        setUploadError(null);
                        setFileValidationError(null);
                        setUploadProgress(0);
                      }}
                      className="p-1 rounded-md hover:bg-surface-soft text-text-muted hover:text-text-primary transition-colors"
                      title="Remove selected file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {uploadMutation.isPending && (
                  <div className="space-y-3 py-2 animate-fade-in">
                    <div className="space-y-1">
                      <p className="text-body-sm font-semibold text-text-primary">
                        {uploadProgress < 100
                          ? `Uploading resume document (${uploadProgress}%)`
                          : 'Analyzing resume with AI...'}
                      </p>
                      <p className="text-caption text-text-secondary">
                        {uploadProgress < 100
                          ? 'Transferring document securely to server...'
                          : 'Evaluating skills, role alignment, impact metrics, and ATS compatibility...'}
                      </p>
                    </div>
                    <div className="w-full max-w-xs mx-auto">
                      <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full bg-primary rounded-full transition-all duration-300',
                            uploadProgress >= 100 && 'w-full animate-pulse',
                          )}
                          style={{ width: `${uploadProgress < 100 ? uploadProgress : 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {uploadError && (
                  <div className="p-4 rounded-xl bg-error/10 border border-error/25 text-left space-y-3 animate-fade-in">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="h-5 w-5 text-error shrink-0 mt-0.5" />
                      <div>
                        <p className="text-body-sm font-semibold text-text-primary">Analysis Failed</p>
                        <p className="text-caption text-text-secondary mt-0.5 leading-relaxed">{uploadError}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => selectedFile && uploadMutation.mutate(selectedFile)}
                        isLoading={uploadMutation.isPending}
                        leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                      >
                        Retry Analysis
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSelectedFile(null);
                          setUploadError(null);
                          setFileValidationError(null);
                          setUploadProgress(0);
                        }}
                      >
                        Choose Another File
                      </Button>
                      {latestResume && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setShowUploader(false);
                            setSelectedFile(null);
                            setUploadError(null);
                            setFileValidationError(null);
                            setUploadProgress(0);
                          }}
                        >
                          Keep Previous Analysis
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedFile && !uploadMutation.isPending && !uploadError && (
            <div className="px-5 pb-5 flex gap-3 justify-center">
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setSelectedFile(null);
                  setUploadError(null);
                  setFileValidationError(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => uploadMutation.mutate(selectedFile)}
                isLoading={uploadMutation.isPending}
                leftIcon={<Upload className="h-4 w-4" />}
              >
                Upload & Analyze
              </Button>
            </div>
          )}
        </Card>
      </div>
    );
  }

  /* ================================================================ */
  /*  ANALYSIS VIEW: display results from the database                */
  /* ================================================================ */
  const r = latestResume;
  const resumeBreakdown = getResumeBreakdown(r);
  const atsBreakdown = getAtsBreakdown(r);

  return (
    <div className="space-y-6 animate-fade-in relative">
      {/* Toast notification */}
      {copyNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-surface border border-primary/30 text-text-primary px-4 py-2.5 rounded-xl shadow-modal flex items-center gap-2 animate-fade-in text-body-sm font-medium">
          <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
          <span>{copyNotice}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="landing-mono-label text-coral mb-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-accent" />
            <span>ATS &amp; ROLE ALIGNMENT</span>
          </p>
          <h1 className="font-display text-heading-1 text-text-primary">
            Resume{' '}
            <span className="font-editorial-serif text-gradient-amber-coral font-normal text-[1.12em]">
              Analyzer.
            </span>
          </h1>
          <p className="text-body text-text-secondary mt-1">
            Grounded resume audit with transparent scoring and verified template recommendations
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => handleDownloadReport(r._id)}
            isLoading={isDownloadingReport}
            disabled={isDownloadingReport}
          >
            {isDownloadingReport ? 'Downloading...' : 'Download Audit Report'}
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Sparkles className="h-4 w-4" />}
            onClick={() => reanalyzeMutation.mutate(r._id)}
            isLoading={reanalyzeMutation.isPending}
            disabled={reanalyzeMutation.isPending}
          >
            {reanalyzeMutation.isPending ? 'Analyzing with AI...' : 'Re-analyze with AI'}
          </Button>
          <Button
            variant="secondary"
            size="md"
            leftIcon={<Upload className="h-4 w-4" />}
            onClick={() => {
              setUploadError(null);
              setFileValidationError(null);
              setSelectedFile(null);
              setShowUploader(true);
            }}
          >
            Upload a different resume
          </Button>
        </div>
      </div>

      {/* Re-analyze Error Banner with Retry */}
      {reanalyzeMutation.isError && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-body-sm text-error animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-error" />
            <span>
              {(reanalyzeMutation.error as any)?.response?.data?.error?.message ||
                'Failed to re-analyze resume with AI. Please check your AI API key and retry.'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => reanalyzeMutation.mutate(r._id)}
              isLoading={reanalyzeMutation.isPending}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Retry
            </Button>
            <button
              onClick={() => reanalyzeMutation.reset()}
              className="text-caption text-text-muted hover:text-text-primary underline px-2 py-1 font-medium"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* AI Processing Needed Prompt */}
      {r.skills.length === 0 && (
        <div className="card-ai p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
          <div>
            <p className="text-body-sm font-semibold text-text-primary">Comprehensive AI Analysis Available</p>
            <p className="text-caption text-text-secondary">Click re-analyze to extract your skills, ATS score, weak points, and tailored interview questions using AI.</p>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Sparkles className="h-4 w-4" />}
            onClick={() => reanalyzeMutation.mutate(r._id)}
            isLoading={reanalyzeMutation.isPending}
            disabled={reanalyzeMutation.isPending}
          >
            {reanalyzeMutation.isPending ? 'Analyzing…' : 'Run Full AI Analysis'}
          </Button>
        </div>
      )}

      {/* File info banner */}
      <div className="card-base px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <FileText className="h-4.5 w-4.5 text-primary" />
          </div>
          <div>
            <p className="text-body-sm font-medium text-text-primary">{r.fileName}</p>
            <p className="text-caption text-text-muted">
              {formatFileSize(r.fileSize)} • Uploaded {new Date(r.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={getAssetUrl(r.fileUrl)}
            download
            className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-soft transition-colors"
            title="Download resume"
          >
            <Download className="h-4 w-4" />
          </a>
          <button
            onClick={() => {
              if (confirm('Delete this resume and its analysis?')) {
                deleteMutation.mutate(r._id);
              }
            }}
            className="p-2 rounded-lg text-text-muted hover:text-error hover:bg-error/10 transition-colors"
            title="Delete resume"
            disabled={deleteMutation.isPending}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Score Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card padding="lg" className="flex flex-col items-center text-center">
          <p className="text-body-sm text-text-secondary mb-1">Resume Score</p>
          <span className="text-caption text-text-muted mb-2">Holistic Quality & Impact</span>
          <CircularProgress value={r.resumeScore} size={110} strokeWidth={8} />
          <p className={cn('text-body-sm font-semibold mt-2', getReadinessClass(r.resumeScore))}>
            {r.resumeScore >= 80 ? 'Strong (80+)' : r.resumeScore >= 60 ? 'Good (60-79)' : 'Needs Work (<60)'}
          </p>
          <button
            onClick={() => {
              setShowBreakdown(true);
              setBreakdownTab('resume');
            }}
            className="text-caption text-primary hover:underline mt-2 font-medium flex items-center gap-1"
          >
            <span>View 4-part breakdown</span>
            <ChevronDown className="h-3 w-3" />
          </button>
        </Card>

        <Card padding="lg" className="flex flex-col items-center text-center">
          <p className="text-body-sm text-text-secondary mb-1">ATS Score</p>
          <span className="text-caption text-text-muted mb-2">Parsability & Keyword Match</span>
          <CircularProgress value={r.atsScore} size={110} strokeWidth={8} />
          <p className={cn('text-body-sm font-semibold mt-2', getReadinessClass(r.atsScore))}>
            {r.atsScore >= 80 ? 'Highly Parsable' : r.atsScore >= 60 ? 'Standard Parsable' : 'Parser Risks'}
          </p>
          <button
            onClick={() => {
              setShowBreakdown(true);
              setBreakdownTab('ats');
            }}
            className="text-caption text-primary hover:underline mt-2 font-medium flex items-center gap-1"
          >
            <span>View ATS diagnostics</span>
            <ChevronDown className="h-3 w-3" />
          </button>
        </Card>

        <Card padding="lg" className="flex flex-col items-center text-center">
          <p className="text-body-sm text-text-secondary mb-1">Analysis Summary</p>
          <span className="text-caption text-text-muted mb-2">Actionable Findings</span>
          <div className="flex items-center gap-4 mt-4">
            <div className="text-center">
              <p className="text-heading-2 font-bold text-warning">{r.weakDescriptions.length}</p>
              <p className="text-caption text-text-muted">Weak Areas</p>
            </div>
            <div className="text-center">
              <p className="text-heading-2 font-bold text-error">{r.missingSkills.length}</p>
              <p className="text-caption text-text-muted">Missing Skills</p>
            </div>
            <div className="text-center">
              <p className="text-heading-2 font-bold text-info">{r.grammarIssues}</p>
              <p className="text-caption text-text-muted">Grammar</p>
            </div>
          </div>
          <button
            onClick={() => {
              setShowBreakdown(true);
              setBreakdownTab('methodology');
            }}
            className="text-caption text-text-muted hover:text-text-primary hover:underline mt-4 font-medium flex items-center gap-1"
          >
            <HelpCircle className="h-3 w-3" />
            <span>How scoring works</span>
          </button>
        </Card>
      </div>

      {/* Short Collapsible Section: How Resume Score is Calculated */}
      <Card padding="md" className="border-primary/20">
        <button
          onClick={() => setShowScoreExplanation(!showScoreExplanation)}
          className="w-full flex items-center justify-between text-left group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-body-sm font-semibold text-text-primary group-hover:text-primary transition-colors">
                  How the Resume Score (out of 100) is Calculated
                </span>
                <Badge variant="info" size="sm">Scoring Formula</Badge>
              </div>
              <p className="text-caption text-text-secondary mt-0.5">
                Objective 4-dimension weighted formula measuring candidate hiring appeal and impact.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-caption text-text-muted group-hover:text-text-primary px-2 py-1 rounded-md transition-colors shrink-0">
            <span>{showScoreExplanation ? 'Hide' : 'Explain score'}</span>
            {showScoreExplanation ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </div>
        </button>

        {showScoreExplanation && (
          <div className="mt-4 pt-4 border-t border-border space-y-4 animate-fade-in text-body-sm">
            <p className="text-caption text-text-secondary leading-relaxed">
              Your composite Resume Score is an evidence-based assessment of your document strength. Rather than arbitrary grading, our AI auditor evaluates four key dimensions using an objective, weighted mathematical formula:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-surface-soft border border-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-primary text-caption">1. Impact & Metrics</span>
                  <span className="text-caption font-bold text-primary">35%</span>
                </div>
                <p className="text-caption text-text-secondary leading-relaxed">
                  Evaluates whether achievements include verified quantitative metrics, scale indicators, and active outcome verbs instead of passive task lists.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-surface-soft border border-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-primary text-caption">2. Role Relevance</span>
                  <span className="text-caption font-bold text-primary">25%</span>
                </div>
                <p className="text-caption text-text-secondary leading-relaxed">
                  Evaluates technical domain depth, modern stack proficiencies, and alignment with modern industry engineering expectations.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-surface-soft border border-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-primary text-caption">3. Structure & Flow</span>
                  <span className="text-caption font-bold text-primary">20%</span>
                </div>
                <p className="text-caption text-text-secondary leading-relaxed">
                  Evaluates clear section hierarchy, chronological consistency, readability, and scannability for human hiring managers.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-surface-soft border border-border space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-primary text-caption">4. Clarity & Language</span>
                  <span className="text-caption font-bold text-primary">20%</span>
                </div>
                <p className="text-caption text-text-secondary leading-relaxed">
                  Evaluates grammatical accuracy, professional tone, active voice, conciseness, and elimination of filler phrases.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-caption">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-text-primary">Calculation Formula:</span>
                <code className="font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                  Score = (Impact × 0.35) + (Relevance × 0.25) + (Structure × 0.20) + (Clarity × 0.20)
                </code>
              </div>
              <span className="text-text-muted">
                Each dimension is scored 0–100, yielding a composite score out of 100.
              </span>
            </div>
          </div>
        )}
      </Card>

      {/* Transparent Score Breakdown & Methodology Section */}
      <Card padding="lg" className="border-primary/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Score Breakdown & Transparency Diagnostics</CardTitle>
              <Badge variant="info" size="sm">Weighted Rubric</Badge>
            </div>
            <p className="text-caption text-text-secondary mt-0.5">
              Transparent evaluation explaining how both scores are calculated. A score is an evidence-based guideline, never an absolute pass/fail guarantee.
            </p>
          </div>
          <button
            onClick={() => setShowBreakdown(!showBreakdown)}
            className="text-caption font-medium text-text-muted hover:text-text-primary flex items-center gap-1 shrink-0 px-2.5 py-1.5 rounded-lg hover:bg-surface-soft transition-colors"
          >
            {showBreakdown ? (
              <>
                <span>Collapse</span>
                <ChevronUp className="h-4 w-4" />
              </>
            ) : (
              <>
                <span>Expand breakdown</span>
                <ChevronDown className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        {showBreakdown && (
          <div className="mt-4 space-y-5 animate-fade-in">
            {/* Tabs */}
            <Tabs
              tabs={[
                { id: 'resume', label: `Resume Score Breakdown (${r.resumeScore}/100)` },
                { id: 'ats', label: `ATS Score Breakdown (${r.atsScore}/100)` },
                { id: 'methodology', label: 'ATS Reality Check & Methodology' },
              ]}
              activeTab={breakdownTab}
              onChange={(t) => setBreakdownTab(t as any)}
            />

            {/* TAB 1: RESUME SCORE */}
            {breakdownTab === 'resume' && (
              <div className="space-y-4 animate-fade-in">
                <div className="p-3.5 rounded-xl bg-surface-soft border border-border flex items-start justify-between gap-3">
                  <div>
                    <p className="text-body-sm font-semibold text-text-primary">
                      Composite Resume Score: {r.resumeScore} / 100
                    </p>
                    <p className="text-caption text-text-secondary mt-0.5">
                      Formula: (Impact × 35%) + (Relevance × 25%) + (Structure × 20%) + (Language × 20%)
                    </p>
                  </div>
                  <Badge variant={r.resumeScore >= 80 ? 'success' : r.resumeScore >= 60 ? 'warning' : 'error'} size="md">
                    {r.resumeScore >= 80 ? 'Strong Candidate' : r.resumeScore >= 60 ? 'Competitive' : 'Action Required'}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Dimension 1: Impact & Metrics (35%) */}
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-body-sm font-semibold text-text-primary">Impact & Metrics</span>
                        <span className="text-caption text-text-muted ml-2">(Weight: 35%)</span>
                      </div>
                      <span className={cn('text-body-sm font-bold', getReadinessClass(resumeBreakdown.impactAndMetrics.score))}>
                        {resumeBreakdown.impactAndMetrics.score}/100
                      </span>
                    </div>
                    <ProgressBar value={resumeBreakdown.impactAndMetrics.score} size="md" />
                    <p className="text-caption text-text-secondary leading-relaxed pt-1">
                      {resumeBreakdown.impactAndMetrics.feedback || 'Evaluates whether achievements are quantified with verified metrics and active verbs vs passive duty lists.'}
                    </p>
                  </div>

                  {/* Dimension 2: Content Relevance (25%) */}
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-body-sm font-semibold text-text-primary">Content Relevance</span>
                        <span className="text-caption text-text-muted ml-2">(Weight: 25%)</span>
                      </div>
                      <span className={cn('text-body-sm font-bold', getReadinessClass(resumeBreakdown.contentRelevance.score))}>
                        {resumeBreakdown.contentRelevance.score}/100
                      </span>
                    </div>
                    <ProgressBar value={resumeBreakdown.contentRelevance.score} size="md" />
                    <p className="text-caption text-text-secondary leading-relaxed pt-1">
                      {resumeBreakdown.contentRelevance.feedback || 'Evaluates demonstrated depth of technical skills, project scope, and alignment with modern industry standards.'}
                    </p>
                  </div>

                  {/* Dimension 3: Structure & Formatting (20%) */}
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-body-sm font-semibold text-text-primary">Structure & Formatting</span>
                        <span className="text-caption text-text-muted ml-2">(Weight: 20%)</span>
                      </div>
                      <span className={cn('text-body-sm font-bold', getReadinessClass(resumeBreakdown.structureAndFormatting.score))}>
                        {resumeBreakdown.structureAndFormatting.score}/100
                      </span>
                    </div>
                    <ProgressBar value={resumeBreakdown.structureAndFormatting.score} size="md" />
                    <p className="text-caption text-text-secondary leading-relaxed pt-1">
                      {resumeBreakdown.structureAndFormatting.feedback || 'Evaluates chronological consistency, section flow, visual hierarchy, and scannability for human reviewers.'}
                    </p>
                  </div>

                  {/* Dimension 4: Language & Clarity (20%) */}
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-body-sm font-semibold text-text-primary">Language & Clarity</span>
                        <span className="text-caption text-text-muted ml-2">(Weight: 20%)</span>
                      </div>
                      <span className={cn('text-body-sm font-bold', getReadinessClass(resumeBreakdown.languageAndClarity.score))}>
                        {resumeBreakdown.languageAndClarity.score}/100
                      </span>
                    </div>
                    <ProgressBar value={resumeBreakdown.languageAndClarity.score} size="md" />
                    <p className="text-caption text-text-secondary leading-relaxed pt-1">
                      {resumeBreakdown.languageAndClarity.feedback || 'Evaluates grammatical accuracy, professional tone, conciseness, and elimination of filler phrasing.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: ATS SCORE */}
            {breakdownTab === 'ats' && (
              <div className="space-y-4 animate-fade-in">
                <div className="p-3.5 rounded-xl bg-surface-soft border border-border flex items-start justify-between gap-3">
                  <div>
                    <p className="text-body-sm font-semibold text-text-primary">
                      Heuristic ATS Score: {r.atsScore} / 100
                    </p>
                    <p className="text-caption text-text-secondary mt-0.5">
                      Formula: (Keywords × 40%) + (Section Headers × 25%) + (Format Parsability × 20%) + (Contact Essentials × 15%)
                    </p>
                  </div>
                  <Badge variant={r.atsScore >= 80 ? 'success' : r.atsScore >= 60 ? 'warning' : 'error'} size="md">
                    {r.atsScore >= 80 ? 'Highly Machine-Readable' : r.atsScore >= 60 ? 'Moderately Parsable' : 'High Parser Risk'}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* ATS Dimension 1: Keyword Match (40%) */}
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-body-sm font-semibold text-text-primary">Keyword Match Density</span>
                        <span className="text-caption text-text-muted ml-2">(Weight: 40%)</span>
                      </div>
                      <span className={cn('text-body-sm font-bold', getReadinessClass(atsBreakdown.keywordMatch.score))}>
                        {atsBreakdown.keywordMatch.score}/100
                      </span>
                    </div>
                    <ProgressBar value={atsBreakdown.keywordMatch.score} size="md" />
                    <p className="text-caption text-text-secondary leading-relaxed pt-1">
                      {atsBreakdown.keywordMatch.feedback || 'Presence and context of role-relevant frameworks, tools, libraries, and technical terms searched by hiring algorithms.'}
                    </p>
                  </div>

                  {/* ATS Dimension 2: Section Structure (25%) */}
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-body-sm font-semibold text-text-primary">Standard Section Headers</span>
                        <span className="text-caption text-text-muted ml-2">(Weight: 25%)</span>
                      </div>
                      <span className={cn('text-body-sm font-bold', getReadinessClass(atsBreakdown.sectionStructure.score))}>
                        {atsBreakdown.sectionStructure.score}/100
                      </span>
                    </div>
                    <ProgressBar value={atsBreakdown.sectionStructure.score} size="md" />
                    <p className="text-caption text-text-secondary leading-relaxed pt-1">
                      {atsBreakdown.sectionStructure.feedback || 'Adherence to universally recognized section names (e.g. Work Experience, Education, Skills) that automated parsers look for.'}
                    </p>
                  </div>

                  {/* ATS Dimension 3: Formatting Parsability (20%) */}
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-body-sm font-semibold text-text-primary">Formatting Parsability</span>
                        <span className="text-caption text-text-muted ml-2">(Weight: 20%)</span>
                      </div>
                      <span className={cn('text-body-sm font-bold', getReadinessClass(atsBreakdown.formattingParsability.score))}>
                        {atsBreakdown.formattingParsability.score}/100
                      </span>
                    </div>
                    <ProgressBar value={atsBreakdown.formattingParsability.score} size="md" />
                    <p className="text-caption text-text-secondary leading-relaxed pt-1">
                      {atsBreakdown.formattingParsability.feedback || 'Linear text readability without multi-column tables, text frames, or vector glyphs that cause OCR corruption.'}
                    </p>
                  </div>

                  {/* ATS Dimension 4: Contact & Essentials (15%) */}
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-body-sm font-semibold text-text-primary">Contact & Essentials</span>
                        <span className="text-caption text-text-muted ml-2">(Weight: 15%)</span>
                      </div>
                      <span className={cn('text-body-sm font-bold', getReadinessClass(atsBreakdown.contactAndEssentials.score))}>
                        {atsBreakdown.contactAndEssentials.score}/100
                      </span>
                    </div>
                    <ProgressBar value={atsBreakdown.contactAndEssentials.score} size="md" />
                    <p className="text-caption text-text-secondary leading-relaxed pt-1">
                      {atsBreakdown.contactAndEssentials.feedback || 'Machine-detectable candidate name, email, phone number, location, and clickable professional links.'}
                    </p>
                  </div>
                </div>

                {/* Important ATS Disclaimer Banner */}
                <div className="p-3.5 rounded-xl bg-info/10 border border-info/20 flex items-start gap-3">
                  <Info className="h-5 w-5 text-info shrink-0 mt-0.5" />
                  <div className="space-y-1 text-body-sm">
                    <p className="font-semibold text-text-primary">
                      Why This Is a Heuristic Guide, Not an Absolute ATS Verdict
                    </p>
                    <p className="text-caption text-text-secondary leading-relaxed">
                      {r.scoreMethodology?.disclaimer ||
                        'Notice: ATS Score is an automated heuristic guideline for keyword density and formatting parsability. It is not an absolute measure or guarantee that any employer\'s specific applicant tracking system (e.g. Workday, Greenhouse, Taleo) will accept or reject your resume.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: METHODOLOGY & ATS REALITY CHECK */}
            {breakdownTab === 'methodology' && (
              <div className="space-y-4 animate-fade-in text-body-sm">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-1.5">
                    <div className="flex items-center gap-2 text-primary font-semibold">
                      <Sliders className="h-4 w-4" />
                      <span>1. Custom Employer Filters</span>
                    </div>
                    <p className="text-caption text-text-secondary leading-relaxed">
                      Different companies configure custom boolean filters (e.g. &ldquo;Must have 3+ years Node.js&rdquo; or degree requirements). An ATS doesn&rsquo;t use a universal pass/fail threshold.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-1.5">
                    <div className="flex items-center gap-2 text-info font-semibold">
                      <FileText className="h-4 w-4" />
                      <span>2. Multiple Parsing Engines</span>
                    </div>
                    <p className="text-caption text-text-secondary leading-relaxed">
                      Greenhouse, Workday, Taleo, and Lever each use distinct parsers (e.g., Sovren, Textkernel). Standardizing headers and avoiding multi-column tables ensures maximum compatibility across all of them.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-soft border border-border space-y-1.5">
                    <div className="flex items-center gap-2 text-success font-semibold">
                      <ShieldCheck className="h-4 w-4" />
                      <span>3. Human Recruiter Review</span>
                    </div>
                    <p className="text-caption text-text-secondary leading-relaxed">
                      In over 90% of mid-to-large companies, a human recruiter reviews resumes that meet basic filters. Clear impact metrics and concise language matter just as much as raw keyword presence.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-warning/10 border border-warning/20 flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-text-primary">
                      Ethical AI & Truthfulness Standards
                    </p>
                    <p className="text-caption text-text-secondary leading-relaxed">
                      Artem-AI strictly prohibits fabricating metrics, years of experience, employers, or certifications. When our analyzer detects weak or unquantified bullet points, it provides template suggestions with bracketed placeholders like <code className="text-warning font-mono bg-warning/15 px-1 py-0.5 rounded border border-warning/30">[insert verified user count]</code>. You must always replace these with your genuine achievements before submitting.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* ── JOB DESCRIPTION MATCHER (AI Grounded Target Role Matching) ── */}
      <Card padding="lg" variant="ai" className="border-primary/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="flex items-center gap-2">
                <span>Job Description Matcher</span>
                <AIBadge />
              </CardTitle>
              <p className="text-caption text-text-secondary">
                Evaluate your resume against a specific target job posting to find keyword gaps, role alignment, and predicted interview questions.
              </p>
            </div>
          </div>
        </div>

        {/* Input Form */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-1">
              <label className="block text-caption font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Target Role Title
              </label>
              <input
                type="text"
                placeholder="e.g. Senior Backend Engineer"
                value={jdRole}
                onChange={(e) => setJdRole(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border text-body-sm text-text-primary focus:outline-none focus:border-primary transition-colors"
              />
            </div>
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-caption font-semibold text-text-secondary uppercase tracking-wider">
                  Target Job Description or Requirements
                </label>
                <span
                  className={cn(
                    'text-caption font-mono transition-colors',
                    jdText.trim().length >= 50 ? 'text-success font-medium' : 'text-text-muted',
                  )}
                >
                  {jdText.trim().length} / 50 characters minimum
                </span>
              </div>
              <textarea
                rows={4}
                placeholder="Paste the full job description, required qualifications, and responsibilities here..."
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-body-sm text-text-primary focus:outline-none focus:border-primary transition-colors resize-y leading-relaxed"
              />
            </div>
          </div>

          {/* Action Row with Character Counter Feedback & Visibly Disabled Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="text-caption">
              {!r?._id ? (
                <span className="text-warning flex items-center gap-1.5 font-medium">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Please upload and analyze a resume first.
                </span>
              ) : jdText.trim().length < 50 ? (
                <span className="text-text-muted flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  Enter at least 50 characters to evaluate job alignment ({Math.max(0, 50 - jdText.trim().length)} more needed).
                </span>
              ) : (
                <span className="text-success flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  Ready to match against your analyzed resume.
                </span>
              )}
            </div>

            <Button
              variant="primary"
              size="md"
              leftIcon={<Sparkles className="h-4 w-4" />}
              onClick={() => {
                const jdTrimmed = jdText.trim();
                if (!r?._id || jdTrimmed.length < 50) return;
                matchJdMutation.mutate({
                  resumeId: r._id,
                  jobDescription: jdTrimmed,
                  targetRole: jdRole.trim() || undefined,
                });
              }}
              isLoading={matchJdMutation.isPending}
              disabled={!r?._id || jdText.trim().length < 50 || matchJdMutation.isPending}
              className={cn(
                (!r?._id || jdText.trim().length < 50) &&
                  'opacity-50 cursor-not-allowed pointer-events-none shadow-none',
              )}
            >
              {matchJdMutation.isPending ? 'Analyzing JD Alignment with AI...' : 'Match Resume Against JD'}
            </Button>
          </div>
        </div>

        {/* Match Result Display */}
        {jdMatchResult && (
          <div className="mt-6 pt-6 border-t border-border/80 space-y-6 animate-fade-in">
            {/* Top Score Banner */}
            <div className="p-4 rounded-xl bg-surface-soft border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <CircularProgress value={jdMatchResult.matchScore} size={84} strokeWidth={7} />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-heading-3 font-bold text-text-primary">
                      {jdMatchResult.matchScore}% Match
                    </h3>
                    <Badge
                      variant={
                        jdMatchResult.matchLevel === 'High Match'
                          ? 'success'
                          : jdMatchResult.matchLevel === 'Moderate Match'
                          ? 'warning'
                          : 'error'
                      }
                      size="md"
                    >
                      {jdMatchResult.matchLevel}
                    </Badge>
                  </div>
                  <p className="text-body-sm text-text-secondary mt-0.5">
                    Target Alignment for: <span className="font-semibold text-text-primary">{jdRole || 'Specified Role'}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* 4-Factor Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
                <div className="flex items-center justify-between text-body-sm">
                  <span className="font-medium text-text-secondary">Required Skills (40%)</span>
                  <span className="font-bold text-primary">{jdMatchResult.scoreBreakdown.requiredSkillsMatch}%</span>
                </div>
                <ProgressBar value={jdMatchResult.scoreBreakdown.requiredSkillsMatch} size="sm" />
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
                <div className="flex items-center justify-between text-body-sm">
                  <span className="font-medium text-text-secondary">Experience (25%)</span>
                  <span className="font-bold text-primary">{jdMatchResult.scoreBreakdown.experienceAlignment}%</span>
                </div>
                <ProgressBar value={jdMatchResult.scoreBreakdown.experienceAlignment} size="sm" />
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
                <div className="flex items-center justify-between text-body-sm">
                  <span className="font-medium text-text-secondary">Domain Relevance (20%)</span>
                  <span className="font-bold text-primary">{jdMatchResult.scoreBreakdown.domainRelevance}%</span>
                </div>
                <ProgressBar value={jdMatchResult.scoreBreakdown.domainRelevance} size="sm" />
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
                <div className="flex items-center justify-between text-body-sm">
                  <span className="font-medium text-text-secondary">Keyword Coverage (15%)</span>
                  <span className="font-bold text-primary">{jdMatchResult.scoreBreakdown.keywordCoverage}%</span>
                </div>
                <ProgressBar value={jdMatchResult.scoreBreakdown.keywordCoverage} size="sm" />
              </div>
            </div>

            {/* Matched vs Missing Skills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-surface border border-border space-y-2.5">
                <div className="flex items-center gap-2 text-success font-semibold text-body-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Matching Skills & Competencies ({jdMatchResult.matchedSkills.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {jdMatchResult.matchedSkills.map((s, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg text-caption font-medium bg-success/10 text-success border border-success/30">
                      {s}
                    </span>
                  ))}
                  {jdMatchResult.matchedSkills.length === 0 && (
                    <p className="text-caption text-text-muted">No explicit required skills detected in resume text.</p>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-border space-y-2.5">
                <div className="flex items-center gap-2 text-warning font-semibold text-body-sm">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Skill Gaps for This Posting ({jdMatchResult.missingSkills.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {jdMatchResult.missingSkills.map((s, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg text-caption font-medium bg-warning/10 text-warning border border-warning/30">
                      {s}
                    </span>
                  ))}
                  {jdMatchResult.missingSkills.length === 0 && (
                    <p className="text-caption text-text-muted">No skill gaps identified for this job posting!</p>
                  )}
                </div>
              </div>
            </div>

            {/* Honest Recommendations */}
            {jdMatchResult.recommendations?.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-body-sm font-semibold text-text-primary flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span>Honest Tailoring Recommendations</span>
                </h4>
                <div className="space-y-2">
                  {jdMatchResult.recommendations.map((rec, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-surface border border-border/80 flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-primary/10 text-primary font-bold text-caption flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1 text-body-sm">
                        <span className="font-semibold text-text-primary">{rec.area}: </span>
                        <span className="text-text-secondary"><PlaceholderText text={rec.suggestion} /></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tailored Interview Questions */}
            {jdMatchResult.tailoredInterviewQuestions?.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-body-sm font-semibold text-text-primary flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-info" />
                  <span>Predicted Interview Questions for This Posting</span>
                </h4>
                <div className="space-y-2">
                  {jdMatchResult.tailoredInterviewQuestions.map((q, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-surface border border-border/80 flex items-start gap-3">
                      <span className="text-caption font-mono text-info mt-0.5">Q{idx + 1}.</span>
                      <p className="text-body-sm text-text-primary">{q}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Detected Skills */}
      <Card padding="lg">
        <button onClick={() => toggleSection('skills')} className="w-full flex items-center justify-between">
          <CardTitle>Detected Skills</CardTitle>
          {expandedSections.includes('skills') ? (
            <ChevronUp className="h-4 w-4 text-text-muted" />
          ) : (
            <ChevronDown className="h-4 w-4 text-text-muted" />
          )}
        </button>
        {expandedSections.includes('skills') && (
          <div className="flex flex-wrap gap-2 mt-4">
            {r.skills.map((skill) => (
              <Badge key={skill} variant="info" size="md">{skill}</Badge>
            ))}
          </div>
        )}
      </Card>

      {/* Missing Skills */}
      <Card padding="lg">
        <button onClick={() => toggleSection('missing')} className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle>Missing Skills for Target Role</CardTitle>
            <AIBadge />
          </div>
          {expandedSections.includes('missing') ? (
            <ChevronUp className="h-4 w-4 text-text-muted" />
          ) : (
            <ChevronDown className="h-4 w-4 text-text-muted" />
          )}
        </button>
        {expandedSections.includes('missing') && (
          <div className="flex flex-wrap gap-2 mt-4">
            {r.missingSkills.map((skill) => (
              <Badge key={skill} variant="warning" size="md">{skill}</Badge>
            ))}
          </div>
        )}
      </Card>

      {/* Weak Descriptions with Strict Grounding & Placeholders */}
      <Card padding="lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Weak & Unquantified Descriptions</CardTitle>
            <Badge variant="warning" size="sm">Verification Required</Badge>
          </div>
        </CardHeader>

        {/* Verification Notice Banner */}
        <div className="p-4 rounded-xl bg-warning/10 border border-warning/20 mb-4 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-warning mt-0.5 shrink-0" />
          <div className="space-y-1 text-body-sm">
            <p className="font-semibold text-text-primary">
              Strict Truthfulness Policy: Do Not Copy Hypothetical Metrics
            </p>
            <p className="text-text-secondary text-caption leading-relaxed">
              The suggestions below use bracketed placeholders such as{' '}
              <code className="text-warning font-mono bg-warning/10 px-1 py-0.5 rounded border border-warning/20">[insert verified user count]</code>{' '}
              to illustrate how to quantify achievements. <strong>Never copy unverified metrics or fictitious experience into your resume.</strong> Click <strong>Customize & Verify</strong> to substitute your truthful figures before copying.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {r.weakDescriptions.map((wd, i) => (
            <div key={i} className="p-4 bg-surface-soft rounded-lg border border-border">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                  <p className="text-body-sm font-semibold text-text-primary">{wd.section}</p>
                </div>
                <span className="text-caption font-semibold px-2 py-0.5 rounded bg-warning/15 text-warning border border-warning/30">
                  Hypothetical Template
                </span>
              </div>
              <p className="text-body-sm text-text-secondary mb-3 pl-6">{wd.issue}</p>

              <div className="pl-6 card-ai p-3.5 rounded-lg space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-ai-text shrink-0" />
                    <span className="text-caption font-semibold text-ai-text">
                      Suggested Template Rewrite
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openCustomizeModal(wd.section, wd.suggestion)}
                      leftIcon={<Sliders className="h-3.5 w-3.5" />}
                    >
                      Customize & Verify
                    </Button>
                    <button
                      onClick={() => {
                        setCopiedIndex(i);
                        copyToClipboard(
                          wd.suggestion,
                          'Copied template! Remember to replace all placeholders with verified data.',
                        );
                        setTimeout(() => setCopiedIndex(null), 2000);
                      }}
                      className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface transition-colors"
                      title="Copy raw template with placeholders"
                    >
                      {copiedIndex === i ? (
                        <Check className="h-4 w-4 text-success" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-body-sm text-text-primary">
                  <PlaceholderText text={wd.suggestion} />
                </div>

                <div className="pt-1 text-[0.75rem] text-text-muted flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-text-muted shrink-0" />
                  <span>Note: Verify your actual performance data before adding to your resume.</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Improvement Suggestions */}
      <Card padding="lg" variant="ai">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AIBadge />
            <CardTitle>Grounded Improvement Recommendations</CardTitle>
          </div>
          <span className="text-caption text-text-muted">Strictly based on your resume</span>
        </div>
        <div className="space-y-3">
          {r.suggestions.map((s, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-surface-soft/60 transition-colors">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-caption font-bold text-primary">{i + 1}</span>
              </div>
              <div className="text-body-sm text-text-primary flex-1 leading-relaxed">
                <PlaceholderText text={s} />
              </div>
              <button
                onClick={() => copyToClipboard(s, 'Copied recommendation to clipboard')}
                className="p-1 text-text-muted hover:text-text-primary rounded transition-colors"
                title="Copy suggestion"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      {/* Interview Questions */}
      <Card padding="lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CardTitle>Resume-Based Interview Questions</CardTitle>
              <AIBadge />
            </div>
            <span className="text-caption text-text-muted">Tailored to your stated projects</span>
          </div>
        </CardHeader>
        <div className="space-y-2">
          {r.interviewQuestions.map((q, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-soft transition-colors">
              <MessageSquare className="h-4 w-4 text-text-muted shrink-0" />
              <p className="text-body-sm text-text-primary">{q}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Customize & Verify Modal */}
      {customizingState && (
        <Modal
          isOpen={true}
          onClose={() => setCustomizingState(null)}
          title="Verify & Customize Statement"
          size="lg"
        >
          <div className="space-y-4">
            {/* Strict Truth Warning */}
            <div className="p-3.5 rounded-xl bg-warning/10 border border-warning/25 flex items-start gap-2.5">
              <ShieldAlert className="h-5 w-5 text-warning shrink-0 mt-0.5" />
              <div className="space-y-1 text-body-sm">
                <p className="font-semibold text-text-primary">
                  Strict Truthfulness Requirement
                </p>
                <p className="text-caption text-text-secondary leading-relaxed">
                  Never use fictitious metrics, years, employers, or achievements. Ground every claim in your real, verifiable experience. Discrepancies found during interview technical screenings or background checks can cause immediate disqualification.
                </p>
              </div>
            </div>

            {/* Section label */}
            <div className="flex items-center gap-2">
              <span className="text-caption font-medium text-text-muted">Target Section:</span>
              <Badge variant="info" size="sm">{customizingState.section}</Badge>
            </div>

            {/* Placeholders Form */}
            {customizingState.placeholders.length > 0 ? (
              <div className="space-y-3">
                <p className="text-caption font-semibold text-text-secondary uppercase tracking-wider">
                  Fill In Your Verified Metrics
                </p>
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {customizingState.placeholders.map((ph, idx) => {
                    const cleanLabel = ph
                      .replace(/^\[insert\s+/i, '')
                      .replace(/^\[/, '')
                      .replace(/\]$/, '')
                      .trim();
                    const currentValue = customizingState.values[ph] || '';
                    return (
                      <div key={idx} className="p-2.5 rounded-lg bg-surface-soft border border-border">
                        <label className="block text-caption font-medium text-text-primary mb-1">
                          {cleanLabel.charAt(0).toUpperCase() + cleanLabel.slice(1)}
                        </label>
                        <input
                          type="text"
                          value={currentValue}
                          onChange={(e) => {
                            setCustomizingState({
                              ...customizingState,
                              values: {
                                ...customizingState.values,
                                [ph]: e.target.value,
                              },
                            });
                          }}
                          placeholder={`Enter your real data for ${ph}`}
                          className="w-full px-3 py-1.5 text-body-sm rounded-lg bg-surface border border-border text-text-primary focus:outline-none focus:border-primary transition-colors"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-caption text-text-muted">
                This template has no dynamic placeholders. Review and confirm that the wording accurately reflects your actual responsibilities.
              </p>
            )}

            {/* Live Preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-caption font-semibold text-text-secondary uppercase tracking-wider">
                  Verified Statement Preview
                </p>
                {customizingState.placeholders.some((ph) => !customizingState.values[ph]?.trim()) && (
                  <span className="text-caption text-warning flex items-center gap-1 font-medium">
                    <AlertTriangle className="h-3 w-3" />
                    Placeholders remaining
                  </span>
                )}
              </div>
              <div className="p-3.5 rounded-xl bg-surface-soft border border-border text-body-sm text-text-primary leading-relaxed">
                <PlaceholderText text={getCustomizedPreview()} />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-border">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  copyToClipboard(
                    customizingState.originalSuggestion,
                    'Copied raw template! Remember to replace all placeholders with verified data.',
                  );
                  setCustomizingState(null);
                }}
              >
                Copy Raw Template
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<ShieldCheck className="h-4 w-4" />}
                onClick={() => {
                  const finalStatement = getCustomizedPreview();
                  copyToClipboard(
                    finalStatement,
                    'Copied verified statement to clipboard!',
                  );
                  setCustomizingState(null);
                }}
              >
                Copy Verified Statement
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ResumeAnalyzer;
