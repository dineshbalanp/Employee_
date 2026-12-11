const Employee = require('../models/Employee');
const OnboardingTask = require('../models/OnboardingTask');

async function getDashboardStats(currentUser) {
  const employeeQuery = {};

  if (currentUser.role === 'MANAGER') {
    employeeQuery.managerId = currentUser._id;
  } else if (currentUser.role === 'EMPLOYEE') {
    employeeQuery._id = currentUser._id;
  }

  const employees = await Employee.find(employeeQuery)
    .select('-passwordHash')
    .populate('managerId', 'name email')
    .sort({ createdAt: -1 });

  const employeeIds = employees.map((e) => e._id);
  const tasks =
    employeeIds.length > 0
      ? await OnboardingTask.find({ employeeId: { $in: employeeIds } })
          .populate('employeeId', 'employeeId name department onboardingStatus')
          .sort({ dueDate: 1 })
      : [];

  const now = new Date();
  const totalEmployees = employees.length;
  const employeesOnboarding = employees.filter(
    (e) => e.onboardingStatus === 'IN_PROGRESS'
  ).length;
  const completedOnboardings = employees.filter(
    (e) => e.onboardingStatus === 'COMPLETED'
  ).length;
  const notStartedOnboardings = employees.filter(
    (e) => e.onboardingStatus === 'NOT_STARTED'
  ).length;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'COMPLETED').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'COMPLETED' && t.dueDate && new Date(t.dueDate) < now
  ).length;

  const overallProgressPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const recentEmployees = employees.slice(0, 5);
  const pendingTaskList = tasks
    .filter((t) => t.status !== 'COMPLETED')
    .slice(0, 8)
    .map((t) => ({
      _id: t._id,
      title: t.title,
      dueDate: t.dueDate,
      status: t.status,
      isOverdue: t.dueDate ? new Date(t.dueDate) < now : false,
      employee: t.employeeId,
    }));

  // Group employee stats by department using actual records
  const departmentMap = new Map();
  for (const emp of employees) {
    const dept = emp.department || 'Unassigned';
    if (!departmentMap.has(dept)) {
      departmentMap.set(dept, {
        department: dept,
        total: 0,
        completed: 0,
        inProgress: 0,
        notStarted: 0,
      });
    }
    const entry = departmentMap.get(dept);
    entry.total += 1;
    if (emp.onboardingStatus === 'COMPLETED') entry.completed += 1;
    else if (emp.onboardingStatus === 'IN_PROGRESS') entry.inProgress += 1;
    else entry.notStarted += 1;
  }

  return {
    summary: {
      totalEmployees,
      employeesOnboarding,
      completedOnboardings,
      notStartedOnboardings,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      overallProgressPercentage,
    },
    recentEmployees,
    pendingTaskList,
    departmentStats: Array.from(departmentMap.values()),
  };
}

module.exports = { getDashboardStats };
