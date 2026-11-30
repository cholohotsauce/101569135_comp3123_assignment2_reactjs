const multer = require('multer');
const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { maxUploadBytes } = require('../config/env');
const { removeUploadedFile } = require('../utils/files');

// 404 for any route that does not exist
function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl.split('?')[0]} not found`));
}

// Centralised JSON error handler. Every error response has the same shape:
// { status: false, message: "...", errors?: [{ field, message }] }
// Stack traces are never sent to the client.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // If the request failed after multer saved a file, delete the orphan file.
  if (req.file) removeUploadedFile(req.file.filename);

  let status = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors && Array.isArray(err.errors) ? err.errors : undefined;

  if (err instanceof multer.MulterError) {
    status = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `File too large. Maximum size is ${Math.round(maxUploadBytes / (1024 * 1024))} MB.`;
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field. Use the "profile_picture" field for a single image.';
    } else {
      message = 'Invalid file upload.';
    }
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON in request body.';
  } else if (err.type === 'entity.too.large') {
    status = 400;
    message = 'Request body too large.';
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || err.keyPattern || {}).filter((k) => k !== 'user')[0] || 'field';
    message = `A record with this ${field} already exists.`;
  } else if (!(err instanceof ApiError) && status === 500) {
    message = 'Something went wrong on the server. Please try again later.';
  }

  if (status >= 500) {
    logger.error('unhandled error', { path: req.originalUrl.split('?')[0], error: err.message, stack: err.stack });
  }

  const body = { status: false, message };
  if (errors) body.errors = errors;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
