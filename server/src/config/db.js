import mongoose from 'mongoose';
import env from './env.js';

/**
 * Connect to MongoDB using Mongoose.
 * Leaves the HTTP server running in a disconnected state if MONGODB_URI is missing or unreachable,
 * so /api/health accurately reports "disconnected".
 */
export async function connectDB() {
  if (!env.mongodbUri) {
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri);
    console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (error) {
    console.error('[db] MongoDB connection failed:', error.message);
    return false;
  }
}

export function getDbStatus() {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}
