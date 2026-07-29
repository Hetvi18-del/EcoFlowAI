/**
 * Worker Routes
 */
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const User = require('../models/User.model');
const Complaint = require('../models/Complaint.model');
const { sendSuccess, createError, paginate } = require('../utils/helpers');

router.use(protect);

// Get all workers (admin)
router.get('/', restrictTo('admin'), async (req, res, next) => {
  try {
    const { ward, page, limit } = req.query;
    const query = { role: 'worker', isActive: true };
    if (ward) query.ward = ward;
    const result = await paginate(User, query, { page, limit });
    return sendSuccess(res, { workers: result.data, ...result.pagination });
  } catch (error) {
    next(error);
  }
});

// Get worker dashboard
router.get('/dashboard', restrictTo('worker'), async (req, res, next) => {
  try {
    const workerId = req.user._id;
    const [assigned, inProgress, resolved, total] = await Promise.all([
      Complaint.countDocuments({ assignedTo: workerId, status: 'assigned' }),
      Complaint.countDocuments({ assignedTo: workerId, status: 'in_progress' }),
      Complaint.countDocuments({ assignedTo: workerId, status: 'resolved' }),
      Complaint.countDocuments({ assignedTo: workerId }),
    ]);

    const recentComplaints = await Complaint.find({ assignedTo: workerId })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('citizen', 'name phone');

    const performance = {
      totalAssigned: total,
      resolved,
      pending: assigned + inProgress,
      resolutionRate: total > 0 ? ((resolved / total) * 100).toFixed(1) : 0,
    };

    return sendSuccess(res, { performance, recentComplaints, worker: req.user.toPublicJSON() });
  } catch (error) {
    next(error);
  }
});

// Get nearby complaints for worker
router.get('/nearby', restrictTo('worker'), async (req, res, next) => {
  try {
    const { lat, lng, radius = 5 } = req.query; // radius in km
    const complaints = await Complaint.find({
      status: { $in: ['pending', 'assigned'] },
      'location.coordinates.lat': { $exists: true },
    }).populate('citizen', 'name phone').limit(20);

    // Filter by distance
    const nearby = complaints.filter((c) => {
      if (!c.location?.coordinates?.lat) return false;
      const d = Math.sqrt(
        Math.pow(c.location.coordinates.lat - lat, 2) +
        Math.pow(c.location.coordinates.lng - lng, 2)
      );
      return d * 111 <= radius; // rough km conversion
    });

    return sendSuccess(res, { complaints: nearby });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
