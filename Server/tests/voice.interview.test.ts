import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { Interview, Progress } from '../src/models/index.js';

let mockUserId = '605c72efb3112a00155b4431';

vi.mock('../src/middleware/auth.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/middleware/auth.js')>();
  return {
    ...actual,
    authenticate: vi.fn((req, res, next) => {
      if (req.headers['x-unauthenticated']) {
        res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
        return;
      }
      req.userId = mockUserId;
      req.user = { _id: req.userId, role: 'candidate' };
      next();
    }),
  };
});

// Mock AI service methods for voice interview
vi.mock('../src/services/ai.js', () => ({
  default: {
    createLiveEphemeralToken: vi.fn().mockResolvedValue({
      token: 'auth_tokens/mock-token-abc-123',
      expireTime: '2026-10-21T06:30:00Z',
      model: 'models/gemini-2.0-flash-exp',
      wsEndpoint: 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=auth_tokens/mock-token-abc-123',
    }),
    generateVoiceInterviewerTurn: vi.fn().mockImplementation(async (params: any) => {
      const qNum = params.questionNumber || 1;
      return {
        responseText: `Thank you. For question ${qNum}, how do you manage micro-frontend state synchronization?`,
        questionNumber: qNum + 1,
        totalQuestions: 5,
        isFollowUp: false,
        isFinalQuestion: qNum >= 5,
      };
    }),
    evaluateVoiceInterview: vi.fn().mockResolvedValue({
      overallScore: 84,
      technicalCorrectness: { score: 86, feedback: 'Strong architectural reasoning and knowledge of micro-frontends.' },
      relevance: { score: 88, feedback: 'Directly addressed all technical prompts with clear scope.' },
      explanationAndReasoning: { score: 85, feedback: 'Articulated trade-offs between shared memory vs event bus.' },
      communicationClarity: { score: 82, feedback: 'Clear, concise spoken delivery with structured flow.' },
      completeness: { score: 80, feedback: 'Covered core requirements with thoughtful edge-case handling.' },
      examplesAndExperience: { score: 83, feedback: 'Referenced concrete production scenarios.' },
      strengths: ['Clear spoken communication', 'Deep understanding of frontend systems'],
      weaknesses: ['Could dive deeper into monitoring and telemetry metrics'],
      actionableSuggestions: [
        'Practice articulating cache-invalidation strategies in distributed clients',
        'Review OpenTelemetry client instrumentation',
      ],
      questionFeedback: [
        {
          question: 'How do you manage micro-frontend state synchronization?',
          answerSummary: 'Candidate explained custom event bus and pub/sub architecture.',
          score: 85,
          feedback: 'Well-structured response with practical trade-offs.',
        },
      ],
      recommendedPracticeTopics: ['Micro-frontends', 'State Architecture', 'Web Performance'],
      evaluatedAt: new Date(),
    }),
  },
}));

