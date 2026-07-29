/**
 * User Model
 * Supports all roles: citizen, worker, driver, admin
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,   // unique:true already creates an index — no schema.index() needed
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
  },
  phone: {
    type: String,
    trim: true,
    match: [/^[6-9]\d{9}$/, 'Please provide a valid Indian phone number'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false,
  },
  role: {
    type: String,
    enum: ['citizen', 'worker', 'driver', 'admin'],
    default: 'citizen',
  },
  avatar: {
    type: String,
    default: '',
  },
  ward: {
    type: String,
    trim: true,
  },
  address: {
    street: String,
    city: { type: String, default: 'Ahmedabad' },
    state: { type: String, default: 'Gujarat' },
    pincode: String,
    coordinates: {
      lat: Number,
      lng: Number,
    },
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  isPhoneVerified: {
    type: Boolean,
    default: false,
  },
  otp: {
    code: String,
    expiresAt: Date,
    purpose: { type: String, enum: ['email_verify', 'phone_verify', 'password_reset'] },
  },
  rewardPoints: {
    type: Number,
    default: 0,
  },
  totalRecycled: {
    type: Number,
    default: 0, // in kg
  },
  carbonSaved: {
    type: Number,
    default: 0, // in kg CO2
  },
  preferredLanguage: {
    type: String,
    enum: ['en', 'gu', 'hi'],
    default: 'en',
  },
  notificationPreferences: {
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
    sms: { type: Boolean, default: false },
  },
  lastLogin: Date,
  passwordChangedAt: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  refreshToken: String,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Virtual: full address string
userSchema.virtual('fullAddress').get(function () {
  if (!this.address) return '';
  return `${this.address.street || ''}, ${this.address.city}, ${this.address.state} - ${this.address.pincode || ''}`;
});

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Instance method: compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Instance method: check if password changed after JWT was issued
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Remove sensitive fields from JSON output
userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.otp;
  delete obj.refreshToken;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  return obj;
};

// Indexes (email is already indexed by unique:true above — skip it here)
userSchema.index({ phone: 1 });
userSchema.index({ role: 1 });
userSchema.index({ ward: 1 });

module.exports = mongoose.model('User', userSchema);
