const env = require('./config/env');
const app = require('./app');
const { connectDB } = require('./config/db');
const logger = require('./utils/logger');
const mongoose = require('mongoose');

async function start() {
  try {
    await connectDB();
    const server = app.listen(env.port, () => {
      logger.info(`Server started on port ${env.port} (${env.nodeEnv}); allowed CORS origins: ${env.corsOrigins.join(', ')}`);
    });

    const shutdown = (signal) => {
      logger.info(`${signal} received, shutting down`);
      server.close(() => mongoose.connection.close(false).then(() => process.exit(0)));
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => logger.error('unhandledRejection', { error: String(reason) }));

start();
