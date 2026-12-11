const bcrypt = require('bcryptjs');
const Employee = require('../models/Employee');
const OnboardingTask = require('../models/OnboardingTask');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const ApiError = require('../utils/apiError');
const { SALT_ROUNDS, sanitizeEmployee } = require('./authService');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listEmployees(currentUser, filters = {}) {
  const query = {};

  if (currentUser.role === 'MANAGER') {
    query.managerId = currentUser._id;
  } else if (currentUser.role !== 'ADMIN') {
    throw new ApiError(403, 'Access denied. Only Admins and Managers can list employees.');
  }

  if (filters.search) {
    const regex = new RegExp(escapeRegex(filters.search.trim()), 'i');
    query.$or = [
      { name: regex },
      { email: regex },
      { employeeId: regex },
      { department: regex },
    ];
  }

  if (filters.status) {
    query.onboardingStatus = filters.status;
  }

  if (filters.department) {
    query.department = new RegExp(`^${escapeRegex(filters.department.trim())}$`, 'i');
  }

  if (filters.role) {
    query.role = filters.role;
  }

  const employees = await Employee.find(query)
    .select('-passwordHash')
    .populate('managerId', 'name email employeeId')
    .sort({ createdAt: -1 });

  return employees;
}

async function listManagers() {
  return Employee.find({ role: { $in: ['MANAGER', 'ADMIN'] } })
    .select('_id employeeId name email department designation role')
    .sort({ name: 1 });
}

async function getEmployeeById(currentUser, targetId) {
  const employee = await Employee.findById(targetId)
    .select('-passwordHash')
    .populate('managerId', 'name email employeeId department designation');

  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  const isSelf = employee._id.toString() === currentUser._id.toString();
  const isAssignedManager =
    currentUser.role === 'MANAGER' &&
    employee.managerId &&
    employee.managerId._id.toString() === currentUser._id.toString();

  if (currentUser.role !== 'ADMIN' && !isSelf && !isAssignedManager) {
    throw new ApiError(403, 'Access denied. You cannot view another employee’s private record.');
  }

  return employee;
}

async function createEmployee(payload) {
  const {
    employeeId,
    name,
    email,
    department,
    designation,
    joiningDate,
    managerId,
    role,
    password,
    onboardingStatus,
  } = payload;

  if (!password || String(password).length < 6) {
    throw new ApiError(400, 'Initial password must be at least 6 characters long.');
  }

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedEmpId = String(employeeId || '').trim().toUpperCase();

  const existing = await Employee.findOne({
    $or: [{ email: normalizedEmail }, { employeeId: normalizedEmpId }],
  });
  if (existing) {
    throw new ApiError(409, 'An employee with that email or Employee ID already exists.');
  }

  if (managerId) {
    const managerExists = await Employee.findById(managerId);
    if (!managerExists) {
      throw new ApiError(400, 'Selected manager does not exist.');
    }
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const created = await Employee.create({
    employeeId: normalizedEmpId,
    name,
    email: normalizedEmail,
    department,
    designation,
    joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
    managerId: managerId || null,
    role: role || 'EMPLOYEE',
    passwordHash,
    onboardingStatus: onboardingStatus || 'NOT_STARTED',
  });

  const populated = await Employee.findById(created._id)
    .select('-passwordHash')
    .populate('managerId', 'name email employeeId');

  return sanitizeEmployee(populated);
}

async function updateEmployee(targetId, payload) {
  const employee = await Employee.findById(targetId).select('+passwordHash');
  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  const updatableFields = [
    'employeeId',
    'name',
    'email',
    'department',
    'designation',
    'joiningDate',
    'role',
    'onboardingStatus',
  ];

  for (const field of updatableFields) {
    if (payload[field] !== undefined) {
      if (field === 'email') {
        employee.email = String(payload.email).trim().toLowerCase();
      } else if (field === 'employeeId') {
        employee.employeeId = String(payload.employeeId).trim().toUpperCase();
      } else if (field === 'joiningDate') {
        employee.joiningDate = new Date(payload.joiningDate);
      } else {
        employee[field] = payload[field];
      }
    }
  }

  if (payload.managerId !== undefined) {
    if (!payload.managerId) {
      employee.managerId = null;
    } else {
      if (String(payload.managerId) === String(targetId)) {
        throw new ApiError(400, 'An employee cannot be assigned as their own manager.');
      }
      const manager = await Employee.findById(payload.managerId);
      if (!manager) {
        throw new ApiError(400, 'Selected manager does not exist.');
      }
      employee.managerId = payload.managerId;
    }
  }

  if (payload.password) {
    if (String(payload.password).length < 6) {
      throw new ApiError(400, 'Password must be at least 6 characters long.');
    }
    employee.passwordHash = await bcrypt.hash(payload.password, SALT_ROUNDS);
  }

  await employee.save();

  return Employee.findById(employee._id)
    .select('-passwordHash')
    .populate('managerId', 'name email employeeId');
}

async function deleteEmployee(currentUser, targetId) {
  if (String(currentUser._id) === String(targetId)) {
    throw new ApiError(400, 'You cannot delete your own account.');
  }

  const employee = await Employee.findById(targetId);
  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  // Clean up tasks and question history owned by this employee
  await OnboardingTask.deleteMany({ employeeId: employee._id });
  const conversations = await Conversation.find({ employeeId: employee._id }).select('_id');
  const convIds = conversations.map((c) => c._id);
  if (convIds.length > 0) {
    await Message.deleteMany({ conversationId: { $in: convIds } });
    await Conversation.deleteMany({ _id: { $in: convIds } });
  }
  await Employee.updateMany({ managerId: employee._id }, { $set: { managerId: null } });
  await employee.deleteOne();

  return { message: 'Employee deleted successfully.' };
}

module.exports = {
  listEmployees,
  listManagers,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
