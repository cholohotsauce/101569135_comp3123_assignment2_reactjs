const fs = require('fs');
const path = require('path');
const { UPLOADS_DIR } = require('../config/paths');
const logger = require('./logger');

const PUBLIC_PREFIX = '/uploads/';

// Converts a stored file name to the public path saved in MongoDB and returned to the frontend.
const toPublicPath = (filename) => `${PUBLIC_PREFIX}${filename}`;

// Deletes a stored upload. Uses path.basename so a stored value can never point outside uploads/.
function removeUploadedFile(fileNameOrPublicPath) {
  if (!fileNameOrPublicPath) return;
  const safeName = path.basename(String(fileNameOrPublicPath));
  const fullPath = path.join(UPLOADS_DIR, safeName);
  fs.unlink(fullPath, (err) => {
    if (err && err.code !== 'ENOENT') logger.error('failed to delete upload', { file: safeName, error: err.message });
  });
}

module.exports = { toPublicPath, removeUploadedFile };
