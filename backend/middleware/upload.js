const crypto = require('crypto');
const fs = require('fs');
const multer = require('multer');
const { UPLOADS_DIR } = require('../config/paths');
const { maxUploadBytes } = require('../config/env');
const ApiError = require('../utils/ApiError');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Allowed image types. The extension is derived from the MIME type, never from the client's file name.
const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  // Random, unguessable name (e.g. 3f9c...e1.png) -> no path traversal, no overwrites, no ".php"/".html" uploads.
  filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}.${ALLOWED[file.mimetype]}`),
});

const fileFilter = (req, file, cb) => {
  if (!ALLOWED[file.mimetype]) {
    return cb(ApiError.badRequest('Invalid file type. Only JPEG, PNG or WebP images are allowed.'));
  }
  return cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: maxUploadBytes, files: 1, fields: 20 },
});

// Checks the file's first bytes ("magic number") so a renamed non-image is rejected
// even if the client lied about the Content-Type.
const SIGNATURES = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
};

function verifyImageSignature(req, res, next) {
  if (!req.file) return next();
  try {
    const fd = fs.openSync(req.file.path, 'r');
    const buf = Buffer.alloc(12);
    fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (!SIGNATURES[req.file.mimetype](buf)) {
      fs.unlink(req.file.path, () => {});
      return next(ApiError.badRequest('The uploaded file is not a valid image.'));
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

// Single optional file in the "profile_picture" field, then signature check.
const profilePictureUpload = [upload.single('profile_picture'), verifyImageSignature];

module.exports = { profilePictureUpload, ALLOWED_IMAGE_TYPES: Object.keys(ALLOWED) };
