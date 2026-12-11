const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Employee = require('../models/Employee');
const env = require('../config/env');
const ApiError = require('../utils/apiError');

const SALT_ROUNDS = 10;

function generateToken(employee) {
  if (!env.jwtSecret) {
    throw new ApiError(500, 'JWT_SECRET is not configured on the server.');
  }

  return jwt.sign(
    { id: employee._id.toString(), role: employee.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function sanitizeEmployee(employeeDoc) {
  const obj = employeeDoc.toObject ? employeeDoc.toObject() : { ...employeeDoc };
  delete obj.passwordHash;
  return obj;
}

/**
 * Register a new employee account (public signup always creates EMPLOYEE role).
 */
async function registerEmployee(payload) {
  const {
    employeeId,
    name,
    email,
    department,
    designation,
    joiningDate,
    password,
  } = payload;

  if (!password || String(password).length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedEmpId = String(employeeId || '').trim().toUpperCase();

  const existing = await Employee.findOne({
    $or: [{ email: normalizedEmail }, { employeeId: normalizedEmpId }],
  });
  if (existing) {
    throw new ApiError(409, 'An employee with that email or Employee ID already exists.');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const employee = await Employee.create({
    employeeId: normalizedEmpId,
    name,
    email: normalizedEmail,
    department,
    designation,
    joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
    role: 'EMPLOYEE',
    passwordHash,
    onboardingStatus: 'NOT_STARTED',
  });

  const token = generateToken(employee);
  return {
    token,
    user: sanitizeEmployee(employee),
  };
}

/**
 * Authenticate an employee by email and password.
 */
async function loginEmployee({ email, password }) {
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const employee = await Employee.findOne({ email: normalizedEmail })
    .select('+passwordHash')
    .populate('managerId', 'name email employeeId');

  if (!employee) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await bcrypt.compare(password, employee.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = generateToken(employee);
  return {
    token,
    user: sanitizeEmployee(employee),
  };
}

async function getCurrentProfile(userId) {
  const employee = await Employee.findById(userId)
    .select('-passwordHash')
    .populate('managerId', 'name email employeeId department designation');

  if (!employee) {
    throw new ApiError(404, 'Employee profile not found.');
  }

  return employee;
}

async function changePassword(userId, { currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current password and new password are required.');
  }
  if (String(newPassword).length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters long.');
  }

  const employee = await Employee.findById(userId).select('+passwordHash');
  if (!employee) {
    throw new ApiError(404, 'Employee account not found.');
  }

  const isMatch = await bcrypt.compare(currentPassword, employee.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  employee.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await employee.save();

  return { message: 'Password updated successfully.' };
}

module.exports = {
  SALT_ROUNDS,
  generateToken,
  sanitizeEmployee,
  registerEmployee,
  loginEmployee,
  getCurrentProfile,
  changePassword,
};
