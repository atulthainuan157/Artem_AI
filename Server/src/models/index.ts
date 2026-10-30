import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: 'candidate' | 'admin';
  profileImage?: string;
  targetRole?: string;
  experienceLevel?: 'Beginner' | 'Intermediate' | 'Advanced';
  bio?: string;
  preferredTechnologies?: string[];
  isEmailVerified: boolean;
  resetPasswordToken?: string;
  resetPasswordExpiry?: Date;
  refreshTokens?: string[];
  bookmarkedQuestions?: mongoose.Types.ObjectId[];
  completedQuestions?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['candidate', 'admin'], default: 'candidate' },
    profileImage: String,
    targetRole: String,
    experienceLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'] },
    bio: { type: String, default: '' },
    preferredTechnologies: { type: [String], default: [] },
    isEmailVerified: { type: Boolean, default: false },
    resetPasswordToken: String,
    resetPasswordExpiry: Date,
    refreshTokens: { type: [String], default: [], select: false },
    bookmarkedQuestions: [{ type: Schema.Types.ObjectId, ref: 'Question', default: [] }],
    completedQuestions: [{ type: Schema.Types.ObjectId, ref: 'Question', default: [] }],
  },
  { timestamps: true },
);

export const User = mongoose.model<IUser>('User', userSchema);

// Resume
export interface IScoreBreakdownItem {
  score: number;
  weight: number;
  feedback: string;
}

export interface IResumeScoreBreakdown {
  impactAndMetrics: IScoreBreakdownItem;
  contentRelevance: IScoreBreakdownItem;
  structureAndFormatting: IScoreBreakdownItem;
  languageAndClarity: IScoreBreakdownItem;
}

export interface IAtsScoreBreakdown {
  keywordMatch: IScoreBreakdownItem;
  sectionStructure: IScoreBreakdownItem;
  formattingParsability: IScoreBreakdownItem;
  contactAndEssentials: IScoreBreakdownItem;
}

export interface IScoreMethodology {
  resumeScoreExplanation: string;
  atsScoreExplanation: string;
  disclaimer: string;
}

export interface IWeakDescription {
  section: string;
  issue: string;
  suggestion: string;
  isHypothetical?: boolean;
}

export interface IJobDescriptionMatch {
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
  analyzedAt: Date;
}

export interface IResume extends Document {
  userId: mongoose.Types.ObjectId;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  skills: string[];
  education: any[];
  experience: any[];
  projects: any[];
  resumeScore: number;
  resumeScoreBreakdown?: IResumeScoreBreakdown;
  atsScore: number;
  atsScoreBreakdown?: IAtsScoreBreakdown;
  scoreMethodology?: IScoreMethodology;
  missingSkills: string[];
  weakDescriptions: IWeakDescription[];
  grammarIssues: number;
  suggestions: string[];
  interviewQuestions: string[];
  jobDescriptionMatches?: IJobDescriptionMatch[];
  aiAnalysis?: Record<string, any>;
  createdAt: Date;
}

const scoreItemSchema = {
  score: { type: Number, default: 0 },
  weight: { type: Number, default: 0 },
  feedback: { type: String, default: '' },
};

const resumeSchema = new Schema<IResume>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    skills: [String],
    education: [Schema.Types.Mixed],
    experience: [Schema.Types.Mixed],
    projects: [Schema.Types.Mixed],
    resumeScore: { type: Number, default: 0 },
    resumeScoreBreakdown: {
      impactAndMetrics: scoreItemSchema,
      contentRelevance: scoreItemSchema,
      structureAndFormatting: scoreItemSchema,
      languageAndClarity: scoreItemSchema,
    },
    atsScore: { type: Number, default: 0 },
    atsScoreBreakdown: {
      keywordMatch: scoreItemSchema,
      sectionStructure: scoreItemSchema,
      formattingParsability: scoreItemSchema,
      contactAndEssentials: scoreItemSchema,
    },
    scoreMethodology: {
      resumeScoreExplanation: String,
      atsScoreExplanation: String,
      disclaimer: String,
    },
    missingSkills: [String],
    weakDescriptions: [
      {
        section: String,
        issue: String,
        suggestion: String,
        isHypothetical: { type: Boolean, default: true },
      },
    ],
    grammarIssues: { type: Number, default: 0 },
    suggestions: [String],
    interviewQuestions: [String],
    jobDescriptionMatches: [
      {
        matchScore: Number,
        matchLevel: { type: String, enum: ['High Match', 'Moderate Match', 'Low Match'] },
        scoreBreakdown: {
          requiredSkillsMatch: Number,
          experienceAlignment: Number,
          domainRelevance: Number,
          keywordCoverage: Number,
        },
        matchedSkills: [String],
        missingSkills: [String],
        recommendations: [
          {
            area: String,
            suggestion: String,
            isHypothetical: { type: Boolean, default: true },
          },
        ],
        tailoredInterviewQuestions: [String],
        analyzedAt: { type: Date, default: Date.now },
      },
    ],
    aiAnalysis: Schema.Types.Mixed,
  },
  { timestamps: true },
);

