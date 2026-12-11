const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: [true, 'Employee reference is required'],
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: 'New Onboarding Question',
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ employeeId: 1, updatedAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

module.exports = Conversation;
