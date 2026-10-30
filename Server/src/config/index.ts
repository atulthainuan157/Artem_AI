import dotenv from 'dotenv';
dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isRender = !!process.env.RENDER || !!process.env.RENDER_SERVICE_ID;
const isProduction = nodeEnv === 'production' || isRender;

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
const isCrossOrigin =
  process.env.COOKIE_SAME_SITE === 'none' ||
  (frontendUrl && !frontendUrl.includes('localhost') && !frontendUrl.includes('127.0.0.1'));

// Parse trust proxy: can be boolean or number of hops (e.g. 1)
const parseTrustProxy = (val?: string): boolean | number => {
  if (!val) return (isProduction || isRender) ? 1 : false;
  if (val === 'true') return true;
  if (val === 'false') return false;
  const num = parseInt(val, 10);
  return isNaN(num) ? true : num;
};

// Cookie sameSite: for cross-origin deployments (e.g. Vercel frontend + Render backend),
// SameSite must be 'none' and Secure must be true.
const cookieSameSite: 'lax' | 'none' | 'strict' =
  (process.env.COOKIE_SAME_SITE as 'lax' | 'none' | 'strict') ||
  (isProduction || isCrossOrigin ? 'none' : 'lax');

const cookieSecure: boolean =
  process.env.COOKIE_SECURE !== undefined
    ? process.env.COOKIE_SECURE === 'true'
    : (isProduction || isCrossOrigin || cookieSameSite === 'none');

const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv,
  frontendUrl,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  cookieSameSite,
  cookieSecure,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/artem',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  jwtExpiry: process.env.JWT_EXPIRY || '7d',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'dev-access-secret-change-in-production',
  jwtAccessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || (process.env.JWT_SECRET ? `${process.env.JWT_SECRET}_refresh` : 'dev-refresh-secret-change-in-production'),
  jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  aiProvider: process.env.AI_PROVIDER || 'openai',
  openaiApiKey: process.env.OPENAI_API_KEY,
  groqApiKey: process.env.GROQ_API_KEY,
  geminiApiKey: process.env.GEMINI_API_KEY,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  email: {
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587', 10),
    user: process.env.EMAIL_USER,
    password: process.env.EMAIL_PASSWORD,
  },
  codeExecutorUrl: process.env.CODE_EXECUTOR_URL || 'http://localhost:5050',
};

// Production security check
if (isProduction) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev-secret-change-in-production') {
    console.warn('\n⚠️  SECURITY WARNING: JWT_SECRET is unset or using default fallback in production! Set a strong JWT_SECRET in production.\n');
  }
}

export default config;
