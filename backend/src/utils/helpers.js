/**
 * Utility Helper Functions
 */
const jwt = require('jsonwebtoken');

/**
 * Create a standardized error object
 */
const createError = (message, statusCode = 500) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Send success response
 */
const sendSuccess = (res, data = {}, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...data,
  });
};

/**
 * Generate JWT access token
 */
const generateAccessToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * Generate JWT refresh token
 */
const generateRefreshToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
};

/**
 * Generate 6-digit OTP
 */
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // km
};

/**
 * Dijkstra's Algorithm for Route Optimization
 * Finds the shortest path between nodes (bins/stops)
 */
const dijkstra = (graph, startNode) => {
  const distances = {};
  const visited = new Set();
  const previous = {};

  // Initialize distances
  Object.keys(graph).forEach((node) => {
    distances[node] = Infinity;
    previous[node] = null;
  });
  distances[startNode] = 0;

  while (true) {
    // Find unvisited node with minimum distance
    let minNode = null;
    let minDist = Infinity;
    Object.keys(distances).forEach((node) => {
      if (!visited.has(node) && distances[node] < minDist) {
        minDist = distances[node];
        minNode = node;
      }
    });

    if (!minNode || minDist === Infinity) break;

    visited.add(minNode);

    if (graph[minNode]) {
      Object.entries(graph[minNode]).forEach(([neighbor, weight]) => {
        if (!visited.has(neighbor)) {
          const newDist = distances[minNode] + weight;
          if (newDist < distances[neighbor]) {
            distances[neighbor] = newDist;
            previous[neighbor] = minNode;
          }
        }
      });
    }
  }

  return { distances, previous };
};

/**
 * Build optimized route order from stops using greedy nearest-neighbor
 * @param {Array} stops - Array of {id, lat, lng, fillLevel}
 * @param {Object} startCoords - {lat, lng}
 */
const buildOptimizedRoute = (stops, startCoords) => {
  if (!stops || stops.length === 0) return [];

  const unvisited = [...stops];
  const route = [];
  let currentLat = startCoords.lat;
  let currentLng = startCoords.lng;

  while (unvisited.length > 0) {
    // Prioritize high fill-level bins (weight: fill level * 2 + proximity)
    let bestIdx = 0;
    let bestScore = -Infinity;

    unvisited.forEach((stop, idx) => {
      const dist = calculateDistance(currentLat, currentLng, stop.lat, stop.lng);
      const fillWeight = (stop.fillLevel || 50) * 2;
      const distPenalty = dist * 10;
      const score = fillWeight - distPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });

    const nearest = unvisited.splice(bestIdx, 1)[0];
    route.push(nearest);
    currentLat = nearest.lat;
    currentLng = nearest.lng;
  }

  return route;
};

/**
 * Calculate carbon saved based on waste collected
 * @param {number} wasteKg - waste in kg
 * @param {string} wasteType - type of waste
 */
const calculateCarbonSaved = (wasteKg, wasteType = 'general') => {
  const carbonFactors = {
    plastic: 2.5,   // kg CO2 per kg waste
    paper: 1.1,
    glass: 0.3,
    metal: 9.0,
    organic: 0.5,
    general: 0.8,
  };
  const factor = carbonFactors[wasteType] || carbonFactors.general;
  return (wasteKg * factor).toFixed(2);
};

/**
 * Paginate mongoose query results
 */
const paginate = async (Model, query = {}, options = {}) => {
  const page = parseInt(options.page) || 1;
  const limit = parseInt(options.limit) || 10;
  const skip = (page - 1) * limit;
  const sort = options.sort || { createdAt: -1 };

  const [data, total] = await Promise.all([
    Model.find(query).sort(sort).skip(skip).limit(limit).lean(),
    Model.countDocuments(query),
  ]);

  return {
    data,
    pagination: {
      current: page,
      total: Math.ceil(total / limit),
      count: data.length,
      totalRecords: total,
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    },
  };
};

module.exports = {
  createError,
  sendSuccess,
  generateAccessToken,
  generateRefreshToken,
  generateOTP,
  calculateDistance,
  dijkstra,
  buildOptimizedRoute,
  calculateCarbonSaved,
  paginate,
};
