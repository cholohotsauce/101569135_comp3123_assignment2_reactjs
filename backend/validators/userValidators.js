const { body } = require('express-validator');

// Password rule shared with the frontend: 8-64 chars, at least one letter and one number.
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

const signupRules = [
  body('username')
    .exists({ checkFalsy: true }).withMessage('Username is required').bail()
    .isString().withMessage('Username must be text').bail()
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters')
    .matches(/^[A-Za-z0-9_.-]+$/).withMessage('Username may only contain letters, numbers, dots, dashes and underscores'),
  body('email')
    .exists({ checkFalsy: true }).withMessage('Email is required').bail()
    .isString().bail()
    .trim()
    .isLength({ max: 100 }).withMessage('Email is too long')
    .isEmail().withMessage('Email must be a valid email address')
    .customSanitizer((v) => v.toLowerCase()),
  body('password')
    .exists({ checkFalsy: true }).withMessage('Password is required').bail()
    .isString().bail()
    .matches(PASSWORD_REGEX).withMessage('Password must be 8-64 characters and include at least one letter and one number'),
];

// Login with EITHER username OR email, plus password.
const loginRules = [
  body().custom((value) => {
    if (!value || (!value.username && !value.email)) throw new Error('Username or email is required');
    return true;
  }),
  body('username').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 }).withMessage('Username is too long'),
  body('email').optional({ values: 'falsy' }).isString().trim().isEmail().withMessage('Email must be a valid email address')
    .customSanitizer((v) => v.toLowerCase()),
  body('password')
    .exists({ checkFalsy: true }).withMessage('Password is required').bail()
    .isString().isLength({ max: 64 }).withMessage('Password is too long'),
];

module.exports = { signupRules, loginRules, PASSWORD_REGEX };
