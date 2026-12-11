const OnboardingTask = require('../models/OnboardingTask');
const Employee = require('../models/Employee');
const ApiError = require('../utils/apiError');

const DEFAULT_CHECKLIST_TEMPLATES = [
  {
    title: 'Complete employee information form',
    description: 'Verify personal details, emergency contacts, and banking information.',
    daysAfterJoin: 1,
  },
  {
    title: 'Submit required documents',
    description: 'Upload government ID, academic certificates, and signed offer letter.',
    daysAfterJoin: 2,
  },
  {
    title: 'Complete HR orientation',
    description: 'Attend HR welcome session covering benefits, payroll, and workplace culture.',
    daysAfterJoin: 3,
  },
  {
    title: 'Read company policies',
    description: 'Review the Employee Handbook, leave policy, and code of conduct.',
    daysAfterJoin: 4,
  },
  {
    title: 'Set up company email',
    description: 'Activate official email account, calendar, and two-factor authentication.',
    daysAfterJoin: 2,
  },
  {
    title: 'Configure laptop and software',
    description: 'Install required development tools, VPN, and communication apps.',
    daysAfterJoin: 3,
  },
  {
    title: 'Attend team introduction',
    description: 'Meet your reporting manager and team members for project walkthrough.',
    daysAfterJoin: 5,
  },
  {
    title: 'Complete security training',
    description: 'Finish mandatory information security and data privacy awareness module.',
    daysAfterJoin: 7,
  },
];

/**
 * Recalculate an employee's onboardingStatus based on their actual task statuses.
 */
async function syncEmployeeOnboardingStatus(employeeId) {
  const tasks = await OnboardingTask.find({ employeeId });
  if (tasks.length === 0) {
    await Employee.findByIdAndUpdate(employeeId, { onboardingStatus: 'NOT_STARTED' });
    return 'NOT_STARTED';
  }

  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;
  const inProgressCount = tasks.filter((t) => t.status === 'IN_PROGRESS').length;

  let nextStatus = 'NOT_STARTED';
  if (completedCount === tasks.length) {
    nextStatus = 'COMPLETED';
  } else if (completedCount > 0 || inProgressCount > 0) {
    nextStatus = 'IN_PROGRESS';
  }

  await Employee.findByIdAndUpdate(employeeId, { onboardingStatus: nextStatus });
  return nextStatus;
}

async function listTasks(currentUser, filters = {}) {
  const query = {};

  if (currentUser.role === 'EMPLOYEE') {
    query.employeeId = currentUser._id;
  } else if (currentUser.role === 'MANAGER') {
    const managedEmployees = await Employee.find({ managerId: currentUser._id }).select('_id');
    const allowedIds = managedEmployees.map((e) => e._id.toString());

    if (filters.employeeId) {
      if (!allowedIds.includes(String(filters.employeeId))) {
        throw new ApiError(403, 'Access denied. You can only view tasks for your assigned employees.');
      }
      query.employeeId = filters.employeeId;
    } else {
      query.employeeId = { $in: allowedIds };
    }
  } else if (filters.employeeId) {
    query.employeeId = filters.employeeId;
  }

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.overdue === 'true') {
    query.status = { $ne: 'COMPLETED' };
    query.dueDate = { $lt: new Date() };
  }

  return OnboardingTask.find(query)
    .populate('employeeId', 'employeeId name email department designation onboardingStatus')
    .populate('assignedBy', 'name email role')
    .sort({ dueDate: 1, createdAt: -1 });
}

async function createTask(currentUser, payload) {
  const { title, description, employeeId, dueDate, status } = payload;

  const employee = await Employee.findById(employeeId);
  if (!employee) {
    throw new ApiError(404, 'Target employee not found.');
  }

  if (!dueDate) {
    throw new ApiError(400, 'Due date is required.');
  }

  const taskStatus = status || 'PENDING';
  const task = await OnboardingTask.create({
    title,
    description: description || '',
    employeeId,
    assignedBy: currentUser._id,
    dueDate: new Date(dueDate),
    status: taskStatus,
    completedAt: taskStatus === 'COMPLETED' ? new Date() : null,
  });

  await syncEmployeeOnboardingStatus(employeeId);

  return OnboardingTask.findById(task._id)
    .populate('employeeId', 'employeeId name email department designation onboardingStatus')
    .populate('assignedBy', 'name email role');
}

async function assignDefaultChecklist(currentUser, employeeId) {
  const employee = await Employee.findById(employeeId);
  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  const baseDate = employee.joiningDate ? new Date(employee.joiningDate) : new Date();
  const docs = DEFAULT_CHECKLIST_TEMPLATES.map((tpl) => {
    const due = new Date(baseDate);
    due.setDate(due.getDate() + tpl.daysAfterJoin);
    return {
      title: tpl.title,
      description: tpl.description,
      employeeId: employee._id,
      assignedBy: currentUser._id,
      dueDate: due,
      status: 'PENDING',
      completedAt: null,
    };
  });

  const created = await OnboardingTask.insertMany(docs);
  await syncEmployeeOnboardingStatus(employee._id);
  return created;
}

async function updateTask(currentUser, taskId, payload) {
  const task = await OnboardingTask.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Onboarding task not found.');
  }

  if (currentUser.role === 'EMPLOYEE') {
    if (task.employeeId.toString() !== currentUser._id.toString()) {
      throw new ApiError(403, 'Access denied. You can only update your own assigned tasks.');
    }

    const forbiddenFields = ['title', 'description', 'employeeId', 'dueDate', 'assignedBy'];
    const attemptedRestricted = forbiddenFields.some((f) => payload[f] !== undefined);
    if (attemptedRestricted) {
      throw new ApiError(403, 'Employees can only update task status.');
    }

    if (!payload.status) {
      throw new ApiError(400, 'Task status is required.');
    }

    task.status = payload.status;
    task.completedAt = payload.status === 'COMPLETED' ? new Date() : null;
  } else if (currentUser.role === 'ADMIN') {
    if (payload.title !== undefined) task.title = payload.title;
    if (payload.description !== undefined) task.description = payload.description;
    if (payload.dueDate !== undefined) task.dueDate = new Date(payload.dueDate);
    if (payload.employeeId !== undefined) {
      const targetEmployee = await Employee.findById(payload.employeeId);
      if (!targetEmployee) {
        throw new ApiError(404, 'Assigned employee not found.');
      }
      task.employeeId = payload.employeeId;
    }
    if (payload.status !== undefined) {
      task.status = payload.status;
      task.completedAt = payload.status === 'COMPLETED' ? task.completedAt || new Date() : null;
    }
  } else {
    throw new ApiError(403, 'Managers have read-only access to onboarding tasks.');
  }

  await task.save();
  await syncEmployeeOnboardingStatus(task.employeeId);

  return OnboardingTask.findById(task._id)
    .populate('employeeId', 'employeeId name email department designation onboardingStatus')
    .populate('assignedBy', 'name email role');
}

async function deleteTask(taskId) {
  const task = await OnboardingTask.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Onboarding task not found.');
  }

  const employeeId = task.employeeId;
  await task.deleteOne();
  await syncEmployeeOnboardingStatus(employeeId);

  return { message: 'Onboarding task deleted successfully.' };
}

module.exports = {
  DEFAULT_CHECKLIST_TEMPLATES,
  syncEmployeeOnboardingStatus,
  listTasks,
  createTask,
  assignDefaultChecklist,
  updateTask,
  deleteTask,
};
