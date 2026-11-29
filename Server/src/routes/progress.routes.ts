import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import { Progress, Interview, Submission, Resume } from '../models/index.js';

const router = Router();

// GET /api/progress — Get user's progress summary
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const progress = await Progress.find({ userId: req.userId }).sort({ topic: 1 });

    const totalAttempted = progress.reduce((sum, p) => sum + p.questionsAttempted, 0);
    const totalCorrect = progress.reduce((sum, p) => sum + p.questionsCorrect, 0);
    const overallScore = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

    res.json({
      success: true,
      data: {
        overall: {
          questionsAttempted: totalAttempted,
          questionsCorrect: totalCorrect,
          score: overallScore,
        },
        byTopic: progress,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch progress' } });
  }
});

// GET /api/progress/analytics — Get detailed analytics
router.get('/analytics', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);

    const [progress, interviewStats, submissionStats, latestResume, recentInterviews] = await Promise.all([
      Progress.find({ userId: req.userId }),
      Interview.aggregate([
        { $match: { userId, status: 'completed', score: { $gt: 1 } } },
        { 
          $group: { 
            _id: null, 
            count: { $sum: 1 },
            avgScore: { $avg: "$score" },
            totalQuestionsAnswered: { $sum: { $cond: [
              { $eq: ['$mode', 'voice'] },
              { $size: { $filter: { input: { $ifNull: ['$transcript', []] }, as: 'turn', cond: { $eq: ['$turn.speaker', 'candidate'] } } } },
              { $size: { $ifNull: ['$answers', []] } },
            ] } },
          }
        }
      ]),
      Submission.aggregate([
        { $match: { userId, status: 'Accepted' } },
        { $count: "solved" }
      ]),
      Resume.findOne({ userId: req.userId }).sort({ createdAt: -1 }).select('resumeScore atsScore'),
      Interview.find({ userId: req.userId, status: 'completed', score: { $gt: 1 } })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('type difficulty score createdAt mode answers.questionIndex transcript.speaker'),
    ]);

    const interviewCount = interviewStats[0]?.count || 0;
    const codingSolved = submissionStats[0]?.solved || 0;
    const practiceQuestionsAttempted = progress.reduce((sum, p) => sum + p.questionsAttempted, 0);
    const practiceQuestionsCorrect = progress.reduce((sum, p) => sum + p.questionsCorrect, 0);
    const interviewQuestionsAnswered = interviewStats[0]?.totalQuestionsAnswered || 0;
    const avgInterviewScore = Math.round(interviewStats[0]?.avgScore || 0);

    // Preparation completion progress (0-100%): based on milestones across 3 pillars
    // Target milestones: 5 mock interviews (40%), 25 practice questions (30%), 10 coding problems (30%)
    const interviewProgressPart = Math.min(interviewCount / 5, 1) * 40;
    const practiceProgressPart = Math.min(practiceQuestionsAttempted / 25, 1) * 30;
    const codingProgressPart = Math.min(codingSolved / 10, 1) * 30;
    const preparationProgress = Math.round(interviewProgressPart + practiceProgressPart + codingProgressPart);

    // Job Readiness Score (0-100%): holistic employability index
    // 1. Interview Performance (50% weight): based on average interview score
    // 2. Preparation Volume (25% weight): based on preparationProgress
    // 3. Problem Solving Accuracy (15% weight): coding problems + practice accuracy
    // 4. Resume Strength (10% weight): latest resume score
    const resumeScoreVal = latestResume?.resumeScore || 0;
    const practiceAccuracy = practiceQuestionsAttempted > 0 ? (practiceQuestionsCorrect / practiceQuestionsAttempted) * 100 : 0;
    const problemSolvingScore = Math.min(100, Math.round((codingSolved / 5) * 50 + (practiceAccuracy * 0.5)));

    let readinessScore = 0;
    if (interviewCount > 0) {
      readinessScore = Math.min(100, Math.max(0, Math.round(
        (avgInterviewScore * 0.50) +
        (preparationProgress * 0.25) +
        (problemSolvingScore * 0.15) +
        ((resumeScoreVal > 0 ? resumeScoreVal : avgInterviewScore) * 0.10)
      )));
    }

    const readinessBreakdown = {
      interviewPerformance: {
        score: avgInterviewScore,
        weight: 50,
        label: 'Mock Interview Performance',
        description: interviewCount > 0 ? `Based on ${interviewCount} completed interview${interviewCount > 1 ? 's' : ''}` : 'No interviews completed yet',
      },
      preparationVolume: {
        score: preparationProgress,
        weight: 25,
        label: 'Preparation Activity & Consistency',
        description: `${interviewCount}/5 interviews, ${practiceQuestionsAttempted}/25 practice questions, ${codingSolved}/10 coding problems`,
      },
      problemSolving: {
        score: problemSolvingScore,
        weight: 15,
        label: 'Coding & Practice Accuracy',
        description: `${codingSolved} coding problems solved, ${practiceQuestionsAttempted} question bank attempts`,
      },
      resumeStrength: {
        score: resumeScoreVal,
        weight: 10,
        label: 'Resume Optimization',
        description: resumeScoreVal > 0 ? `Resume score: ${resumeScoreVal}/100` : 'No resume analyzed yet',
      },
    };

    // Weak areas count: topics with score < 60% among topics actually practiced
    const hasTopicData = progress.length > 0;
    const weakAreasCount = hasTopicData ? progress.filter((p) => p.averageScore < 60).length : null;

    res.json({
      success: true,
      data: {
        // Backwards compatibility
        questionsAttempted: practiceQuestionsAttempted,
        interviewsCompleted: interviewCount,
        hasCompletedInterviews: interviewCount > 0,
        completedInterviewsCount: interviewCount,
        codingProblemsSolved: codingSolved,
        averageInterviewScore: avgInterviewScore,

        // Disambiguated metrics
        practiceQuestionsAttempted,
        practiceQuestionsCorrect,
        interviewQuestionsAnswered,
        totalQuestionsCombined: practiceQuestionsAttempted + interviewQuestionsAnswered,

        // Defined preparation and readiness scores
        preparationProgress,
        readinessScore,
        readinessBreakdown,
        weakAreasCount,
        hasTopicData,

        topicPerformance: progress.map((p) => ({
          topic: p.topic,
          score: p.averageScore,
          attempted: p.questionsAttempted,
          correct: p.questionsCorrect,
        })),
        recentInterviews: recentInterviews.map((i) => ({
          _id: i._id,
          type: i.type,
          difficulty: i.difficulty,
          score: i.score,
          createdAt: i.createdAt,
          questionsCount: i.mode === 'voice' ? i.transcript?.filter((turn) => turn.speaker === 'candidate').length || 0 : i.answers?.length || 0,
        })),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch analytics' } });
  }
});

export default router;
