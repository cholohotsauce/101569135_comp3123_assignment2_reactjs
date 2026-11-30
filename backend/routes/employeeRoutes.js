const express = require('express');
const ctrl = require('../controllers/employeeController');
const v = require('../validators/employeeValidators');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/auth');
const { profilePictureUpload } = require('../middleware/upload');

const router = express.Router();

// Every employee route requires a valid JWT
router.use(authenticate);

// NOTE: /employees/search MUST be declared before /employees/:eid,
// otherwise Express would treat the word "search" as an employee id.
router.get('/employees/search', v.searchRules, validate, ctrl.searchEmployees);

router
  .route('/employees')
  .get(ctrl.listEmployees)
  // multer runs first so the text fields of multipart/form-data are available to the validators
  .post(profilePictureUpload, v.createEmployeeRules, validate, ctrl.createEmployee)
  .delete(v.eidQueryRules, validate, ctrl.deleteEmployee);

router
  .route('/employees/:eid')
  .get(v.eidParamRules, validate, ctrl.getEmployee)
  .put(profilePictureUpload, v.updateEmployeeRules, validate, ctrl.updateEmployee);

module.exports = router;
