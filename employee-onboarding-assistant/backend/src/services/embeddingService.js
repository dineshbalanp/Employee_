const { GoogleGenAI } = require('@google/genai');
const env = require('../config/env');
const ApiError = require('../utils/apiError');

function getGeminiClient() {
  if (!env.geminiApiKey) {
    throw new ApiError(
      503,
      'GEMINI_API_KEY is not configured on the backend server.'
    );
  }
  return new GoogleGenAI({ apiKey: env.geminiApiKey });
}

/**
 * Generate vector embeddings for an array of text strings in batches.
 */
async function embedTexts(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const ai = getGeminiClient();
  const batchSize = 20;
  const vectors = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const response = await ai.models.embedContent({
      model: env.geminiEmbeddingModel,
      contents: batch,
    });

    const embeddings = response.embeddings || [];
    if (embeddings.length !== batch.length) {
      throw new ApiError(502, 'Embedding service returned an unexpected number of vectors.');
    }

    for (const item of embeddings) {
      vectors.push(item.values);
    }
  }

  return vectors;
}

/**
 * Generate an embedding vector for a single search query.
 */
async function embedQuery(queryText) {
  const [vector] = await embedTexts([queryText]);
  return vector;
}

module.exports = {
  getGeminiClient,
  embedTexts,
  embedQuery,
};
