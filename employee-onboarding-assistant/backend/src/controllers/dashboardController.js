const dashboardService = require('../services/dashboardService');

async function getDashboard(req, res, next) {
  try {
    const stats = await dashboardService.getDashboardStats(req.user);
    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
}

module.exports = { getDashboard };
