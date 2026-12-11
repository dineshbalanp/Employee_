const jwt = require('jsonwebtoken');
const Employee = require('../models/Employee');
const env = require('../config/env');
const ApiError = require('../utils/apiError');

/**
 * Verify JWT Bearer token and attach the authenticated Employee document to req.user.
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. Please provide a Bearer token.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is missing.');
    }

    if (!env.jwtSecret) {
      throw new ApiError(500, 'Server authentication configuration is incomplete.');
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const employee = await Employee.findById(decoded.id).select('-passwordHash');
    if (!employee) {
      throw new ApiError(401, 'User account associated with this token no longer exists.');
    }

    req.user = employee;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Invalid or expired authentication token.'));
    }
    return next(error);
  }
}

module.exports = { protect };
