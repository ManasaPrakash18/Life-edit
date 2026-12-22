import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { app } from './app.js';
import {
  startNotificationScheduler,
  stopNotificationScheduler,
} from './services/notificationScheduler.js';

async function start() {
  await connectDatabase();
  startNotificationScheduler();
  const server = app.listen(env.port, () => {
    console.log(`[Life Edit] API server ready at http://localhost:${env.port}/api/v1/health`);
  });

  const shutdown = async () => {
    stopNotificationScheduler();
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[Life Edit] Fatal startup error:', err);
  process.exit(1);
});
