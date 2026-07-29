/**
 * Analytics Controller
 * Ward-level analytics, heatmaps, AI predictions, dashboard stats
 */
const Complaint = require('../models/Complaint.model');
const Vehicle = require('../models/Vehicle.model');
const User = require('../models/User.model');
const Dustbin = require('../models/Dustbin.model');
const CollectionRoute = require('../models/CollectionRoute.model');
const Reward = require('../models/Reward.model');
const { sendSuccess } = require('../utils/helpers');

/**
 * @route   GET /api/analytics/dashboard
 * @desc    Admin dashboard overview statistics
 * @access  Private (admin)
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalComplaints,
      todayComplaints,
      weekComplaints,
      monthComplaints,
      pendingComplaints,
      resolvedComplaints,
      totalUsers,
      totalCitizens,
      totalWorkers,
      totalDrivers,
      totalVehicles,
      activeVehicles,
      overflowBins,
      totalDustbins,
      totalRewardPoints,
    ] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ createdAt: { $gte: today } }),
      Complaint.countDocuments({ createdAt: { $gte: weekAgo } }),
      Complaint.countDocuments({ createdAt: { $gte: monthAgo } }),
      Complaint.countDocuments({ status: { $in: ['pending', 'assigned'] } }),
      Complaint.countDocuments({ status: 'resolved' }),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'citizen', isActive: true }),
      User.countDocuments({ role: 'worker', isActive: true }),
      User.countDocuments({ role: 'driver', isActive: true }),
      Vehicle.countDocuments({ isActive: true }),
      Vehicle.countDocuments({ status: 'on_route', isActive: true }),
      Dustbin.countDocuments({ status: { $in: ['overflow', 'near_full'] } }),
      Dustbin.countDocuments({ isActive: true }),
      User.aggregate([{ $group: { _id: null, total: { $sum: '$rewardPoints' } } }]),
    ]);

    // Collection efficiency
    const completedRoutes = await CollectionRoute.countDocuments({ status: 'completed' });
    const totalRoutes = await CollectionRoute.countDocuments({});
    const collectionEfficiency = totalRoutes > 0
      ? ((completedRoutes / totalRoutes) * 100).toFixed(1)
      : 0;

    // Average resolution time
    const avgResolution = await Complaint.aggregate([
      { $match: { resolutionTime: { $exists: true, $ne: null } } },
      { $group: { _id: null, avg: { $avg: '$resolutionTime' } } },
    ]);

    // Total carbon saved
    const carbonData = await User.aggregate([
      { $group: { _id: null, totalCarbon: { $sum: '$carbonSaved' } } },
    ]);

    // Monthly trend (last 6 months)
    const monthlyTrend = await Complaint.aggregate([
      {
        $match: { createdAt: { $gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) } },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return sendSuccess(res, {
      overview: {
        totalComplaints,
        todayComplaints,
        weekComplaints,
        monthComplaints,
        pendingComplaints,
        resolvedComplaints,
        resolutionRate: totalComplaints > 0
          ? ((resolvedComplaints / totalComplaints) * 100).toFixed(1)
          : 0,
        avgResolutionTime: avgResolution[0]?.avg ? Math.round(avgResolution[0].avg) : 0,
      },
      users: { totalUsers, totalCitizens, totalWorkers, totalDrivers },
      fleet: { totalVehicles, activeVehicles },
      waste: {
        overflowBins,
        totalDustbins,
        overflowRate: totalDustbins > 0 ? ((overflowBins / totalDustbins) * 100).toFixed(1) : 0,
        collectionEfficiency,
        carbonSaved: carbonData[0]?.totalCarbon || 0,
      },
      rewards: { totalPoints: totalRewardPoints[0]?.total || 0 },
      monthlyTrend,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/analytics/ward
 * @desc    Ward-level analytics
 * @access  Private (admin)
 */
