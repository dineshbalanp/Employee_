const { calculateProgressMetrics } = require('../../src/services/progressService');

describe('progressService.calculateProgressMetrics', () => {
  test('returns zero metrics when there are no tasks', () => {
    const result = calculateProgressMetrics([]);
    expect(result).toEqual({
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      overdueTasks: 0,
      completionPercentage: 0,
      derivedStatus: 'NOT_STARTED',
    });
  });

  test('calculates completion percentage, overdue count, and IN_PROGRESS status', () => {
    const now = new Date('2026-06-15T12:00:00Z');
    const tasks = [
      { status: 'COMPLETED', dueDate: '2026-06-10T00:00:00Z' },
      { status: 'IN_PROGRESS', dueDate: '2026-06-20T00:00:00Z' },
      { status: 'PENDING', dueDate: '2026-06-12T00:00:00Z' }, // overdue
      { status: 'PENDING', dueDate: '2026-06-25T00:00:00Z' },
    ];

    const result = calculateProgressMetrics(tasks, now);
    expect(result.totalTasks).toBe(4);
    expect(result.completedTasks).toBe(1);
    expect(result.pendingTasks).toBe(3);
    expect(result.inProgressTasks).toBe(1);
    expect(result.overdueTasks).toBe(1);
    expect(result.completionPercentage).toBe(25);
    expect(result.derivedStatus).toBe('IN_PROGRESS');
  });

  test('returns COMPLETED when all tasks are completed', () => {
    const tasks = [
      { status: 'COMPLETED', dueDate: '2026-06-10T00:00:00Z' },
      { status: 'COMPLETED', dueDate: '2026-06-11T00:00:00Z' },
    ];
    const result = calculateProgressMetrics(tasks);
    expect(result.completionPercentage).toBe(100);
    expect(result.overdueTasks).toBe(0);
    expect(result.derivedStatus).toBe('COMPLETED');
  });
});
