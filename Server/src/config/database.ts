import mongoose from 'mongoose';
import config from './index.js';
import { sanitizeExistingInterviews } from '../utils/sanitizeData.js';

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('✓ MongoDB connected');

    // Run safe data cleanup for existing bad sessions in background
    sanitizeExistingInterviews().catch((err) => {
      console.warn('[Data Sanitizer] Background sanitation warning:', err.message);
    });
  } catch (error) {
    console.error('✗ MongoDB connection error:', error);
    process.exit(1);
  }
}