resumeSchema.index({ userId: 1, createdAt: -1 });

export const Resume = mongoose.model<IResume>('Resume', resumeSchema);

// Interview
export interface ITranscriptMessage {
  speaker: 'interviewer' | 'candidate' | 'system';
  text: string;
  timestamp: Date;
  turnId?: string;
  isFinal?: boolean;
}

export interface IVoiceEvaluationDimension {
  score: number;
  feedback: string;
}

export interface IVoiceQuestionFeedback {
  question: string;
  answerSummary: string;
  score: number;
  feedback: string;
}

export interface IVoiceInterviewEvaluation {
  overallScore: number;
  technicalCorrectness: IVoiceEvaluationDimension;
  relevance: IVoiceEvaluationDimension;
  explanationAndReasoning: IVoiceEvaluationDimension;
  communicationClarity: IVoiceEvaluationDimension;
  completeness: IVoiceEvaluationDimension;
  examplesAndExperience: IVoiceEvaluationDimension;
  strengths: string[];
  weaknesses: string[];
  actionableSuggestions: string[];
  questionFeedback: IVoiceQuestionFeedback[];
  recommendedPracticeTopics: string[];
  evaluatedAt: Date;
}

export interface IInterview extends Document {
  userId: mongoose.Types.ObjectId;
  type: string;
  difficulty: string;
  targetRole: string;
  mode?: 'text' | 'voice';
  questions: any[];
  answers: any[];
  transcript?: ITranscriptMessage[];
  voiceConfig?: {
    voiceName?: string;
    model?: string;
  };
  score?: number | Record<string, any>;
  feedback?: Record<string, any>;
  evaluation?: IVoiceInterviewEvaluation;
  duration?: number;
  status: 'active' | 'completed' | 'incomplete' | 'abandoned';
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const interviewSchema = new Schema<IInterview>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true, enum: ['Technical', 'HR', 'Behavioral', 'System Design', 'Resume Based', 'Company Specific'] },
    difficulty: { type: String, required: true, enum: ['Beginner', 'Intermediate', 'Advanced'] },
    targetRole: { type: String, required: true },
    mode: { type: String, enum: ['text', 'voice'], default: 'text' },
    questions: [Schema.Types.Mixed],
    answers: [Schema.Types.Mixed],
    transcript: [
      {
        speaker: { type: String, enum: ['interviewer', 'candidate', 'system'], required: true },
        text: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        turnId: String,
        isFinal: { type: Boolean, default: true },
      },
    ],
    voiceConfig: {
      voiceName: { type: String, default: 'Aoede' },
      model: { type: String, default: 'models/gemini-2.0-flash-exp' },
    },
    score: Schema.Types.Mixed,
    feedback: Schema.Types.Mixed,
    evaluation: Schema.Types.Mixed,
    duration: Number,
    status: { type: String, enum: ['active', 'completed', 'incomplete', 'abandoned'], default: 'active' },
    startedAt: { type: Date, default: Date.now },
    completedAt: Date,
  },
  { timestamps: true },
);

interviewSchema.index({ userId: 1, createdAt: -1 });
interviewSchema.index({ userId: 1, mode: 1, status: 1 });

export const Interview = mongoose.model<IInterview>('Interview', interviewSchema);

// Question
export interface IQuestion extends Document {
  title: string;
  description: string;
  category: string;
  topic: string;
  difficulty: string;
  answer?: string;
  tags: string[];
  company?: string;
}

const questionSchema = new Schema<IQuestion>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    topic: { type: String, required: true },
    difficulty: { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
    answer: String,
    tags: [String],
    company: String,
  },
  { timestamps: true },
);

questionSchema.index({ category: 1, topic: 1, difficulty: 1 });
questionSchema.index({ tags: 1 });

export const Question = mongoose.model<IQuestion>('Question', questionSchema);

// CodingProblem
export interface ICodingProblem extends Document {
  title: string;
  description: string;
  difficulty: string;
  category: string;
  constraints: string[];
  examples: any[];
  testCases: any[];
  solutions: any[];
}

const codingProblemSchema = new Schema<ICodingProblem>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    difficulty: { type: String, required: true, enum: ['Easy', 'Medium', 'Hard'] },
    category: { type: String, required: true },
    constraints: [String],
    examples: [Schema.Types.Mixed],
    testCases: { type: [Schema.Types.Mixed], select: false } as any, // hidden from public queries
    solutions: { type: [Schema.Types.Mixed], select: false } as any,
  },
  { timestamps: true },
);

codingProblemSchema.index({ category: 1, difficulty: 1 });

export const CodingProblem = mongoose.model<ICodingProblem>('CodingProblem', codingProblemSchema);

