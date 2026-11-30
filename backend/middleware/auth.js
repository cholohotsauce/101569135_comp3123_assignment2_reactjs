const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

// Verifies "Authorization: Bearer <jwt>" and attaches the authenticated user to req.user.
// The user id used for ownership checks comes ONLY from the verified token, never from the client.
module.exports = function authenticate(req, res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    logger.warn('auth: missing or malformed Authorization header', { path: req.originalUrl.split('?')[0] });
    return next(ApiError.unauthorized('Authentication required. Please log in.'));
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    req.user = { id: payload.sub, username: payload.username };
    return next();
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    logger.warn(`auth: ${expired ? 'expired' : 'invalid'} token`, { path: req.originalUrl.split('?')[0] });
    return next(ApiError.unauthorized(expired ? 'Your session has expired. Please log in again.' : 'Invalid token. Please log in again.'));
  }
};
