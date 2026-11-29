/* ================================================================== */
/*  Artem — AI Service Layer                                          */
/*  Multi-provider support: OpenAI, Groq, and Google Gemini.         */
/*  Unified via OpenAI-compatible interfaces with automatic fallback. */
/* ================================================================== */

import OpenAI from 'openai';
import config from '../config/index.js';

/* ── Provider Setup ──────────────────────────────────────────────── */

export type Provider = 'openai' | 'groq' | 'gemini';

export interface ProviderConfig {
  client: OpenAI;
  model: string;
  /** Max tokens the model supports for output */
  maxTokens: number;
  name: Provider;
}

export function createProvider(provider: Provider): ProviderConfig {
  switch (provider) {
    case 'gemini':
      if (!config.geminiApiKey) throw new Error('GEMINI_API_KEY is not configured');
      return {
        client: new OpenAI({
          apiKey: config.geminiApiKey,
          baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
          defaultHeaders: {
            'x-goog-api-key': config.geminiApiKey,
          },
        }),
        model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
        maxTokens: 8192,
        name: 'gemini',
      };

    case 'groq':
      if (!config.groqApiKey) throw new Error('GROQ_API_KEY is not configured');
      return {
        client: new OpenAI({
          apiKey: config.groqApiKey,
          baseURL: 'https://api.groq.com/openai/v1',
        }),
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        maxTokens: 4096,
        name: 'groq',
      };

    case 'openai':
    default:
      if (!config.openaiApiKey) throw new Error('OPENAI_API_KEY is not configured');
      return {
        client: new OpenAI({ apiKey: config.openaiApiKey }),
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        maxTokens: 4096,
        name: 'openai',
      };
  }
}

/**
 * Returns an ordered list of available providers.
 * Primary provider first (from AI_PROVIDER), followed by all other configured providers.
 */
export function getProviderChain(): ProviderConfig[] {
  const preferred = ((config.aiProvider || 'openai').toLowerCase().trim()) as Provider;
  const allProviders: Provider[] = ['openai', 'groq', 'gemini'];

  // Prioritize configured preferred provider, then other available providers
  const orderedProviders: Provider[] = [
    preferred,
    ...allProviders.filter((p) => p !== preferred),
  ];

  const chain: ProviderConfig[] = [];
  const added = new Set<Provider>();

  for (const provider of orderedProviders) {
    if (added.has(provider)) continue;
    try {
      chain.push(createProvider(provider));
      added.add(provider);
    } catch {
      // Key not set or initialization failed — silently continue to next
    }
  }

  if (chain.length === 0) {
    throw new Error(
      'No AI provider configured. Set OPENAI_API_KEY, GROQ_API_KEY, or GEMINI_API_KEY in .env'
    );
  }

  return chain;
}

/* ── Core Chat Function ──────────────────────────────────────────── */

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Send a chat completion and return the text response.
 * If `json` is true, instructs the model to return valid JSON.
 * Automatically falls back to alternate providers on runtime errors.
 */
async function chat(
  messages: ChatMessage[],
  options?: { json?: boolean; temperature?: number; maxTokens?: number },
): Promise<string> {
  const providers = getProviderChain();

  let lastError: Error | null = null;
  for (const { client, model, maxTokens: providerMax, name } of providers) {
    try {
      const response = await client.chat.completions.create({
        model,
        messages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? Math.min(providerMax, 4096),
        ...(options?.json ? { response_format: { type: 'json_object' } } : {}),
      });

      const content = response.choices?.[0]?.message?.content;
      if (!content) throw new Error('AI returned an empty response');
      return content;
    } catch (err: any) {
      console.warn(`[AI] ${name} (${model}) failed: ${err.message || err}`);
      lastError = err;
      // Continue to next provider in fallback chain
    }
  }

  throw lastError || new Error('All AI providers failed');
}

/**
 * Helper to safely extract and parse JSON from AI model outputs.
 * Strips markdown code blocks and handles edge cases across providers.
 */
function parseJsonSafely<T = Record<string, any>>(raw: string): T {
  let cleaned = raw.trim();

  // Strip markdown code fences if wrapped (```json ... ``` or ``` ... ```)
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt extracting outermost object
    const startObj = cleaned.indexOf('{');
    const endObj = cleaned.lastIndexOf('}');
    if (startObj !== -1 && endObj > startObj) {
      try {
        return JSON.parse(cleaned.substring(startObj, endObj + 1)) as T;
      } catch {
        /* continue */
      }
    }

    // Attempt extracting outermost array
    const startArr = cleaned.indexOf('[');
    const endArr = cleaned.lastIndexOf(']');
    if (startArr !== -1 && endArr > startArr) {
      try {
        return JSON.parse(cleaned.substring(startArr, endArr + 1)) as T;
      } catch {
        /* continue */
      }
    }

    throw new Error('AI returned an invalid JSON response structure.');
  }
}

/**
 * Chat and parse the result as JSON. Throws if the model returns invalid JSON.
 */
export async function chatJSON<T = Record<string, any>>(
  messages: ChatMessage[],
  options?: { temperature?: number; maxTokens?: number },
): Promise<T> {
  const raw = await chat(messages, { ...options, json: true });
  return parseJsonSafely<T>(raw);
}

/* ── Interview: Generate Questions ───────────────────────────────── */

export interface GeneratedQuestion {
  question: string;
  topic: string;
  expectedPoints: string[];
}

export async function generateInterviewQuestions(params: {
  type: string;
  difficulty: string;
  targetRole: string;
  count: number;
  previousQuestions?: string[];
}): Promise<GeneratedQuestion[]> {
  const { type, difficulty, targetRole, count, previousQuestions } = params;

  const systemPrompt = `You are an expert technical interviewer. Generate interview questions for a ${targetRole} position.

Rules:
- Generate exactly ${count} questions
- Interview type: ${type}
- Difficulty: ${difficulty}
- Questions should be progressively connected and build context
- Each question must be relevant to the role and type
${previousQuestions?.length ? `- Do NOT repeat these questions: ${previousQuestions.join('; ')}` : ''}

Return JSON: { "questions": [{ "question": "...", "topic": "...", "expectedPoints": ["point1", "point2", "point3"] }] }`;

  const result = await chatJSON<{ questions: GeneratedQuestion[] }>([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Generate ${count} ${type} interview questions for a ${difficulty}-level ${targetRole} candidate.` },
  ], { temperature: 0.8 });

  return result.questions;
}

/* ── Interview: Evaluate Answer ──────────────────────────────────── */

export interface AnswerEvaluation {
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

export async function evaluateAnswer(params: {
  question: string;
  answer: string;
  expectedPoints: string[];
  type: string;
  difficulty: string;
  targetRole: string;
}): Promise<AnswerEvaluation> {
  const { question, answer, expectedPoints, type, difficulty, targetRole } = params;

  const systemPrompt = `You are an expert interview evaluator assessing a ${targetRole} candidate.
Interview type: ${type}, Difficulty: ${difficulty}.

Evaluate the candidate's answer on these dimensions (0-100 each):
- correctness: factual accuracy and relevance
- communication: clarity, structure, articulation
- technicalDepth: depth of technical understanding shown
- completeness: coverage of expected points

Expected points for this question: ${expectedPoints.join(', ')}

Provide:
- overallScore (0-100, weighted average)
- scores for each dimension
- 1-3 specific strengths
- 1-3 specific weaknesses/areas for improvement
- An improved version of their answer (2-3 sentences)
- Optionally, a follow-up question

Return JSON: {
  "overallScore": number,
  "dimensions": { "correctness": number, "communication": number, "technicalDepth": number, "completeness": number },
  "strengths": ["..."],
  "weaknesses": ["..."],
  "improvedAnswer": "...",
  "followUp": "..." or null
}`;

  return chatJSON<AnswerEvaluation>([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Question: ${question}\n\nCandidate's Answer: ${answer}` },
  ], { temperature: 0.4 });
}

