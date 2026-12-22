import { Router } from 'express';
import {
  dsaReflectionSchema,
  dsaRevisionUpdateSchema,
  dsaStateUpdateSchema,
  type DsaAttemptRecord,
  type DsaAssignedQuestion,
  type DsaRevisionItem,
} from '@life-edit/shared';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  DsaAttemptModel,
  DsaDailyPlanModel,
  DsaRevisionModel,
  XpEventModel,
} from '../models/index.js';
import {
  addDaysToDateKey,
  computeNextRevisionSchedule,
  computeTopicMastery,
  generateDailyDsaSummary,
  getTodayIstKey,
  selectDailyDsaQuestions,
} from '../services/dsaEngine.js';

export const dsaRouter = Router();

function serializeAttempt(doc: {
  _id: unknown;
  dateKey: string;
  problemId: string;
  title: string;
  platform: string;
  url: string;
  difficulty: string;
  topic: string;
  subtopic: string;
  reflection: unknown;
  createdAt?: Date;
}): DsaAttemptRecord {
  return {
    id: String(doc._id),
    dateKey: doc.dateKey,
    problemId: doc.problemId,
    title: doc.title,
    platform: doc.platform,
    url: doc.url,
    difficulty: doc.difficulty as 'Easy' | 'Medium' | 'Hard',
    topic: doc.topic,
    subtopic: doc.subtopic,
    reflection: doc.reflection as DsaAttemptRecord['reflection'],
    createdAt: doc.createdAt ? doc.createdAt.toISOString() : new Date().toISOString(),
  };
}

function serializeRevision(doc: {
  _id: unknown;
  problemId: string;
  title: string;
  topic: string;
  url: string;
  difficulty: string;
  dueDate: string;
  intervalDays: number;
  resetCount: number;
  status: string;
  reason?: string | null;
}): DsaRevisionItem {
  return {
    id: String(doc._id),
    problemId: doc.problemId,
    title: doc.title,
    topic: doc.topic,
    url: doc.url,
    difficulty: doc.difficulty as 'Easy' | 'Medium' | 'Hard',
    dueDate: doc.dueDate,
    intervalDays: doc.intervalDays,
    resetCount: doc.resetCount,
    status: doc.status as 'pending' | 'completed',
    reason: doc.reason ?? undefined,
  };
}

async function ensureDailyPlan(userId: string, dateKey: string) {
  const existing = await DsaDailyPlanModel.findOne({ userId, dateKey });
  if (existing) return existing;

  const [attemptDocs, revisionDocs] = await Promise.all([
    DsaAttemptModel.find({ userId }).sort({ createdAt: -1 }),
    DsaRevisionModel.find({ userId }),
  ]);

  const attempts = attemptDocs.map((d) => serializeAttempt(d));
  const revisions = revisionDocs.map((d) => serializeRevision(d));
  const picked = selectDailyDsaQuestions({ todayKey: dateKey, attempts, revisions });

  return DsaDailyPlanModel.create({
    userId,
    dateKey,
    learningFocus: picked.learningFocus,
    questions: picked.questions,
    sourceMode: 'adaptive-engine',
  });
}

dsaRouter.get('/today', requireAuth, async (req: AuthedRequest, res) => {
  const todayKey = getTodayIstKey();
  if (getDbStatus().status !== 'connected') {
    const picked = selectDailyDsaQuestions({ todayKey, attempts: [], revisions: [] });
    res.json({
      synced: false,
      plan: {
        id: `local-${todayKey}`,
        dateKey: todayKey,
        learningFocus: picked.learningFocus,
        questions: picked.questions,
        sourceMode: 'adaptive-engine',
        createdAt: new Date().toISOString(),
      },
      yesterdaySummary: null,
      upcomingRevisions: [],
      mastery: computeTopicMastery([], [], todayKey),
    });
    return;
  }

  const userId = req.userId!;
  const plan = await ensureDailyPlan(userId, todayKey);
  const [prevPlan, revisionDocs, attemptDocs] = await Promise.all([
    DsaDailyPlanModel.findOne({
      userId,
      dateKey: { $lt: todayKey },
      'dailySummary.didWell': { $exists: true },
    }).sort({ dateKey: -1 }),
    DsaRevisionModel.find({ userId, status: 'pending' }).sort({ dueDate: 1 }).limit(10),
    DsaAttemptModel.find({ userId }).sort({ createdAt: -1 }),
  ]);

  const allRevisions = await DsaRevisionModel.find({ userId });

  res.json({
    synced: true,
    plan: {
      id: String(plan._id),
      dateKey: plan.dateKey,
      learningFocus: plan.learningFocus,
      questions: plan.questions,
      dailySummary: plan.dailySummary?.didWell ? plan.dailySummary : undefined,
      sourceMode: plan.sourceMode,
      createdAt: plan.createdAt.toISOString(),
    },
    yesterdaySummary: prevPlan?.dailySummary?.didWell
      ? { dateKey: prevPlan.dateKey, ...prevPlan.dailySummary }
      : null,
    upcomingRevisions: revisionDocs.map((d) => serializeRevision(d)),
    mastery: computeTopicMastery(
      attemptDocs.map((d) => serializeAttempt(d)),
      allRevisions.map((d) => serializeRevision(d)),
      todayKey,
    ),
  });
});

