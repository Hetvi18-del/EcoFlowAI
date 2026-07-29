/**
 * Driver Routes
 */
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const User = require('../models/User.model');
const CollectionRoute = require('../models/CollectionRoute.model');
const Vehicle = require('../models/Vehicle.model');
const Dustbin = require('../models/Dustbin.model');
const { sendSuccess, createError, buildOptimizedRoute } = require('../utils/helpers');

router.use(protect);

// Get driver dashboard
router.get('/dashboard', restrictTo('driver'), async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayRoute = await CollectionRoute.findOne({
      driver: req.user._id,
      date: { $gte: today },
      status: { $in: ['scheduled', 'in_progress'] },
    }).populate('vehicle').populate('stops.dustbin');

    const vehicle = await Vehicle.findOne({ currentDriver: req.user._id });
    const overflowBins = await Dustbin.find({ status: { $in: ['overflow', 'near_full'] } }).limit(5);

    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyStats = await CollectionRoute.aggregate([
      { $match: { driver: req.user._id, date: { $gte: weekAgo } } },
      {
        $group: {
          _id: null,
          totalRoutes: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          totalWaste: { $sum: '$totalWasteCollected' },
          totalDistance: { $sum: '$totalDistance' },
          totalFuel: { $sum: '$fuelConsumed' },
        },
      },
    ]);

    return sendSuccess(res, {
      todayRoute,
      vehicle,
      overflowBins,
      weeklyStats: weeklyStats[0] || {},
      driver: req.user.toPublicJSON(),
    });
  } catch (error) {
    next(error);
  }
});

// Update stop status (mark as completed)
router.patch('/route/:routeId/stop/:stopId', restrictTo('driver'), async (req, res, next) => {
  try {
    const { status, wasteCollected, fillLevelAtCollection } = req.body;
    const route = await CollectionRoute.findById(req.params.routeId);
    if (!route) return next(createError('Route not found', 404));

    const stop = route.stops.id(req.params.stopId);
    if (!stop) return next(createError('Stop not found', 404));

    stop.status = status;
    stop.wasteCollected = wasteCollected;
    stop.fillLevelAtCollection = fillLevelAtCollection;
    if (status === 'completed') stop.departureTime = new Date();

    // Update dustbin fill level
    if (stop.dustbin) {
      await Dustbin.findByIdAndUpdate(stop.dustbin, {
        currentFillLevel: 5,
        lastEmptied: { date: new Date(), by: req.user._id },
      });
    }

    await route.save();
    const io = req.app.get('io');
    if (io) io.to('admins').emit('route_stop_updated', { routeId: route._id, stopId: req.params.stopId, status });

    return sendSuccess(res, { route }, 'Stop updated');
  } catch (error) {
    next(error);
  }
});

// Optimize today's route with AI
router.post('/route/optimize', restrictTo('driver', 'admin'), async (req, res, next) => {
  try {
    const { vehicleId, startLat, startLng, ward } = req.body;

    const bins = await Dustbin.find({
      isActive: true,
      'location.ward': ward,
      status: { $ne: 'maintenance' },
    });

    const stops = bins.map((b) => ({
      id: b._id.toString(),
      lat: b.location.coordinates.lat,
      lng: b.location.coordinates.lng,
      fillLevel: b.currentFillLevel,
      address: b.location.address,
    }));

    const optimizedStops = buildOptimizedRoute(stops, { lat: startLat, lng: startLng });

    return sendSuccess(res, {
      optimizedRoute: optimizedStops,
      totalStops: optimizedStops.length,
      algorithm: 'greedy-nearest-neighbor',
    }, 'Route optimized successfully');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
