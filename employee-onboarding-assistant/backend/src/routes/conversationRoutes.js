const express = require('express');
const conversationController = require('../controllers/conversationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', conversationController.listConversations);
router.post('/', conversationController.createConversation);
router.get('/:id', conversationController.getConversation);
router.delete('/:id', conversationController.deleteConversation);

module.exports = router;
