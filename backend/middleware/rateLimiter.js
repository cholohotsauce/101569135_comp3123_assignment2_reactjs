const rateLimit = require('express-rate-limit');
const { authRateLimit, apiRateLimit } = require('../config/env');
const logger = require('../utils/logger');

const handler = (message) => (req, res, next, options) => {
  logger.warn('rate limit exceeded', { path: req.originalUrl.split('?')[0], ip: req.ip });
  res.status(options.statusCode).json({ status: false, message });
};

// Strict limiter for POST /api/v1/user/login and /signup (brute-force / credential stuffing protection)
const authLimiter = rateLimit({
  windowMs: authRateLimit.windowMs,
  limit: authRateLimit.max,
  standardHeaders: 'draft-7', // RateLimit + Retry-After headers
  legacyHeaders: false,
  // Only failed attempts (4xx/5xx) count, so normal users are not locked out but guessing is.
  skipSuccessfulRequests: true,
  handler: handler('Too many login or signup attempts. Please wait a few minutes and try again.'),
});

// Looser limiter for all other API traffic
const apiLimiter = rateLimit({
  windowMs: apiRateLimit.windowMs,
  limit: apiRateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: handler('Too many requests. Please slow down and try again shortly.'),
});

module.exports = { authLimiter, apiLimiter };
