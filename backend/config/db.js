const mongoose = require('mongoose');
const { mongoUri } = require('./env');
const logger = require('../utils/logger');

// The ONLY place in the whole system that talks to MongoDB.
async function connectDB() {
  mongoose.set('strictQuery', true);
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  logger.info(`MongoDB connected (db: ${mongoose.connection.name})`);
}

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDB, isDbConnected };
