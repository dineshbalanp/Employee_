const progressService = require('../services/progressService');

async function getAllProgress(req, res, next) {
  try {
    const progress = await progressService.getProgressForEmployees(req.user);
    res.status(200).json({ success: true, data: progress });
  } catch (error) {
    next(error);
  }
}

async function getEmployeeProgress(req, res, next) {
  try {
    const progress = await progressService.getEmployeeProgressById(
      req.user,
      req.params.employeeId
    );
    res.status(200).json({ success: true, data: progress });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAllProgress, getEmployeeProgress };
