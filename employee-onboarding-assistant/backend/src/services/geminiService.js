const env = require('../config/env');
const { getGeminiClient } = require('./embeddingService');

const SYSTEM_INSTRUCTION = [
  'You are an Employee Onboarding Assistant.',
  'Answer the employee question ONLY using the provided company document excerpts.',
  'Cite document titles and page numbers when stating facts.',
  'If the provided excerpts do not contain enough information to answer the question, clearly say: "The uploaded company documents do not contain enough information to answer this question."',
  'Never invent company policies, numbers, procedures, or source references.',
].join(' ');

/**
 * Generate a grounded answer from Gemini using retrieved document chunks.
 */
async function generateGroundedAnswer(question, retrievedChunks) {
  const ai = getGeminiClient();

  const contextBlock = retrievedChunks
    .map(
      (chunk, idx) =>
        `[Excerpt ${idx + 1} | Document: "${chunk.resourceTitle}" | Page: ${chunk.pageNumber}]\n${chunk.text}`
    )
    .join('\n\n---\n\n');

  const prompt = `Company Document Excerpts:\n${contextBlock}\n\nEmployee Question:\n${question}\n\nProvide a clear, accurate, beginner-friendly answer strictly grounded in the excerpts above.`;

  const response = await ai.models.generateContent({
    model: env.geminiChatModel,
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.2,
    },
  });

  return (response.text || '').trim();
}

module.exports = {
  SYSTEM_INSTRUCTION,
  generateGroundedAnswer,
};
