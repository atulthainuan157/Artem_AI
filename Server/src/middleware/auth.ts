import { Request, Response, NextFunction } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import config from '../config/index.js';
import { User, type IUser } from '../models/index.js';

export interface AuthRequest extends Request {
  user?: IUser;
  userId?: string;
}

export interface TokenPayload {
  userId: string;
  role?: string;
  jti?: string;
}

/**
 * Generates an Access Token and a Refresh Token for a user.
 */
export function generateTokens(userId: string, role?: string) {
  const accessToken = jwt.sign(
    { userId, role, jti: crypto.randomUUID() },
    config.jwtAccessSecret,
    { expiresIn: config.jwtAccessExpiry } as SignOptions,
  );

  const refreshToken = jwt.sign(
    { userId, jti: crypto.randomUUID() },
    config.jwtRefreshSecret,
    { expiresIn: config.jwtRefreshExpiry } as SignOptions,
  );

  return { accessToken, refreshToken };
}

/**
 * Sets access and refresh token cookies on the response.
 */
export function setAuthCookies(res: Response, accessToken: string, refreshToken?: string) {
  const baseOptions = {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/',
  };

  // Access token cookie (short-lived)
  res.cookie('accessToken', accessToken, {
    ...baseOptions,
    maxAge: 15 * 60 * 1000,
  });

  // Legacy 'token' cookie for backwards compatibility
  res.cookie('token', accessToken, {
    ...baseOptions,
    maxAge: 15 * 60 * 1000,
  });

  // Refresh token cookie (long-lived)
  if (refreshToken) {
    res.cookie('refreshToken', refreshToken, {
      ...baseOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}

/**
 * Clears all authentication cookies.
 */
export function clearAuthCookies(res: Response) {
  const clearOptions = {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/',
  };

  res.clearCookie('accessToken', clearOptions);
  res.clearCookie('token', clearOptions);
  res.clearCookie('refreshToken', clearOptions);
}

/**
 * Authentication Middleware: verifies access token from cookie or Authorization header.
 */
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const token =
      req.cookies?.accessToken ||
      req.cookies?.token ||
      req.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
      return;
    }

    let decoded: TokenPayload;
    try {
      decoded = jwt.verify(token, config.jwtAccessSecret) as TokenPayload;
    } catch (err: any) {
      if (err.name === 'TokenExpiredError') {
        res.status(401).json({
          success: false,
          error: { code: 'TOKEN_EXPIRED', message: 'Access token expired' },
        });
        return;
      }
      // Fallback verification with jwtSecret if different from jwtAccessSecret
      if (config.jwtAccessSecret !== config.jwtSecret) {
        try {
          decoded = jwt.verify(token, config.jwtSecret) as TokenPayload;
        } catch {
          res.status(401).json({
            success: false,
            error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' },
          });
          return;
        }
      } else {
        res.status(401).json({
          success: false,
          error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' },
        });
        return;
      }
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      res.status(401).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found' },
      });
      return;
    }

    req.user = user;
    req.userId = user._id.toString();
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication failed' },
    });
  }
}

/**
 * Authorization Middleware: restricts route access to specified roles (e.g. 'admin', 'candidate').
 */
export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Insufficient permissions' },
      });
      return;
    }
    next();
  };
}

/**
 * Authorization helper for Admin-only routes
 */
export const requireAdmin = requireRole('admin');

/**
 * Optional Authentication Middleware: populates req.user and req.userId if a valid token is present,
 * but allows unauthenticated requests to continue.
 */
export async function optionalAuthenticate(req: AuthRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    let token = req.cookies?.accessToken;
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (token) {
      const decoded = jwt.verify(token, config.jwtAccessSecret) as { userId: string };
      const user = await User.findById(decoded.userId);
      if (user) {
        req.user = user;
        req.userId = user._id.toString();
      }
    }
  } catch {
    // Continue without setting user
  }
  next();
}
