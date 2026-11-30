// Centralised, validated access to environment variables.
// Secrets (JWT_SECRET, DB credentials) come ONLY from the environment / .env file.
require('dotenv').config({ quiet: true });

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length && process.env.NODE_ENV !== 'test') {
  // Fail fast: running without a secret would silently weaken security.
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
};

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toInt(process.env.PORT, 5000),
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  // Comma-separated list of allowed frontend origins, e.g. "http://localhost:3000"
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  authRateLimit: {
    windowMs: toInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    max: toInt(process.env.AUTH_RATE_LIMIT_MAX, 10),
  },
  apiRateLimit: {
    windowMs: toInt(process.env.API_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    max: toInt(process.env.API_RATE_LIMIT_MAX, 500),
  },
  maxUploadBytes: toInt(process.env.MAX_UPLOAD_MB, 2) * 1024 * 1024,
  logLevel: process.env.LOG_LEVEL || 'info',
};
