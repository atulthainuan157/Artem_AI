import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import mongoose from 'mongoose';
import config from './config/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// Routes
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import resumeRoutes from './routes/resume.routes.js';
import questionRoutes from './routes/question.routes.js';
import codingRoutes from './routes/coding.routes.js';
import progressRoutes from './routes/progress.routes.js';
import roadmapRoutes from './routes/roadmap.routes.js';

const app = express();

// ── Trust Proxy for production (Render, Heroku, Railway, Vercel, AWS ALB, Nginx) ──
if (config.trustProxy) {
  app.set('trust proxy', config.trustProxy);
}

// ── Security Headers ──
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows uploaded files from /uploads to load on frontend origin
}));

// ── CORS ──
// Support comma-separated FRONTEND_URL or single origin, normalize trailing slashes
const allowedOrigins = config.frontendUrl
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests (e.g. mobile apps, curl, server-to-server)
    if (!origin) return callback(null, true);

    const normalizedOrigin = origin.replace(/\/+$/, '');
    const isVercel = /\.vercel\.app$/.test(normalizedOrigin);
    if (
      allowedOrigins.includes(normalizedOrigin) ||
      (config.nodeEnv === 'development' && normalizedOrigin.startsWith('http://127.0.0.1:') &&
        allowedOrigins.includes(normalizedOrigin.replace('http://127.0.0.1:', 'http://localhost:'))) ||
      isVercel ||
      (config.nodeEnv !== 'production' && /^http:\/\/localhost(:\d+)?$/.test(normalizedOrigin))
    ) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy: Origin ${origin} not allowed by Access-Control-Allow-Origin`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin', 'x-refresh-token', 'X-Refresh-Token'],
}));

// ── Rate limiting ──
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } },
  skip: (req) => config.nodeEnv === 'test' || req.path === '/api/health' || req.path === '/health',
});
app.use(limiter);

// ── Body parsing ──
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Static file serving for uploaded resumes ──
const uploadsDir = path.resolve('uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// ── Health check ──
app.get(['/health', '/api/health'], (_req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(isDbConnected ? 200 : 503).json({
    status: isDbConnected ? 'ok' : 'degraded',
    database: isDbConnected ? 'connected' : 'disconnected',
    environment: config.nodeEnv,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// ── API routes ──
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/problems', codingRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/roadmap', roadmapRoutes);

// ── Error handling ──
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
