import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import { Roadmap, User, Resume, Interview, Submission, Progress } from '../models/index.js';
import aiService from '../services/ai.js';

const router = Router();

/**
 * Helper to aggregate current candidate evidence across resume, interviews, coding, and topics
 */
async function gatherCandidateEvidence(userId: mongoose.Types.ObjectId) {
  const [user, latestResume, completedInterviews, codingSubmissions, progressRecords] = await Promise.all([
    User.findById(userId).select('targetRole experienceLevel name preferredTechnologies'),
    Resume.findOne({ userId }).sort({ createdAt: -1 }),
    Interview.find({ userId, status: 'completed', score: { $gt: 1 } })
      .sort({ createdAt: -1 })
      .select('type difficulty score createdAt'),
    Submission.aggregate([
      { $match: { userId, status: 'Accepted' } },
      { $group: { _id: '$problemId', language: { $first: '$language' } } },
    ]),
    Progress.find({ userId }),
  ]);

  const targetRole = user?.targetRole || 'Full Stack Developer';
  const experienceLevel = user?.experienceLevel || 'Intermediate';

  const interviewsSummary = completedInterviews.map((i) => ({
    type: i.type,
    score: typeof i.score === 'number' ? i.score : (i.score as any)?.overall || 70,
    difficulty: i.difficulty,
  }));

  const avgInterviewScore = interviewsSummary.length > 0
    ? Math.round(interviewsSummary.reduce((acc, i) => acc + i.score, 0) / interviewsSummary.length)
    : 0;

  const codingLanguages = Array.from(new Set(codingSubmissions.map((s) => s.language).filter(Boolean)));
  const codingSolvedCount = codingSubmissions.length;

  const topicPerformance = progressRecords.map((p) => ({
    topic: p.topic,
    score: p.averageScore || 0,
    attempted: p.questionsAttempted || 0,
    correct: p.questionsCorrect || 0,
  }));

  const practiceQuestionsAttempted = topicPerformance.reduce((acc, t) => acc + t.attempted, 0);

  return {
    user,
    targetRole,
    experienceLevel,
    latestResume,
    resumeSkills: latestResume?.skills || [],
    resumeMissingSkills: latestResume?.missingSkills || [],
    resumeScore: latestResume?.resumeScore,
    interviewsSummary,
    interviewsCount: completedInterviews.length,
    avgInterviewScore,
    codingLanguages,
    codingSolvedCount,
    topicPerformance,
    practiceQuestionsAttempted,
  };
}

// GET /api/roadmap — Fetch user roadmap or generate initial one
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    let roadmap = await Roadmap.findOne({ userId });

    const evidence = await gatherCandidateEvidence(userId);

    // If no roadmap exists yet, automatically create initial personalized roadmap
    if (!roadmap) {
      const generated = await aiService.generatePersonalizedRoadmap({
        targetRole: evidence.targetRole,
        experienceLevel: evidence.experienceLevel,
        resumeSkills: evidence.resumeSkills,
        resumeMissingSkills: evidence.resumeMissingSkills,
        resumeScore: evidence.resumeScore,
        interviewsSummary: evidence.interviewsSummary,
        codingLanguages: evidence.codingLanguages,
        codingSolvedCount: evidence.codingSolvedCount,
        topicPerformance: evidence.topicPerformance,
      });

      const totalTasks = generated.weeks.reduce((acc, w) => acc + w.tasks.length, 0);

      roadmap = await Roadmap.create({
        userId,
        targetRole: generated.targetRole || evidence.targetRole,
        targetJobDescription: '',
        skillGaps: generated.skillGaps,
        weeks: generated.weeks.map((w) => ({
          ...w,
          tasks: w.tasks.map((t) => ({ ...t, completed: false })),
        })),
        totalTasks,
        completedTasks: 0,
        overallProgress: 0,
        lastGeneratedAt: new Date(),
        evidenceSnapshot: {
          resumeId: evidence.latestResume?._id?.toString(),
          resumeScore: evidence.resumeScore,
          interviewsCount: evidence.interviewsCount,
          averageInterviewScore: evidence.avgInterviewScore,
          codingSolved: evidence.codingSolvedCount,
          practiceQuestionsAttempted: evidence.practiceQuestionsAttempted,
        },
      });
    }

    // Check if new evidence has arrived since last generation
    const snapshot = roadmap.evidenceSnapshot || {
      interviewsCount: 0,
      codingSolved: 0,
      practiceQuestionsAttempted: 0,
    };

    const hasNewPerformanceData =
      evidence.interviewsCount > (snapshot.interviewsCount || 0) ||
      evidence.codingSolvedCount > (snapshot.codingSolved || 0) ||
      evidence.practiceQuestionsAttempted > (snapshot.practiceQuestionsAttempted || 0) ||
      (evidence.latestResume?._id && evidence.latestResume._id.toString() !== snapshot.resumeId);

    res.json({
      success: true,
      data: roadmap,
      hasNewPerformanceData,
      currentEvidence: {
        targetRole: evidence.targetRole,
        experienceLevel: evidence.experienceLevel,
        interviewsCount: evidence.interviewsCount,
        avgInterviewScore: evidence.avgInterviewScore,
        codingSolvedCount: evidence.codingSolvedCount,
        practiceQuestionsAttempted: evidence.practiceQuestionsAttempted,
        resumeScore: evidence.resumeScore,
        resumeFileName: evidence.latestResume?.fileName,
      },
    });
  } catch (error) {
    console.error('Error fetching roadmap:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch roadmap' } });
  }
});

