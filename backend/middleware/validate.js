const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { removeUploadedFile } = require('../utils/files');

// Runs after express-validator chains. Returns 400 with a list of field errors.
module.exports = function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path || e.location, message: e.msg }));
  logger.warn('validation failed', { path: req.originalUrl.split('?')[0], fields: errors.map((e) => e.field) });

  // A file may already have been written by multer; discard it since the request is rejected.
  if (req.file) removeUploadedFile(req.file.filename);
  return next(ApiError.badRequest('Validation failed', errors));
};