const getWardAnalytics = async (req, res, next) => {
  try {
    const { period = '30' } = req.query;
    const daysAgo = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000);

    const wardStats = await Complaint.aggregate([
      { $match: { createdAt: { $gte: daysAgo } } },
      {
        $group: {
          _id: '$ward',
          totalComplaints: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $in: ['$status', ['pending', 'assigned']] }, 1, 0] } },
          critical: { $sum: { $cond: [{ $eq: ['$urgency', 'critical'] }, 1, 0] } },
          avgResponseTime: { $avg: '$responseTime' },
          avgResolutionTime: { $avg: '$resolutionTime' },
        },
      },
      {
        $addFields: {
          resolutionRate: {
            $cond: [
              { $gt: ['$totalComplaints', 0] },
              { $multiply: [{ $divide: ['$resolved', '$totalComplaints'] }, 100] },
              0,
            ],
          },
        },
      },
      { $sort: { totalComplaints: -1 } },
    ]);

    // Heatmap data: complaint locations
    const heatmapData = await Complaint.aggregate([
      { $match: { createdAt: { $gte: daysAgo }, 'location.coordinates.lat': { $exists: true } } },
      {
        $project: {
          lat: '$location.coordinates.lat',
          lng: '$location.coordinates.lng',
          ward: 1,
          urgency: 1,
          status: 1,
        },
      },
    ]);

    // Bin overflow predictions per ward
    const binOverflow = await Dustbin.aggregate([
      { $group: { _id: '$location.ward', overflow: { $sum: { $cond: [{ $gte: ['$currentFillLevel', 80] }, 1, 0] } }, total: { $sum: 1 } } },
    ]);

    return sendSuccess(res, { wardStats, heatmapData, binOverflow });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/analytics/collection-efficiency
 * @desc    Collection efficiency metrics
 * @access  Private (admin, driver)
 */
const getCollectionEfficiency = async (req, res, next) => {
  try {
    const { period = '7' } = req.query;
    const daysAgo = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000);

    const routeEfficiency = await CollectionRoute.aggregate([
      { $match: { date: { $gte: daysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          totalRoutes: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          totalWaste: { $sum: '$totalWasteCollected' },
          totalFuel: { $sum: '$fuelConsumed' },
          totalDistance: { $sum: '$totalDistance' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const vehicleUtilization = await Vehicle.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    return sendSuccess(res, { routeEfficiency, vehicleUtilization });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/analytics/live
 * @desc    Live dashboard data (vehicles, complaints, bins)
 * @access  Private (admin)
 */
const getLiveData = async (req, res, next) => {
  try {
    const [activeVehicles, recentComplaints, overflowBins] = await Promise.all([
      Vehicle.find({ status: 'on_route', isActive: true })
        .populate('currentDriver', 'name phone')
        .select('vehicleNumber vehicleType currentLocation currentLoad fuelLevel currentDriver'),
      Complaint.find({ status: { $in: ['pending', 'assigned', 'in_progress'] } })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('citizen', 'name phone')
        .select('ticketId title urgency status ward location citizen createdAt'),
      Dustbin.find({ status: { $in: ['overflow', 'near_full'] } })
        .select('binId location currentFillLevel status type'),
    ]);

    return sendSuccess(res, { activeVehicles, recentComplaints, overflowBins });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/analytics/carbon
 * @desc    Carbon savings analytics
 * @access  Private
 */
const getCarbonAnalytics = async (req, res, next) => {
  try {
    const totalCarbonSaved = await User.aggregate([
      { $group: { _id: null, total: { $sum: '$carbonSaved' }, recycled: { $sum: '$totalRecycled' } } },
    ]);

    const monthlyCarbon = await CollectionRoute.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
          wasteSaved: { $sum: '$totalWasteCollected' },
          distance: { $sum: '$totalDistance' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]);

    return sendSuccess(res, {
      totalCarbonSaved: totalCarbonSaved[0]?.total || 0,
      totalRecycled: totalCarbonSaved[0]?.recycled || 0,
      monthlyCarbon,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getWardAnalytics,
  getCollectionEfficiency,
  getLiveData,
  getCarbonAnalytics,
};
