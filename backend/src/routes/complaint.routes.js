/**
 * Complaint Routes
 */
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const { uploadComplaintImages, uploadCompletionImages } = require('../middleware/upload.middleware');
const {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
  assignComplaint,
  submitFeedback,
  getComplaintStats,
} = require('../controllers/complaint.controller');

router.use(protect);

router.route('/')
  .post(uploadComplaintImages, createComplaint)
  .get(getComplaints);

router.get('/stats/overview', restrictTo('admin', 'worker'), getComplaintStats);

router.route('/:id')
  .get(getComplaintById);

router.patch('/:id/status', restrictTo('admin', 'worker'), uploadCompletionImages, updateComplaintStatus);
router.patch('/:id/assign', restrictTo('admin'), assignComplaint);
router.post('/:id/feedback', restrictTo('citizen'), submitFeedback);

module.exports = router;
