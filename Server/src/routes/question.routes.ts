import { Router, type Request, type Response } from 'express';
import { authenticate, optionalAuthenticate, type AuthRequest } from '../middleware/auth.js';
import { Question, Progress, User } from '../models/index.js';
import aiService from '../services/ai.js';

const router = Router();

// GET /api/questions — List questions with filtering and optional user state
router.get('/', optionalAuthenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 20, 1), 500);
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.topic) filter.topic = req.query.topic;
    if (req.query.difficulty) filter.difficulty = req.query.difficulty;
    if (req.query.company) filter.company = req.query.company;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { tags: { $in: [(req.query.search as string).toLowerCase()] } },
      ];
    }

    const [questions, total] = await Promise.all([
      Question.find(filter).sort({ category: 1, difficulty: 1 }).skip(skip).limit(limit),
      Question.countDocuments(filter),
    ]);

    let bookmarkedSet = new Set<string>();
    let completedSet = new Set<string>();

    if (req.userId) {
      const user = await User.findById(req.userId).select('bookmarkedQuestions completedQuestions');
      if (user) {
        bookmarkedSet = new Set((user.bookmarkedQuestions || []).map((id) => id.toString()));
        completedSet = new Set((user.completedQuestions || []).map((id) => id.toString()));
      }
    }

    const decorated = questions.map((q) => {
      const qObj = q.toObject();
      return {
        ...qObj,
        bookmarked: bookmarkedSet.has(q._id.toString()),
        completed: completedSet.has(q._id.toString()),
      };
    });

    res.json({
      success: true,
      data: decorated,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch questions' } });
  }
});

// GET /api/questions/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Question not found' } });
      return;
    }

    res.json({ success: true, data: question });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch question' } });
  }
});

// POST /api/questions/:id/practice — Practice this question and get AI evaluation with progress tracking
router.post('/:id/practice', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { answer } = req.body;
    if (!answer || !answer.trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Please provide an answer to evaluate' },
      });
    }

    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Question not found' } });
    }

    // Evaluate answer with AI service
    let evaluation;
    try {
      evaluation = await aiService.evaluateAnswer({
        question: `${question.title}\n${question.description}`,
        answer: answer.trim(),
        expectedPoints: question.answer ? [question.answer] : ['Key conceptual accuracy and reasoning'],
        type: question.category || 'Technical',
        difficulty: question.difficulty || 'Intermediate',
        targetRole: 'Software Engineer',
      });
    } catch {
      return res.status(503).json({
        success: false,
        error: { code: 'EVALUATION_UNAVAILABLE', message: 'AI grading is currently unavailable. You can review your answer and retry.' },
      });
    }

    // Update Progress for user and topic
    const topic = question.topic || question.category || 'General';
    const isPassing = evaluation.overallScore >= 70;

    const existingProgress = await Progress.findOne({ userId: req.userId, topic });
    if (existingProgress) {
      const prevAttempted = existingProgress.questionsAttempted || 0;
      const prevScore = existingProgress.averageScore || 0;
      const newAttempted = prevAttempted + 1;
      const newScore = Math.round((prevScore * prevAttempted + evaluation.overallScore) / newAttempted);

      existingProgress.questionsAttempted = newAttempted;
      if (isPassing) existingProgress.questionsCorrect = (existingProgress.questionsCorrect || 0) + 1;
      existingProgress.averageScore = newScore;
      existingProgress.lastPracticed = new Date();
      await existingProgress.save();
    } else {
      await Progress.create({
        userId: req.userId,
        topic,
        questionsAttempted: 1,
        questionsCorrect: isPassing ? 1 : 0,
        averageScore: evaluation.overallScore,
        lastPracticed: new Date(),
      });
    }

    // Persist completed question in user model on passing grade
    if (isPassing) {
      await User.findByIdAndUpdate(req.userId, {
        $addToSet: { completedQuestions: question._id },
      });
    }

    res.json({
      success: true,
      data: {
        evaluation,
        modelAnswer: question.answer || null,
        topic,
        score: evaluation.overallScore,
      },
    });
  } catch (error) {
    console.error('Error evaluating practice question:', error);
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to evaluate answer' } });
  }
});

// GET /api/questions/user/state — Get user's persisted bookmarks & completions
router.get('/user/state', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select('bookmarkedQuestions completedQuestions');
    res.json({
      success: true,
      data: {
        bookmarked: user?.bookmarkedQuestions?.map((id) => id.toString()) || [],
        completed: user?.completedQuestions?.map((id) => id.toString()) || [],
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch user question state' } });
  }
});

// POST /api/questions/:id/bookmark — Toggle bookmark with real MongoDB persistence
router.post('/:id/bookmark', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
      return;
    }

    const questionId = req.params.id;
    const isBookmarked = (user.bookmarkedQuestions || []).some((id) => id.toString() === questionId);

    if (isBookmarked) {
      await User.findByIdAndUpdate(req.userId, { $pull: { bookmarkedQuestions: questionId } });
    } else {
      await User.findByIdAndUpdate(req.userId, { $addToSet: { bookmarkedQuestions: questionId } });
    }

    res.json({
      success: true,
      data: { bookmarked: !isBookmarked },
      message: !isBookmarked ? 'Question bookmarked' : 'Bookmark removed',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to toggle bookmark' } });
  }
});

// POST /api/questions/:id/toggle-completed — Toggle completed state with real MongoDB persistence
router.post('/:id/toggle-completed', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
      return;
    }

    const questionId = req.params.id;
    const isCompleted = (user.completedQuestions || []).some((id) => id.toString() === questionId);

    if (isCompleted) {
      await User.findByIdAndUpdate(req.userId, { $pull: { completedQuestions: questionId } });
    } else {
      await User.findByIdAndUpdate(req.userId, { $addToSet: { completedQuestions: questionId } });
    }

    res.json({
      success: true,
      data: { completed: !isCompleted },
      message: !isCompleted ? 'Question marked as completed' : 'Question marked as uncompleted',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to toggle completed state' } });
  }
});

export default router;