/* ── Interview: Generate Final Report ────────────────────────────── */

export interface InterviewReport {
  overallScore: number;
  dimensions: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  performanceLevel: string;
}

export async function generateInterviewReport(params: {
  type: string;
  difficulty: string;
  targetRole: string;
  questionsAndAnswers: Array<{
    question: string;
    answer: string;
    score: number;
  }>;
}): Promise<InterviewReport> {
  const { type, difficulty, targetRole, questionsAndAnswers } = params;

  // Safe guard: zero questions answered must return a 0 score
  if (!questionsAndAnswers || questionsAndAnswers.length === 0) {
    return {
      overallScore: 0,
      dimensions: { Technical: 0, Communication: 0, 'Problem Solving': 0, Confidence: 0, Completeness: 0 },
      strengths: [],
      weaknesses: ['Session ended before answering questions'],
      recommendations: ['Complete interview questions to receive feedback and an overall score'],
      performanceLevel: 'Needs Improvement',
    };
  }

  const qaText = questionsAndAnswers.map((qa, i) =>
    `Q${i + 1}: ${qa.question}\nA${i + 1}: ${qa.answer}\nScore: ${qa.score}/100`
  ).join('\n\n');

  const systemPrompt = `You are an expert interview evaluator. Generate a comprehensive performance report.

Interview: ${type} for ${targetRole} at ${difficulty} level.
Analyze all Q&A pairs below and provide a holistic assessment.

Return JSON: {
  "overallScore": number (0-100),
  "dimensions": { "Technical": number, "Communication": number, "Problem Solving": number, "Confidence": number, "Completeness": number },
  "strengths": ["...", "..."],
  "weaknesses": ["...", "..."],
  "recommendations": ["specific actionable recommendation 1", "..."],
  "performanceLevel": "Excellent" | "Good" | "Satisfactory" | "Needs Improvement"
}`;

  return chatJSON<InterviewReport>([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: qaText },
  ], { temperature: 0.3 });
}

/* ── Resume: Analyze ─────────────────────────────────────────────── */

export interface ScoreBreakdownItem {
  score: number; // 0-100
  weight: number; // percentage (e.g. 35)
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
  resumeScoreExplanation: string;
  atsScoreExplanation: string;
  disclaimer: string;
}

export interface WeakDescription {
  section: string;
  issue: string;
  suggestion: string;
  isHypothetical: boolean;
}

export interface ResumeAnalysis {
  resumeScore: number;
  resumeScoreBreakdown: ResumeScoreBreakdown;
  atsScore: number;
  atsScoreBreakdown: AtsScoreBreakdown;
  scoreMethodology: ScoreMethodology;
  skills: string[];
  missingSkills: string[];
  weakDescriptions: WeakDescription[];
  grammarIssues: number;
  suggestions: string[];
  interviewQuestions: string[];
}