describe('Voice AI Interview Routes', () => {
  beforeEach(async () => {
    mockUserId = '605c72efb3112a00155b4431';
    await Interview.deleteMany({});
    await Progress.deleteMany({});
    vi.clearAllMocks();
  });

  it('POST /api/interviews/voice/start - starts a voice interview session with welcoming question', async () => {
    const res = await request(app)
      .post('/api/interviews/voice/start')
      .send({
        type: 'Technical',
        difficulty: 'Intermediate',
        targetRole: 'Full Stack Engineer',
        duration: 15,
        voiceName: 'Aoede',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.interview.mode).toBe('voice');
    expect(res.body.data.interview.status).toBe('active');
    expect(res.body.data.interview.transcript).toHaveLength(1);
    expect(res.body.data.interview.transcript[0].speaker).toBe('interviewer');
    expect(res.body.data.openingTurn.responseText).toContain('question 1');
  });

  it('POST /api/interviews/voice/start - validates required fields and types', async () => {
    const resMissing = await request(app)
      .post('/api/interviews/voice/start')
      .send({ type: 'Technical' });

    expect(resMissing.status).toBe(400);
    expect(resMissing.body.error.code).toBe('VALIDATION_ERROR');

    const resInvalidType = await request(app)
      .post('/api/interviews/voice/start')
      .send({
        type: 'InvalidType',
        difficulty: 'Beginner',
        targetRole: 'Engineer',
      });

    expect(resInvalidType.status).toBe(400);
  });

  it('POST /api/interviews/voice/session - issues Gemini Live ephemeral credentials with ownership check', async () => {
    const interview = await Interview.create({
      userId: mockUserId,
      type: 'Technical',
      difficulty: 'Advanced',
      targetRole: 'Staff Architect',
      mode: 'voice',
      status: 'active',
    });

    const res = await request(app)
      .post('/api/interviews/voice/session')
      .send({ interviewId: interview._id });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBe('auth_tokens/mock-token-abc-123');
    expect(res.body.data.wsEndpoint).toContain('BidiGenerateContentConstrained');
  });

  it('POST /api/interviews/voice/session - rejects access to other users interviews (ownership enforcement)', async () => {
    const otherUserInterview = await Interview.create({
      userId: '605c72efb3112a00155b9999',
      type: 'Technical',
      difficulty: 'Intermediate',
      targetRole: 'Developer',
      mode: 'voice',
      status: 'active',
    });

    const res = await request(app)
      .post('/api/interviews/voice/session')
      .send({ interviewId: otherUserInterview._id });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('POST /api/interviews/voice/:id/events - logs and deduplicates transcript events', async () => {
    const interview = await Interview.create({
      userId: mockUserId,
      type: 'Technical',
      difficulty: 'Intermediate',
      targetRole: 'Developer',
      mode: 'voice',
      status: 'active',
      transcript: [],
    });

    const res = await request(app)
      .post(`/api/interviews/voice/${interview._id}/events`)
      .send({
        events: [
          { speaker: 'interviewer', text: 'First question', turnId: 'turn-1' },
          { speaker: 'candidate', text: 'My answer', turnId: 'turn-2' },
          { speaker: 'candidate', text: 'My answer duplicate', turnId: 'turn-2' }, // duplicate
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.addedCount).toBe(2);
    expect(res.body.data.totalTranscriptCount).toBe(2);

    const updated = await Interview.findById(interview._id);
    expect(updated?.transcript).toHaveLength(2);
  });

  it('POST /api/interviews/voice/:id/message - handles candidate spoken or typed answer and returns interviewer response', async () => {
    const interview = await Interview.create({
      userId: mockUserId,
      type: 'Technical',
      difficulty: 'Intermediate',
      targetRole: 'Frontend Lead',
      mode: 'voice',
      status: 'active',
      transcript: [
        { speaker: 'interviewer', text: 'How do you handle SSR hydration?', turnId: 'turn-0' },
      ],
    });

    const res = await request(app)
      .post(`/api/interviews/voice/${interview._id}/message`)
      .send({
        message: 'We use selective hydration and streaming HTML chunks to minimize TBT.',
        turnId: 'cand-turn-1',
        questionNumber: 2,
        totalQuestions: 5,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.responseText).toContain('question 2');

    const updated = await Interview.findById(interview._id);
    expect(updated?.transcript).toHaveLength(3); // interviewer, candidate, interviewer
  });

  it('POST /api/interviews/voice/:id/end - finalizes interview, stores evaluation, and updates Progress analytics', async () => {
    const interview = await Interview.create({
      userId: mockUserId,
      type: 'Technical',
      difficulty: 'Intermediate',
      targetRole: 'Full Stack',
      mode: 'voice',
      status: 'active',
      startedAt: new Date(Date.now() - 12 * 60 * 1000), // 12 min ago
      transcript: [
        { speaker: 'interviewer', text: 'Welcome. Tell me about microservices.', turnId: 'turn-0' },
        { speaker: 'candidate', text: 'Microservices allow decoupled deployability and bounded contexts.', turnId: 'turn-1' },
        { speaker: 'interviewer', text: 'How do you handle data consistency between services?', turnId: 'turn-2' },
        { speaker: 'candidate', text: 'We use the Saga pattern and event-driven choreography with transactional outbox.', turnId: 'turn-3' },
      ],
    });

    const res = await request(app)
      .post(`/api/interviews/voice/${interview._id}/end`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.interview.status).toBe('completed');
    expect(res.body.data.evaluation.overallScore).toBe(84);
    expect(res.body.data.evaluation.technicalCorrectness.score).toBe(86);
    expect(res.body.data.evaluation.strengths).toHaveLength(2);

    // Verify Progress update in database
    const progress = await Progress.findOne({ userId: mockUserId, topic: 'Technical' });
    expect(progress).not.toBeNull();
    expect(progress?.questionsAttempted).toBe(1);
    expect(progress?.averageScore).toBe(84);

    // Test idempotency: Calling end again on already completed interview returns saved report without re-evaluating
    const resIdempotent = await request(app)
      .post(`/api/interviews/voice/${interview._id}/end`)
      .send({});

    expect(resIdempotent.status).toBe(200);
    expect(resIdempotent.body.data.evaluation.overallScore).toBe(84);
  });

  it('GET /api/interviews/voice/:id - retrieves voice interview and full transcript', async () => {
    const interview = await Interview.create({
      userId: mockUserId,
      type: 'HR',
      difficulty: 'Beginner',
      targetRole: 'Engineering Manager',
      mode: 'voice',
      status: 'completed',
      score: 90,
      transcript: [
        { speaker: 'interviewer', text: 'How do you handle conflict in teams?', turnId: 't-1' },
        { speaker: 'candidate', text: 'I facilitate constructive 1-on-1 conversations.', turnId: 't-2' },
      ],
    });

    const res = await request(app).get(`/api/interviews/voice/${interview._id}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.targetRole).toBe('Engineering Manager');
    expect(res.body.data.transcript).toHaveLength(2);
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post('/api/interviews/voice/start')
      .set('x-unauthenticated', 'true')
      .send({ type: 'Technical', difficulty: 'Beginner', targetRole: 'Dev' });

    expect(res.status).toBe(401);
  });
});
