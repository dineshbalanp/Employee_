const express = require('express');
const progressController = require('../controllers/progressController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', progressController.getAllProgress);
router.get('/:employeeId', progressController.getEmployeeProgress);

module.exports = router;