export async function analyzeResume(params: {
  resumeText: string;
  targetRole?: string;
}): Promise<ResumeAnalysis> {
  const { resumeText, targetRole } = params;

  const systemPrompt = `You are an expert technical recruiter, executive resume auditor, and ATS (Applicant Tracking System) specialist.
Analyze the following resume${targetRole ? ` specifically targeting a ${targetRole} role` : ''}.

=== STRICT TRUTHFULNESS & GROUNDING RULES (MANDATORY) ===
1. NEVER INVENT OR HALLUCINATE METRICS, NUMBERS, PERCENTAGES, TIMELINES, EMPLOYERS, ACHIEVEMENTS, OR CERTIFICATIONS.
   - Do NOT make up statements like "Supported 1,000 concurrent users with less than 100ms latency", "Reduced average issue resolution time by 30%", or "2–3 years of experience" if those specifics are not explicitly written in the resume.
   - Fabricated numbers mislead inexperienced candidates into copying false claims into their resumes.
2. USE MANDATORY PLACEHOLDERS FOR UNQUANTIFIED ACHIEVEMENTS:
   - When suggesting an improved bullet point or metric-driven statement for a weak description, you MUST use bracketed placeholders such as:
     "[insert verified user count/scale]"
     "[insert verified latency or speed improvement %]"
     "[insert verified cost/time savings]"
     "[insert verified throughput/requests per second]"
     "[insert verified team size/scope]"
   - Every single suggested rewrite must be marked with "isHypothetical": true so the candidate is forced to verify and supply their real, truthful numbers before using it.
3. GROUND EVERY RECOMMENDATION:
   - Base all detected skills, weak points, and suggestions strictly on the text provided. Do not invent past roles or experiences they never claimed.

=== SCORING METHODOLOGY & TRANSPARENT BREAKDOWN ===
Evaluate both scores on an objective 0-100 scale using this transparent weighted rubric:

1. Resume Score (0-100) — holistic measure of narrative strength and hiring appeal:
   - impactAndMetrics (Weight 35%): Measures how effectively achievements are quantified with verified metrics and active verbs vs passive task listings.
   - contentRelevance (Weight 25%): Relevance of technical domain depth, projects, and demonstrated abilities to modern industry expectations${targetRole ? ` and ${targetRole}` : ''}.
   - structureAndFormatting (Weight 20%): Logical organization, clean hierarchy, chronological clarity, section flow, and readability.
   - languageAndClarity (Weight 20%): Professional tone, action-oriented phrasing, conciseness, absence of grammatical or spelling flaws.

2. ATS Score (0-100) — heuristic parsability and keyword alignment index:
   - keywordMatch (Weight 40%): Presence and context of role-specific keywords, industry tools, frameworks, and core competencies.
   - sectionStructure (Weight 25%): Adherence to standard, universally recognized headers (e.g., "Work Experience", "Education", "Skills", "Projects").
   - formattingParsability (Weight 20%): Machine-readable structure, absence of convoluted tables, text columns, or non-standard characters that confuse automated parsers.
   - contactAndEssentials (Weight 15%): Clear identification of candidate name, email, phone, location, and relevant professional links (LinkedIn/GitHub).

3. Score Methodology & Disclaimer:
   - In "scoreMethodology", explain the criteria and explicitly state the disclaimer: The ATS Score is a heuristic estimate of parsability and keyword coverage. It is NOT an absolute guarantee or a vendor-specific pass/fail verdict (different ATS engines like Workday, Taleo, Greenhouse operate with employer-configured algorithms).

Return STRICT JSON matching this schema:
{
  "resumeScore": number,
  "resumeScoreBreakdown": {
    "impactAndMetrics": { "score": number, "weight": 35, "feedback": "string" },
    "contentRelevance": { "score": number, "weight": 25, "feedback": "string" },
    "structureAndFormatting": { "score": number, "weight": 20, "feedback": "string" },
    "languageAndClarity": { "score": number, "weight": 20, "feedback": "string" }
  },
  "atsScore": number,
  "atsScoreBreakdown": {
    "keywordMatch": { "score": number, "weight": 40, "feedback": "string" },
    "sectionStructure": { "score": number, "weight": 25, "feedback": "string" },
    "formattingParsability": { "score": number, "weight": 20, "feedback": "string" },
    "contactAndEssentials": { "score": number, "weight": 15, "feedback": "string" }
  },
  "scoreMethodology": {
    "resumeScoreExplanation": "string",
    "atsScoreExplanation": "string",
    "disclaimer": "string"
  },
  "skills": ["string"],
  "missingSkills": ["string"],
  "weakDescriptions": [
    {
      "section": "string",
      "issue": "string",
      "suggestion": "string template containing [insert verified ...] placeholders",
      "isHypothetical": true
    }
  ],
  "grammarIssues": number,
  "suggestions": ["string"],
  "interviewQuestions": ["string"]
}`;

  const result = await chatJSON<ResumeAnalysis>([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Resume:\n\n${resumeText}` },
  ], { temperature: 0.3, maxTokens: 4096 });

  // Post-process to ensure robustness and mathematical consistency
  const fallbackResumeBreakdown: ResumeScoreBreakdown = {
    impactAndMetrics: { score: result.resumeScore || 70, weight: 35, feedback: 'Quantified impact and metrics evaluation' },
    contentRelevance: { score: result.resumeScore || 75, weight: 25, feedback: 'Relevance to target industry and role' },
    structureAndFormatting: { score: result.resumeScore || 80, weight: 20, feedback: 'Organization, hierarchy and layout' },
    languageAndClarity: { score: result.resumeScore || 80, weight: 20, feedback: 'Grammar, tone, and action phrasing' },
  };

  const fallbackAtsBreakdown: AtsScoreBreakdown = {
    keywordMatch: { score: result.atsScore || 70, weight: 40, feedback: 'Keyword and domain terminology density' },
    sectionStructure: { score: result.atsScore || 80, weight: 25, feedback: 'Standard section header recognizability' },
    formattingParsability: { score: result.atsScore || 75, weight: 20, feedback: 'Text flow and machine-readable formatting' },
    contactAndEssentials: { score: result.atsScore || 85, weight: 15, feedback: 'Contact information completeness' },
  };

  const resumeBreakdown = result.resumeScoreBreakdown || fallbackResumeBreakdown;
  const atsBreakdown = result.atsScoreBreakdown || fallbackAtsBreakdown;

  // Compute weighted composite score if not provided or to ensure strict consistency
  const computedResumeScore = Math.min(100, Math.max(0, Math.round(
    (resumeBreakdown.impactAndMetrics?.score ?? 70) * 0.35 +
    (resumeBreakdown.contentRelevance?.score ?? 75) * 0.25 +
    (resumeBreakdown.structureAndFormatting?.score ?? 80) * 0.20 +
    (resumeBreakdown.languageAndClarity?.score ?? 80) * 0.20
  )));

  const computedAtsScore = Math.min(100, Math.max(0, Math.round(
    (atsBreakdown.keywordMatch?.score ?? 70) * 0.40 +
    (atsBreakdown.sectionStructure?.score ?? 80) * 0.25 +
    (atsBreakdown.formattingParsability?.score ?? 75) * 0.20 +
    (atsBreakdown.contactAndEssentials?.score ?? 85) * 0.15
  )));

  const weakDescriptions = (result.weakDescriptions || []).map((wd) => ({
    ...wd,
    isHypothetical: true,
  }));

  const scoreMethodology: ScoreMethodology = {
    resumeScoreExplanation: result.scoreMethodology?.resumeScoreExplanation ||
      'The Resume Score evaluates impact quantification (35%), role relevance (25%), structure & layout (20%), and language clarity (20%).',
    atsScoreExplanation: result.scoreMethodology?.atsScoreExplanation ||
      'The ATS Score evaluates keyword match density (40%), standard section headers (25%), machine parsability (20%), and contact essentials (15%).',
    disclaimer: result.scoreMethodology?.disclaimer ||
      'Notice: ATS Score is a heuristic guideline for keyword match and formatting parsability. It is not an absolute measure or guarantee that any employer\'s specific applicant tracking system will accept or reject your resume.',
  };

  return {
    ...result,
    resumeScore: result.resumeScore || computedResumeScore,
    resumeScoreBreakdown: resumeBreakdown,
    atsScore: result.atsScore || computedAtsScore,
    atsScoreBreakdown: atsBreakdown,
    scoreMethodology,
    weakDescriptions,
    skills: result.skills || [],
    missingSkills: result.missingSkills || [],
    suggestions: result.suggestions || [],
    interviewQuestions: result.interviewQuestions || [],
    grammarIssues: typeof result.grammarIssues === 'number' ? result.grammarIssues : 0,
  };
}

/* ── Roadmap: Personalized Skill-Gap System ──────────────────────── */

export interface GenerateRoadmapParams {
  targetRole: string;
  targetJobDescription?: string;
  experienceLevel?: string;
  resumeSkills?: string[];
  resumeMissingSkills?: string[];
  resumeScore?: number;
  interviewsSummary?: Array<{
    type: string;
    score: number;
    difficulty: string;
  }>;
  codingLanguages?: string[];
  codingSolvedCount?: number;
  topicPerformance?: Array<{
    topic: string;
    score: number;
    attempted: number;
    correct: number;
  }>;
}

export interface GeneratedRoadmapOutput {
  targetRole: string;
  skillGaps: Array<{
    skill: string;
    category: string;
    importance: 'Critical' | 'High' | 'Medium';
    currentProficiency: 'Missing Evidence' | 'Developing' | 'Practicing' | 'Proficient';
    evidenceReason: string;
  }>;
  weeks: Array<{
    weekNumber: number;
    focusTitle: string;
    focusSummary: string;
    targetSkills: string[];
    tasks: Array<{
      id: string;
      title: string;
      description: string;
      estimatedHours: number;
      completionCriteria: string;
      practiceArena: 'questions' | 'coding' | 'interview' | 'resume';
      practiceQuery?: string;
      resourceLinks: Array<{ label: string; url: string }>;
    }>;
  }>;
}

export async function generatePersonalizedRoadmap(
  params: GenerateRoadmapParams,
): Promise<GeneratedRoadmapOutput> {
  const {
    targetRole,
    targetJobDescription,
    experienceLevel = 'Intermediate',
    resumeSkills = [],
    resumeMissingSkills = [],
    resumeScore,
    interviewsSummary = [],
    codingLanguages = [],
    codingSolvedCount = 0,
    topicPerformance = [],
  } = params;

  const systemPrompt = `You are an elite Engineering Director and Career Architect.
Your task is to generate a GENUINELY PERSONALIZED, EVIDENCE-BASED Skill-Gap Learning Roadmap for this specific candidate.

=== ABSOLUTE PRODUCT DIFFERENTIATION RULES (NO GENERIC CHECKLISTS) ===
1. DO NOT dump a generic boilerplate checklist (e.g. do not just indiscriminately list Kubernetes, Microservices, Monitoring, and Webpack/Babel for every full-stack candidate with equal priority).
2. SKILL-GAP EVIDENCE COMPARISON:
   - Carefully examine the candidate's actual demonstrated evidence:
     * Stated / Uploaded Resume Skills: ${resumeSkills.length ? resumeSkills.join(', ') : 'None uploaded yet'}
     * Resume Missing Skills: ${resumeMissingSkills.length ? resumeMissingSkills.join(', ') : 'None detected'}
     * Resume Quality Score: ${resumeScore !== undefined ? `${resumeScore}/100` : 'Not uploaded'}
     * Coding Experience: ${codingSolvedCount} problem(s) solved (Languages: ${codingLanguages.length ? codingLanguages.join(', ') : 'None yet'})
     * AI Mock Interviews: ${interviewsSummary.length ? interviewsSummary.map((i) => `${i.type} (${i.difficulty}): ${i.score}/100`).join('; ') : 'No interviews completed yet'}
     * Topic Performance Accuracy: ${topicPerformance.length ? topicPerformance.map((t) => `${t.topic}: ${t.score}%`).join('; ') : 'No topic practice yet'}
3. RANK MISSING SKILLS BY IMPORTANCE & PROFICIENCY:
   - Identify 4 to 6 specific, prioritized skill gaps.
   - For each gap, classify:
     - importance: 'Critical' (must-have for the target role/JD) | 'High' (expected in interviews) | 'Medium' (secondary/elective)
     - currentProficiency: 'Missing Evidence' (0% demonstrated) | 'Developing' (attempted but low scores <60%) | 'Practicing' (moderate 60-75%) | 'Proficient' (>75%)
     - evidenceReason: Explicitly explain WHY this skill was prioritized, citing their resume, coding history, or interview results.
4. STRUCTURED 4-WEEK ACTIONABLE PLAN:
   - Divide the roadmap into 4 progressive weekly milestones:
     - Week 1: High-Impact Core Skill Gaps (Fixing immediate hiring blockers)
     - Week 2: Deep Technical & Algorithmic Problem Solving
     - Week 3: System Design, Architecture & Tradeoffs
     - Week 4: Full Simulation & Interview Mastery
   - Each week must contain:
     - focusTitle: e.g. "Week 1: High-Impact Backend & Database Indexing"
     - focusSummary: Clear rationale for this week's focus
     - targetSkills: Array of skill names targeted
     - tasks: Array of 2 to 3 concrete tasks with:
       - id: unique string (e.g. "task-w1-1")
       - title: Clear, actionable title
       - description: Implementation details
       - estimatedHours: number (e.g. 2 to 4)
       - completionCriteria: A measurable, verifiable outcome! (e.g. "Complete a Technical AI Mock Interview scoring ≥ 75%" or "Solve 2 Medium Tree problems in Coding arena")
       - practiceArena: 'coding' | 'interview' | 'resume'
       - practiceQuery: specific topic tag for practicing in Artem-AI (e.g. "React", "Node.js", "System Design", "SQL", "Arrays & Hashing")
       - resourceLinks: 1 or 2 authoritative references with label and url (use real authoritative sites like developer.mozilla.org, react.dev, postgresql.org, github.com)

Return STRICT JSON matching:
{
  "targetRole": "${targetRole}",
  "skillGaps": [
    {
      "skill": "string",
      "category": "string (Frontend | Backend | Database | System Design | DevOps | DSA | HR)",
      "importance": "Critical" | "High" | "Medium",
      "currentProficiency": "Missing Evidence" | "Developing" | "Practicing" | "Proficient",
      "evidenceReason": "string"
    }
  ],
  "weeks": [
    {
      "weekNumber": 1,
      "focusTitle": "string",
      "focusSummary": "string",
      "targetSkills": ["string"],
      "tasks": [
        {
          "id": "task-w1-1",
          "title": "string",
          "description": "string",
          "estimatedHours": number,
          "completionCriteria": "string",
          "practiceArena": "coding" | "interview" | "resume",
          "practiceQuery": "string",
          "resourceLinks": [{ "label": "string", "url": "string" }]
        }
      ]
    }
  ]
}`;

  const userPrompt = `Candidate Profile:
Target Role: ${targetRole}
Experience Level: ${experienceLevel}
${targetJobDescription ? `Target Job Description:\n${targetJobDescription}\n` : 'Target Job Description: General industry standard for ' + targetRole}

Please analyze the skill gaps against the evidence provided and generate their personalized, weekly roadmap.`;

  try {
    const result = await chatJSON<GeneratedRoadmapOutput>([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ], { temperature: 0.3, maxTokens: 4096 });

    // Validate that result has weeks and skillGaps
    if (result && Array.isArray(result.weeks) && result.weeks.length > 0 && Array.isArray(result.skillGaps) && result.skillGaps.length > 0) {
      return result;
    }
    return buildFallbackPersonalizedRoadmap(params);
  } catch (err) {
    console.warn('[aiService] generatePersonalizedRoadmap AI call failed, using evidence-based fallback:', err);
    return buildFallbackPersonalizedRoadmap(params);
  }
}

function buildFallbackPersonalizedRoadmap(params: GenerateRoadmapParams): GeneratedRoadmapOutput {
  const role = params.targetRole || 'Full Stack Developer';
  const gaps: Array<{
    skill: string;
    category: string;
    importance: 'Critical' | 'High' | 'Medium';
    currentProficiency: 'Missing Evidence' | 'Developing' | 'Practicing' | 'Proficient';
    evidenceReason: string;
  }> = [];

  // 1. Resume missing skills
  if (params.resumeMissingSkills && params.resumeMissingSkills.length > 0) {
    params.resumeMissingSkills.slice(0, 3).forEach((skill, idx) => {
      gaps.push({
        skill,
        category: 'Backend',
        importance: idx === 0 ? 'Critical' : 'High',
        currentProficiency: 'Missing Evidence',
        evidenceReason: `Omitted from uploaded resume; strongly required for ${role}`,
      });
    });
  }

  // 2. Topic performance gaps
  const weakTopics = (params.topicPerformance || []).filter((t) => t.score < 65);
  weakTopics.slice(0, 2).forEach((wt) => {
    gaps.push({
      skill: wt.topic,
      category: wt.topic.includes('Design') ? 'System Design' : wt.topic.includes('DSA') ? 'DSA' : 'Technical',
      importance: 'Critical',
      currentProficiency: 'Developing',
      evidenceReason: `Platform practice accuracy is currently ${wt.score}% (attempted: ${wt.attempted})`,
    });
  });

  // 3. Coding problem gaps
  if ((params.codingSolvedCount || 0) < 5) {
    gaps.push({
      skill: 'Data Structures & Algorithms',
      category: 'DSA',
      importance: 'High',
      currentProficiency: (params.codingSolvedCount || 0) > 0 ? 'Developing' : 'Missing Evidence',
      evidenceReason: `Only ${params.codingSolvedCount || 0} coding problems solved in coding arena`,
    });
  }

  // 4. Interview gap if low or no interviews
  const avgInterviewScore = params.interviewsSummary?.length
    ? Math.round(params.interviewsSummary.reduce((acc, i) => acc + i.score, 0) / params.interviewsSummary.length)
    : 0;

  if (params.interviewsSummary && params.interviewsSummary.length > 0 && avgInterviewScore < 70) {
    gaps.push({
      skill: 'Technical & System Communication',
      category: 'System Design',
      importance: 'Critical',
      currentProficiency: 'Developing',
      evidenceReason: `Average mock interview score is ${avgInterviewScore}/100 across ${params.interviewsSummary.length} sessions`,
    });
  }

  // Ensure at least 3 gaps exist if user has no data yet
  if (gaps.length === 0) {
    gaps.push(
      {
        skill: `${role} Core Architecture`,
        category: 'Technical',
        importance: 'Critical',
        currentProficiency: 'Missing Evidence',
        evidenceReason: `Core competency needed to establish baseline readiness for ${role}`,
      },
      {
        skill: 'Algorithmic Problem Solving',
        category: 'DSA',
        importance: 'High',
        currentProficiency: 'Developing',
        evidenceReason: `Essential for technical screen rounds in ${role} hiring loops`,
      },
      {
        skill: 'System Design & Tradeoffs',
        category: 'System Design',
        importance: 'High',
        currentProficiency: 'Missing Evidence',
        evidenceReason: `Evaluated in senior/mid-level interviews for architecture decision-making`,
      }
    );
  }

  const primaryGapSkill = gaps[0]?.skill || `${role} Fundamentals`;
  const secondaryGapSkill = gaps[1]?.skill || 'Data Structures';
  const designGapSkill = gaps.find((g) => g.category === 'System Design')?.skill || 'Scalable Architecture';

  const weeks: GeneratedRoadmapOutput['weeks'] = [
    {
      weekNumber: 1,
      focusTitle: `Week 1: High-Impact Skill Gaps (${primaryGapSkill})`,
      focusSummary: `Targeting immediate blockers identified in your profile and resume for ${role}.`,
      targetSkills: [primaryGapSkill],
      tasks: [
        {
          id: 'task-w1-1',
          title: `Deep dive into ${primaryGapSkill} architecture and production patterns`,
          description: `Study core primitives, lifecycle, and common anti-patterns for ${primaryGapSkill}.`,
          estimatedHours: 3,
          completionCriteria: `Complete an AI Mock Interview focusing on ${primaryGapSkill} scoring ≥ 75%`,
          practiceArena: 'interview',
          practiceQuery: primaryGapSkill,
          resourceLinks: [{ label: `${primaryGapSkill} Reference Documentation`, url: 'https://developer.mozilla.org' }],
        },
        {
          id: 'task-w1-2',
          title: `Build a proof-of-concept module applying ${primaryGapSkill}`,
          description: `Implement a focused mini-project illustrating error handling and data flow.`,
          estimatedHours: 4,
          completionCriteria: `Verified implementation with automated tests or working endpoint demo`,
          practiceArena: 'coding',
          practiceQuery: primaryGapSkill,
          resourceLinks: [{ label: 'GitHub Guides & Examples', url: 'https://github.com' }],
        },
      ],
    },
    {
      weekNumber: 2,
      focusTitle: `Week 2: Algorithmic Rigor & ${secondaryGapSkill}`,
      focusSummary: `Strengthening problem-solving speed and memory/runtime complexity optimization.`,
      targetSkills: [secondaryGapSkill, 'DSA'],
      tasks: [
        {
          id: 'task-w2-1',
          title: `Solve 3 Medium-level coding problems on ${secondaryGapSkill}`,
          description: `Focus on time complexity, edge cases (empty inputs, bounds), and clean idiomatic code.`,
          estimatedHours: 4,
          completionCriteria: `Submit and pass all test cases for 3 problems in Coding Arena`,
          practiceArena: 'coding',
          practiceQuery: 'Algorithms',
          resourceLinks: [{ label: 'LeetCode / Artem Coding Arena', url: 'https://github.com' }],
        },
        {
          id: 'task-w2-2',
          title: `Analyze Big-O tradeoffs and space complexity in coding walkthroughs`,
          description: `Explain aloud why your chosen approach is optimal compared to naive brute-force.`,
          estimatedHours: 2,
          completionCriteria: `Complete oral walkthrough or technical interview covering 2 algorithms`,
          practiceArena: 'interview',
          practiceQuery: 'DSA',
          resourceLinks: [{ label: 'Big-O CheatSheet', url: 'https://www.bigocheatsheet.com' }],
        },
      ],
    },
    {
      weekNumber: 3,
      focusTitle: `Week 3: ${designGapSkill} & Production Tradeoffs`,
      focusSummary: `Mastering distributed systems, caching, database indexing, and scalability.`,
      targetSkills: [designGapSkill, 'System Design'],
      tasks: [
        {
          id: 'task-w3-1',
          title: `Design an end-to-end service addressing ${designGapSkill}`,
          description: `Map out high-level architecture: API gateway, caching layer, database schema, and failure modes.`,
          estimatedHours: 4,
          completionCriteria: `Complete a System Design AI Mock Interview with score ≥ 70%`,
          practiceArena: 'interview',
          practiceQuery: 'System Design',
          resourceLinks: [{ label: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer' }],
        },
        {
          id: 'task-w3-2',
          title: `Study database indexing, replication, and query bottleneck resolution`,
          description: `Learn how indexing B-trees and read-replicas scale high-read throughput.`,
          estimatedHours: 3,
          completionCriteria: `Demonstrate indexing & query optimization solutions in Technical AI Interview`,
          practiceArena: 'interview',
          practiceQuery: 'Database',
          resourceLinks: [{ label: 'PostgreSQL Documentation', url: 'https://www.postgresql.org/docs/' }],
        },
      ],
    },
    {
      weekNumber: 4,
      focusTitle: `Week 4: Comprehensive Interview Simulation & Mastery`,
      focusSummary: `Synthesizing all acquired competencies under real-time interview pressure.`,
      targetSkills: [role, 'Technical Communication'],
      tasks: [
        {
          id: 'task-w4-1',
          title: `Complete a full-length Technical & Resume Mock Interview`,
          description: `Conduct a rigorous AI mock interview tailored to ${role} with follow-up probing questions.`,
          estimatedHours: 3,
          completionCriteria: `Achieve an overall score ≥ 75% on Artem AI Mock Interviewer`,
          practiceArena: 'interview',
          practiceQuery: role,
          resourceLinks: [{ label: 'Artem AI Mock Interview Arena', url: '/ai-interview' }],
        },
        {
          id: 'task-w4-2',
          title: `Refine resume bullet points with quantified achievements`,
          description: `Update resume with metrics and run analysis through Resume Analyzer for ATS score ≥ 80%.`,
          estimatedHours: 2,
          completionCriteria: `Resume Analyzer ATS score ≥ 80% with no ungrounded placeholders`,
          practiceArena: 'resume',
          practiceQuery: 'Resume Review',
          resourceLinks: [{ label: 'Artem Resume Analyzer', url: '/resume' }],
        },
      ],
    },
  ];

  return {
    targetRole: role,
    skillGaps: gaps,
    weeks,
  };
}

/* ── Voice Interview: Ephemeral Token ────────────────────────────── */

export async function createLiveEphemeralToken(): Promise<{
  token: string;
  expireTime: string;
  model: string;
  wsEndpoint: string;
}> {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server');
  }

  const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  let tokenName = '';

  for (const apiVersion of ['v1beta', 'v1alpha']) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/${apiVersion}/auth_tokens`, {
        method: 'POST',
        headers: {
          'x-goog-api-key': config.geminiApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uses: 1,
          expireTime,
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as { name?: string };
        if (data && data.name) {
          tokenName = data.name;
          break;
        }
      }
    } catch {
      // try next version
    }
  }

  if (!tokenName) {
    throw new Error('Failed to generate Gemini Live ephemeral token from Google AI');
  }

  return {
    token: tokenName,
    expireTime,
    model: 'models/gemini-2.0-flash-exp',
    wsEndpoint: `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=${tokenName}`,
  };
}

/* ── Voice Interview: Spoken Turn Generation ────────────────────── */

export interface VoiceTurnParams {
  type: string;
  difficulty: string;
  targetRole: string;
  transcript: Array<{ speaker: string; text: string }>;
  candidateInput?: string;
  questionNumber?: number;
  totalQuestions?: number;
}

export interface VoiceTurnResult {
  responseText: string;
  questionNumber: number;
  totalQuestions: number;
  isFollowUp: boolean;
  isFinalQuestion: boolean;
}

export async function generateVoiceInterviewerTurn(params: VoiceTurnParams): Promise<VoiceTurnResult> {
  const {
    type,
    difficulty,
    targetRole,
    transcript,
    candidateInput,
    questionNumber = 1,
    totalQuestions = 5,
  } = params;

  // Format recent transcript history (last 8 turns for conversational continuity)
  const recentHistory = transcript.slice(-8).map((t) => `${t.speaker === 'candidate' ? 'Candidate' : 'Interviewer'}: ${t.text}`).join('\n');

  const systemPrompt = `You are a professional, friendly, and senior technical interviewer conducting a real-time voice interview for a ${targetRole} role at ${difficulty} level.
Interview Type: ${type}.
Current Question: ${questionNumber} of ${totalQuestions}.

CRITICAL SPOKEN-AUDIO RULES:
- Your response will be synthesized directly into speech and heard by the candidate over headphones.
- Keep your response concise (1 to 3 sentences maximum, under 50 words).
- Speak naturally and conversationally.
- NEVER use markdown formatting (no asterisks, bullet points, hashes, backticks, or code blocks).
- Acknowledge the candidate's last answer naturally.
- If their answer was too brief, vague, or missing key practical reasoning, ask a sharp, polite follow-up.
- If their answer was clear or they addressed your follow-up, transition to the next technical topic for ${targetRole}.
- If this is question ${totalQuestions} and the candidate just finished their answer, give a warm closing statement thanking them and mentioning that their detailed evaluation is ready.

Return JSON in this exact structure:
{
  "responseText": "spoken sentence 1. spoken sentence 2.",
  "isFollowUp": boolean,
  "isFinalQuestion": boolean
}`;

  const userPrompt = candidateInput
    ? `Recent conversation:\n${recentHistory}\n\nCandidate just said: "${candidateInput}"\nRespond as the interviewer.`
    : `Start the interview with a warm greeting, brief 1-sentence introduction of yourself as their Artem interviewer, and state the first ${type} question for the ${targetRole} position.`;

  try {
    const result = await chatJSON<{
      responseText: string;
      isFollowUp: boolean;
      isFinalQuestion: boolean;
    }>([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ], { temperature: 0.7 });

    const isFinal = questionNumber >= totalQuestions && !result.isFollowUp;

    return {
      responseText: result.responseText?.trim() || "Thank you for sharing that. Let's move on to the next question.",
      questionNumber: !candidateInput || result.isFollowUp ? questionNumber : Math.min(questionNumber + 1, totalQuestions),
      totalQuestions,
      isFollowUp: !!result.isFollowUp,
      isFinalQuestion: Boolean(candidateInput) && (isFinal || !!result.isFinalQuestion),
    };
  } catch (error) {
    console.error('[AI] Voice turn generation fallback:', error);
    const opening: Record<string, string> = {
      Technical: 'Walk me through a technical problem you solved. What constraints shaped your approach?',
      Behavioral: 'Tell me about a disagreement on your team. How did you resolve it?',
      HR: 'What interests you about this role, and how does it connect to your experience?',
      'System Design': 'How would you design a notification service? Start with the requirements you would clarify.',
      'Resume Based': 'Choose a project from your résumé. What did you personally contribute?',
      'Company Specific': 'Which team or product are you preparing for, and what challenges do you expect in this role?',
    };
    const prompts = [
      opening[type] || `Which project best illustrates your experience as a ${targetRole}?`,
      'Which alternatives did you consider, and why did you choose this approach?',
      'What was the biggest risk, and how did you address it?',
      'How did you measure whether the outcome met your goal?',
      'What would you change if you had to make that decision again?',
      'Describe a time the requirements changed. How did you adapt?',
      'How did you communicate the trade-offs to someone outside your team?',
      'What did you learn that you would bring to your next role?',
    ];
    const finished = Boolean(candidateInput) && questionNumber >= totalQuestions;
    const next = candidateInput ? Math.min(questionNumber + 1, totalQuestions) : 1;
    return {
      responseText: finished ? 'Thank you for completing the interview. Your answers have been saved.' : prompts[next - 1],
      questionNumber: next,
      totalQuestions,
      isFollowUp: false,
      isFinalQuestion: finished,
    };
  }
}

/* ── Voice Interview: Structured Evaluation ──────────────────────── */

export interface VoiceEvaluationResult {
  source?: 'ai' | 'practice-estimate';
  overallScore: number;
  technicalCorrectness: { score: number; feedback: string };
  relevance: { score: number; feedback: string };
  explanationAndReasoning: { score: number; feedback: string };
  communicationClarity: { score: number; feedback: string };
  completeness: { score: number; feedback: string };
  examplesAndExperience: { score: number; feedback: string };
  strengths: string[];
  weaknesses: string[];
  actionableSuggestions: string[];
  questionFeedback: Array<{
    question: string;
    answerSummary: string;
    score: number;
    feedback: string;
  }>;
  recommendedPracticeTopics: string[];
  evaluatedAt: Date;
}

export async function evaluateVoiceInterview(params: {
  type: string;
  difficulty: string;
  targetRole: string;
  transcript: Array<{ speaker: string; text: string; timestamp?: Date }>;
}): Promise<VoiceEvaluationResult> {
  const { type, difficulty, targetRole, transcript } = params;

  const candidateTurns = transcript.filter((t) => t.speaker === 'candidate' && t.text && t.text.trim().length > 0);
  const interviewerTurns = transcript.filter((t) => t.speaker === 'interviewer' && t.text && t.text.trim().length > 0);
  const candidateWordCount = candidateTurns.reduce((sum, t) => sum + t.text.trim().split(/\s+/).length, 0);

  if (candidateTurns.length === 0 || candidateWordCount < 5) {
    return {
      overallScore: 0,
      technicalCorrectness: { score: 0, feedback: 'No candidate spoken answers were recorded.' },
      relevance: { score: 0, feedback: 'Insufficient data for relevance evaluation.' },
      explanationAndReasoning: { score: 0, feedback: 'No explanation provided.' },
      communicationClarity: { score: 0, feedback: 'No candidate voice recording detected.' },
      completeness: { score: 0, feedback: 'Session was ended before any questions were answered.' },
      examplesAndExperience: { score: 0, feedback: 'No practical examples provided.' },
      strengths: [],
      weaknesses: ['Interview ended before answering questions'],
      actionableSuggestions: ['Complete at least 2 questions in a live voice session for a scored assessment'],
      questionFeedback: [],
      recommendedPracticeTopics: [targetRole, 'Voice Communication', 'Interview Fundamentals'],
      evaluatedAt: new Date(),
    };
  }

  const formattedTranscript = transcript
    .map((t) => `${t.speaker === 'candidate' ? 'Candidate' : 'Interviewer'}: ${t.text}`)
    .join('\n\n');

  const systemPrompt = `You are an expert technical hiring manager and evaluator assessing a recorded voice interview for a ${targetRole} role (${difficulty} level, ${type} interview).

EVALUATION RUBRIC & INSTRUCTIONS:
1. Base your evaluation strictly and solely on the actual words transcribed in the session. Never fabricate candidate statements.
2. If evidence for a concept is missing, score it realistically and note what was missing.
3. Score each dimension from 0 to 100 with a constructive, concise feedback note:
   - technicalCorrectness: Factual accuracy of technical concepts mentioned.
   - relevance: Directly addressing the interviewer's prompt without unnecessary tangents.
   - explanationAndReasoning: Demonstrating thought process, architectural trade-offs, and 'why' behind choices.
   - communicationClarity: Clear articulation, concise speech, structured answers.
   - completeness: Covering key requirements of the questions.
   - examplesAndExperience: Citing real-world situations, past projects, or production considerations.
4. Calculate overallScore as the weighted average:
   (technicalCorrectness * 0.25) + (explanationAndReasoning * 0.25) + (completeness * 0.20) + (relevance * 0.15) + (communicationClarity * 0.10) + (examplesAndExperience * 0.05).
5. Provide 2-4 concrete strengths demonstrated.
6. Provide 2-4 specific areas for improvement.
7. Provide 3 actionable practice recommendations.
8. Group questions and candidate answers into questionFeedback items with individual scores and feedback.
9. Recommend 3-5 specific topics to practice next.

Return JSON in this exact structure:
{
  "overallScore": number,
  "technicalCorrectness": { "score": number, "feedback": "string" },
  "relevance": { "score": number, "feedback": "string" },
  "explanationAndReasoning": { "score": number, "feedback": "string" },
  "communicationClarity": { "score": number, "feedback": "string" },
  "completeness": { "score": number, "feedback": "string" },
  "examplesAndExperience": { "score": number, "feedback": "string" },
  "strengths": ["string", "string"],
  "weaknesses": ["string", "string"],
  "actionableSuggestions": ["string", "string", "string"],
  "questionFeedback": [
    {
      "question": "string",
      "answerSummary": "string",
      "score": number,
      "feedback": "string"
    }
  ],
  "recommendedPracticeTopics": ["string", "string"]
}`;

  try {
    const report = await chatJSON<Omit<VoiceEvaluationResult, 'evaluatedAt'>>([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Interview Transcript:\n${formattedTranscript}` },
    ], { temperature: 0.3 });

    const hasEnoughAnswers = candidateTurns.length >= 2;
    const resolvedScore = hasEnoughAnswers
      ? Math.max(0, Math.min(100, Math.round(report.overallScore || 0)))
      : 0;

    return {
      ...report,
      source: 'ai',
      overallScore: resolvedScore,
      evaluatedAt: new Date(),
    };
  } catch (error) {
    console.error('[AI] Voice interview evaluation fallback:', error);
    const hasEnoughAnswers = candidateTurns.length >= 2;
    if (!hasEnoughAnswers) {
      return {
        overallScore: 0,
        technicalCorrectness: { score: 0, feedback: 'Interview ended with fewer than 2 answered questions.' },
        relevance: { score: 0, feedback: 'Insufficient data for relevance evaluation.' },
        explanationAndReasoning: { score: 0, feedback: 'No substantive explanation provided.' },
        communicationClarity: { score: 0, feedback: 'Incomplete voice interview.' },
        completeness: { score: 0, feedback: 'Session ended early.' },
        examplesAndExperience: { score: 0, feedback: 'No practical examples provided.' },
        strengths: [],
        weaknesses: ['Interview ended before answering at least 2 questions'],
        actionableSuggestions: ['Complete at least 2 questions for a scored assessment'],
        questionFeedback: [],
        recommendedPracticeTopics: [targetRole],
        evaluatedAt: new Date(),
      };
    }
    const candidateWordCount = candidateTurns.reduce((sum, t) => sum + t.text.split(/\s+/).length, 0);
    const estimatedScore = Math.min(85, Math.max(50, Math.round(50 + candidateWordCount / 10)));
    return {
      source: 'practice-estimate',
      overallScore: estimatedScore,
      technicalCorrectness: { score: estimatedScore, feedback: 'Evaluated based on recorded candidate turns.' },
      relevance: { score: estimatedScore, feedback: 'Candidate maintained conversational flow with interviewer.' },
      explanationAndReasoning: { score: estimatedScore, feedback: 'Demonstrated initial problem-solving approach.' },
      communicationClarity: { score: estimatedScore + 5, feedback: 'Spoken answers were clear and audible.' },
      completeness: { score: estimatedScore - 5, feedback: 'Some technical topics could be explored in greater depth.' },
      examplesAndExperience: { score: estimatedScore, feedback: 'Referenced relevant tools and practices.' },
      strengths: ['Clear spoken communication', 'Engaged with follow-up questions effectively'],
      weaknesses: ['Add deeper technical architectural detail', 'Quantify production impact where applicable'],
      actionableSuggestions: [
        `Practice high-level system trade-offs for ${targetRole}`,
        'Structure technical explanations using the STAR (Situation, Task, Action, Result) method',
        'Review edge-case handling in asynchronous and distributed environments',
      ],
      questionFeedback: candidateTurns.map((turn, i) => ({
        question: interviewerTurns[i]?.text || `Interview Question ${i + 1}`,
        answerSummary: turn.text.substring(0, 120) + (turn.text.length > 120 ? '...' : ''),
        score: estimatedScore,
        feedback: 'Answer addressed core points of the question.',
      })),
      recommendedPracticeTopics: [targetRole, 'System Architecture', 'API Design', 'Performance Optimization'],
      evaluatedAt: new Date(),
    };
  }
}

/* ------------------------------------------------------------------ */
/*  Job Description Matching (Grounded AI Matching & Gap Analysis)    */
/* ------------------------------------------------------------------ */
export interface JobDescriptionMatchResult {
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
}

export async function matchJobDescription(params: {
  resumeText: string;
  resumeSkills?: string[];
  jobDescription: string;
  targetRole?: string;
}): Promise<JobDescriptionMatchResult> {
  const { resumeText, resumeSkills = [], jobDescription, targetRole } = params;

  const systemPrompt = `You are a Principal Talent Acquisition Director and Senior Technical Hiring Manager specializing in objective, evidence-based applicant matching.

Your task is to evaluate a candidate's resume against a target Job Description (JD).

EVALUATION METHODOLOGY (0-100 composite match score):
- Required Skills Match (40% weight): Core programming languages, tools, frameworks, and must-have prerequisites explicitly required by the JD.
- Experience & Seniority Alignment (25% weight): Years of relevant work, leadership/autonomy level, system complexity, and project scale.
- Domain & Functional Relevance (20% weight): Industry domain (e.g. Fintech, E-commerce, Distributed Systems) and functional match.
- Keyword & Competency Coverage (15% weight): Standard ATS terminology, technical depth keywords, and modern stack overlap.

STRICT TRUTH AND HONESTY RULES:
- Never advise candidates to fabricate achievements, years of experience, or unearned credentials.
- When suggesting resume improvements, provide actionable guidance or templates with bracketed placeholders like "[insert verified project metric]" and set isHypothetical to true.

Output strictly valid JSON conforming to this schema:
{
  "matchScore": number (0-100 integer),
  "matchLevel": "High Match" | "Moderate Match" | "Low Match",
  "scoreBreakdown": {
    "requiredSkillsMatch": number (0-100),
    "experienceAlignment": number (0-100),
    "domainRelevance": number (0-100),
    "keywordCoverage": number (0-100)
  },
  "matchedSkills": string[],
  "missingSkills": string[],
  "recommendations": [
    {
      "area": string,
      "suggestion": string,
      "isHypothetical": true
    }
  ],
  "tailoredInterviewQuestions": string[]
}`;

  const userPrompt = `TARGET ROLE: ${targetRole || 'Not specified'}

JOB DESCRIPTION:
${jobDescription.substring(0, 4000)}

CANDIDATE RESUME EXTRACT:
${resumeText.substring(0, 4000)}

EXISTING EXTRACTED SKILLS:
${resumeSkills.join(', ')}

Analyze the alignment rigorously. Return valid JSON only.`;

  try {
    const parsed = await chatJSON<JobDescriptionMatchResult>([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    if (parsed && typeof parsed.matchScore === 'number') {
      return {
        matchScore: Math.min(100, Math.max(0, Math.round(parsed.matchScore))),
        matchLevel:
          parsed.matchScore >= 80 ? 'High Match' : parsed.matchScore >= 60 ? 'Moderate Match' : 'Low Match',
        scoreBreakdown: {
          requiredSkillsMatch: Math.min(100, Math.max(0, Math.round(parsed.scoreBreakdown?.requiredSkillsMatch ?? 70))),
          experienceAlignment: Math.min(100, Math.max(0, Math.round(parsed.scoreBreakdown?.experienceAlignment ?? 65))),
          domainRelevance: Math.min(100, Math.max(0, Math.round(parsed.scoreBreakdown?.domainRelevance ?? 70))),
          keywordCoverage: Math.min(100, Math.max(0, Math.round(parsed.scoreBreakdown?.keywordCoverage ?? 60))),
        },
        matchedSkills: Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills : [],
        missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        tailoredInterviewQuestions: Array.isArray(parsed.tailoredInterviewQuestions)
          ? parsed.tailoredInterviewQuestions
          : [
              `How would your experience directly address the primary challenges described in this role?`,
              `Describe a project where you applied the core technologies required for this position.`,
            ],
      };
    }
  } catch (err) {
    console.warn('[AI Service] matchJobDescription AI failed, using deterministic fallback:', err);
  }

  // Fallback heuristic matching
  const jdLower = jobDescription.toLowerCase();
  const matched: string[] = [];
  const missing: string[] = [];

  resumeSkills.forEach((skill) => {
    if (jdLower.includes(skill.toLowerCase())) {
      matched.push(skill);
    }
  });

  const commonKeywords = ['typescript', 'python', 'docker', 'kubernetes', 'aws', 'graphql', 'redis', 'kafka', 'ci/cd', 'microservices', 'postgresql', 'react'];
  commonKeywords.forEach((kw) => {
    if (jdLower.includes(kw) && !matched.some((m) => m.toLowerCase() === kw)) {
      missing.push(kw.charAt(0).toUpperCase() + kw.slice(1));
    }
  });

  const baseScore = Math.min(92, Math.max(45, Math.round((matched.length / Math.max(1, matched.length + missing.length)) * 100)));

  return {
    matchScore: baseScore,
    matchLevel: baseScore >= 80 ? 'High Match' : baseScore >= 60 ? 'Moderate Match' : 'Low Match',
    scoreBreakdown: {
      requiredSkillsMatch: Math.min(100, baseScore + 2),
      experienceAlignment: Math.min(100, baseScore - 5),
      domainRelevance: Math.min(100, baseScore),
      keywordCoverage: Math.min(100, baseScore - 4),
    },
    matchedSkills: matched.slice(0, 10),
    missingSkills: missing.slice(0, 6),
    recommendations: [
      {
        area: 'Work Experience Alignment',
        suggestion: `Quantify accomplishments directly using [insert verified outcome] to align with target role requirements.`,
        isHypothetical: true,
      },
      {
        area: 'Target Keyword Coverage',
        suggestion: `Highlight relevant experience with ${missing.slice(0, 2).join(' and ') || 'target core technologies'} where genuinely applicable.`,
        isHypothetical: true,
      },
    ],
    tailoredInterviewQuestions: [
      `How have you architected solutions using ${matched[0] || 'your core stack'} under production constraints?`,
      `Explain how you would bridge the technical requirements outlined in this job description.`,
      `Describe your approach to testing and maintaining software quality in modern continuous deployment environments.`,
    ],
  };
}

/* ------------------------------------------------------------------ */
/*  Coding AI Guidance (Socratic Hints & Edge Case Analysis)          */
/* ------------------------------------------------------------------ */
export interface CodingGuidanceResult {
  guidance: string;
  mode: 'hint' | 'complexity' | 'debug' | 'edge_cases';
  step?: number;
  totalSteps?: number;
}

export async function generateCodingGuidance(params: {
  problemTitle: string;
  problemDescription: string;
  userCode: string;
  language: string;
  mode: 'hint' | 'complexity' | 'debug' | 'edge_cases';
  currentStep?: number;
}): Promise<CodingGuidanceResult> {
  const { problemTitle, problemDescription, userCode, language, mode, currentStep = 1 } = params;

  const systemPrompt = `You are Artem's Socratic Coding Interview Coach.
Your mission is to help candidates master algorithms and data structures through rigorous, guided discovery.

CORE COACHING PRINCIPLES:
1. NEVER output complete, copy-pasteable solution code.
2. Provide guiding hints, algorithmic intuition, and conceptual breakdowns.
3. For 'hint' mode: provide step ${currentStep} of a 3-step progressive hint sequence (Step 1: Conceptual intuition; Step 2: Optimal data structure / technique; Step 3: Pseudocode structure and invariants).
4. For 'complexity' mode: analyze theoretical Time and Space complexity of the candidate's current code, contrast with optimal complexity, and suggest Big-O optimizations.
5. For 'debug' mode: identify logical flaws, off-by-one errors, infinite loops, or unhandled null/undefined checks without writing the fix for them.
6. For 'edge_cases' mode: provide 3-4 specific tricky edge cases (e.g. empty inputs, duplicate elements, negative values, maximum integer overflow) and explain why each tests the algorithm.

Respond with structured, supportive markdown. Format code snippets or keywords using backticks.`;

  const userPrompt = `PROBLEM: ${problemTitle}
DESCRIPTION:
${problemDescription.substring(0, 1500)}

LANGUAGE: ${language}
CANDIDATE CODE:
\`\`\`${language}
${userCode.substring(0, 3000)}
\`\`\`

REQUESTED GUIDANCE MODE: ${mode} (Step: ${currentStep})`;

  try {
    const guidance = await chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    return {
      guidance: guidance.trim(),
      mode,
      step: currentStep,
      totalSteps: 3,
    };
  } catch (err) {
    console.warn('[AI Service] generateCodingGuidance fallback triggered:', err);
    if (mode === 'hint') {
      return {
        guidance: currentStep === 1
          ? `**Intuition Hint (Step 1/3):** Consider what redundant work is being performed. Can an auxiliary hash map or two-pointer approach reduce the quadratic complexity to linear?`
          : currentStep === 2
          ? `**Data Structure Hint (Step 2/3):** As you iterate through the elements, store the complement or previously seen values in a Hash Table for O(1) lookup time.`
          : `**Algorithmic Structure (Step 3/3):** Initialize a table. For each element \`x\`, check if \`target - x\` is already in the map. If yes, return indices; otherwise insert \`x\` and proceed.`,
        mode,
        step: currentStep,
        totalSteps: 3,
      };
    }
    if (mode === 'complexity') {
      return {
        guidance: `**Complexity Analysis:**
- **Time Complexity:** The current implementation iterates through the collection. Check whether nested iterations or lookups increase complexity to O(n²). The optimal approach runs in O(n) or O(n log n).
- **Space Complexity:** Auxiliary storage depends on data structures instantiated. An in-place modification yields O(1) extra space, while auxiliary hash sets require O(n).`,
        mode,
      };
    }
    if (mode === 'edge_cases') {
      return {
        guidance: `**Crucial Edge Cases to Verify:**
1. **Empty / Single Element:** Does your code handle \`nums.length < 2\` without throwing an out-of-bounds exception?
2. **Identical / Duplicate Values:** Ensure elements with identical values don't collide or get improperly overwritten in key lookups.
3. **Negative Numbers & Zero:** Test inputs where numbers sum to 0 or where all numbers are negative.
4. **Large Inputs:** Verify recursion depth or call stack limits if using recursive traversal.`,
        mode,
      };
    }
    return {
      guidance: `**Debug Guidance:** Examine the loop boundary conditions and verify variable initialization. Ensure you check for element existence before dereferencing keys or indexing into arrays.`,
      mode,
    };
  }
}

/* ── Export ───────────────────────────────────────────────────────── */

const aiService = {
  chat,
  chatJSON,
  generateInterviewQuestions,
  evaluateAnswer,
  generateInterviewReport,
  analyzeResume,
  generatePersonalizedRoadmap,
  createLiveEphemeralToken,
  generateVoiceInterviewerTurn,
  evaluateVoiceInterview,
  matchJobDescription,
  generateCodingGuidance,
};

export default aiService;
