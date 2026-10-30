import { Router, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import { User, Interview, Resume, Submission, Progress, Roadmap } from '../models/index.js';

const router = Router();

// GET /api/users/me
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const hasUploadedResume = Boolean(await Resume.exists({ userId: user._id }));
  const isProfileCompleted = Boolean(user.targetRole && user.experienceLevel);
  res.json({
    success: true,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profileImage: user.profileImage,
      targetRole: user.targetRole,
      experienceLevel: user.experienceLevel,
      bio: user.bio || '',
      preferredTechnologies: user.preferredTechnologies || [],
      isEmailVerified: user.isEmailVerified,
      isProfileCompleted,
      hasUploadedResume,
      createdAt: user.createdAt,
    },
  });
});

// PATCH /api/users/me
router.patch('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const allowedFields = ['name', 'targetRole', 'experienceLevel', 'profileImage', 'bio', 'preferredTechnologies'];
    const updates: Record<string, any> = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'No valid fields to update' } });
      return;
    }

    const user = await User.findByIdAndUpdate(req.userId, updates, { new: true, runValidators: true });

    if (!user) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
      return;
    }

    const hasUploadedResume = Boolean(await Resume.exists({ userId: user._id }));
    const isProfileCompleted = Boolean(user.targetRole && user.experienceLevel);

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage,
        targetRole: user.targetRole,
        experienceLevel: user.experienceLevel,
        bio: user.bio || '',
        preferredTechnologies: user.preferredTechnologies || [],
        isProfileCompleted,
        hasUploadedResume,
      },
      message: 'Profile updated successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update profile' } });
  }
});

// DELETE /api/users/me — permanently delete account with password confirmation
router.delete('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { password } = req.body;

    if (!password) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Password is required to delete your account' } });
      return;
    }

    const user = await User.findById(req.userId).select('+passwordHash');
    if (!user) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Password is incorrect' } });
      return;
    }

    // Delete all user data from related collections
    await Promise.allSettled([
      Interview.deleteMany({ userId: req.userId }),
      Resume.deleteMany({ userId: req.userId }),
      Submission.deleteMany({ userId: req.userId }),
      Progress.deleteMany({ userId: req.userId }),
    ]);

    await User.findByIdAndDelete(req.userId);

    res.clearCookie('token');
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to delete account' } });
  }
});

// GET /api/users/me/sessions — active session status
router.get('/me/sessions', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select('+refreshTokens');
    const activeSessionsCount = Math.max(1, user?.refreshTokens?.length || 0);

    res.json({
      success: true,
      data: {
        currentDevice: {
          ip: req.ip || req.socket.remoteAddress || '127.0.0.1',
          userAgent: req.headers['user-agent'] || 'Current Browser Session',
          isCurrent: true,
          lastActive: new Date().toISOString(),
        },
        activeSessionsCount,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch sessions' } });
  }
});

// GET /api/users/me/export — export all user data as JSON
router.get('/me/export', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const [user, interviews, resumes, submissions, progress, roadmap] = await Promise.all([
      User.findById(userId).select('-passwordHash -refreshTokens'),
      Interview.find({ userId }),
      Resume.find({ userId }),
      Submission.find({ userId }),
      Progress.find({ userId }),
      Roadmap.findOne({ userId }),
    ]);

    const exportData = {
      exportDate: new Date().toISOString(),
      platform: 'Artem AI Interview Preparation',
      user,
      interviewsCount: interviews.length,
      interviews,
      resumesCount: resumes.length,
      resumes,
      codingSubmissionsCount: submissions.length,
      submissions,
      progressByTopic: progress,
      roadmap,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="artem-data-export-${Date.now()}.json"`);
    res.json({
      success: true,
      data: exportData,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to export account data' } });
  }
});

export default router;
