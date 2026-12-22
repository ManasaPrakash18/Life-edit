import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  MAX_DAILY_PRIORITIES,
  calculateLevelProgress,
  coachingConfigUpdateSchema,
  computeCoachingWindow,
  createCalendarEventSchema,
  createGoalSchema,
  createHabitSchema,
  createMilestoneSchema,
  createRewardSchema,
  createTaskSchema,
  getLocalDateKey,
  loginSchema,
  quickCaptureSchema,
  registerSchema,
  updateTaskSchema,
} from '@life-edit/shared';
import { getDbStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { AUTH_COOKIE, requireAuth, signSessionToken, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  CalendarEventModel,
  CoachingConfigModel,
  GoalModel,
  HabitModel,
  RewardModel,
  TaskModel,
  UserModel,
  XpEventModel,
} from '../models/index.js';
import { seedUserIfNeeded } from '../services/seedService.js';

export const apiRouter = Router();

function ensureDbReady(_req: unknown, res: { status: (c: number) => { json: (b: unknown) => void } }): boolean {
  if (getDbStatus().status !== 'connected') {
    res.status(503).json({
      error: 'Database not connected',
      dbStatus: getDbStatus().status,
      hint: 'Set MONGODB_URI in server/.env and restart the server.',
    });
    return false;
  }
  return true;
}

// Health check — honestly reports DB status
apiRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'life-edit-server',
    phase: '3-core-productivity',
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

// ======================== AUTH ========================
apiRouter.post('/auth/register', validateBody(registerSchema), async (req, res) => {
  if (!ensureDbReady(req, res)) return;
  try {
    const { displayName, email, password, timezone } = req.body;
    const existing = await UserModel.findOne({ email });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await UserModel.create({ displayName, email, passwordHash, timezone });
    await seedUserIfNeeded(String(user._id));
    const token = signSessionToken(String(user._id));
    res.cookie(AUTH_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.status(201).json({
      user: { id: user._id, displayName: user.displayName, email: user.email, timezone: user.timezone },
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Registration failed' });
  }
});

apiRouter.post('/auth/login', validateBody(loginSchema), async (req, res) => {
  if (!ensureDbReady(req, res)) return;
  const { email, password } = req.body;
  const user = await UserModel.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signSessionToken(String(user._id));
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({
    user: { id: user._id, displayName: user.displayName, email: user.email, timezone: user.timezone },
  });
});

apiRouter.post('/auth/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE);
  res.json({ ok: true });
});

apiRouter.get('/auth/me', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const user = await UserModel.findById(req.userId).select('-passwordHash');
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});

// ======================== GOALS ========================
apiRouter.get('/goals', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const goals = await GoalModel.find({ userId: req.userId }).sort({ createdAt: 1 });
  res.json({ goals });
});

apiRouter.post('/goals', requireAuth, validateBody(createGoalSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const goal = await GoalModel.create({ ...req.body, userId: req.userId });
  await XpEventModel.create({ userId: req.userId, amount: 25, sourceType: 'milestone', label: `Set goal: ${goal.title}` });
  res.status(201).json({ goal });
});

apiRouter.post('/goals/:id/milestones', requireAuth, validateBody(createMilestoneSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const goal = await GoalModel.findOne({ _id: req.params.id, userId: req.userId });
  if (!goal) {
    res.status(404).json({ error: 'Goal not found' });
    return;
  }
  goal.milestones.push({
    id: `ms-${Date.now().toString(36)}`,
    ...req.body,
    status: 'not_started',
    progressPct: 0,
  });
  await goal.save();
  res.status(201).json({ goal });
});

apiRouter.delete('/goals/:id', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const deleted = await GoalModel.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!deleted) {
    res.status(404).json({ error: 'Goal not found' });
    return;
  }
  res.json({ ok: true });
});

// ======================== TASKS ========================
apiRouter.get('/tasks', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const tasks = await TaskModel.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json({ tasks });
});

apiRouter.post('/tasks', requireAuth, validateBody(createTaskSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const todayKey = getLocalDateKey();
  if (req.body.isDailyPriority) {
    const count = await TaskModel.countDocuments({
      userId: req.userId,
      isDailyPriority: true,
      dailyPriorityDate: todayKey,
      status: { $ne: 'cancelled' },
    });
    if (count >= MAX_DAILY_PRIORITIES) {
      res.status(409).json({ error: `Max ${MAX_DAILY_PRIORITIES} daily priorities allowed.` });
      return;
    }
  }
  const task = await TaskModel.create({
    ...req.body,
    userId: req.userId,
    dailyPriorityDate: req.body.isDailyPriority ? todayKey : undefined,
  });
  res.status(201).json({ task });
});

apiRouter.post('/tasks/quick-capture', requireAuth, validateBody(quickCaptureSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const task = await TaskModel.create({
    ...req.body,
    userId: req.userId,
    nextAction: 'Review this in your Inbox when ready.',
    status: 'inbox',
    priority: 'low',
    isDailyPriority: false,
  });
  await XpEventModel.create({ userId: req.userId, amount: 5, sourceType: 'capture', label: 'Captured a thought to Inbox' });
  res.status(201).json({ task, xpEarned: 5 });
});

apiRouter.patch('/tasks/:id', requireAuth, validateBody(updateTaskSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const task = await TaskModel.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { $set: req.body },
    { new: true },
  );
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json({ task });
});