// POST /api/roadmap/generate — Re-generate or create personalized roadmap
router.post('/generate', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const { targetRole: customRole, targetJobDescription } = req.body;

    const evidence = await gatherCandidateEvidence(userId);
    const targetRole = (customRole && customRole.trim()) || evidence.targetRole || 'Full Stack Developer';

    // Update user targetRole if changed
    if (customRole && customRole.trim() && customRole.trim() !== evidence.user?.targetRole) {
      await User.findByIdAndUpdate(userId, { targetRole: customRole.trim() });
    }

    // Call AI service with full candidate context
    const generated = await aiService.generatePersonalizedRoadmap({
      targetRole,
      targetJobDescription: targetJobDescription || '',
      experienceLevel: evidence.experienceLevel,
      resumeSkills: evidence.resumeSkills,
      resumeMissingSkills: evidence.resumeMissingSkills,
      resumeScore: evidence.resumeScore,
      interviewsSummary: evidence.interviewsSummary,
      codingLanguages: evidence.codingLanguages,
      codingSolvedCount: evidence.codingSolvedCount,
      topicPerformance: evidence.topicPerformance,
    });

    // Check existing roadmap to preserve any task completion status if task IDs match
    const existingRoadmap = await Roadmap.findOne({ userId });
    const existingCompleted = new Set<string>();
    if (existingRoadmap) {
      for (const w of existingRoadmap.weeks) {
        for (const t of w.tasks) {
          if (t.completed) existingCompleted.add(t.id);
        }
      }
    }

    const weeksWithCompletion = generated.weeks.map((w) => ({
      ...w,
      tasks: w.tasks.map((t) => ({
        ...t,
        completed: existingCompleted.has(t.id),
      })),
    }));

    const totalTasks = weeksWithCompletion.reduce((acc, w) => acc + w.tasks.length, 0);
    const completedTasks = weeksWithCompletion.reduce(
      (acc, w) => acc + w.tasks.filter((t) => t.completed).length,
      0,
    );
    const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const roadmap = await Roadmap.findOneAndUpdate(
      { userId },
      {
        userId,
        targetRole: generated.targetRole || targetRole,
        targetJobDescription: targetJobDescription || '',
        skillGaps: generated.skillGaps,
        weeks: weeksWithCompletion,
        totalTasks,
        completedTasks,
        overallProgress,
        lastGeneratedAt: new Date(),
        evidenceSnapshot: {
          resumeId: evidence.latestResume?._id?.toString(),
          resumeScore: evidence.resumeScore,
          interviewsCount: evidence.interviewsCount,
          averageInterviewScore: evidence.avgInterviewScore,
          codingSolved: evidence.codingSolvedCount,
          practiceQuestionsAttempted: evidence.practiceQuestionsAttempted,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    res.json({
      success: true,
      data: roadmap,
      hasNewPerformanceData: false,
    });
  } catch (error) {
    console.error('Error generating roadmap:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to generate personalized roadmap' } });
  }
});

// PATCH /api/roadmap/tasks/:taskId — Toggle task completion status
router.patch('/tasks/:taskId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const { taskId } = req.params;
    const { completed } = req.body;

    const roadmap = await Roadmap.findOne({ userId });
    if (!roadmap) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Roadmap not found' } });
    }

    let taskFound = false;
    for (const week of roadmap.weeks) {
      for (const task of week.tasks) {
        if (task.id === taskId) {
          task.completed = typeof completed === 'boolean' ? completed : !task.completed;
          taskFound = true;
          break;
        }
      }
      if (taskFound) break;
    }

    if (!taskFound) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Task not found in roadmap' } });
    }

    // Recalculate completion metrics
    roadmap.totalTasks = roadmap.weeks.reduce((acc, w) => acc + w.tasks.length, 0);
    roadmap.completedTasks = roadmap.weeks.reduce(
      (acc, w) => acc + w.tasks.filter((t) => t.completed).length,
      0,
    );
    roadmap.overallProgress = roadmap.totalTasks > 0
      ? Math.round((roadmap.completedTasks / roadmap.totalTasks) * 100)
      : 0;

    await roadmap.save();

    res.json({
      success: true,
      data: roadmap,
    });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update task status' } });
  }
});

export default router;
