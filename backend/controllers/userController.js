const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { matchedData } = require('express-validator');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../utils/logger');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

const publicUser = (user) => ({ id: user._id, username: user.username, email: user.email });

// POST /api/v1/user/signup -> 201
exports.signup = asyncHandler(async (req, res) => {
  const { username, email, password } = matchedData(req, { locations: ['body'] });

  const existing = await User.findOne({ $or: [{ username }, { email }] }).lean();
  if (existing) {
    const field = existing.username === username ? 'username' : 'email';
    logger.warn('signup rejected: duplicate', { field });
    throw ApiError.conflict(`A user with this ${field} already exists.`);
  }

  const user = await User.create({ username, email, password }); // hashed in the model's pre-save hook
  logger.info('user registered', { userId: user._id.toString() });

  res.status(201).json({
    status: true,
    message: 'User created successfully.',
    user_id: user._id,
    user: publicUser(user),
  });
});

// A real bcrypt hash used when the user does not exist, so both paths take similar time
// (makes it harder to discover which usernames exist by measuring response time).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-1', 12);

// POST /api/v1/user/login -> 200 (username OR email + password)
exports.login = asyncHandler(async (req, res) => {
  const { username, email, password } = matchedData(req, { locations: ['body'] });
  const query = email ? { email } : { username };

  const user = await User.findOne(query).select('+password');
  const ok = user ? await user.comparePassword(password) : await bcrypt.compare(password, DUMMY_HASH);

  if (!user || !ok) {
    logger.warn('login failed', { by: email ? 'email' : 'username' });
    // Same message for "no such user" and "wrong password" so attackers can't enumerate accounts
    throw ApiError.unauthorized('Invalid username/email or password.');
  }

  const token = jwt.sign({ sub: user._id.toString(), username: user.username }, jwtSecret, {
    expiresIn: jwtExpiresIn,
  });
  logger.info('login successful', { userId: user._id.toString() });

  res.status(200).json({
    status: true,
    message: 'Login successful.',
    token,
    user: publicUser(user),
  });
});
