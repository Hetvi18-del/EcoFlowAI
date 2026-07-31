/**
 * Complaint Controller
 * Full CRUD + AI categorization + status management
 */
const Complaint = require('../models/Complaint.model');
const User = require('../models/User.model');
const Reward = require('../models/Reward.model');
const { createError, sendSuccess, paginate } = require('../utils/helpers');
const { analyzeComplaint, classifyWasteImage } = require('../services/ai/granite.service');
const logger = require('../utils/logger');
const path = require('path');

/**
 * @route   POST /api/complaints
 * @desc    Create new complaint with AI categorization
 * @access  Private (citizen)
 */
const createComplaint = async (req, res, next) => {
  try {
    const { title, description, category, ward, location, language = 'en', source = 'text' } = req.body;
    const io = req.app.get('io');

    // Handle uploaded images
    const images = req.files
      ? req.files.map((f) => ({ url: `/uploads/complaints/${f.filename}`, uploadedAt: new Date() }))
      : [];

    // AI-powered complaint analysis
    let aiMetadata = {};
    try {
      const aiResult = await analyzeComplaint({ title, description, category, ward, language });
      aiMetadata = {
        autoCategory: aiResult.category,
        autoUrgency: aiResult.urgency,
        sentimentScore: aiResult.sentiment,
        keywords: aiResult.keywords,
        wardDetected: aiResult.wardDetected,
        isDuplicate: aiResult.isDuplicate || false,
        duplicateOf: aiResult.duplicateOf || null,
      };
    } catch (aiErr) {
      logger.warn(`AI analysis failed for complaint: ${aiErr.message}`);
    }

    const ticketId = `ECF-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;
    const complaint = await Complaint.create({
      ticketId,
      citizen: req.user._id,
      title,
      description,
      category: aiMetadata.autoCategory || category,
      urgency: aiMetadata.autoUrgency || 'medium',
      ward: aiMetadata.wardDetected || ward,
      location: typeof location === 'string' ? JSON.parse(location) : location,
      images,
      source,
      language,
      aiMetadata,
      isEmergency: aiMetadata.autoUrgency === 'critical',
  });

    // Classify uploaded images with AI
    if (images.length > 0) {
      for (let i = 0; i < images.length; i++) {
        try {
          const imgPath = path.join(__dirname, '../../', images[i].url);
          const imgAnalysis = await classifyWasteImage(imgPath);
          complaint.images[i].aiAnalysis = imgAnalysis;
        } catch (imgErr) {
          logger.warn(`Image classification failed: ${imgErr.message}`);
        }
      }
      await complaint.save();
    }

    // Populate citizen info
    await complaint.populate('citizen', 'name email phone ward');

    // Award reward points for complaint submission
    await Reward.create({
      citizen: req.user._id,
      type: 'eco_activity',
      points: 5,
      description: 'Points for submitting a complaint',
      relatedComplaint: complaint._id,
    });
    await User.findByIdAndUpdate(req.user._id, { $inc: { rewardPoints: 5 } });

    // Notify admins via socket
    if (io) {
      io.to('admins').emit('new_complaint', {
        complaint: complaint.toObject(),
        timestamp: new Date(),
      });
      if (complaint.isEmergency) {
        io.to('admins').emit('emergency_alert', { complaint: complaint.toObject() });
      }
    }

    return sendSuccess(res, { complaint }, 'Complaint submitted successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/complaints
 * @desc    Get complaints (filtered by role)
 * @access  Private
 */
const getComplaints = async (req, res, next) => {
  try {
    const { page, limit, status, category, ward, urgency, search } = req.query;
    let query = {};

    // Role-based filtering
    if (req.user.role === 'citizen') {
      query.citizen = req.user._id;
    } else if (req.user.role === 'worker') {
      query.assignedTo = req.user._id;
    }

    if (status) query.status = status;
    if (category) query.category = category;
    if (ward) query.ward = ward;
    if (urgency) query.urgency = urgency;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { ticketId: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const result = await paginate(Complaint, query, {
      page, limit,
      sort: { createdAt: -1 },
    });

    const populated = await Complaint.populate(result.data, [
      { path: 'citizen', select: 'name email phone' },
      { path: 'assignedTo', select: 'name email phone role' },
    ]);

    return sendSuccess(res, { complaints: populated, ...result.pagination });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/complaints/:id
 * @access  Private
 */
const getComplaintById = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('citizen', 'name email phone ward address')
      .populate('assignedTo', 'name email phone role')
      .populate('statusHistory.updatedBy', 'name role');

    if (!complaint) return next(createError('Complaint not found', 404));

    if (
      req.user.role === 'citizen' &&
      complaint.citizen._id.toString() !== req.user._id.toString()
    ) {
      return next(createError('Access denied', 403));
    }

    return sendSuccess(res, { complaint });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/complaints/:id/status
 * @desc    Update complaint status (worker/admin)
 * @access  Private (worker, admin)
 */
const updateComplaintStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const io = req.app.get('io');

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return next(createError('Complaint not found', 404));

    const completionImages = req.files
      ? req.files.map((f) => `/uploads/completions/${f.filename}`)
      : [];

    complaint.status = status;
    complaint.statusHistory.push({
      status,
      updatedBy: req.user._id,
      note,
      timestamp: new Date(),
      images: completionImages,
    });

    if (status === 'resolved') {
      complaint.resolution = {
        note,
        images: completionImages,
        resolvedBy: req.user._id,
        resolvedAt: new Date(),
      };
      complaint.resolutionTime = Math.round((new Date() - complaint.createdAt) / 60000);
    }

    await complaint.save();

    // Emit socket event to citizen
    if (io) {
      io.to(`citizen_${complaint.citizen}`).emit('complaint_status_update', {
        ticketId: complaint.ticketId,
        status,
        note,
      });
    }

    // Award reward on resolution
    if (status === 'resolved') {
      await User.findByIdAndUpdate(complaint.citizen, { $inc: { rewardPoints: 20 } });
      await Reward.create({
        citizen: complaint.citizen,
        type: 'complaint_resolved',
        points: 20,
        description: `Complaint ${complaint.ticketId} resolved`,
        relatedComplaint: complaint._id,
      });
    }

    await complaint.populate('assignedTo', 'name email phone role');
    return sendSuccess(res, { complaint }, 'Complaint status updated');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/complaints/:id/assign
 * @desc    Assign complaint to worker
 * @access  Private (admin)
 */
const assignComplaint = async (req, res, next) => {
  try {
    const { workerId, department } = req.body;

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return next(createError('Complaint not found', 404));

    complaint.assignedTo = workerId;
    complaint.assignedDepartment = department;
    complaint.status = 'assigned';
    complaint.statusHistory.push({
      status: 'assigned',
      updatedBy: req.user._id,
      note: `Assigned to worker and department: ${department}`,
    });
    await complaint.save();

    // Emit socket to worker
    const io = req.app.get('io');
    if (io) {
      io.to(`worker_${workerId}`).emit('complaint_assigned', { complaint: complaint.toObject() });
    }

    return sendSuccess(res, { complaint }, 'Complaint assigned successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/complaints/:id/feedback
 * @access  Private (citizen)
 */
const submitFeedback = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return next(createError('Complaint not found', 404));

    if (complaint.citizen.toString() !== req.user._id.toString()) {
      return next(createError('You can only rate your own complaints', 403));
    }

    complaint.feedback = { rating, comment, submittedAt: new Date() };
    await complaint.save();

    return sendSuccess(res, { complaint }, 'Feedback submitted. Thank you!');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/complaints/stats/overview
 * @access  Private (admin, worker)
 */
const getComplaintStats = async (req, res, next) => {
  try {
    const { ward, period = '30' } = req.query;
    const daysAgo = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000);

    let matchQuery = { createdAt: { $gte: daysAgo } };
    if (ward) matchQuery.ward = ward;

    const [statusStats, categoryStats, urgencyStats, daily] = await Promise.all([
      Complaint.aggregate([{ $match: matchQuery }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $match: matchQuery }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $match: matchQuery }, { $group: { _id: '$urgency', count: { $sum: 1 } } }]),
      Complaint.aggregate([
        { $match: matchQuery },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const totalComplaints = await Complaint.countDocuments(matchQuery);
    const avgResolutionTime = await Complaint.aggregate([
      { $match: { ...matchQuery, resolutionTime: { $exists: true, $ne: null } } },
      { $group: { _id: null, avg: { $avg: '$resolutionTime' } } },
    ]);

    return sendSuccess(res, {
      totalComplaints,
      statusStats: Object.fromEntries(statusStats.map((s) => [s._id, s.count])),
      categoryStats: Object.fromEntries(categoryStats.map((s) => [s._id, s.count])),
      urgencyStats: Object.fromEntries(urgencyStats.map((s) => [s._id, s.count])),
      dailyTrend: daily,
      avgResolutionTime: avgResolutionTime[0]?.avg ? Math.round(avgResolutionTime[0].avg) : null,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
  assignComplaint,
  submitFeedback,
  getComplaintStats,
};
