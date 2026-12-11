const mongoose = require('mongoose');

const ROLES = ['ADMIN', 'MANAGER', 'EMPLOYEE'];
const ONBOARDING_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'];

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Employee ID cannot exceed 30 characters'],
    },
    name: {
      type: String,
      required: [true, 'Employee name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [80, 'Department cannot exceed 80 characters'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      trim: true,
      maxlength: [80, 'Designation cannot exceed 80 characters'],
    },
    joiningDate: {
      type: Date,
      required: [true, 'Joining date is required'],
    },
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    role: {
      type: String,
      enum: {
        values: ROLES,
        message: 'Role must be ADMIN, MANAGER, or EMPLOYEE',
      },
      default: 'EMPLOYEE',
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    onboardingStatus: {
      type: String,
      enum: {
        values: ONBOARDING_STATUSES,
        message: 'Onboarding status must be NOT_STARTED, IN_PROGRESS, or COMPLETED',
      },
      default: 'NOT_STARTED',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

employeeSchema.index({ managerId: 1 });
employeeSchema.index({ role: 1, onboardingStatus: 1 });
employeeSchema.index({ name: 'text', email: 'text', department: 'text' });

const Employee = mongoose.model('Employee', employeeSchema);

module.exports = Employee;
module.exports.ROLES = ROLES;
module.exports.ONBOARDING_STATUSES = ONBOARDING_STATUSES;
