import {
  DEFAULT_TIMEZONE,
  INITIAL_BUCKET_ITEMS,
  INITIAL_COACHING_CONFIG,
  INITIAL_GOALS_2027,
  INITIAL_QUARTERLY_ROADMAP_2027,
  INITIAL_REWARDS,
  createInitialCalendarEvents,
  createInitialHabits,
  createInitialTasks,
  getLocalDateKey,
} from '@life-edit/shared';
import {
  BucketItemModel,
  CalendarEventModel,
  CoachingConfigModel,
  GoalModel,
  HabitModel,
  QuarterlyPlanModel,
  RewardModel,
  TaskModel,
  UserModel,
} from '../models/index.js';

/**
 * Idempotently seeds the user's 2027 personal goals (no meal planning — PG meals served),
 * suggested habits, provisional Coaching Class, starter tasks, and rewards.
 */
export async function seedUserIfNeeded(userId: string): Promise<void> {
  const user = await UserModel.findById(userId);
  if (!user || user.onboardingSeeded) return;

  const todayKey = getLocalDateKey(new Date(), user.timezone || DEFAULT_TIMEZONE);

  await GoalModel.insertMany(
    INITIAL_GOALS_2027.map(({ id: _id, ...g }) => ({ ...g, userId })),
  );
  await TaskModel.insertMany(
    createInitialTasks(todayKey).map(({ id: _id, ...t }) => ({ ...t, userId })),
  );
  await HabitModel.insertMany(
    createInitialHabits(todayKey).map(({ id: _id, ...h }) => ({ ...h, userId })),
  );
  await CalendarEventModel.insertMany(
    createInitialCalendarEvents(todayKey).map(({ id: _id, ...evt }) => ({ ...evt, userId })),
  );
  await CoachingConfigModel.updateOne(
    { userId },
    { $setOnInsert: { ...INITIAL_COACHING_CONFIG, userId } },
    { upsert: true },
  );
  await RewardModel.insertMany(
    INITIAL_REWARDS.map(({ id: _id, ...r }) => ({ ...r, userId })),
  );
  await BucketItemModel.insertMany(
    INITIAL_BUCKET_ITEMS.map(({ id: _id, ...b }) => ({ ...b, userId })),
  );
  await QuarterlyPlanModel.insertMany(
    INITIAL_QUARTERLY_ROADMAP_2027.map(({ id, ...q }) => ({ ...q, quarterId: id, userId })),
  );

  user.onboardingSeeded = true;
  await user.save();
}
