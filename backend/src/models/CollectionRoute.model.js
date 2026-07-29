/**
 * Collection Route Model
 * Optimized routes for garbage collection vehicles
 */
const mongoose = require('mongoose');

const collectionRouteSchema = new mongoose.Schema({
  routeId: {
    type: String,
    unique: true,
    required: true,
  },
  vehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    required: true,
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  ward: String,
  wards: [String],
  status: {
    type: String,
    enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
    default: 'scheduled',
  },
  stops: [{
    order: Number,
    dustbin: { type: mongoose.Schema.Types.ObjectId, ref: 'Dustbin' },
    location: {
      address: String,
      coordinates: { lat: Number, lng: Number },
    },
    arrivalTime: Date,
    departureTime: Date,
    fillLevelAtCollection: Number,
    wasteCollected: Number, // kg
    status: {
      type: String,
      enum: ['pending', 'skipped', 'completed'],
      default: 'pending',
    },
    notes: String,
  }],
  startLocation: {
    address: String,
    coordinates: { lat: Number, lng: Number },
  },
  endLocation: {
    address: String,
    coordinates: { lat: Number, lng: Number },
  },
  plannedStartTime: Date,
  actualStartTime: Date,
  plannedEndTime: Date,
  actualEndTime: Date,
  totalDistance: Number, // km
  fuelConsumed: Number, // liters
  totalWasteCollected: Number, // kg
  routeOptimizationData: {
    algorithm: { type: String, default: 'dijkstra' },
    optimizationScore: Number,
    weatherAdjusted: { type: Boolean, default: false },
    trafficAdjusted: { type: Boolean, default: false },
    aiGeneratedBy: String,
  },
  gpsBreadcrumbs: [{
    lat: Number,
    lng: Number,
    timestamp: Date,
    speed: Number,
  }],
  efficiency: {
    completionRate: Number, // percentage
    onTimeRate: Number,
    fuelEfficiency: Number, // km/liter
  },
}, {
  timestamps: true,
});

collectionRouteSchema.pre('save', function (next) {
  if (!this.routeId) {
    this.routeId = `RT-${Date.now().toString(36).toUpperCase()}`;
  }
  next();
});

collectionRouteSchema.index({ date: -1 });
collectionRouteSchema.index({ vehicle: 1, date: 1 });
collectionRouteSchema.index({ driver: 1 });
collectionRouteSchema.index({ status: 1 });

module.exports = mongoose.model('CollectionRoute', collectionRouteSchema);
