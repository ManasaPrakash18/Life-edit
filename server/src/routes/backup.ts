import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import {
  BucketItemModel,
  CalendarEventModel,
  CareerTopicModel,
  CoachingConfigModel,
  ContentItemModel,
  ContentProfileModel,
  FinanceEntryModel,
  FinanceProfileModel,
  GoalModel,
  HabitModel,
  JobApplicationModel,
  QuarterlyPlanModel,
  RewardModel,
  TaskModel,
  TravelTripModel,
  XpEventModel,
} from '../models/index.js';

export const backupRouter = Router();

/**
 * Exports all personal Life Edit data as JSON (strictly excludes passwords,
 * OAuth tokens, push keys, and environment secrets).
 */
backupRouter.get('/export', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.status(503).json({
      error: 'Database is not connected; export your local browser data instead.',
    });
    return;
  }

  const userId = req.userId;
  const [
    goals,
    tasks,
    habits,
    calendarEvents,
    coachingConfig,
    xpEvents,
    rewards,
    bucketItems,
    quarterlyPlans,
    careerTopics,
    jobApplications,
    financeProfile,
    financeEntries,
    travelTrips,
    contentProfile,
    contentItems,
  ] = await Promise.all([
    GoalModel.find({ userId }).lean(),
    TaskModel.find({ userId }).lean(),
    HabitModel.find({ userId }).lean(),
    CalendarEventModel.find({ userId }).lean(),
    CoachingConfigModel.findOne({ userId }).lean(),
    XpEventModel.find({ userId }).lean(),
    RewardModel.find({ userId }).lean(),
    BucketItemModel.find({ userId }).lean(),
    QuarterlyPlanModel.find({ userId }).lean(),
    CareerTopicModel.find({ userId }).lean(),
    JobApplicationModel.find({ userId }).lean(),
    FinanceProfileModel.findOne({ userId }).lean(),
    FinanceEntryModel.find({ userId }).lean(),
    TravelTripModel.find({ userId }).lean(),
    ContentProfileModel.findOne({ userId }).lean(),
    ContentItemModel.find({ userId }).lean(),
  ]);

  res.json({
    schemaVersion: 'life-edit-backup-v1',
    exportedAt: new Date().toISOString(),
    data: {
      goals,
      tasks,
      habits,
      calendarEvents,
      coachingConfig,
      xpEvents,
      rewards,
      bucketItems,
      quarterlyPlans,
      careerTopics,
      jobApplications,
      financeProfile,
      financeEntries,
      travelTrips,
      contentProfile,
      contentItems,
    },
  });
});

backupRouter.post('/validate', requireAuth, (req, res) => {
  const payload = req.body as { schemaVersion?: string; data?: Record<string, unknown> };
  if (!payload || payload.schemaVersion !== 'life-edit-backup-v1' || typeof payload.data !== 'object') {
    res.status(400).json({ error: 'Unrecognized backup file format.' });
    return;
  }
  const counts: Record<string, number> = {};
  for (const [key, val] of Object.entries(payload.data)) {
    if (Array.isArray(val)) counts[key] = val.length;
  }
  res.json({ ok: true, counts });
});
