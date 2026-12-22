import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { SyncStateModel } from '../models/index.js';

export const syncRouter = Router();

/**
 * Full cross-device sync snapshot (MacBook ↔ iPhone ↔ iPad) for client store state:
 * Tasks, Goals, Habits, CalendarEvents, CoachingConfig, XpEvents, Rewards,
 * Stickers, Coins, YearbookMemories & Journal entries.
 */
syncRouter.get('/state', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({ synced: false, payload: null, updatedAt: null });
    return;
  }
  const doc = await SyncStateModel.findOne({ userId: req.userId }).lean();
  res.json({
    synced: true,
    payload: doc?.payload ?? null,
    clientUpdatedAt: doc?.clientUpdatedAt ?? null,
    updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  });
});

syncRouter.put('/state', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.status(503).json({ error: 'Database not connected yet.' });
    return;
  }
  const { payload, clientUpdatedAt } = req.body as {
    payload?: Record<string, unknown>;
    clientUpdatedAt?: string;
  };
  if (!payload || typeof payload !== 'object') {
    res.status(400).json({ error: 'Invalid sync payload.' });
    return;
  }
  const doc = await SyncStateModel.findOneAndUpdate(
    { userId: req.userId },
    {
      $set: {
        payload,
        clientUpdatedAt: clientUpdatedAt ?? new Date().toISOString(),
      },
    },
    { upsert: true, new: true },
  );
  res.json({
    ok: true,
    synced: true,
    updatedAt: doc.updatedAt.toISOString(),
  });
});
