const mongoose = require('mongoose');
const env = require('./env');

/**
 * Connect to MongoDB Atlas (or local MongoDB URI).
 */
async function connectDB(uri = env.mongodbUri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

module.exports = { connectDB };
