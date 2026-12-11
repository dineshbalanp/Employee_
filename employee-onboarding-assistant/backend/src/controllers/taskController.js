const checklistService = require('../services/checklistService');

async function getTasks(req, res, next) {
  try {
    const tasks = await checklistService.listTasks(req.user, req.query);
    res.status(200).json({ success: true, data: tasks });
  } catch (error) {
    next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const task = await checklistService.createTask(req.user, req.body);
    res.status(201).json({
      success: true,
      message: 'Onboarding task created successfully.',
      data: task,
    });
  } catch (error) {
    next(error);
  }
}

async function assignDefaultChecklist(req, res, next) {
  try {
    const tasks = await checklistService.assignDefaultChecklist(
      req.user,
      req.params.employeeId
    );
    res.status(201).json({
      success: true,
      message: `Assigned ${tasks.length} default onboarding tasks.`,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    const task = await checklistService.updateTask(req.user, req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Onboarding task updated successfully.',
      data: task,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    const result = await checklistService.deleteTask(req.params.id);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTasks,
  createTask,
  assignDefaultChecklist,
  updateTask,
  deleteTask,
};
