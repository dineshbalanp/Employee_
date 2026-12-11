const mongoose = require('mongoose');

const RESOURCE_CATEGORIES = [
  'Employee Handbook',
  'HR Policies',
  'IT Guidelines',
  'Leave Policies',
  'Company Guidelines',
  'Onboarding Procedures',
];

const PROCESSING_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Resource title is required'],
      trim: true,
      minlength: [2, 'Resource title must be at least 2 characters'],
      maxlength: [200, 'Resource title cannot exceed 200 characters'],
    },
    category: {
      type: String,
      required: [true, 'Resource category is required'],
      enum: {
        values: RESOURCE_CATEGORIES,
        message: 'Invalid resource category',
      },
    },
    filename: {
      type: String,
      required: [true, 'Filename is required'],
      trim: true,
    },
    originalName: {
      type: String,
      required: [true, 'Original filename is required'],
      trim: true,
    },
    filePath: {
      type: String,
      required: [true, 'Storage path is required'],
      trim: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },
    mimeType: {
      type: String,
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Uploader is required'],
    },
    uploadDate: {
      type: Date,
      default: Date.now,
    },
    processingStatus: {
      type: String,
      enum: PROCESSING_STATUSES,
      default: 'PENDING',
    },
    processingError: {
      type: String,
      default: '',
    },
    pageCount: {
      type: Number,
      default: 0,
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

resourceSchema.index({ category: 1 });
resourceSchema.index({ processingStatus: 1 });

const Resource = mongoose.model('Resource', resourceSchema);

module.exports = Resource;
module.exports.RESOURCE_CATEGORIES = RESOURCE_CATEGORIES;
module.exports.PROCESSING_STATUSES = PROCESSING_STATUSES;