dsaRouter.patch(
  '/today/:slot/state',
  requireAuth,
  validateBody(dsaStateUpdateSchema),
  async (req: AuthedRequest, res) => {
    const slot = Number(req.params.slot);
    if (slot !== 1 && slot !== 2) {
      res.status(400).json({ error: 'Slot must be 1 or 2' });
      return;
    }
    const todayKey = getTodayIstKey();
    const plan = await ensureDailyPlan(req.userId!, todayKey);
    const q = plan.questions.find((x) => x.slot === slot);
    if (!q) {
      res.status(404).json({ error: 'Question not found for slot' });
      return;
    }
    q.state = req.body.state;
    await plan.save();
    res.json({ plan });
  },
);

dsaRouter.post(
  '/today/:slot/reflection',
  requireAuth,
  validateBody(dsaReflectionSchema),
  async (req: AuthedRequest, res) => {
    const slot = Number(req.params.slot);
    if (slot !== 1 && slot !== 2) {
      res.status(400).json({ error: 'Slot must be 1 or 2' });
      return;
    }
    const userId = req.userId!;
    const todayKey = getTodayIstKey();
    const plan = await ensureDailyPlan(userId, todayKey);
    const q = plan.questions.find((x) => x.slot === slot);
    if (!q) {
      res.status(404).json({ error: 'Question not found' });
      return;
    }

    const reflectionPayload = {
      ...req.body,
      submittedAt: new Date().toISOString(),
    };
    q.reflection = reflectionPayload;
    q.state = req.body.isComplete ? 'reflected' : q.state === 'pending' ? 'started' : q.state;

    // Upsert into persistent attempt history for this day & problem
    await DsaAttemptModel.findOneAndUpdate(
      { userId, dateKey: todayKey, problemId: q.problemId },
      {
        $set: {
          title: q.title,
          platform: q.platform,
          url: q.url,
          difficulty: q.difficulty,
          topic: q.topic,
          subtopic: q.subtopic,
          reflection: reflectionPayload,
        },
      },
      { upsert: true, new: true },
    );

    // Adaptive spaced revision scheduling
    const existingRev = await DsaRevisionModel.findOne({ userId, problemId: q.problemId });
    const schedule = computeNextRevisionSchedule({
      reflection: reflectionPayload,
      currentIntervalDays: existingRev?.intervalDays,
      currentResetCount: existingRev?.resetCount,
      baseDateKey: todayKey,
    });
    if (schedule.shouldSchedule) {
      await DsaRevisionModel.findOneAndUpdate(
        { userId, problemId: q.problemId },
        {
          $set: {
            title: q.title,
            topic: q.topic,
            url: q.url,
            difficulty: q.difficulty,
            dueDate: schedule.dueDate,
            intervalDays: schedule.intervalDays,
            resetCount: schedule.resetCount,
            status: 'pending',
            reason: schedule.reason,
          },
        },
        { upsert: true },
      );
    } else if (existingRev && req.body.isComplete) {
      existingRev.status = 'completed';
      await existingRev.save();
    }

    // Gentle non-punitive XP for submitting reflection
    if (req.body.isComplete) {
      await XpEventModel.create({
        userId,
        amount: req.body.status === 'solved_independently' ? 30 : 20,
        sourceType: 'review',
        label: `DSA reflection: ${q.title}`,
      });
    }

    // Generate/refresh Daily Learning Summary from saved reflections
    const summary = await generateDailyDsaSummary(
      plan.questions as unknown as DsaAssignedQuestion[],
    );
    plan.dailySummary = summary;
    await plan.save();

    // If both questions are reflected, pre-generate tomorrow's adaptive pair (only if not created yet)
    const bothReflected = plan.questions.every((item) => item.reflection?.isComplete);
    let tomorrowPrepared = false;
    if (bothReflected) {
      const tomorrowKey = addDaysToDateKey(todayKey, 1);
      const existsTomorrow = await DsaDailyPlanModel.findOne({ userId, dateKey: tomorrowKey });
      if (!existsTomorrow) {
        await ensureDailyPlan(userId, tomorrowKey);
        tomorrowPrepared = true;
      }
    }

    res.json({
      plan: {
        id: String(plan._id),
        dateKey: plan.dateKey,
        learningFocus: plan.learningFocus,
        questions: plan.questions,
        dailySummary: plan.dailySummary,
        sourceMode: plan.sourceMode,
        createdAt: plan.createdAt.toISOString(),
      },
      tomorrowPrepared,
    });
  },
);

