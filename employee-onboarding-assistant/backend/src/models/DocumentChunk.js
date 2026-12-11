const mongoose = require('mongoose');

const documentChunkSchema = new mongoose.Schema(
  {
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: [true, 'Resource reference is required'],
      index: true,
    },
    pageNumber: {
      type: Number,
      required: [true, 'Page number is required'],
      min: 1,
    },
    chunkIndex: {
      type: Number,
      required: [true, 'Chunk index is required'],
      min: 0,
    },
    text: {
      type: String,
      required: [true, 'Chunk text is required'],
      trim: true,
    },
    embedding: {
      type: [Number],
      required: [true, 'Embedding vector is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Embedding must be a non-empty vector',
      },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

documentChunkSchema.index({ resourceId: 1, pageNumber: 1, chunkIndex: 1 });

const DocumentChunk = mongoose.model('DocumentChunk', documentChunkSchema);

module.exports = DocumentChunk;
