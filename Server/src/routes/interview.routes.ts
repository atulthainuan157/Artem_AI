import { Router, type Response } from 'express';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import { Interview, Progress } from '../models/index.js';
import aiService, {
  type GeneratedQuestion,
  type AnswerEvaluation,
  type InterviewReport,
} from '../services/ai.js';

const router = Router();

/* ------------------------------------------------------------------ */
/*  POST /api/interviews — Create interview + AI-generate questions   */
/* ------------------------------------------------------------------ */
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { type, difficulty, targetRole, duration } = req.body;

    if (!type || !difficulty || !targetRole) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Type, difficulty, and target role are required' } });
      return;
    }

    // Determine question count based on duration
    const questionCount = Math.max(3, Math.min(12, Math.floor((parseInt(duration) || 30) / 4)));

    // Generate questions via AI
    let questions: GeneratedQuestion[];
    try {
      questions = await aiService.generateInterviewQuestions({
        type,
        difficulty,
        targetRole,
        count: questionCount,
      });
    } catch (aiError) {
      console.error('[AI] Question generation failed:', aiError);
      res.status(503).json({ success: false, error: { code: 'AI_UNAVAILABLE', message: 'AI service is temporarily unavailable. Please try again.' } });
      return;
    }

    const interview = await Interview.create({
      userId: req.userId,
      type,
      difficulty,
      targetRole,
      duration,
      status: 'active',
      questions,
      answers: [],
    });

    res.status(201).json({
      success: true,
      data: interview,
      message: 'Interview session created',
    });
  } catch (error) {
    console.error('[Interview] Create error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to create interview' } });
  }
});

/* ------------------------------------------------------------------ */
/*  GET /api/interviews — List user's interviews                      */
/* ------------------------------------------------------------------ */
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const skip = (page - 1) * limit;

    const filter = req.query.finished === 'true'
      ? { userId: req.userId, status: { $in: ['completed', 'incomplete', 'abandoned'] } }
      : { userId: req.userId };
    const query = Interview.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit);
    if (req.query.finished === 'true') query.select('type mode difficulty targetRole status createdAt completedAt score evaluation.source evaluation.technicalCorrectness.feedback');
    const [interviews, total] = await Promise.all([
      query,
      Interview.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: interviews,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch interviews' } });
  }
});

/* ------------------------------------------------------------------ */
/*  GET /api/interviews/:id                                           */
/* ------------------------------------------------------------------ */
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId });

    if (!interview) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Interview not found' } });
      return;
    }

    res.json({ success: true, data: interview });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch interview' } });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/interviews/:id/answer — Submit + AI-evaluate answer     */
/* ------------------------------------------------------------------ */
router.post('/:id/answer', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { questionIndex, answer } = req.body;
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId, status: 'active' });

    if (!interview) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Active interview not found' } });
      return;
    }

    if (typeof questionIndex !== 'number' || questionIndex < 0 || questionIndex >= interview.questions.length) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid question index' } });
      return;
    }

    if (!answer || typeof answer !== 'string' || !answer.trim()) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Answer is required' } });
      return;
    }

    const currentQuestion = interview.questions[questionIndex];

    // Evaluate answer via AI
    let evaluation: AnswerEvaluation;
    try {
      evaluation = await aiService.evaluateAnswer({
        question: currentQuestion.question,
        answer,
        expectedPoints: currentQuestion.expectedPoints || [],
        type: interview.type,
        difficulty: interview.difficulty,
        targetRole: interview.targetRole,
      });
    } catch (aiError) {
      console.error('[AI] Answer evaluation failed:', aiError);
      // Graceful degradation — store answer without AI eval
      evaluation = {
        overallScore: 0,
        dimensions: { correctness: 0, communication: 0, technicalDepth: 0, completeness: 0 },
        strengths: ['Answer recorded — AI evaluation temporarily unavailable'],
        weaknesses: [],
        improvedAnswer: '',
      };
    }

    interview.answers.push({
      questionIndex,
      answer,
      submittedAt: new Date(),
      evaluation,
    });
    await interview.save();

    res.json({
      success: true,
      data: {
        evaluation,
        interviewId: interview._id,
        questionIndex,
      },
      message: 'Answer submitted and evaluated',
    });
  } catch (error) {
    console.error('[Interview] Answer error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to submit answer' } });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/interviews/:id/finish — Complete + AI final report      */