dsaRouter.get('/history', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({ attempts: [] });
    return;
  }
  const filter: Record<string, unknown> = { userId: req.userId };
  if (req.query.date) filter.dateKey = String(req.query.date);
  if (req.query.topic && req.query.topic !== 'all') filter.topic = String(req.query.topic);
  if (req.query.difficulty && req.query.difficulty !== 'all') {
    filter.difficulty = String(req.query.difficulty);
  }
  if (req.query.status && req.query.status !== 'all') {
    filter['reflection.status'] = String(req.query.status);
  }
  if (req.query.confidence && req.query.confidence !== 'all') {
    filter['reflection.confidence'] = Number(req.query.confidence);
  }
  if (req.query.revision && req.query.revision !== 'all') {
    filter['reflection.revisionNeeded'] = String(req.query.revision);
  }

  let docs = await DsaAttemptModel.find(filter).sort({ dateKey: -1, createdAt: -1 }).limit(200);
  const search = String(req.query.q ?? '').trim().toLowerCase();
  if (search) {
    docs = docs.filter(
      (d) =>
        d.title.toLowerCase().includes(search) ||
        d.topic.toLowerCase().includes(search) ||
        (d.reflection?.mistakesMade ?? '').toLowerCase().includes(search) ||
        (d.reflection?.whatLearned ?? '').toLowerCase().includes(search),
    );
  }

  res.json({ attempts: docs.map((d) => serializeAttempt(d)) });
});

dsaRouter.patch(
  '/history/:id',
  requireAuth,
  validateBody(dsaReflectionSchema),
  async (req: AuthedRequest, res) => {
    const attempt = await DsaAttemptModel.findOne({ _id: req.params.id, userId: req.userId });
    if (!attempt) {
      res.status(404).json({ error: 'Attempt not found' });
      return;
    }
    const updatedReflection = {
      ...req.body,
      submittedAt: new Date().toISOString(),
    };
    attempt.reflection = updatedReflection;
    await attempt.save();

    const existingRev = await DsaRevisionModel.findOne({
      userId: req.userId,
      problemId: attempt.problemId,
    });
    const schedule = computeNextRevisionSchedule({
      reflection: updatedReflection,
      currentIntervalDays: existingRev?.intervalDays,
      currentResetCount: existingRev?.resetCount,
      baseDateKey: getTodayIstKey(),
    });
    if (schedule.shouldSchedule) {
      await DsaRevisionModel.findOneAndUpdate(
        { userId: req.userId, problemId: attempt.problemId },
        {
          $set: {
            title: attempt.title,
            topic: attempt.topic,
            url: attempt.url,
            difficulty: attempt.difficulty,
            dueDate: schedule.dueDate,
            intervalDays: schedule.intervalDays,
            resetCount: schedule.resetCount,
            status: 'pending',
            reason: schedule.reason,
          },
        },
        { upsert: true },
      );
    }

    res.json({ attempt: serializeAttempt(attempt) });
  },
);

dsaRouter.get('/revisions', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({ revisions: [] });
    return;
  }
  const docs = await DsaRevisionModel.find({ userId: req.userId }).sort({
    status: 1,
    dueDate: 1,
  });
  res.json({ revisions: docs.map((d) => serializeRevision(d)) });
});

dsaRouter.patch(
  '/revisions/:id',
  requireAuth,
  validateBody(dsaRevisionUpdateSchema),
  async (req: AuthedRequest, res) => {
    const updated = await DsaRevisionModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.body },
      { new: true },
    );
    if (!updated) {
      res.status(404).json({ error: 'Revision item not found' });
      return;
    }
    res.json({ revision: serializeRevision(updated) });
  },
);

dsaRouter.get('/mastery', requireAuth, async (req: AuthedRequest, res) => {
  const todayKey = getTodayIstKey();
  if (getDbStatus().status !== 'connected') {
    res.json({ mastery: computeTopicMastery([], [], todayKey) });
    return;
  }
  const [attempts, revisions] = await Promise.all([
    DsaAttemptModel.find({ userId: req.userId }),
    DsaRevisionModel.find({ userId: req.userId }),
  ]);
  res.json({
    mastery: computeTopicMastery(
      attempts.map((d) => serializeAttempt(d)),
      revisions.map((d) => serializeRevision(d)),
      todayKey,
    ),
  });
});
