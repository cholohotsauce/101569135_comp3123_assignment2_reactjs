const logger = require('../utils/logger');

// Logs one line per request: method, path, status, duration and (if known) user id.
// Deliberately NOT logged: request bodies (passwords), query strings, Authorization header (JWT).
module.exports = function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const entry = {
      method: req.method,
      path: req.baseUrl + req.path,
      status: res.statusCode,
      durationMs: Math.round(durationMs),
      ip: req.ip,
      userId: req.user ? req.user.id : undefined,
    };
    if (res.statusCode >= 500) logger.error('request', entry);
    else if (res.statusCode >= 400) logger.warn('request', entry);
    else logger.info('request', entry);
  });
  next();
};
