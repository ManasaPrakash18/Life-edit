import { Router } from 'express';
import {
  INITIAL_CAREER_TOPICS,
  careerTopicUpdateSchema,
  jobApplicationSchema,
} from '@life-edit/shared';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { CareerTopicModel, JobApplicationModel, XpEventModel } from '../models/index.js';

export const careerRouter = Router();

careerRouter.get('/topics', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({ topics: INITIAL_CAREER_TOPICS });
    return;
  }
  let docs = await CareerTopicModel.find({ userId: req.userId }).sort({ createdAt: 1 });
  if (docs.length === 0) {
    await CareerTopicModel.insertMany(
      INITIAL_CAREER_TOPICS.map((t) => ({
        userId: req.userId,
        topicKey: t.id,
        track: t.track,
        title: t.title,
        status: 'not_started',
        needsRevision: false,
      })),
    );
    docs = await CareerTopicModel.find({ userId: req.userId }).sort({ createdAt: 1 });
  }
  res.json({
    topics: docs.map((d) => ({
      id: d.topicKey,
      track: d.track,
      title: d.title,
      status: d.status,
      needsRevision: d.needsRevision,
      mistakeNotes: d.mistakeNotes,
      lastReviewedAt: d.lastReviewedAt?.toISOString(),
    })),
  });
});

careerRouter.patch(
  '/topics/:topicKey',
  requireAuth,
  validateBody(careerTopicUpdateSchema),
  async (req: AuthedRequest, res) => {
    const updated = await CareerTopicModel.findOneAndUpdate(
      { userId: req.userId, topicKey: req.params.topicKey },
      { $set: { ...req.body, lastReviewedAt: new Date() } },
      { new: true },
    );
    if (!updated) {
      res.status(404).json({ error: 'Topic not found' });
      return;
    }
    if (req.body.status === 'confident') {
      await XpEventModel.create({
        userId: req.userId,
        amount: 25,
        sourceType: 'milestone',
        label: `Mastered topic: ${updated.title}`,
      });
    }
    res.json({ topic: updated });
  },
);

careerRouter.get('/applications', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({ applications: [] });
    return;
  }
  const applications = await JobApplicationModel.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json({
    applications: applications.map((a) => ({
      id: String(a._id),
      company: a.company,
      role: a.role,
      source: a.source,
      referralContact: a.referralContact,
      status: a.status,
      appliedDate: a.appliedDate,
      followUpDate: a.followUpDate,
      feedbackNotes: a.feedbackNotes,
      createdAt: a.createdAt.toISOString(),
    })),
  });
});

careerRouter.post(
  '/applications',
  requireAuth,
  validateBody(jobApplicationSchema),
  async (req: AuthedRequest, res) => {
    const app = await JobApplicationModel.create({ ...req.body, userId: req.userId });
    res.status(201).json({
      application: {
        id: String(app._id),
        company: app.company,
        role: app.role,
        source: app.source,
        referralContact: app.referralContact,
        status: app.status,
        appliedDate: app.appliedDate,
        followUpDate: app.followUpDate,
        feedbackNotes: app.feedbackNotes,
        createdAt: app.createdAt.toISOString(),
      },
    });
  },
);

careerRouter.patch(
  '/applications/:id',
  requireAuth,
  validateBody(jobApplicationSchema.partial()),
  async (req: AuthedRequest, res) => {
    const app = await JobApplicationModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.body },
      { new: true },
    );
    if (!app) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }
    res.json({ application: app });
  },
);

careerRouter.delete('/applications/:id', requireAuth, async (req: AuthedRequest, res) => {
  await JobApplicationModel.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  res.json({ ok: true });
});
