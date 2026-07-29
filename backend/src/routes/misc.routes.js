/**
 * Reward, Report, and User Routes
 */
const express = require('express');
const rewardRouter = express.Router();
const reportRouter = express.Router();
const userRouter = express.Router();

const { protect, authorize } = require('../middleware/auth.middleware');
const Reward = require('../models/Reward.model');
const User = require('../models/User.model');
const Complaint = require('../models/Complaint.model');
const { sendSuccess, createError, paginate } = require('../utils/helpers');

// ─── Rewards ──────────────────────────────────────────────────────────────────

rewardRouter.get('/', protect, async (req, res, next) => {
  try {
    const rewards = await Reward.find({ citizen: req.user._id }).sort({ createdAt: -1 }).limit(50);
    const totalPoints = req.user.rewardPoints || 0;
    return sendSuccess(res, { rewards, totalPoints });
  } catch (error) {
    next(error);
  }
});

rewardRouter.get('/leaderboard', protect, async (req, res, next) => {
  try {
    const leaders = await User.find({ role: 'citizen', isActive: true })
      .sort({ rewardPoints: -1 })
      .limit(10)
      .select('name ward rewardPoints totalRecycled carbonSaved avatar');
    return sendSuccess(res, { leaderboard: leaders });
  } catch (error) {
    next(error);
  }
});

// ─── Reports ──────────────────────────────────────────────────────────────────

reportRouter.get('/export', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { type = 'complaints', period = '30' } = req.query;
    const daysAgo = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000);

    let data;
    if (type === 'complaints') {
      data = await Complaint.find({ createdAt: { $gte: daysAgo } })
        .populate('citizen', 'name phone ward')
        .populate('assignedTo', 'name')
        .lean();
    }

    return sendSuccess(res, { report: data, type, generatedAt: new Date() });
  } catch (error) {
    next(error);
  }
});

// ─── User Management ──────────────────────────────────────────────────────────

userRouter.get('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { role, page, limit, search } = req.query;
    const query = { isActive: true };
    if (role) query.role = role;
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];

    const result = await paginate(User, query, { page, limit });
    const users = result.data.map((u) => {
      const { password, otp, refreshToken, ...safe } = u;
      return safe;
    });
    return sendSuccess(res, { users, ...result.pagination });
  } catch (error) {
    next(error);
  }
});

userRouter.patch('/profile', protect, async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'ward', 'address', 'preferredLanguage'];
    const updates = {};
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    return sendSuccess(res, { user: user.toPublicJSON() }, 'Profile updated');
  } catch (error) {
    next(error);
  }
});

userRouter.patch('/:id/toggle-active', protect, authorize('admin'), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return next(createError('User not found', 404));
    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    return sendSuccess(res, { user: user.toPublicJSON() }, `User ${user.isActive ? 'activated' : 'deactivated'}`);
  } catch (error) {
    next(error);
  }
});

module.exports = {
  rewardRoutes: rewardRouter,
  reportRoutes: reportRouter,
  userRoutes: userRouter,
};
