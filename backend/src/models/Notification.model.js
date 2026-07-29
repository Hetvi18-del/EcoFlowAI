/**
 * Notification Model
 */
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: [
      'complaint_update',
      'route_assigned',
      'bin_overflow',
      'reward_earned',
      'system_alert',
      'ai_prediction',
      'emergency',
      'general',
    ],
    default: 'general',
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'critical'],
    default: 'normal',
  },
  isRead: { type: Boolean, default: false },
  readAt: Date,
  relatedEntity: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'relatedEntityModel',
  },
  relatedEntityModel: {
    type: String,
    enum: ['Complaint', 'Vehicle', 'CollectionRoute', 'Dustbin'],
  },
  metadata: mongoose.Schema.Types.Mixed,
}, {
  timestamps: true,
});

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