/* ------------------------------------------------------------------ */
router.post('/:id/finish', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId, status: 'active' });

    if (!interview) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Active interview not found' } });
      return;
    }

    // Determine how many substantive answers were submitted
    const answeredList = (interview.answers || []).filter(
      (a: any) => a.answer && typeof a.answer === 'string' && a.answer.trim().length > 0
    );
    const answeredCount = answeredList.length;

    if (answeredCount === 0) {
      interview.status = 'abandoned';
      interview.score = 0;
      interview.completedAt = new Date();
      interview.feedback = {
        overallScore: 0,
        dimensions: { Technical: 0, Communication: 0, 'Problem Solving': 0, Confidence: 0, Completeness: 0 },
        strengths: [],
        weaknesses: ['No questions were answered during this session.'],
        recommendations: ['Complete at least 2 questions to receive an evaluated interview score and detailed feedback.'],
        performanceLevel: 'Needs Improvement',
      };
      await interview.save();

      res.json({
        success: true,
        data: {
          interview,
          report: interview.feedback,
        },
        message: 'Interview session abandoned with no answers recorded',
      });
      return;
    }

    if (answeredCount < 2) {
      interview.status = 'incomplete';
      interview.score = 0;
      interview.completedAt = new Date();
      interview.feedback = {
        overallScore: 0,
        dimensions: { Technical: 0, Communication: 0, 'Problem Solving': 0, Confidence: 0, Completeness: 0 },
        strengths: ['Interview session initiated'],
        weaknesses: ['Ended early before the minimum required questions (at least 2 answers required for evaluation).'],
        recommendations: ['Complete at least 2 questions in your next session to receive an evaluated performance score.'],
        performanceLevel: 'Needs Improvement',
      };
      await interview.save();

      res.json({
        success: true,
        data: {
          interview,
          report: interview.feedback,
        },
        message: 'Interview session ended early and marked as incomplete (minimum 2 answers required for scoring)',
      });
      return;
    }

    // Build Q&A pairs for the report
    const questionsAndAnswers = answeredList.map((a: any) => ({
      question: interview.questions[a.questionIndex]?.question || 'Unknown',
      answer: a.answer,
      score: a.evaluation?.overallScore || 0,
    }));

    // Generate final report via AI
    let report: InterviewReport;
    try {
      report = await aiService.generateInterviewReport({
        type: interview.type,
        difficulty: interview.difficulty,
        targetRole: interview.targetRole,
        questionsAndAnswers,
      });
    } catch (aiError) {
      console.error('[AI] Report generation failed:', aiError);
      // Fallback: compute from individual evaluations
      const avgScore = questionsAndAnswers.length > 0
        ? Math.round(questionsAndAnswers.reduce((sum, qa) => sum + qa.score, 0) / questionsAndAnswers.length)
        : 0;
      report = {
        overallScore: avgScore,
        dimensions: { Technical: avgScore, Communication: avgScore, 'Problem Solving': avgScore, Confidence: avgScore, Completeness: avgScore },
        strengths: ['Interview completed - detailed report unavailable due to AI service issue'],
        weaknesses: [],
        recommendations: ['Try completing another interview for a full AI-powered report'],
        performanceLevel: avgScore >= 80 ? 'Good' : avgScore >= 60 ? 'Satisfactory' : 'Needs Improvement',
      };
    }

    interview.status = 'completed';
    interview.score = report.overallScore;
    interview.feedback = report;
    interview.completedAt = new Date();
    await interview.save();

    res.json({
      success: true,
      data: {
        interview,
        report,
      },
      message: 'Interview completed',
    });
  } catch (error) {
    console.error('[Interview] Finish error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to complete interview' } });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/interviews/:id/abandon — Explicitly abandon session    */
/* ------------------------------------------------------------------ */
router.post('/:id/abandon', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId, status: 'active' });
    if (!interview) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Active interview not found' } });
      return;
    }

    const answeredCount = (interview.answers || []).filter(
      (a: any) => typeof a.answer === 'string' && a.answer.trim().length > 0
    ).length;

    const candidateTurns = (interview.transcript || []).filter(
      (t: any) => t.speaker === 'candidate' && typeof t.text === 'string' && t.text.trim().length > 0
    ).length;

    const totalAnswered = Math.max(answeredCount, candidateTurns);

    interview.status = totalAnswered === 0 ? 'abandoned' : 'incomplete';
    interview.score = 0;
    interview.completedAt = new Date();
    await interview.save();

    res.json({
      success: true,
      data: interview,
      message: `Interview session marked as ${interview.status}`,
    });
  } catch (error) {
    console.error('[Interview] Abandon error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to abandon interview' } });
  }
});

