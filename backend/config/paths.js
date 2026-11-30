const path = require('path');

const ROOT = path.resolve(__dirname, '..');

module.exports = {
  UPLOADS_DIR: path.join(ROOT, 'uploads'),
  LOGS_DIR: path.join(ROOT, 'logs'),
};
