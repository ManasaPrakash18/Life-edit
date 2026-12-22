import mongoose from 'mongoose';
import { env } from './env.js';

export type DbStatus = 'awaiting_uri' | 'connected' | 'disconnected' | 'error';

let currentStatus: DbStatus = env.mongodbUri ? 'disconnected' : 'awaiting_uri';
let lastError: string | null = null;

export function getDbStatus(): { status: DbStatus; error: string | null } {
  return { status: currentStatus, error: lastError };
}

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongodbUri) {
    currentStatus = 'awaiting_uri';
    console.warn(
      '[Life Edit] MONGODB_URI not set — server started in awaiting_uri mode. Add MONGODB_URI to server/.env to enable MongoDB persistence.',
    );
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri);
    currentStatus = 'connected';
    lastError = null;
    console.log('[Life Edit] Connected to MongoDB.');
    return true;
  } catch (err) {
    currentStatus = 'error';
    lastError = err instanceof Error ? err.message : 'Database connection error';
    console.error('[Life Edit] MongoDB connection failed:', lastError);
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    currentStatus = 'disconnected';
  }
}
