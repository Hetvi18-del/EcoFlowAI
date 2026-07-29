/**
 * Analytics Routes
 */
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/auth.middleware');
const {
  getDashboardStats,
  getWardAnalytics,
  getCollectionEfficiency,
  getLiveData,
  getCarbonAnalytics,
} = require('../controllers/analytics.controller');

router.use(protect);

router.get('/dashboard', restrictTo('admin'), getDashboardStats);
router.get('/ward', restrictTo('admin'), getWardAnalytics);
router.get('/collection-efficiency', restrictTo('admin', 'driver'), getCollectionEfficiency);
router.get('/live', restrictTo('admin'), getLiveData);
router.get('/carbon', getCarbonAnalytics);

module.exports = router;