// Submission
export interface ISubmission extends Document {
  userId: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  language: string;
  code: string;
  status: string;
  runtime?: number;
  memory?: number;
  createdAt: Date;
}

const submissionSchema = new Schema<ISubmission>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: Schema.Types.ObjectId, ref: 'CodingProblem', required: true },
    language: { type: String, required: true, enum: ['C++', 'Java', 'Python', 'JavaScript'] },
    code: { type: String, required: true },
    status: { type: String, required: true, enum: ['Accepted', 'Wrong Answer', 'Runtime Error', 'Compilation Error', 'Time Limit Exceeded', 'Pending'] },
    runtime: Number,
    memory: Number,
  },
  { timestamps: true },
);

submissionSchema.index({ userId: 1, createdAt: -1 });
submissionSchema.index({ problemId: 1, createdAt: -1 });

export const Submission = mongoose.model<ISubmission>('Submission', submissionSchema);

// Progress
export interface IProgress extends Document {
  userId: mongoose.Types.ObjectId;
  topic: string;
  questionsAttempted: number;
  questionsCorrect: number;
  averageScore: number;
  lastPracticed: Date;
}

const progressSchema = new Schema<IProgress>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    topic: { type: String, required: true },
    questionsAttempted: { type: Number, default: 0 },
    questionsCorrect: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 },
    lastPracticed: Date,
  },
  { timestamps: true },
);

progressSchema.index({ userId: 1, topic: 1 }, { unique: true });

export const Progress = mongoose.model<IProgress>('Progress', progressSchema);

// Recommendation
export interface IRecommendation extends Document {
  userId: mongoose.Types.ObjectId;
  type: string;
  title: string;
  reason: string;
  priority: number;
  completed: boolean;
  createdAt: Date;
}

const recommendationSchema = new Schema<IRecommendation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    reason: { type: String, required: true },
    priority: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true },
);

recommendationSchema.index({ userId: 1, completed: 1, priority: 1 });

export const Recommendation = mongoose.model<IRecommendation>('Recommendation', recommendationSchema);

// Notification
export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);

// Roadmap
export interface IRoadmapTask {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  completed: boolean;
  resourceLinks: Array<{ label: string; url: string }>;
  completionCriteria: string;
  practiceArena?: 'questions' | 'coding' | 'interview' | 'resume';
  practiceQuery?: string;
}

export interface IRoadmapWeek {
  weekNumber: number;
  focusTitle: string;
  focusSummary: string;
  targetSkills: string[];
  tasks: IRoadmapTask[];
}

export interface ISkillGapAnalysis {
  skill: string;
  category: string;
  importance: 'Critical' | 'High' | 'Medium';
  currentProficiency: 'Missing Evidence' | 'Developing' | 'Practicing' | 'Proficient';
  evidenceReason: string;
}

export interface IRoadmap extends Document {
  userId: mongoose.Types.ObjectId;
  targetRole: string;
  targetJobDescription?: string;
  skillGaps: ISkillGapAnalysis[];
  weeks: IRoadmapWeek[];
  totalTasks: number;
  completedTasks: number;
  overallProgress: number;
  lastGeneratedAt: Date;
  evidenceSnapshot: {
    resumeId?: string;
    resumeScore?: number;
    interviewsCount: number;
    averageInterviewScore: number;
    codingSolved: number;
    practiceQuestionsAttempted: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const roadmapSchema = new Schema<IRoadmap>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    targetRole: { type: String, required: true },
    targetJobDescription: { type: String, default: '' },
    skillGaps: [
      {
        skill: String,
        category: String,
        importance: { type: String, enum: ['Critical', 'High', 'Medium'], default: 'High' },
        currentProficiency: { type: String, enum: ['Missing Evidence', 'Developing', 'Practicing', 'Proficient'], default: 'Developing' },
        evidenceReason: String,
      },
    ],
    weeks: [
      {
        weekNumber: Number,
        focusTitle: String,
        focusSummary: String,
        targetSkills: [String],
        tasks: [
          {
            id: String,
            title: String,
            description: String,
            estimatedHours: { type: Number, default: 2 },
            completed: { type: Boolean, default: false },
            resourceLinks: [{ label: String, url: String }],
            completionCriteria: String,
            practiceArena: { type: String, enum: ['questions', 'coding', 'interview', 'resume'] },
            practiceQuery: String,
          },
        ],
      },
    ],
    totalTasks: { type: Number, default: 0 },
    completedTasks: { type: Number, default: 0 },
    overallProgress: { type: Number, default: 0 },
    lastGeneratedAt: { type: Date, default: Date.now },
    evidenceSnapshot: {
      resumeId: String,
      resumeScore: Number,
      interviewsCount: { type: Number, default: 0 },
      averageInterviewScore: { type: Number, default: 0 },
      codingSolved: { type: Number, default: 0 },
      practiceQuestionsAttempted: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

export const Roadmap = mongoose.model<IRoadmap>('Roadmap', roadmapSchema);
