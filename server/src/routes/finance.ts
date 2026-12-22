import { Router } from 'express';
import {
  DEFAULT_FINANCE_PROFILE,
  INITIAL_FINANCE_LEARNING,
  createFinanceEntrySchema,
  updateFinanceProfileSchema,
} from '@life-edit/shared';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { FinanceEntryModel, FinanceProfileModel } from '../models/index.js';

export const financeRouter = Router();

financeRouter.get('/overview', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({
      profile: DEFAULT_FINANCE_PROFILE,
      entries: [],
      learningTopics: INITIAL_FINANCE_LEARNING,
      synced: false,
    });
    return;
  }

  let profile = await FinanceProfileModel.findOne({ userId: req.userId });
  if (!profile) {
    profile = await FinanceProfileModel.create({
      userId: req.userId,
      ...DEFAULT_FINANCE_PROFILE,
    });
  }

  const entries = await FinanceEntryModel.find({ userId: req.userId }).sort({
    date: -1,
    createdAt: -1,
  });

  const learningStatuses = (profile.learningStatuses ?? {}) as Record<string, string>;
  const monthlyReviews = (profile.monthlyReviews ?? {}) as Record<string, string>;

  res.json({
    synced: true,
    profile: {
      immediateSavingsTarget: profile.immediateSavingsTarget,
      stretchSavingsTarget: profile.stretchSavingsTarget,
      emergencyFundTarget: profile.emergencyFundTarget,
      travelFundTarget: profile.travelFundTarget,
      currentSavingsBase: profile.currentSavingsBase,
      emergencyFundCurrent: profile.emergencyFundCurrent,
      travelFundCurrent: profile.travelFundCurrent,
      learningStatuses,
      monthlyReviews,
    },
    entries: entries.map((e) => ({
      id: String(e._id),
      kind: e.kind,
      amount: e.amount,
      category: e.category,
      title: e.title,
      date: e.date,
      monthKey: e.monthKey,
      notes: e.notes,
      createdAt: e.createdAt.toISOString(),
    })),
    learningTopics: INITIAL_FINANCE_LEARNING.map((t) => ({
      ...t,
      status: learningStatuses[t.id] ?? 'not_started',
    })),
  });
});

financeRouter.patch(
  '/profile',
  requireAuth,
  validateBody(updateFinanceProfileSchema),
  async (req: AuthedRequest, res) => {
    const { learningStatus, monthlyReview, ...scalarFields } = req.body;

    let profile = await FinanceProfileModel.findOne({ userId: req.userId });
    if (!profile) {
      profile = await FinanceProfileModel.create({
        userId: req.userId,
        ...DEFAULT_FINANCE_PROFILE,
      });
    }

    const updateSet: Record<string, unknown> = { ...scalarFields };
    if (learningStatus) {
      const existing = { ...((profile.learningStatuses ?? {}) as Record<string, string>) };
      existing[learningStatus.topicId] = learningStatus.status;
      updateSet.learningStatuses = existing;
    }
    if (monthlyReview) {
      const existing = { ...((profile.monthlyReviews ?? {}) as Record<string, string>) };
      existing[monthlyReview.monthKey] = monthlyReview.note;
      updateSet.monthlyReviews = existing;
    }

    const updated = await FinanceProfileModel.findOneAndUpdate(
      { userId: req.userId },
      { $set: updateSet },
      { new: true },
    );

    res.json({
      profile: {
        immediateSavingsTarget: updated?.immediateSavingsTarget ?? 100000,
        stretchSavingsTarget: updated?.stretchSavingsTarget ?? 300000,
        emergencyFundTarget: updated?.emergencyFundTarget ?? 50000,
        travelFundTarget: updated?.travelFundTarget ?? 0,
        currentSavingsBase: updated?.currentSavingsBase ?? 0,
        emergencyFundCurrent: updated?.emergencyFundCurrent ?? 0,
        travelFundCurrent: updated?.travelFundCurrent ?? 0,
        learningStatuses: (updated?.learningStatuses ?? {}) as Record<string, string>,
        monthlyReviews: (updated?.monthlyReviews ?? {}) as Record<string, string>,
      },
    });
  },
);

financeRouter.post(
  '/entries',
  requireAuth,
  validateBody(createFinanceEntrySchema),
  async (req: AuthedRequest, res) => {
    const monthKey = String(req.body.date).slice(0, 7);
    const created = await FinanceEntryModel.create({
      ...req.body,
      monthKey,
      userId: req.userId,
    });
    res.status(201).json({
      entry: {
        id: String(created._id),
        kind: created.kind,
        amount: created.amount,
        category: created.category,
        title: created.title,
        date: created.date,
        monthKey: created.monthKey,
        notes: created.notes,
        createdAt: created.createdAt.toISOString(),
      },
    });
  },
);

financeRouter.delete('/entries/:id', requireAuth, async (req: AuthedRequest, res) => {
  await FinanceEntryModel.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  res.json({ ok: true });
});
