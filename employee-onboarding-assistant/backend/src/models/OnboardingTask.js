const mongoose = require('mongoose');

const TASK_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

const onboardingTaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [2, 'Task title must be at least 2 characters'],
      maxlength: [150, 'Task title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Assigned employee is required'],
      index: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Assigner is required'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Task status must be PENDING, IN_PROGRESS, or COMPLETED',
      },
      default: 'PENDING',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

onboardingTaskSchema.index({ employeeId: 1, status: 1 });
onboardingTaskSchema.index({ dueDate: 1, status: 1 });

const OnboardingTask = mongoose.model('OnboardingTask', onboardingTaskSchema);

module.exports = OnboardingTask;
module.exports.TASK_STATUSES = TASK_STATUSES;
