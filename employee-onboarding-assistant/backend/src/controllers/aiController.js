const ragService = require('../services/ragService');

async function ask(req, res, next) {
  try {
    const result = await ragService.askQuestion(req.user, req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { ask };
