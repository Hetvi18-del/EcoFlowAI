/**
 * Authentication Controller
 * Handles register, login, OTP, password reset
 */
const User = require('../models/User.model');
const {
  createError,
  sendSuccess,
  generateAccessToken,
  generateRefreshToken,
  generateOTP,
} = require('../utils/helpers');
const emailService = require('../services/notifications/email.service');
const logger = require('../utils/logger');

// Note: generateOTP and emailService are still used by forgotPassword / resendOTP

/**
 * @route   POST /api/auth/register
 * @desc    Register new user
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role, ward, address } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return next(createError('User with this email or phone already exists.', 409));
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: role || 'citizen',
      ward,
      address,
      isEmailVerified: true, // No email verification required
    });

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, {
      token: accessToken,
      refreshToken,
      user: user.toPublicJSON(),
    }, 'Registration successful!', 201);

  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(createError('Please provide email and password.', 400));
    }

    // Get user with password
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return next(createError('Invalid email or password.', 401));
    }

    if (!user.isActive) {
      return next(createError('Your account has been deactivated. Contact administrator.', 401));
    }

    // Update last login
    user.lastLogin = new Date();
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, {
      token: accessToken,
      refreshToken,
      user: user.toPublicJSON(),
    }, 'Login successful');

  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/verify-otp
 * @desc    Verify email/phone OTP
 * @access  Public
 */
const verifyOTP = async (req, res, next) => {
  try {
    const { email, otp, purpose = 'email_verify' } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return next(createError('User not found.', 404));
    }

    if (!user.otp || user.otp.code !== otp) {
      return next(createError('Invalid OTP.', 400));
    }

    if (user.otp.expiresAt < new Date()) {
      return next(createError('OTP has expired. Please request a new one.', 400));
    }

    if (purpose === 'email_verify') {
      user.isEmailVerified = true;
    }

    user.otp = undefined;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, {}, 'OTP verified successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Send password reset OTP
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if email exists (security)
      return sendSuccess(res, {}, 'If your email is registered, you will receive a reset OTP.');
    }

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    user.otp = {
      code: otp,
      expiresAt: otpExpiry,
      purpose: 'password_reset',
    };
    await user.save({ validateBeforeSave: false });

    await emailService.sendOTPEmail(email, user.name, otp, 'reset');

    return sendSuccess(res, {}, 'OTP sent to your email address.');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset password after OTP verification
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return next(createError('User not found.', 404));
    }

    if (!user.otp || user.otp.code !== otp || user.otp.purpose !== 'password_reset') {
      return next(createError('Invalid OTP.', 400));
    }

    if (user.otp.expiresAt < new Date()) {
      return next(createError('OTP expired.', 400));
    }

    user.password = newPassword;
    user.passwordChangedAt = new Date();
    user.otp = undefined;
    await user.save();

    return sendSuccess(res, {}, 'Password reset successfully. Please log in.');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/resend-otp
 * @desc    Resend OTP
 * @access  Public
 */
const resendOTP = async (req, res, next) => {
  try {
    const { email, purpose = 'email_verify' } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return next(createError('User not found.', 404));
    }

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    user.otp = { code: otp, expiresAt: otpExpiry, purpose };
    await user.save({ validateBeforeSave: false });

    await emailService.sendOTPEmail(email, user.name, otp, purpose === 'email_verify' ? 'verify' : 'reset');

    return sendSuccess(res, {}, 'OTP resent successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    return sendSuccess(res, { user: user.toPublicJSON() }, 'Profile fetched');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return next(createError('No refresh token provided.', 401));

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== token) {
      return next(createError('Invalid refresh token.', 401));
    }

    const newAccessToken = generateAccessToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, { token: newAccessToken, refreshToken: newRefreshToken }, 'Token refreshed');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = async (req, res, next) => {
  try {
    req.user.refreshToken = undefined;
    await req.user.save({ validateBeforeSave: false });
    return sendSuccess(res, {}, 'Logged out successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  refreshToken,
  logout,
};
