const Employee = require('../models/Employee');
const OnboardingTask = require('../models/OnboardingTask');
const ApiError = require('../utils/apiError');

/**
 * Pure calculation helper for a list of tasks (easy to unit test).
 */
function calculateProgressMetrics(tasks, now = new Date()) {
  const totalTasks = tasks.length;
  let completedTasks = 0;
  let pendingTasks = 0;
  let inProgressTasks = 0;
  let overdueTasks = 0;

  for (const task of tasks) {
    if (task.status === 'COMPLETED') {
      completedTasks += 1;
    } else {
      pendingTasks += 1;
      if (task.status === 'IN_PROGRESS') {
        inProgressTasks += 1;
      }
      if (task.dueDate && new Date(task.dueDate) < now) {
        overdueTasks += 1;
      }
    }
  }

  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  let derivedStatus = 'NOT_STARTED';
  if (totalTasks > 0 && completedTasks === totalTasks) {
    derivedStatus = 'COMPLETED';
  } else if (completedTasks > 0 || inProgressTasks > 0) {
    derivedStatus = 'IN_PROGRESS';
  }

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    overdueTasks,
    completionPercentage,
    derivedStatus,
  };
}

async function getProgressForEmployees(currentUser) {
  const employeeQuery = {};

  if (currentUser.role === 'EMPLOYEE') {
    employeeQuery._id = currentUser._id;
  } else if (currentUser.role === 'MANAGER') {
    employeeQuery.managerId = currentUser._id;
  }

  const employees = await Employee.find(employeeQuery)
    .select('-passwordHash')
    .populate('managerId', 'name email employeeId')
    .sort({ createdAt: -1 });

  if (employees.length === 0) {
    return [];
  }

  const employeeIds = employees.map((e) => e._id);
  const allTasks = await OnboardingTask.find({ employeeId: { $in: employeeIds } }).sort({
    dueDate: 1,
  });

  const tasksByEmployee = new Map();
  for (const task of allTasks) {
    const key = task.employeeId.toString();
    if (!tasksByEmployee.has(key)) {
      tasksByEmployee.set(key, []);
    }
    tasksByEmployee.get(key).push(task);
  }

  const now = new Date();
  return employees.map((employee) => {
    const tasks = tasksByEmployee.get(employee._id.toString()) || [];
    const metrics = calculateProgressMetrics(tasks, now);
    return {
      employee,
      ...metrics,
      tasks,
    };
  });
}

async function getEmployeeProgressById(currentUser, employeeId) {
  const employee = await Employee.findById(employeeId)
    .select('-passwordHash')
    .populate('managerId', 'name email employeeId');

  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  const isSelf = employee._id.toString() === currentUser._id.toString();
  const isAssignedManager =
    currentUser.role === 'MANAGER' &&
    employee.managerId &&
    employee.managerId._id.toString() === currentUser._id.toString();

  if (currentUser.role !== 'ADMIN' && !isSelf && !isAssignedManager) {
    throw new ApiError(403, 'Access denied. Cannot view another employee’s onboarding progress.');
  }

  const tasks = await OnboardingTask.find({ employeeId: employee._id }).sort({ dueDate: 1 });
  const metrics = calculateProgressMetrics(tasks, new Date());

  return {
    employee,
    ...metrics,
    tasks,
  };
}

module.exports = {
  calculateProgressMetrics,
  getProgressForEmployees,
  getEmployeeProgressById,
};
