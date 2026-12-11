const DocumentChunk = require('../models/DocumentChunk');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const ApiError = require('../utils/apiError');
const { cosineSimilarity } = require('../utils/cosineSimilarity');
const embeddingService = require('./embeddingService');
const geminiService = require('./geminiService');

const DEFAULT_TOP_K = 5;
const DEFAULT_MIN_SIMILARITY = 0.35;
const NO_INFO_MESSAGE =
  'The uploaded company documents do not contain enough information to answer this question. Please contact HR or ask an administrator to upload the relevant policy PDF.';

/**
 * Retrieve top-K document chunks most similar to the question embedding.
 */
async function retrieveRelevantChunks(
  question,
  topK = DEFAULT_TOP_K,
  minSimilarity = DEFAULT_MIN_SIMILARITY
) {
  const chunks = await DocumentChunk.find()
    .populate('resourceId', 'title filename originalName category')
    .lean();

  if (chunks.length === 0) {
    return [];
  }

  const queryEmbedding = await embeddingService.embedQuery(question);

  const scored = [];
  for (const chunk of chunks) {
    if (!chunk.resourceId) continue;
    const similarity = cosineSimilarity(queryEmbedding, chunk.embedding);
    if (similarity >= minSimilarity) {
      scored.push({
        chunkId: chunk._id,
        resourceId: chunk.resourceId._id,
        resourceTitle: chunk.resourceId.title,
        filename: chunk.resourceId.originalName || chunk.resourceId.filename,
        pageNumber: chunk.pageNumber,
        text: chunk.text,
        similarity,
      });
    }
  }

  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, topK);
}

/**
 * Deduplicate references by (resourceId, pageNumber) while keeping highest similarity excerpt.
 */
function buildSourceReferences(chunks) {
  const seen = new Map();
  for (const chunk of chunks) {
    const key = `${chunk.resourceId.toString()}:${chunk.pageNumber}`;
    if (!seen.has(key)) {
      seen.set(key, {
        resourceId: chunk.resourceId,
        resourceTitle: chunk.resourceTitle,
        filename: chunk.filename,
        pageNumber: chunk.pageNumber,
        excerpt:
          chunk.text.length > 240 ? `${chunk.text.slice(0, 240).trim()}...` : chunk.text,
        similarity: Number(chunk.similarity.toFixed(4)),
      });
    }
  }
  return Array.from(seen.values());
}

/**
 * Run the end-to-end RAG flow for an employee question and persist conversation history.
 */
async function askQuestion(currentUser, { question, conversationId }) {
  const trimmedQuestion = String(question || '').trim();
  if (!trimmedQuestion) {
    throw new ApiError(400, 'Please enter a question.');
  }

  let conversation;
  if (conversationId) {
    conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new ApiError(404, 'Conversation not found.');
    }
    if (conversation.employeeId.toString() !== currentUser._id.toString()) {
      throw new ApiError(403, 'Access denied. You cannot post to another employee’s conversation.');
    }
  } else {
    conversation = await Conversation.create({
      employeeId: currentUser._id,
      title: trimmedQuestion.slice(0, 80),
    });
  }

  const userMessage = await Message.create({
    conversationId: conversation._id,
    role: 'user',
    content: trimmedQuestion,
    sourceReferences: [],
  });

  let answerText = NO_INFO_MESSAGE;
  let sourceReferences = [];

  const totalIndexedChunks = await DocumentChunk.countDocuments();
  if (totalIndexedChunks > 0) {
    const retrievedChunks = await retrieveRelevantChunks(trimmedQuestion);
    if (retrievedChunks.length > 0) {
      const generated = await geminiService.generateGroundedAnswer(
        trimmedQuestion,
        retrievedChunks
      );
      answerText = generated || NO_INFO_MESSAGE;
      sourceReferences = buildSourceReferences(retrievedChunks);
    }
  }

  const assistantMessage = await Message.create({
    conversationId: conversation._id,
    role: 'assistant',
    content: answerText,
    sourceReferences,
  });

  conversation.updatedAt = new Date();
  await conversation.save();

  return {
    conversationId: conversation._id,
    userMessage,
    assistantMessage,
  };
}

module.exports = {
  NO_INFO_MESSAGE,
  retrieveRelevantChunks,
  buildSourceReferences,
  askQuestion,
};