/* ================================================================== */
/*  REAL-TIME VOICE AI INTERVIEW ENDPOINTS                             */
/* ================================================================== */

/* ------------------------------------------------------------------ */
/*  POST /api/interviews/voice/start — Start voice interview session  */
/* ------------------------------------------------------------------ */
router.post('/voice/start', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { type, difficulty, targetRole, duration, voiceName } = req.body;

    if (!type || !difficulty || !targetRole) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Interview type, difficulty, and target role are required' },
      });
      return;
    }

    const validTypes = ['Technical', 'HR', 'Behavioral', 'System Design', 'Resume Based', 'Company Specific'];
    const validDifficulties = ['Beginner', 'Intermediate', 'Advanced'];

    if (!validTypes.includes(type) || !validDifficulties.includes(difficulty)) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid interview type or difficulty level' },
      });
      return;
    }

    // Generate initial welcome and question 1
    let openingTurn;
    try {
      openingTurn = await aiService.generateVoiceInterviewerTurn({
        type,
        difficulty,
        targetRole,
        transcript: [],
        questionNumber: 1,
        totalQuestions: Math.max(3, Math.min(8, Math.floor((parseInt(duration) || 15) / 3))),
      });
    } catch (turnErr) {
      console.warn('[Voice Interview] Opening turn fallback:', turnErr);
      openingTurn = {
        responseText: `Hello! I am Artem, your AI technical interviewer today. We'll be conducting a ${difficulty} ${type} interview for the ${targetRole} role. To get started, could you briefly introduce yourself and share a technical project you are proud of?`,
        questionNumber: 1,
        totalQuestions: 5,
        isFollowUp: false,
        isFinalQuestion: false,
      };
    }

    const interview = await Interview.create({
      userId: req.userId,
      type,
      difficulty,
      targetRole,
      mode: 'voice',
      duration: parseInt(duration) || 15,
      status: 'active',
      startedAt: new Date(),
      voiceConfig: {
        voiceName: voiceName || 'Aoede',
        model: 'models/gemini-2.0-flash-exp',
      },
      transcript: [
        {
          speaker: 'interviewer',
          text: openingTurn.responseText,
          timestamp: new Date(),
          turnId: 'turn-opening-0',
          isFinal: true,
        },
      ],
      questions: [{ question: openingTurn.responseText, topic: type, expectedPoints: [] }],
      answers: [],
    });

    res.status(201).json({
      success: true,
      data: {
        interview,
        openingTurn,
      },
      message: 'Voice interview session started successfully',
    });
  } catch (error) {
    console.error('[Voice Interview] Start error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to start voice interview' } });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/interviews/voice/session — Issue Gemini Live Token       */
/* ------------------------------------------------------------------ */
router.post('/voice/session', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { interviewId } = req.body;

    if (!interviewId) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'interviewId is required' },
      });
      return;
    }

    const interview = await Interview.findOne({ _id: interviewId, userId: req.userId, status: 'active' });
    if (!interview) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Active voice interview session not found' },
      });
      return;
    }

    try {
      const ephemeralSession = await aiService.createLiveEphemeralToken();
      res.json({
        success: true,
        data: {
          token: ephemeralSession.token,
          expireTime: ephemeralSession.expireTime,
          model: ephemeralSession.model,
          wsEndpoint: ephemeralSession.wsEndpoint,
          interviewId: interview._id,
        },
        message: 'Live session credentials issued successfully',
      });
    } catch (tokenErr: any) {
      console.warn('[Voice Interview] Ephemeral token unavailable, fallback to interactive turn bridge:', tokenErr.message);
      // Return structured fallback flag so frontend client seamlessly falls back to turn bridge
      res.json({
        success: true,
        data: {
          fallback: true,
          mode: 'interactive-voice',
          interviewId: interview._id,
          message: 'Real-time interactive voice bridge active',
        },
      });
    }
  } catch (error) {
    console.error('[Voice Interview] Session error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to issue voice session' } });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/interviews/voice/:id/events — Append transcript events   */
