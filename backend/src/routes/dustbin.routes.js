/**
 * Dustbin Routes
 */
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const Dustbin = require('../models/Dustbin.model');
const { sendSuccess, createError, calculateDistance } = require('../utils/helpers');

router.use(protect);

// Get nearby dustbins
router.get('/nearby', async (req, res, next) => {
  try {
    const { lat, lng, radius = 2 } = req.query;
    const bins = await Dustbin.find({ isActive: true });
    const nearby = bins.filter((b) => {
      const d = calculateDistance(
        parseFloat(lat), parseFloat(lng),
        b.location.coordinates.lat, b.location.coordinates.lng
      );
      return d <= parseFloat(radius);
    }).map((b) => ({
      ...b.toObject(),
      distance: calculateDistance(parseFloat(lat), parseFloat(lng),
        b.location.coordinates.lat, b.location.coordinates.lng).toFixed(2),
    })).sort((a, b) => a.distance - b.distance);

    return sendSuccess(res, { dustbins: nearby });
  } catch (error) {
    next(error);
  }
});

// Get all dustbins
router.get('/', async (req, res, next) => {
  try {
    const { ward, status, type } = req.query;
    const query = { isActive: true };
    if (ward) query['location.ward'] = ward;
    if (status) query.status = status;
    if (type) query.type = type;

    const dustbins = await Dustbin.find(query);
    return sendSuccess(res, { dustbins });
  } catch (error) {
    next(error);
  }
});

// Create dustbin (admin)
router.post('/', restrictTo('admin'), async (req, res, next) => {
  try {
    const dustbin = await Dustbin.create(req.body);
    return sendSuccess(res, { dustbin }, 'Dustbin added', 201);
  } catch (error) {
    next(error);
  }
});

// Update fill level (smart sensor / driver)
router.patch('/:id/fill-level', restrictTo('admin', 'driver', 'worker'), async (req, res, next) => {
  try {
    const { fillLevel } = req.body;
    const dustbin = await Dustbin.findByIdAndUpdate(
      req.params.id,
      { currentFillLevel: fillLevel },
      { new: true, runValidators: true }
    );
    if (!dustbin) return next(createError('Dustbin not found', 404));

    // Emit overflow alert
    if (dustbin.status === 'overflow' || dustbin.status === 'near_full') {
      const io = req.app.get('io');
      if (io) io.to('admins').emit('bin_overflow_alert', { dustbin: dustbin.toObject() });
    }

    return sendSuccess(res, { dustbin }, 'Fill level updated');
  } catch (error) {
    next(error);
  }
});

// Update dustbin (admin)
router.patch('/:id', restrictTo('admin'), async (req, res, next) => {
  try {
    const dustbin = await Dustbin.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!dustbin) return next(createError('Dustbin not found', 404));
    return sendSuccess(res, { dustbin }, 'Dustbin updated');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
