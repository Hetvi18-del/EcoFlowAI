/**
 * Socket.io Handler
 * Real-time events for:
 * - Vehicle location updates
 * - Complaint status changes
 * - Bin overflow alerts
 * - Live notifications
 * - Emergency alerts
 */
const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const logger = require('../utils/logger');

const initSocket = (server) => {
  const io = socketIO(server, {
    cors: {
      origin: [
        process.env.FRONTEND_URL || 'http://localhost:3000',
        'http://localhost:5173',
      ],
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // ─── Authentication middleware for sockets ────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

      if (!token) {
        // Allow unauthenticated for public channels
        socket.user = null;
        return next();
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('name role ward isActive');

      if (!user || !user.isActive) {
        socket.user = null;
        return next();
      }

      socket.user = user;
      next();
    } catch (err) {
      socket.user = null;
      next(); // Don't block connection on auth error
    }
  });

  // ─── Connection Handler ────────────────────────────────────────────────────
  io.on('connection', (socket) => {
    const user = socket.user;
    logger.info(`Socket connected: ${socket.id} ${user ? `[${user.role}: ${user.name}]` : '[Guest]'}`);

    // Join role-based rooms
    if (user) {
      socket.join(`user_${user._id}`);
      socket.join(user.role === 'admin' ? 'admins' : `${user.role}s`);
      socket.join(`citizen_${user._id}`); // For citizen-specific events

      if (user.ward) {
        socket.join(`ward_${user.ward}`);
      }

      // Send current online status
      socket.emit('connected', {
        message: `Welcome, ${user.name}!`,
        role: user.role,
        timestamp: new Date(),
      });
    }

    // ── Vehicle Location Update (Driver sends) ────────────────────────────
    socket.on('driver:update_location', async (data) => {
      try {
        const { vehicleId, lat, lng } = data;
        if (!vehicleId || lat === undefined || lng === undefined) return;

        // Broadcast to all admins and citizens tracking
        io.to('admins').emit('vehicle_location_update', {
          vehicleId,
          coordinates: { lat, lng },
          driverId: user?._id,
          driverName: user?.name,
          timestamp: new Date(),
        });

        // Also broadcast to citizens in the vehicle's ward
        if (user?.ward) {
          io.to(`ward_${user.ward}`).emit('vehicle_location_update', {
            vehicleId,
            coordinates: { lat, lng },
            timestamp: new Date(),
          });
        }
      } catch (err) {
        logger.error(`Socket driver:update_location error: ${err.message}`);
      }
    });

    // ── Route Started (Driver) ─────────────────────────────────────────────
    socket.on('driver:route_started', (data) => {
      io.to('admins').emit('route_started', {
        ...data,
        driverId: user?._id,
        timestamp: new Date(),
      });
    });

    // ── Stop Completed (Driver) ────────────────────────────────────────────
    socket.on('driver:stop_completed', (data) => {
      io.to('admins').emit('stop_completed', { ...data, timestamp: new Date() });
    });

    // ── Complaint Status Update (Worker/Admin) ─────────────────────────────
    socket.on('complaint:status_update', (data) => {
      const { citizenId, ticketId, status, note } = data;
      // Notify the specific citizen
      io.to(`citizen_${citizenId}`).emit('complaint_status_update', {
        ticketId,
        status,
        note,
        timestamp: new Date(),
      });
      io.to('admins').emit('complaint_status_update', data);
    });

    // ── Bin Overflow Alert ─────────────────────────────────────────────────
    socket.on('bin:overflow', (data) => {
      io.to('admins').emit('bin_overflow_alert', { ...data, timestamp: new Date() });
      io.to('drivers').emit('bin_overflow_alert', data);
    });

    // ── Emergency Alert ────────────────────────────────────────────────────
    socket.on('emergency:alert', (data) => {
      io.emit('emergency_alert', {
        ...data,
        reportedBy: user?._id,
        timestamp: new Date(),
      });
    });

    // ── AI Chat (typing indicator) ─────────────────────────────────────────
    socket.on('chat:typing', (data) => {
      socket.broadcast.emit('chat:user_typing', { userId: user?._id, ...data });
    });

    // ── Disconnect ─────────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} [${reason}]`);
      if (user) {
        io.to('admins').emit('user_offline', { userId: user._id, timestamp: new Date() });
      }
    });

    // ── Error Handler ──────────────────────────────────────────────────────
    socket.on('error', (err) => {
      logger.error(`Socket error on ${socket.id}: ${err.message}`);
    });
  });

  // Broadcast live stats every 30 seconds to admins
  setInterval(async () => {
    try {
      const Vehicle = require('../models/Vehicle.model');
      const Complaint = require('../models/Complaint.model');

      const [liveVehicles, pendingComplaints] = await Promise.all([
        Vehicle.countDocuments({ status: 'on_route' }),
        Complaint.countDocuments({ status: { $in: ['pending', 'assigned'] } }),
      ]);

      io.to('admins').emit('live_stats', {
        liveVehicles,
        pendingComplaints,
        timestamp: new Date(),
      });
    } catch (_) {}
  }, 30000);

  logger.info('Socket.io initialized');
  return io;
};

module.exports = initSocket;
