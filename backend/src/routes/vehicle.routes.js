/**
 * Vehicle Routes
 */
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const Vehicle = require('../models/Vehicle.model');
const CollectionRoute = require('../models/CollectionRoute.model');
const { sendSuccess, createError, buildOptimizedRoute } = require('../utils/helpers');

router.use(protect);

// Get all vehicles
router.get('/', async (req, res, next) => {
  try {
    const { status, ward } = req.query;
    const query = { isActive: true };
    if (status) query.status = status;
    if (ward) query.assignedWards = ward;

    const vehicles = await Vehicle.find(query).populate('currentDriver', 'name phone email');
    return sendSuccess(res, { vehicles });
  } catch (error) {
    next(error);
  }
});

// Get live vehicle locations
router.get('/live-locations', async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ status: 'on_route', isActive: true })
      .populate('currentDriver', 'name phone')
      .select('vehicleNumber vehicleType currentLocation currentLoad fuelLevel status currentDriver');
    return sendSuccess(res, { vehicles });
  } catch (error) {
    next(error);
  }
});

// Create vehicle (admin)
router.post('/', restrictTo('admin'), async (req, res, next) => {
  try {
    const vehicle = await Vehicle.create(req.body);
    return sendSuccess(res, { vehicle }, 'Vehicle added successfully', 201);
  } catch (error) {
    next(error);
  }
});

// Update vehicle location (driver)
router.patch('/:id/location', restrictTo('driver', 'admin'), async (req, res, next) => {
  try {
    const { lat, lng, address } = req.body;
    const vehicle = await Vehicle.findByIdAndUpdate(
      req.params.id,
      {
        'currentLocation.coordinates': { lat, lng },
        'currentLocation.address': address,
        'currentLocation.updatedAt': new Date(),
      },
      { new: true }
    );
    if (!vehicle) return next(createError('Vehicle not found', 404));

    // Emit to socket
    const io = req.app.get('io');
    if (io) {
      io.emit('vehicle_location_update', {
        vehicleId: vehicle._id,
        vehicleNumber: vehicle.vehicleNumber,
        coordinates: { lat, lng },
        updatedAt: new Date(),
      });
    }

    return sendSuccess(res, { vehicle }, 'Location updated');
  } catch (error) {
    next(error);
  }
});

// Get/assign today's route for driver
router.get('/:id/route', restrictTo('driver', 'admin'), async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const route = await CollectionRoute.findOne({
      vehicle: req.params.id,
      date: { $gte: today, $lt: tomorrow },
    }).populate('stops.dustbin');

    return sendSuccess(res, { route });
  } catch (error) {
    next(error);
  }
});

// Update vehicle (admin)
router.patch('/:id', restrictTo('admin'), async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!vehicle) return next(createError('Vehicle not found', 404));
    return sendSuccess(res, { vehicle }, 'Vehicle updated');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
