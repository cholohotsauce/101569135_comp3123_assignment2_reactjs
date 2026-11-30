const fs = require('fs');
const winston = require('winston');
const { LOGS_DIR } = require('../config/paths');

fs.mkdirSync(LOGS_DIR, { recursive: true });

const level = process.env.LOG_LEVEL || 'info';

// Local log collection: JSON lines written to backend/logs/.
// Passwords, JWT secrets and tokens are never passed to the logger (see requestLogger).
const logger = winston.createLogger({
  level,
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [
    new winston.transports.File({ filename: `${LOGS_DIR}/error.log`, level: 'error', maxsize: 5 * 1024 * 1024, maxFiles: 3 }),
    new winston.transports.File({ filename: `${LOGS_DIR}/app.log`, maxsize: 5 * 1024 * 1024, maxFiles: 5 }),
  ],
});

if (process.env.NODE_ENV !== 'test') {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
    })
  );
}

module.exports = logger;
