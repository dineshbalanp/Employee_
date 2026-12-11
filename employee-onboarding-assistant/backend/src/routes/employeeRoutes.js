const express = require('express');
const employeeController = require('../controllers/employeeController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.get('/managers', authorize('ADMIN'), employeeController.getManagers);
router.get('/', authorize('ADMIN', 'MANAGER'), employeeController.getEmployees);
router.post('/', authorize('ADMIN'), employeeController.createEmployee);
router.get('/:id', employeeController.getEmployee);
router.put('/:id', authorize('ADMIN'), employeeController.updateEmployee);
router.delete('/:id', authorize('ADMIN'), employeeController.deleteEmployee);

module.exports = router;
