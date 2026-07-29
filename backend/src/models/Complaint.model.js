/**
 * Complaint Model
 * Handles citizen complaints with AI categorization support
 */
const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
  ticketId: {
    type: String,
    unique: true,   // unique:true already creates an index — no schema.index() needed
    required: true,
  },
  citizen: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: [true, 'Complaint title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  description: {
    type: String,
    required: [true, 'Complaint description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters'],
  },
  category: {
    type: String,
    enum: [
      'waste_collection',
      'overflow_bin',
      'illegal_dumping',
      'road_cleaning',
      'special_collection',
      'sanitation',
      'other',
    ],
    required: true,
  },
  urgency: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  status: {
    type: String,
    enum: ['pending', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'],
    default: 'pending',
  },
  ward: {
    type: String,
    required: true,
  },
  location: {
    address: String,
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
  },
  images: [{
    url: String,
    uploadedAt: { type: Date, default: Date.now },
    aiAnalysis: {
      wasteType: String,
      confidence: Number,
      isIllegalDumping: Boolean,
      description: String,
    },
  }],
  voiceNote: {
    url: String,
    transcript: String,
    language: { type: String, enum: ['en', 'gu', 'hi'], default: 'en' },
  },
  source: {
    type: String,
    enum: ['text', 'voice', 'image', 'app'],
    default: 'text',
  },
  language: {
    type: String,
    enum: ['en', 'gu', 'hi'],
    default: 'en',
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  assignedDepartment: {
    type: String,
    enum: [
      'waste_collection_team',
      'sanitation_department',
      'supervisor',
      'road_cleaning',
      'special_collection',
    ],
  },
  statusHistory: [{
    status: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
    timestamp: { type: Date, default: Date.now },
    images: [String],
  }],
  resolution: {
    note: String,
    images: [String],
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: Date,
  },
  aiMetadata: {
    isDuplicate: { type: Boolean, default: false },
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' },
    autoCategory: String,
    autoUrgency: String,
    sentimentScore: Number,
    keywords: [String],
    wardDetected: String,
  },
  feedback: {
    rating: { type: Number, min: 1, max: 5 },
    comment: String,
    submittedAt: Date,
  },
  isEmergency: {
    type: Boolean,
    default: false,
  },
  responseTime: Number, // in minutes
  resolutionTime: Number, // in minutes
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Pre-save: generate ticket ID
complaintSchema.pre('save', function (next) {
  if (!this.ticketId) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.ticketId = `ECF-${timestamp}-${random}`;
  }
  next();
});

// Indexes (ticketId is already indexed by unique:true above — skip it here)
complaintSchema.index({ 'location.coordinates': '2dsphere' });
complaintSchema.index({ ward: 1, status: 1 });
complaintSchema.index({ citizen: 1 });
complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ urgency: 1, status: 1 });

module.exports = mongoose.model('Complaint', complaintSchema);
