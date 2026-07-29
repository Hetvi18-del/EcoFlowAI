/**
 * JWT Utility Helpers
 */
const jwt = require('jsonwebtoken');

const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const signRefreshToken = (id) =>
  jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });

const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

const verifyRefreshToken = (token) =>
  jwt.verify(token, process.env.JWT_REFRESH_SECRET);

const sendTokenResponse = (user, statusCode, res) => {
  const token = signToken(user._id, user.role);
  const refreshToken = signRefreshToken(user._id);

  res.status(statusCode).json({
    success: true,
    token,
    refreshToken,
    user: user.toPublicJSON(),
  });
};

module.exports = { signToken, signRefreshToken, verifyToken, verifyRefreshToken, sendTokenResponse };
