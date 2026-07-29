/**
 * Reward Model
 * Citizen recycling rewards and green points
 */
const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema({
  citizen: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: [
      'complaint_resolved',
      'waste_segregation',
      'recycling_submission',
      'eco_activity',
      'referral',
      'streak_bonus',
      'redeemed',
    ],
    required: true,
  },
  points: {
    type: Number,
    required: true,
  },
  description: String,
  relatedComplaint: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' },
  wasteDetails: {
    type: String,
    weight: Number, // kg
    carbonOffset: Number, // kg CO2
  },
  expiresAt: Date,
  isExpired: { type: Boolean, default: false },
}, {
  timestamps: true,
});

rewardSchema.index({ citizen: 1, createdAt: -1 });

module.exports = mongoose.model('Reward', rewardSchema);
