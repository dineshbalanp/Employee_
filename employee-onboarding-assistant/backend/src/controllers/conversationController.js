const conversationService = require('../services/conversationService');

async function listConversations(req, res, next) {
  try {
    const conversations = await conversationService.listConversations(
      req.user._id,
      req.query.search
    );
    res.status(200).json({ success: true, data: conversations });
  } catch (error) {
    next(error);
  }
}

async function createConversation(req, res, next) {
  try {
    const conversation = await conversationService.createConversation(
      req.user._id,
      req.body.title
    );
    res.status(201).json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
}

async function getConversation(req, res, next) {
  try {
    const data = await conversationService.getConversationWithMessages(
      req.user._id,
      req.params.id
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function deleteConversation(req, res, next) {
  try {
    const result = await conversationService.deleteConversation(
      req.user._id,
      req.params.id
    );
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listConversations,
  createConversation,
  getConversation,
  deleteConversation,
};
