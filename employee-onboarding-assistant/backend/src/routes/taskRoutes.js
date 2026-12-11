const express = require('express');
const taskController = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', taskController.getTasks);
router.post('/', authorize('ADMIN'), taskController.createTask);
router.post('/template/:employeeId', authorize('ADMIN'), taskController.assignDefaultChecklist);
router.put('/:id', authorize('ADMIN', 'EMPLOYEE'), taskController.updateTask);
router.delete('/:id', authorize('ADMIN'), taskController.deleteTask);

module.exports = router;
