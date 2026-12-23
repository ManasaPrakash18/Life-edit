import { Router } from 'express';
import mongoose from 'mongoose';
import { createBucketItemSchema, updateBucketItemSchema } from '@life-edit/shared';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { BucketItemModel, XpEventModel } from '../models/index.js';

export const bucketRouter = Router();

function ensureDbReady(res: { status: (c: number) => { json: (b: unknown) => void } }): boolean {
  if (getDbStatus().status !== 'connected') {
    res.status(503).json({
      error: 'Database not connected',
      dbStatus: getDbStatus().status,
      hint: 'Verify MONGODB_URI credentials in server/.env to enable cross-device sync.',
    });
    return false;
  }
  return true;
}

bucketRouter.get('/', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(res)) return;
  const query: Record<string, unknown> = { userId: req.userId };
  if (req.query.category && req.query.category !== 'all') {
    query.category = String(req.query.category);
  }
  if (req.query.status && req.query.status !== 'all') {
    query.status = String(req.query.status);
  }
  if (req.query.year && req.query.year !== 'all') {
    query.targetYear = Number(req.query.year);
  }
  const items = await BucketItemModel.find(query).sort({ createdAt: -1 });
  res.json({ items });
});

bucketRouter.post('/', requireAuth, validateBody(createBucketItemSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(res)) return;
  const targetYear =
    req.body.targetYear ??
    (req.body.targetDate ? Number(String(req.body.targetDate).slice(0, 4)) : undefined);
  const item = await BucketItemModel.create({
    ...req.body,
    targetYear,
    userId: req.userId,
    completedAt: req.body.status === 'completed' ? new Date() : undefined,
  });
  await XpEventModel.create({
    userId: req.userId,
    amount: 20,
    sourceType: 'milestone',
    label: `Added adventure: ${item.title}`,
  });
  res.status(201).json({ item, xpEarned: 20 });
});

bucketRouter.patch('/:id', requireAuth, validateBody(updateBucketItemSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ error: 'Bucket list item not found' });
    return;
  }
  const existing = await BucketItemModel.findOne({ _id: req.params.id, userId: req.userId });
  if (!existing) {
    res.status(404).json({ error: 'Bucket list item not found' });
    return;
  }
  const becomingComplete = req.body.status === 'completed' && existing.status !== 'completed';
  Object.assign(existing, req.body);
  if (req.body.targetDate && !req.body.targetYear) {
    existing.targetYear = Number(String(req.body.targetDate).slice(0, 4));
  }
  if (becomingComplete) {
    existing.completedAt = new Date();
  }
  await existing.save();

  // Non-punitive: award XP on completion, never subtract if status changes back
  if (becomingComplete) {
    await XpEventModel.create({
      userId: req.userId,
      amount: 60,
      sourceType: 'milestone',
      label: `Completed adventure: ${existing.title}`,
    });
  }
  res.json({ item: existing, xpEarned: becomingComplete ? 60 : 0 });
});

bucketRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(res)) return;
  const deleted = await BucketItemModel.findOneAndDelete({
    _id: req.params.id,
    userId: req.userId,
  });
  if (!deleted) {
    res.status(404).json({ error: 'Bucket list item not found' });
    return;
  }
  res.json({ ok: true });
});
