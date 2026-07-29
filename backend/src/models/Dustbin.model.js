/**
 * Dustbin Model
 * Smart dustbin locations and fill level tracking
 */
const mongoose = require('mongoose');

const dustbinSchema = new mongoose.Schema({
  binId: {
    type: String,
    unique: true,
    required: true,
  },
  location: {
    address: String,
    landmark: String,
    ward: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
  },
  type: {
    type: String,
    enum: ['dry_waste', 'wet_waste', 'recyclable', 'hazardous', 'general', 'smart'],
    required: true,
  },
  capacity: {
    type: Number, // in liters
    required: true,
  },
  currentFillLevel: {
    type: Number, // percentage 0-100
    default: 0,
  },
  status: {
    type: String,
    enum: ['normal', 'near_full', 'overflow', 'maintenance', 'offline'],
    default: 'normal',
  },
  isSmartBin: {
    type: Boolean,
    default: false,
  },
  sensorData: {
    lastReading: Date,
    temperature: Number,
    humidity: Number,
    gasLevel: Number, // methane/odor
  },
  lastEmptied: {
    date: Date,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  },
  collectionFrequency: {
    type: String,
    enum: ['daily', 'twice_daily', 'alternate_days', 'weekly'],
    default: 'daily',
  },
  predictedOverflow: {
    willOverflow: { type: Boolean, default: false },
    predictedAt: Date,
    confidence: Number,
  },
  maintenanceHistory: [{
    date: Date,
    type: String,
    notes: String,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

dustbinSchema.pre('save', function (next) {
  if (!this.binId) {
    this.binId = `BIN-${Date.now().toString(36).toUpperCase()}`;
  }
  // Auto-update status based on fill level
  if (this.currentFillLevel >= 95) {
    this.status = 'overflow';
  } else if (this.currentFillLevel >= 80) {
    this.status = 'near_full';
  } else {
    this.status = 'normal';
  }
  next();
});

dustbinSchema.index({ 'location.coordinates': '2dsphere' });
dustbinSchema.index({ 'location.ward': 1 });
dustbinSchema.index({ status: 1 });

module.exports = mongoose.model('Dustbin', dustbinSchema);
