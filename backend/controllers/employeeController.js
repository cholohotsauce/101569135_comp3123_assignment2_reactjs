const { matchedData } = require('express-validator');
const Employee = require('../models/Employee');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const logger = require('../utils/logger');
const { toPublicPath, removeUploadedFile } = require('../utils/files');

// Every query below includes { user: req.user.id }. The id comes from the verified JWT,
// so changing the eid in the URL can never reach another user's employee.
const ownerFilter = (req) => ({ user: req.user.id });

// When an owned employee is not found, tell apart "does not exist" (404) from
// "exists but belongs to someone else" (403). The data itself is never returned or changed.
async function notFoundOrForbidden(req, eid) {
  const existsForSomeoneElse = await Employee.exists({ _id: eid });
  if (existsForSomeoneElse) {
    logger.warn('authorization failure: employee owned by another user', { userId: req.user.id, eid });
    return ApiError.forbidden('You do not have permission to access this employee.');
  }
  return ApiError.notFound('Employee not found.');
}

// GET /api/v1/emp/employees -> 200
exports.listEmployees = asyncHandler(async (req, res) => {
  const employees = await Employee.find(ownerFilter(req)).sort({ created_at: -1 });
  res.status(200).json(employees);
});

// GET /api/v1/emp/employees/search?department=&position= -> 200 (always an array)
exports.searchEmployees = asyncHandler(async (req, res) => {
  const { department, position } = matchedData(req, { locations: ['query'] });
  const filter = ownerFilter(req);
  // Case-insensitive, partial match. User text is escaped so it is matched literally.
  if (department) filter.department = { $regex: escapeRegex(department), $options: 'i' };
  if (position) filter.position = { $regex: escapeRegex(position), $options: 'i' };

  const employees = await Employee.find(filter).sort({ last_name: 1, first_name: 1 });
  logger.info('employee search', { userId: req.user.id, results: employees.length });
  res.status(200).json(employees);
});

// POST /api/v1/emp/employees (JSON or multipart/form-data) -> 201
exports.createEmployee = asyncHandler(async (req, res) => {
  const data = matchedData(req, { locations: ['body'] });
  delete data.user; // defence in depth: owner always comes from the token
  const employee = await Employee.create({
    ...data,
    user: req.user.id,
    profile_picture: req.file ? toPublicPath(req.file.filename) : null,
  });
  logger.info('employee created', { userId: req.user.id, eid: employee._id.toString(), picture: Boolean(req.file) });

  res.status(201).json({
    status: true,
    message: 'Employee created successfully.',
    employee_id: employee._id,
    employee,
  });
});

// GET /api/v1/emp/employees/:eid -> 200
exports.getEmployee = asyncHandler(async (req, res) => {
  const { eid } = req.params;
  const employee = await Employee.findOne({ _id: eid, ...ownerFilter(req) });
  if (!employee) throw await notFoundOrForbidden(req, eid);
  res.status(200).json(employee);
});

// PUT /api/v1/emp/employees/:eid (JSON or multipart/form-data) -> 200
exports.updateEmployee = asyncHandler(async (req, res) => {
  const { eid } = req.params;
  const data = matchedData(req, { locations: ['body'] });
  delete data.user;
  delete data.eid;
  const removePicture = req.body.remove_picture === 'true' || req.body.remove_picture === true;

  if (!Object.keys(data).length && !req.file && !removePicture) {
    throw ApiError.badRequest('Provide at least one field to update.');
  }

  const employee = await Employee.findOne({ _id: eid, ...ownerFilter(req) });
  if (!employee) throw await notFoundOrForbidden(req, eid); // uploaded file is cleaned up by errorHandler

  const oldPicture = employee.profile_picture;
  Object.assign(employee, data);
  if (req.file) employee.profile_picture = toPublicPath(req.file.filename);
  else if (removePicture) employee.profile_picture = null;

  await employee.save();
  // Only remove the old image once the new data is safely saved
  if (oldPicture && oldPicture !== employee.profile_picture) removeUploadedFile(oldPicture);

  logger.info('employee updated', { userId: req.user.id, eid, picture: req.file ? 'replaced' : removePicture ? 'removed' : 'unchanged' });
  res.status(200).json({ status: true, message: 'Employee updated successfully.', employee });
});

// DELETE /api/v1/emp/employees?eid=xxx -> 204
exports.deleteEmployee = asyncHandler(async (req, res) => {
  const { eid } = matchedData(req, { locations: ['query'] });
  const employee = await Employee.findOneAndDelete({ _id: eid, ...ownerFilter(req) });
  if (!employee) throw await notFoundOrForbidden(req, eid);

  removeUploadedFile(employee.profile_picture);
  logger.info('employee deleted', { userId: req.user.id, eid });
  res.status(204).send();
});
