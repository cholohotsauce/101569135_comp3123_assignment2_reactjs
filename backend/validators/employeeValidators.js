const { body, param, query } = require('express-validator');

const text = (field, label, { optional = false } = {}) => {
  let chain = body(field);
  chain = optional
    ? chain.optional()
    : chain.exists({ checkFalsy: true }).withMessage(`${label} is required`).bail();
  return chain
    .isString().withMessage(`${label} must be text`).bail()
    .trim()
    .notEmpty().withMessage(`${label} cannot be empty`)
    .isLength({ max: 50 }).withMessage(`${label} must be at most 50 characters`);
};

const employeeFields = (optional) => [
  text('first_name', 'First name', { optional }),
  text('last_name', 'Last name', { optional }),
  text('position', 'Position', { optional }),
  text('department', 'Department', { optional }),
  (optional ? body('email').optional() : body('email').exists({ checkFalsy: true }).withMessage('Email is required').bail())
    .isString().bail()
    .trim()
    .isLength({ max: 100 }).withMessage('Email is too long')
    .isEmail().withMessage('Email must be a valid email address')
    .customSanitizer((v) => v.toLowerCase()),
  // multipart/form-data sends everything as strings, so salary is validated then converted to a number
  (optional ? body('salary').optional() : body('salary').exists({ checkFalsy: true }).withMessage('Salary is required').bail())
    .isFloat({ gt: 0, max: 100000000 }).withMessage('Salary must be a positive number').bail()
    .toFloat(),
  (optional ? body('date_of_joining').optional() : body('date_of_joining').exists({ checkFalsy: true }).withMessage('Date of joining is required').bail())
    .isISO8601({ strict: true }).withMessage('Date of joining must be a valid date (YYYY-MM-DD)').bail()
    .toDate(),
  // Reject any attempt to set the owner from the client
  body('user').not().exists().withMessage('The owner cannot be set by the client'),
];

const createEmployeeRules = employeeFields(false);
const updateEmployeeRules = [param('eid').isMongoId().withMessage('Invalid employee id'), ...employeeFields(true)];

const eidParamRules = [param('eid').isMongoId().withMessage('Invalid employee id')];
const eidQueryRules = [
  query('eid').exists({ checkFalsy: true }).withMessage('Query parameter eid is required').bail()
    .isMongoId().withMessage('Invalid employee id'),
];

const searchRules = [
  query().custom((value) => {
    const allowed = ['department', 'position'];
    const unknown = Object.keys(value || {}).filter((k) => !allowed.includes(k));
    if (unknown.length) throw new Error(`Unknown search parameter(s): ${unknown.join(', ')}`);
    if (!value.department && !value.position) throw new Error('Provide department and/or position to search');
    return true;
  }),
  query('department').optional({ values: 'falsy' }).isString().withMessage('Department must be text').bail()
    .trim().isLength({ max: 50 }).withMessage('Department must be at most 50 characters'),
  query('position').optional({ values: 'falsy' }).isString().withMessage('Position must be text').bail()
    .trim().isLength({ max: 50 }).withMessage('Position must be at most 50 characters'),
];

module.exports = { createEmployeeRules, updateEmployeeRules, eidParamRules, eidQueryRules, searchRules };
