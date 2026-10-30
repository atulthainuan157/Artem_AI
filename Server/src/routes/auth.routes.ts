import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import config from '../config/index.js';
import { User, Resume } from '../models/index.js';
import { validatePasswordStrength } from '../utils/passwordValidator.js';
import {
  authenticate,
  generateTokens,
  setAuthCookies,
  clearAuthCookies,
  type AuthRequest,
} from '../middleware/auth.js';

const router = Router();

// Rate limiter for sensitive password actions (max 10 requests per 15 minutes)
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many password attempts. Please wait 15 minutes before trying again.',
    },
  },
  skip: () => config.nodeEnv === 'test',
});

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password, targetRole, experienceLevel } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Name, email and password are required' } });
      return;
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      res.status(409).json({ success: false, error: { code: 'DUPLICATE_EMAIL', message: 'An account with this email already exists' } });
      return;
    }

    const validation = validatePasswordStrength(password, { name, email });
    if (!validation.isValid) {
      res.status(400).json({
        success: false,
        error: {
          code: 'WEAK_PASSWORD',
          message: validation.errors[0] || 'Password does not meet security requirements',
          details: validation.errors,
        },
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name, email: email.toLowerCase(), passwordHash, targetRole, experienceLevel,
    });

    const { accessToken, refreshToken } = generateTokens(user._id.toString(), user.role);

    // Save initial refresh token
    user.refreshTokens = [refreshToken];
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    res.status(201).json({
      success: true,
      data: {
        accessToken,
        refreshToken,
        token: accessToken,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          targetRole: user.targetRole,
          experienceLevel: user.experienceLevel,
          isProfileCompleted: Boolean(user.targetRole && user.experienceLevel),
          hasUploadedResume: false,
        },
      },
      message: 'Account created successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Registration failed' } });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Email and password are required' } });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash +refreshTokens');
    if (!user) {
      res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
      return;
    }

    const { accessToken, refreshToken } = generateTokens(user._id.toString(), user.role);

    // Store refresh token (prune older sessions to maintain at most 5)
    const existingTokens = user.refreshTokens || [];
    user.refreshTokens = [...existingTokens.slice(-4), refreshToken];
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    const hasUploadedResume = Boolean(await Resume.exists({ userId: user._id }));
    const isProfileCompleted = Boolean(user.targetRole && user.experienceLevel);

    res.json({
      success: true,
      data: {
        accessToken,
        refreshToken,
        token: accessToken,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          targetRole: user.targetRole,
          experienceLevel: user.experienceLevel,
          isProfileCompleted,
          hasUploadedResume,
        },
      },
      message: 'Login successful',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Login failed' } });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const incomingRefreshToken =
      req.cookies?.refreshToken ||
      req.body?.refreshToken ||
      (req.headers['x-refresh-token'] as string);

    if (!incomingRefreshToken) {
      res.status(401).json({
        success: false,
        error: { code: 'REFRESH_TOKEN_REQUIRED', message: 'Refresh token is required' },
      });
      return;
    }

    let decoded: { userId: string };
    try {
      decoded = jwt.verify(incomingRefreshToken, config.jwtRefreshSecret) as { userId: string };
    } catch {
      clearAuthCookies(res);
      res.status(401).json({
        success: false,
        error: { code: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token' },
      });
      return;
    }

    const user = await User.findById(decoded.userId).select('+refreshTokens');
    if (!user) {
      clearAuthCookies(res);
      res.status(401).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found' },
      });
      return;
    }

    const tokenExists = user.refreshTokens?.includes(incomingRefreshToken);
    if (!tokenExists) {
      // Possible token reuse or revoked session!
      clearAuthCookies(res);
      res.status(401).json({
        success: false,
        error: { code: 'REFRESH_REVOKED', message: 'Session expired or revoked' },
      });
      return;
    }

    // Token rotation: generate new access & refresh tokens
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id.toString(), user.role);

    // Replace old refresh token with new one
    const remainingTokens = (user.refreshTokens || []).filter((t) => t !== incomingRefreshToken);
    user.refreshTokens = [...remainingTokens.slice(-4), newRefreshToken];
    await user.save();

    setAuthCookies(res, accessToken, newRefreshToken);

    const hasUploadedResume = Boolean(await Resume.exists({ userId: user._id }));
    const isProfileCompleted = Boolean(user.targetRole && user.experienceLevel);

    res.json({
      success: true,
      data: {
        accessToken,
        refreshToken: newRefreshToken,
        token: accessToken,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          targetRole: user.targetRole,
          experienceLevel: user.experienceLevel,
          isProfileCompleted,
          hasUploadedResume,
        },
      },
      message: 'Token refreshed successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Failed to refresh token' },
    });
  }
});

// POST /api/auth/logout
router.post('/logout', async (req: Request, res: Response) => {
  try {
    const incomingRefreshToken =
      req.cookies?.refreshToken ||
      req.body?.refreshToken ||
      (req.headers['x-refresh-token'] as string);

    if (incomingRefreshToken) {
      try {
        const decoded = jwt.decode(incomingRefreshToken) as { userId: string } | null;
        if (decoded?.userId) {
          await User.updateOne(
            { _id: decoded.userId },
            { $pull: { refreshTokens: incomingRefreshToken } },
          );
        }
      } catch {
        // Continue clearing cookies
      }
    }
  } catch {
    // Continue clearing cookies
  } finally {
    clearAuthCookies(res);
    res.json({ success: true, message: 'Logged out successfully' });
  }
});

// GET /api/auth/me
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
      bio: user.bio,
      preferredTechnologies: user.preferredTechnologies,
      isProfileCompleted,
      hasUploadedResume,
    },
  });
});

// PUT /api/auth/change-password — Protected and rate-limited
router.put('/change-password', authenticate, passwordLimiter, async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Current password and new password are required' } });
      return;
    }

    const user = await User.findById(req.userId).select('+passwordHash');
    if (!user) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
      return;
    }

    // Server-side strong password validation & compromised password check
    const validation = validatePasswordStrength(newPassword, { name: user.name, email: user.email });
    if (!validation.isValid) {
      res.status(400).json({
        success: false,
        error: {
          code: 'WEAK_PASSWORD',
          message: validation.errors[0] || 'Password does not meet security requirements',
          details: validation.errors,
        },
      });
      return;
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Current password is incorrect' } });
      return;
    }

    const isSame = await bcrypt.compare(newPassword, user.passwordHash);
    if (isSame) {
      res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'New password must be different from current password' } });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to change password' } });
  }
});

// POST /api/auth/logout-all — Revoke all sessions across all devices
router.post('/logout-all', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await User.findByIdAndUpdate(req.userId, { refreshTokens: [] });
    clearAuthCookies(res);
    res.json({ success: true, message: 'All active sessions have been revoked. Please sign in again.' });
  } catch (error) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to revoke sessions' } });
  }
});

export default router;