/* ------------------------------------------------------------------ */
router.post('/voice/:id/events', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { events } = req.body;

    if (!Array.isArray(events) || events.length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'events array is required' },
      });
      return;
    }

    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId });
    if (!interview) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Interview session not found' },
      });
      return;
    }

    const currentTranscript = interview.transcript || [];
    const existingTurnIds = new Set(currentTranscript.map((t) => t.turnId).filter(Boolean));

    let addedCount = 0;
    for (const evt of events) {
      if (!evt.text || typeof evt.text !== 'string' || !evt.text.trim()) continue;
      if (evt.turnId && existingTurnIds.has(evt.turnId)) continue; // Deduplication

      currentTranscript.push({
        speaker: evt.speaker === 'candidate' ? 'candidate' : evt.speaker === 'system' ? 'system' : 'interviewer',
        text: evt.text.trim(),
        timestamp: evt.timestamp ? new Date(evt.timestamp) : new Date(),
        turnId: evt.turnId || `turn-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        isFinal: evt.isFinal !== false,
      });

      if (evt.turnId) existingTurnIds.add(evt.turnId);
      addedCount++;
    }

    if (addedCount > 0) {
      interview.transcript = currentTranscript;
      await interview.save();
    }

    res.json({
      success: true,
      data: {
        addedCount,
        totalTranscriptCount: interview.transcript?.length ?? 0,
      },
    });
  } catch (error) {
    console.error('[Voice Interview] Events error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to log interview events' } });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/interviews/voice/:id/message — Candidate turn/response   */
/* ------------------------------------------------------------------ */
router.post('/voice/:id/message', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { message, turnId, questionNumber, totalQuestions } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Candidate message text is required' },
      });
      return;
    }

    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId, status: 'active' });
    if (!interview) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Active interview session not found' },
      });
      return;
    }

    const currentTranscript = interview.transcript || [];

    // Append candidate response
    currentTranscript.push({
      speaker: 'candidate',
      text: message.trim(),
      timestamp: new Date(),
      turnId: turnId || `cand-${Date.now()}`,
      isFinal: true,
    });

    // Generate interviewer's conversational response
    const qNum = typeof questionNumber === 'number' ? questionNumber : 1;
    const totalQ = typeof totalQuestions === 'number' ? totalQuestions : 5;

    const interviewerTurn = await aiService.generateVoiceInterviewerTurn({
      type: interview.type,
      difficulty: interview.difficulty,
      targetRole: interview.targetRole,
      transcript: currentTranscript,
      candidateInput: message.trim(),
      questionNumber: qNum,
      totalQuestions: totalQ,
    });

    // Append interviewer response
    currentTranscript.push({
      speaker: 'interviewer',
      text: interviewerTurn.responseText,
      timestamp: new Date(),
      turnId: `ai-${Date.now()}`,
      isFinal: true,
    });

    interview.transcript = currentTranscript;
    await interview.save();

    res.json({
      success: true,
      data: {
        responseText: interviewerTurn.responseText,
        questionNumber: interviewerTurn.questionNumber,
        totalQuestions: interviewerTurn.totalQuestions,
        isFollowUp: interviewerTurn.isFollowUp,
        isFinalQuestion: interviewerTurn.isFinalQuestion,
      },
    });
  } catch (error) {
    console.error('[Voice Interview] Message turn error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to process voice message turn' } });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/interviews/voice/:id/end — Finalize & structured report  */
/* ------------------------------------------------------------------ */
router.post('/voice/:id/end', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId });
    if (!interview) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Interview session not found' },
      });
      return;
    }

    // Idempotent: if already finalized and has evaluation, return immediately
    if ((interview.status === 'completed' || interview.status === 'incomplete' || interview.status === 'abandoned') && interview.evaluation) {
      res.json({
        success: true,
        data: {
          interview,
          evaluation: interview.evaluation,
        },
        message: 'Interview evaluation retrieved',
      });
      return;
    }

    const durationMinutes = Math.max(
      1,
      Math.round((Date.now() - new Date(interview.startedAt || interview.createdAt).getTime()) / 60000)
    );

    const transcript = interview.transcript || [];
    const candidateTurns = transcript.filter(
      (t) => t.speaker === 'candidate' && t.text && typeof t.text === 'string' && t.text.trim().length > 0
    );
    const substantiveTurns = candidateTurns.filter(
      (t) => t.text.trim().split(/\s+/).length >= 3
    );

    // If candidate said nothing or minimal noise
    if (candidateTurns.length === 0) {
      const emptyEval = {
        overallScore: 0,
        dimensionScores: { technicalAccuracy: 0, problemSolving: 0, communicationClarity: 0, practicalExperience: 0, structuredThinking: 0 },
        strengths: [],
        areasForImprovement: ['Session abandoned without candidate responses.'],
        actionableRecommendations: ['Answer at least 2 interview questions to receive a performance score and report.'],
        perQuestionFeedback: [],
        summary: 'Voice interview session was abandoned without candidate responses.',
      };

      interview.status = 'abandoned';
      interview.score = 0;
      interview.evaluation = emptyEval as any;
      interview.feedback = emptyEval as any;
      interview.completedAt = new Date();
      interview.duration = durationMinutes;
      await interview.save();

      res.json({
        success: true,
        data: {
          interview,
          evaluation: emptyEval,
        },
        message: 'Voice interview session abandoned',
      });
      return;
    }

    // If candidate answered fewer than 2 questions (incomplete)
    if (substantiveTurns.length < 2) {
      const incompleteEval = {
        overallScore: 0,
        dimensionScores: { technicalAccuracy: 0, problemSolving: 0, communicationClarity: 0, practicalExperience: 0, structuredThinking: 0 },
        strengths: ['Voice session initiated'],
        areasForImprovement: ['Session ended early before completing at least 2 substantive interview answers.'],
        actionableRecommendations: ['Complete at least 2 substantive responses in your next session to receive an evaluated score.'],
        perQuestionFeedback: [],
        summary: 'Voice interview ended early (incomplete). Minimum 2 substantive responses required for scored evaluation.',
      };

      interview.status = 'incomplete';
      interview.score = 0;
      interview.evaluation = incompleteEval as any;
      interview.feedback = incompleteEval as any;
      interview.completedAt = new Date();
      interview.duration = durationMinutes;
      await interview.save();

      res.json({
        success: true,
        data: {
          interview,
          evaluation: incompleteEval,
        },
        message: 'Voice interview ended early and marked as incomplete (minimum 2 answers required)',
      });
      return;
    }

    // Generate structured evaluation
    let evaluation;
    try {
      evaluation = await aiService.evaluateVoiceInterview({
        type: interview.type,
        difficulty: interview.difficulty,
        targetRole: interview.targetRole,
        transcript: interview.transcript || [],
      });
    } catch (evalErr) {
      console.error('[Voice Interview] Evaluation error:', evalErr);
      res.status(503).json({
        success: false,
        error: { code: 'AI_EVALUATION_FAILED', message: 'Evaluation generation failed. Transcript is preserved, please retry.' },
      });
      return;
    }

    interview.status = 'completed';
    interview.score = evaluation.overallScore;
    interview.evaluation = evaluation;
    interview.feedback = evaluation;
    interview.completedAt = new Date();
    interview.duration = durationMinutes;

    await interview.save();

    // Update candidate Progress in MongoDB only for valid completed sessions with real scores
    if (evaluation.overallScore > 1) {
      try {
        const topicName = interview.type || 'Technical';
        const existingProgress = await Progress.findOne({ userId: req.userId, topic: topicName });
        if (existingProgress) {
          const total = existingProgress.questionsAttempted + 1;
          const avg = Math.round(
            (existingProgress.averageScore * existingProgress.questionsAttempted + evaluation.overallScore) / total
          );
          existingProgress.questionsAttempted = total;
          existingProgress.averageScore = avg;
          if (evaluation.overallScore >= 70) existingProgress.questionsCorrect += 1;
          existingProgress.lastPracticed = new Date();
          await existingProgress.save();
        } else {
          await Progress.create({
            userId: req.userId,
            topic: topicName,
            questionsAttempted: 1,
            questionsCorrect: evaluation.overallScore >= 70 ? 1 : 0,
            averageScore: evaluation.overallScore,
            lastPracticed: new Date(),
          });
        }
      } catch (progErr) {
        console.warn('[Voice Interview] Progress update error (non-fatal):', progErr);
      }
    }

    res.json({
      success: true,
      data: {
        interview,
        evaluation,
      },
      message: 'Voice interview concluded and evaluated successfully',
    });
  } catch (error) {
    console.error('[Voice Interview] End error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to end voice interview' } });
  }
});

/* ------------------------------------------------------------------ */
/*  GET /api/interviews/voice/:id — Retrieve voice interview & report */
/* ------------------------------------------------------------------ */
router.get('/voice/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const interview = await Interview.findOne({ _id: req.params.id, userId: req.userId });
    if (!interview) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Voice interview not found' },
      });
      return;
    }

    res.json({
      success: true,
      data: interview,
    });
  } catch (error) {
    console.error('[Voice Interview] Get error:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch voice interview' } });
  }
});

export default router;
