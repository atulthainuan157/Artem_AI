import mongoose from 'mongoose';
import config from '../config/index.js';
import { sanitizeExistingInterviews } from '../utils/sanitizeData.js';

async function run() {
  console.log('Connecting to database at:', config.mongodbUri);
  await mongoose.connect(config.mongodbUri);
  console.log('Connected to database. Running interview data sanitation...');

  const result = await sanitizeExistingInterviews();
  console.log(`Sanitation complete. Updated interviews: ${result.updatedInterviews}, Cleaned progress: ${result.cleanedProgress}`);

  await mongoose.disconnect();
  console.log('Disconnected from database.');
  process.exit(0);
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

