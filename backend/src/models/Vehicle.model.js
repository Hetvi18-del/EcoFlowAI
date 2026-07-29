/**
 * Vehicle Model
 * Tracks garbage trucks and collection vehicles
 */
const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  vehicleNumber: {
    type: String,
    required: true,
    unique: true,   // unique:true already creates an index — no schema.index() needed
    uppercase: true,
    trim: true,
  },
  vehicleType: {
    type: String,
    enum: ['compactor_truck', 'tipper_truck', 'auto_rickshaw', 'mini_truck', 'container_truck'],
    required: true,
  },
  capacity: {
    type: Number, // in kg
    required: true,
  },
  fuelType: {
    type: String,
    enum: ['diesel', 'cng', 'electric', 'petrol'],
    default: 'diesel',
  },
  currentDriver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  assignedWards: [String],
  status: {
    type: String,
    enum: ['available', 'on_route', 'maintenance', 'breakdown', 'offline'],
    default: 'available',
  },
  currentLocation: {
    coordinates: {
      lat: Number,
      lng: Number,
    },
    address: String,
    updatedAt: { type: Date, default: Date.now },
  },
  currentLoad: {
    type: Number, // in kg
    default: 0,
  },
  fuelLevel: {
    type: Number, // percentage 0-100
    default: 100,
  },
  odometer: {
    type: Number, // in km
    default: 0,
  },
  maintenance: {
    lastServiceDate: Date,
    nextServiceDate: Date,
    lastServiceOdometer: Number,
    nextServiceOdometer: Number,
    notes: String,
    isPredictedMaintenance: { type: Boolean, default: false },
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  deviceId: String, // GPS device identifier
  registrationExpiry: Date,
  insuranceExpiry: Date,
  emissionsData: {
    co2PerKm: Number,
    totalCO2Saved: { type: Number, default: 0 },
  },
}, {
  timestamps: true,
});

// Indexes (vehicleNumber is already indexed by unique:true above — skip it here)
vehicleSchema.index({ status: 1 });
vehicleSchema.index({ 'currentLocation.coordinates': '2dsphere' });

module.exports = mongoose.model('Vehicle', vehicleSchema);
