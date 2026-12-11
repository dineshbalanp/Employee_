const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const ApiError = require('../utils/apiError');

async function createConversation(employeeId, title = 'New Onboarding Question') {
  return Conversation.create({
    employeeId,
    title: String(title || 'New Onboarding Question').trim().slice(0, 150),
  });
}

async function listConversations(employeeId, search = '') {
  const conversations = await Conversation.find({ employeeId }).sort({ updatedAt: -1 }).lean();

  if (!search || !search.trim()) {
    return conversations;
  }

  const term = search.trim().toLowerCase();
  const convIds = conversations.map((c) => c._id);
  const matchingMessages = await Message.find({
    conversationId: { $in: convIds },
    content: { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' },
  })
    .select('conversationId')
    .lean();

  const matchingConvIdSet = new Set(matchingMessages.map((m) => m.conversationId.toString()));

  return conversations.filter(
    (c) =>
      c.title.toLowerCase().includes(term) || matchingConvIdSet.has(c._id.toString())
  );
}

async function getConversationWithMessages(employeeId, conversationId) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }

  if (conversation.employeeId.toString() !== employeeId.toString()) {
    throw new ApiError(403, 'Access denied. You can only view your own question history.');
  }

  const messages = await Message.find({ conversationId: conversation._id }).sort({
    createdAt: 1,
  });

  return { conversation, messages };
}

async function deleteConversation(employeeId, conversationId) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }

  if (conversation.employeeId.toString() !== employeeId.toString()) {
    throw new ApiError(403, 'Access denied. You can only delete your own conversations.');
  }

  await Message.deleteMany({ conversationId: conversation._id });
  await conversation.deleteOne();

  return { message: 'Conversation deleted successfully.' };
}

module.exports = {
  createConversation,
  listConversations,
  getConversationWithMessages,
  deleteConversation,
};