apiRouter.post('/tasks/:id/complete', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const task = await TaskModel.findOne({ _id: req.params.id, userId: req.userId });
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  const completing = task.status !== 'completed';
  task.status = completing ? 'completed' : 'not_started';
  task.completedAt = completing ? new Date() : undefined;
  await task.save();
  // Non-punitive: never subtract XP if reopened
  if (completing) {
    await XpEventModel.create({ userId: req.userId, amount: 30, sourceType: 'task', label: `Completed: ${task.title}` });
  }
  res.json({ task, xpEarned: completing ? 30 : 0 });
});

apiRouter.delete('/tasks/:id', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  await TaskModel.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  res.json({ ok: true });
});

// ======================== HABITS ========================
apiRouter.get('/habits', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const habits = await HabitModel.find({ userId: req.userId }).sort({ createdAt: 1 });
  res.json({ habits });
});

apiRouter.post('/habits', requireAuth, validateBody(createHabitSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const habit = await HabitModel.create({ ...req.body, userId: req.userId });
  res.status(201).json({ habit });
});

apiRouter.post('/habits/:id/toggle', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const dateKey = String(req.body?.dateKey ?? getLocalDateKey());
  const habit = await HabitModel.findOne({ _id: req.params.id, userId: req.userId });
  if (!habit) {
    res.status(404).json({ error: 'Habit not found' });
    return;
  }
  const hasDate = habit.completedDates.includes(dateKey);
  if (hasDate) {
    habit.completedDates = habit.completedDates.filter((d) => d !== dateKey);
  } else {
    habit.completedDates.push(dateKey);
    await XpEventModel.create({ userId: req.userId, amount: 15, sourceType: 'habit', label: `Habit: ${habit.title}` });
  }
  await habit.save();
  res.json({ habit, xpEarned: hasDate ? 0 : 15 });
});

// ======================== CALENDAR & COACHING ========================
apiRouter.get('/calendar/events', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const events = await CalendarEventModel.find({ userId: req.userId }).sort({ date: 1, startTime: 1 });
  res.json({ events });
});

apiRouter.post('/calendar/events', requireAuth, validateBody(createCalendarEventSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const event = await CalendarEventModel.create({ ...req.body, userId: req.userId, source: 'local' });
  res.status(201).json({ event });
});

apiRouter.delete('/calendar/events/:id', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  await CalendarEventModel.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  res.json({ ok: true });
});

apiRouter.get('/coaching/config', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const config = await CoachingConfigModel.findOne({ userId: req.userId });
  if (!config) {
    res.status(404).json({ error: 'Coaching config not found' });
    return;
  }
  res.json({
    config,
    window: computeCoachingWindow({
      eventTitle: config.eventTitle,
      firstDate: config.firstDate,
      startTime: config.startTime,
      endTime: config.endTime ?? null,
      daysOfWeek: config.daysOfWeek,
      recurrenceConfirmed: config.recurrenceConfirmed,
      timezone: config.timezone,
      commuteMinMinutes: config.commuteMinMinutes,
      commuteMaxMinutes: config.commuteMaxMinutes,
      actualCommuteMinutes: config.actualCommuteMinutes ?? null,
      prepBufferMinutes: config.prepBufferMinutes,
      notifications: {
        prepEnabled: true,
        departureEnabled: true,
        classStartEnabled: true,
        prepOffsetMinutes: 30,
      },
      status: config.status,
    }),
  });
});

apiRouter.patch('/coaching/config', requireAuth, validateBody(coachingConfigUpdateSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const isConfirmed =
    Boolean(req.body.endTime) &&
    Array.isArray(req.body.daysOfWeek) &&
    req.body.daysOfWeek.length > 0 &&
    Boolean(req.body.recurrenceConfirmed);
  const config = await CoachingConfigModel.findOneAndUpdate(
    { userId: req.userId },
    { $set: { ...req.body, status: isConfirmed ? 'confirmed' : 'provisional' } },
    { new: true, upsert: true },
  );
  res.json({ config });
});

// ======================== GAMIFICATION ========================
apiRouter.get('/gamification/summary', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const [xpEvents, rewards, user] = await Promise.all([
    XpEventModel.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(50),
    RewardModel.find({ userId: req.userId }).sort({ createdAt: 1 }),
    UserModel.findById(req.userId).select('unlockedBadgeIds'),
  ]);
  const totalXp = xpEvents.reduce((sum, e) => sum + e.amount, 0);
  res.json({
    totalXp,
    level: calculateLevelProgress(totalXp),
    xpEvents,
    rewards,
    unlockedBadgeIds: user?.unlockedBadgeIds ?? [],
  });
});

apiRouter.post('/rewards', requireAuth, validateBody(createRewardSchema), async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const reward = await RewardModel.create({ ...req.body, userId: req.userId });
  res.status(201).json({ reward });
});

apiRouter.patch('/rewards/:id/redeem', requireAuth, async (req: AuthedRequest, res) => {
  if (!ensureDbReady(req, res)) return;
  const reward = await RewardModel.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { $set: { isRedeemed: true, redeemedAt: new Date() } },
    { new: true },
  );
  if (!reward) {
    res.status(404).json({ error: 'Reward not found' });
    return;
  }
  res.json({ reward });
});
