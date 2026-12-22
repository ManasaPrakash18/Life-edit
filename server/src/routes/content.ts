import { Router } from 'express';
import {
  DEFAULT_CONTENT_PROFILE,
  DEFAULT_EDITING_CHECKLIST,
  DEFAULT_RECORDING_CHECKLIST,
  createContentItemSchema,
  updateContentItemSchema,
  updateContentProfileSchema,
} from '@life-edit/shared';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ContentItemModel, ContentProfileModel } from '../models/index.js';

export const contentRouter = Router();

function serializeItem(doc: {
  _id: unknown;
  title: string;
  platform: string;
  pillar: string;
  status: string;
  scheduledDate?: string | null;
  script: string;
  caption: string;
  recordingChecklist?: Array<{ id: string; label: string; done: boolean }>;
  editingChecklist?: Array<{ id: string; label: string; done: boolean }>;
  reflection?: string | null;
  createdAt?: Date;
}) {
  return {
    id: String(doc._id),
    title: doc.title,
    platform: doc.platform,
    pillar: doc.pillar,
    status: doc.status,
    scheduledDate: doc.scheduledDate ?? undefined,
    script: doc.script ?? '',
    caption: doc.caption ?? '',
    recordingChecklist: doc.recordingChecklist ?? [],
    editingChecklist: doc.editingChecklist ?? [],
    reflection: doc.reflection ?? undefined,
    createdAt: doc.createdAt ? doc.createdAt.toISOString() : new Date().toISOString(),
  };
}

contentRouter.get('/overview', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({
      synced: false,
      profile: DEFAULT_CONTENT_PROFILE,
      items: [],
    });
    return;
  }

  let profile = await ContentProfileModel.findOne({ userId: req.userId });
  if (!profile) {
    profile = await ContentProfileModel.create({
      userId: req.userId,
      ...DEFAULT_CONTENT_PROFILE,
    });
  }

  const items = await ContentItemModel.find({ userId: req.userId }).sort({ createdAt: -1 });

  res.json({
    synced: true,
    profile: {
      igFollowersCurrent: profile.igFollowersCurrent,
      igFollowersTarget: profile.igFollowersTarget,
      ytSubscribersCurrent: profile.ytSubscribersCurrent,
      ytSubscribersTarget: profile.ytSubscribersTarget,
      igPostsPerWeek: profile.igPostsPerWeek,
      ytCadenceWeeks: profile.ytCadenceWeeks,
      completedConfidenceChallenges: profile.completedConfidenceChallenges ?? [],
      monthlyReviews: (profile.monthlyReviews ?? {}) as Record<string, string>,
    },
    items: items.map((item) => serializeItem(item)),
  });
});

contentRouter.patch(
  '/profile',
  requireAuth,
  validateBody(updateContentProfileSchema),
  async (req: AuthedRequest, res) => {
    const { toggleChallengeId, monthlyReview, ...scalarFields } = req.body;

    let profile = await ContentProfileModel.findOne({ userId: req.userId });
    if (!profile) {
      profile = await ContentProfileModel.create({
        userId: req.userId,
        ...DEFAULT_CONTENT_PROFILE,
      });
    }

    const updateSet: Record<string, unknown> = { ...scalarFields };

    if (toggleChallengeId) {
      const current = new Set(profile.completedConfidenceChallenges ?? []);
      if (current.has(toggleChallengeId)) {
        current.delete(toggleChallengeId);
      } else {
        current.add(toggleChallengeId);
      }
      updateSet.completedConfidenceChallenges = Array.from(current);
    }

    if (monthlyReview) {
      const existing = { ...((profile.monthlyReviews ?? {}) as Record<string, string>) };
      existing[monthlyReview.monthKey] = monthlyReview.note;
      updateSet.monthlyReviews = existing;
    }

    const updated = await ContentProfileModel.findOneAndUpdate(
      { userId: req.userId },
      { $set: updateSet },
      { new: true },
    );

    res.json({
      profile: {
        igFollowersCurrent: updated?.igFollowersCurrent ?? 0,
        igFollowersTarget: updated?.igFollowersTarget ?? 5000,
        ytSubscribersCurrent: updated?.ytSubscribersCurrent ?? 0,
        ytSubscribersTarget: updated?.ytSubscribersTarget ?? 1000,
        igPostsPerWeek: updated?.igPostsPerWeek ?? 2,
        ytCadenceWeeks: updated?.ytCadenceWeeks ?? 3,
        completedConfidenceChallenges: updated?.completedConfidenceChallenges ?? [],
        monthlyReviews: (updated?.monthlyReviews ?? {}) as Record<string, string>,
      },
    });
  },
);

contentRouter.post(
  '/items',
  requireAuth,
  validateBody(createContentItemSchema),
  async (req: AuthedRequest, res) => {
    const created = await ContentItemModel.create({
      ...req.body,
      recordingChecklist:
        req.body.recordingChecklist?.length > 0
          ? req.body.recordingChecklist
          : DEFAULT_RECORDING_CHECKLIST.map((c) => ({ ...c })),
      editingChecklist:
        req.body.editingChecklist?.length > 0
          ? req.body.editingChecklist
          : DEFAULT_EDITING_CHECKLIST.map((c) => ({ ...c })),
      userId: req.userId,
    });
    res.status(201).json({ item: serializeItem(created) });
  },
);

contentRouter.patch(
  '/items/:id',
  requireAuth,
  validateBody(updateContentItemSchema),
  async (req: AuthedRequest, res) => {
    const updated = await ContentItemModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.body },
      { new: true },
    );
    if (!updated) {
      res.status(404).json({ error: 'Content item not found' });
      return;
    }
    res.json({ item: serializeItem(updated) });
  },
);

contentRouter.delete('/items/:id', requireAuth, async (req: AuthedRequest, res) => {
  await ContentItemModel.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  res.json({ ok: true });
});
