/**
 * AI Routes
 * IBM Granite AI endpoints: chat, classify, analyze, predict
 */
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadWasteImage } = require('../middleware/upload.middleware');
const {
  chat,
  classifyWasteImage,
  analyzeComplaint,
  getSegregationSuggestions,
  generateWardPredictions,
  detectIllegalDumping,
  calculateCarbonFootprint,
  generateMunicipalSummary,
  predictBinOverflow,
} = require('../services/ai/granite.service');
const { sendSuccess, createError } = require('../utils/helpers');
const path = require('path');

/**
 * POST /api/ai/chat
 * AI Chatbot (IBM Granite)
 */
router.post('/chat', protect, async (req, res, next) => {
  try {
    const { message, conversationHistory = [], language = 'en' } = req.body;
    if (!message) return next(createError('Message is required', 400));

    const response = await chat(message, conversationHistory, language);
    return sendSuccess(res, { response, language });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/classify-waste
 * Classify waste image using IBM Granite Vision
 */
router.post('/classify-waste', protect, uploadWasteImage, async (req, res, next) => {
  try {
    if (!req.file) return next(createError('Please upload a waste image', 400));

    const imagePath = path.join(__dirname, '../../uploads/waste-images', req.file.filename);
    const classification = await classifyWasteImage(imagePath);

    return sendSuccess(res, {
      classification,
      imageUrl: `/uploads/waste-images/${req.file.filename}`,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/segregation-advice
 * Get waste segregation guidance
 */
router.post('/segregation-advice', protect, async (req, res, next) => {
  try {
    const { wasteType, language = 'en' } = req.body;
    if (!wasteType) return next(createError('Waste type is required', 400));

    const advice = await getSegregationSuggestions(wasteType, language);
    return sendSuccess(res, { advice });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/analyze-complaint
 * Analyze a complaint text with AI
 */
router.post('/analyze-complaint', protect, async (req, res, next) => {
  try {
    const { title, description, category, ward, language = 'en' } = req.body;
    const analysis = await analyzeComplaint({ title, description, category, ward, language });
    return sendSuccess(res, { analysis });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/ward-predictions
 * Generate AI ward analytics predictions (admin)
 */
router.post('/ward-predictions', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { wardData } = req.body;
    const predictions = await generateWardPredictions(wardData);
    return sendSuccess(res, { predictions });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/detect-illegal-dumping
 * Detect illegal dumping from image
 */
router.post('/detect-illegal-dumping', protect, uploadWasteImage, async (req, res, next) => {
  try {
    if (!req.file) return next(createError('Image is required', 400));
    const imagePath = path.join(__dirname, '../../uploads/waste-images', req.file.filename);
    const result = await detectIllegalDumping(imagePath);
    return sendSuccess(res, { result, imageUrl: `/uploads/waste-images/${req.file.filename}` });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/ai/carbon-calculator
 * Calculate carbon savings
 */
router.post('/carbon-calculator', protect, async (req, res, next) => {
  try {
    const { wasteData } = req.body;
    if (!wasteData || !Array.isArray(wasteData)) {
      return next(createError('wasteData array is required', 400));
    }
    const result = await calculateCarbonFootprint(wasteData);
    return sendSuccess(res, { result });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/ai/municipal-summary
 * Generate AI summary for municipal officers (admin)
 */
router.get('/municipal-summary', protect, authorize('admin'), async (req, res, next) => {
  try {
    const Complaint = require('../models/Complaint.model');
    const Vehicle = require('../models/Vehicle.model');
    const Dustbin = require('../models/Dustbin.model');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [complaints, vehicles, bins] = await Promise.all([
      Complaint.aggregate([
        { $match: { createdAt: { $gte: today } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Vehicle.countDocuments({ status: 'on_route' }),
      Dustbin.countDocuments({ status: { $in: ['overflow', 'near_full'] } }),
    ]);

    const stats = { complaints, activeVehicles: vehicles, overflowBins: bins, date: today.toDateString() };
    const summary = await generateMunicipalSummary(stats);
    return sendSuccess(res, { summary, stats });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
