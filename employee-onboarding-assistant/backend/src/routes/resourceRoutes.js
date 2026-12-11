const express = require('express');
const resourceController = require('../controllers/resourceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadPdf } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', resourceController.listResources);
router.post(
  '/',
  authorize('ADMIN'),
  uploadPdf.single('file'),
  resourceController.uploadResource
);
router.get('/:id/download', resourceController.downloadResource);
router.delete('/:id', authorize('ADMIN'), resourceController.deleteResource);

module.exports = router;
