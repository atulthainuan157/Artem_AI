import app from './app.js';
import config from './config/index.js';
import { connectDB } from './config/database.js';

import { ensureQuestionBank } from './services/questionBank.js';
import mongoose from 'mongoose';

async function start() {
  // Connect to MongoDB
  await connectDB();
  await ensureQuestionBank();

  // Start server
  const server = app.listen(config.port, () => {
    console.log(`\n  ✦  Artem API Server`);
    console.log(`     Environment:  ${config.nodeEnv}`);
    console.log(`     Port:         ${config.port}`);
    console.log(`     Frontend:     ${config.frontendUrl}`);
    console.log(`     Trust Proxy:  ${config.trustProxy ? 'Enabled' : 'Disabled'}`);
    console.log(`     SameSite:     ${config.cookieSameSite}`);
    console.log(`     Secure Cookie:${config.cookieSecure}\n`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      console.log('HTTP server closed.');
      try {
        await mongoose.connection.close(false);
        console.log('MongoDB connection closed.');
        process.exit(0);
      } catch (err) {
        console.error('Error closing MongoDB connection:', err);
        process.exit(1);
      }
    });

    // Force close after 10 seconds if graceful close times out
    setTimeout(() => {
      console.error('Graceful shutdown timed out, force exiting.');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
