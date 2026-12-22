import { z } from 'zod';

export const lifeCategorySchema = z.enum([
  'career',
  'health',
  'finance',
  'relationships',
  'personal_growth',
  'travel',
  'lifestyle',
  'content_creation',
  'hobbies',
]);

export const appModeSchema = z.enum([
  'standard',
  'low_energy',
  'overwhelm',
  'restart',
  'focus',
  'planning',
]);

export const energyLevelSchema = z.enum(['low', 'medium', 'high']);
export const priorityLevelSchema = z.enum(['low', 'medium', 'high', 'critical']);
export const taskStatusSchema = z.enum([
  'inbox',
  'not_started',
  'in_progress',
  'completed',
  'deferred',
  'cancelled',
]);

export const registerSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().transform((s) => s.toLowerCase()),
  password: z.string().min(8, 'Use at least 8 characters').max(128),
  timezone: z.string().default('Asia/Kolkata'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().transform((s) => s.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const quickCaptureSchema = z.object({
  title: z.string().trim().min(1, 'Write a quick note first').max(200),
  captureType: z.enum(['task', 'idea', 'reminder', 'thought']).default('task'),
  category: lifeCategorySchema.default('personal_growth'),
  energyRequired: energyLevelSchema.default('medium'),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(1500).optional(),
  nextAction: z.string().trim().min(1).max(300),
  category: lifeCategorySchema.default('career'),
  goalId: z.string().optional(),
  projectId: z.string().optional(),
  priority: priorityLevelSchema.default('medium'),
  energyRequired: energyLevelSchema.default('medium'),
  status: taskStatusSchema.default('not_started'),
  dueDate: z.string().optional(),
  scheduledStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  estimatedMinutes: z.number().int().min(1).max(480).optional(),
  isDailyPriority: z.boolean().default(false),
  subtasks: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().trim().min(1).max(200),
        isDone: z.boolean().default(false),
      }),
    )
    .default([]),
});

export const updateTaskSchema = createTaskSchema.partial();

export const createGoalSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(2000),
  category: lifeCategorySchema,
  priority: priorityLevelSchema.default('medium'),
  startDate: z.string(),
  targetDate: z.string(),
  isQualitative: z.boolean().default(false),
  notes: z.string().max(2000).optional(),
});

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(1).max(200),
  completionCriteria: z.string().trim().min(1).max(400),
  targetDate: z.string().optional(),
});

export const createHabitSchema = z.object({
  title: z.string().trim().min(1).max(120),
  category: lifeCategorySchema.default('health'),
  frequencyType: z.enum(['daily', 'weekly', 'custom']).default('daily'),
  targetPerWeek: z.number().int().min(1).max(7).default(5),
  energyRequired: energyLevelSchema.default('low'),
  preferredTimeOfDay: z.enum(['morning', 'afternoon', 'evening', 'anytime']).default('anytime'),
});

export const createCalendarEventSchema = z.object({
  title: z.string().trim().min(1).max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().default(null),
  category: z.union([lifeCategorySchema, z.literal('personal')]).default('personal'),
  status: z.enum(['confirmed', 'provisional']).default('confirmed'),
  notes: z.string().max(1000).optional(),
});

export const createRewardSchema = z.object({
  title: z.string().trim().min(1).max(120),
  costXp: z.number().int().min(20).max(10000),
});

export const coachingConfigUpdateSchema = z.object({
  firstDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  daysOfWeek: z.array(z.number().int().min(0).max(6)),
  actualCommuteMinutes: z.number().int().min(5).max(180).nullable(),
  prepBufferMinutes: z.number().int().min(0).max(120),
  recurrenceConfirmed: z.boolean().optional(),
});

export const aiChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1500),
  activeMode: appModeSchema.default('standard'),
  nextTaskTitle: z.string().max(200).optional(),
  nextTaskAction: z.string().max(300).optional(),
  activeQuarterTheme: z.string().max(160).optional(),
  neglectedCategories: z.array(z.string().max(60)).max(12).optional(),
  isFeelingDizzyOrUnwell: z.boolean().optional(),
  dailyPriorityCount: z.number().int().min(0).max(50).optional(),
});

export const aiGoalBreakdownRequestSchema = z.object({
  goalId: z.string().min(1),
  goalTitle: z.string().trim().min(1).max(200),
  goalDescription: z.string().max(1500).default(''),
  category: lifeCategorySchema.default('career'),
});

export const aiTaskBreakdownRequestSchema = z.object({
  taskId: z.string().min(1),
  taskTitle: z.string().trim().min(1).max(200),
  taskDescription: z.string().max(1000).default(''),
});

export const aiDailyPlanRequestSchema = z.object({
  energy: energyLevelSchema.default('medium'),
  availableMinutes: z.number().int().min(15).max(600).default(120),
  openTasks: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        energyRequired: energyLevelSchema,
        estimatedMinutes: z.number().int().optional(),
      }),
    )
    .max(50),
});

export const aiWeeklyReviewRequestSchema = z.object({
  completedTasks: z.number().int().min(0),
  focusMinutes: z.number().int().min(0),
  habitsDoneCount: z.number().int().min(0),
  consentedJournalNotes: z.array(z.string().max(1000)).max(20).default([]),
});

export const bucketCategorySchema = z.enum([
  'travel',
  'adventure',
  'learning',
  'health',
  'social',
  'creativity',
  'personal_growth',
  'lifestyle',
]);

export const bucketStatusSchema = z.enum([
  'dreaming',
  'planned',
  'in_progress',
  'completed',
]);

export const bucketPhotoSchema = z.object({
  id: z.string().min(1),
  dataUrl: z.string().min(1).max(1_500_000),
  caption: z.string().max(200).optional(),
  addedAt: z.string(),
});

export const bucketReflectionSchema = z.object({
  whatIDid: z.string().max(2000).default(''),
  howIFelt: z.string().max(2000).default(''),
  favouriteMoment: z.string().max(2000).default(''),
  whatILearned: z.string().max(2000).default(''),
  updatedAt: z.string(),
});

export const createBucketItemSchema = z.object({
  title: z.string().trim().min(1).max(180),
  description: z.string().max(1500).optional(),
  category: bucketCategorySchema.default('travel'),
  status: bucketStatusSchema.default('dreaming'),
  targetDate: z.string().optional(),
  targetYear: z.number().int().min(2020).max(2100).optional(),
  estimatedBudget: z.number().min(0).max(100_000_000).optional(),
  location: z.string().max(160).optional(),
  notes: z.string().max(2500).optional(),
  photos: z.array(bucketPhotoSchema).max(6).default([]),
  reflection: bucketReflectionSchema.optional(),
});

export const updateBucketItemSchema = createBucketItemSchema.partial();

export const aiBucketSuggestSchema = z.object({
  category: bucketCategorySchema.default('travel'),
  availableTime: z.enum(['afternoon', 'weekend', 'week_trip', 'flexible']).default('weekend'),
  budgetInr: z.number().min(0).max(1_000_000).default(5000),
  interests: z.string().max(400).optional(),
});

export const careerTopicUpdateSchema = z.object({
  status: z.enum(['not_started', 'learning', 'revising', 'confident']).optional(),
  needsRevision: z.boolean().optional(),
  mistakeNotes: z.string().max(3000).optional(),
});

export const jobApplicationSchema = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120).default('Software Engineer'),
  source: z.string().max(80).optional(),
  referralContact: z.string().max(120).optional(),
  status: z
    .enum(['wishlist', 'applied', 'oa', 'interview', 'offer', 'rejected'])
    .default('wishlist'),
  appliedDate: z.string().optional(),
  followUpDate: z.string().optional(),
  feedbackNotes: z.string().max(2000).optional(),
});

export const financeCategorySchema = z.enum([
  'accommodation',
  'food',
  'transportation',
  'education',
  'shopping',
  'personal_care',
  'entertainment',
  'travel',
  'savings',
  'investments',
]);

export const createFinanceEntrySchema = z.object({
  kind: z.enum(['income', 'expense', 'saving']),
  amount: z.number().min(0.01).max(100_000_000),
  category: z.union([financeCategorySchema, z.literal('income')]),
  title: z.string().trim().min(1).max(160),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).optional(),
});

export const updateFinanceProfileSchema = z.object({
  immediateSavingsTarget: z.number().min(0).max(100_000_000).optional(),
  stretchSavingsTarget: z.number().min(0).max(100_000_000).optional(),
  emergencyFundTarget: z.number().min(0).max(100_000_000).optional(),
  travelFundTarget: z.number().min(0).max(100_000_000).optional(),
  currentSavingsBase: z.number().min(0).max(100_000_000).optional(),
  emergencyFundCurrent: z.number().min(0).max(100_000_000).optional(),
  travelFundCurrent: z.number().min(0).max(100_000_000).optional(),
  learningStatus: z
    .object({
      topicId: z.string().min(1),
      status: z.enum(['not_started', 'learning', 'understood']),
    })
    .optional(),
  monthlyReview: z
    .object({
      monthKey: z.string().regex(/^\d{4}-\d{2}$/),
      note: z.string().max(4000),
    })
    .optional(),
});

export const travelChecklistItemSchema = z.object({
  id: z.string().min(1),
  group: z.enum(['packing', 'booking', 'documents', 'visa', 'safety']),
  text: z.string().trim().min(1).max(200),
  done: z.boolean().default(false),
});

export const travelItineraryDaySchema = z.object({
  id: z.string().min(1),
  dayLabel: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(180),
  notes: z.string().max(1000).optional(),
});

export const createTravelTripSchema = z.object({
  destination: z.string().trim().min(1).max(120),
  country: z.string().trim().min(1).max(80).default('India'),
  datesLabel: z.string().max(100).optional(),
  estimatedBudgetInr: z.number().min(0).max(100_000_000).default(0),
  allocatedBudgetInr: z.number().min(0).max(100_000_000).default(0),
  status: z.enum(['wishlist', 'researching', 'booked', 'completed']).default('wishlist'),
  isInternational: z.boolean().default(false),
  notes: z.string().max(2500).optional(),
  itinerary: z.array(travelItineraryDaySchema).max(60).default([]),
  checklists: z.array(travelChecklistItemSchema).max(150).default([]),
});

export const updateTravelTripSchema = createTravelTripSchema.partial();

export const contentChecklistItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1).max(160),
  done: z.boolean().default(false),
});

export const createContentItemSchema = z.object({
  title: z.string().trim().min(1).max(180),
  platform: z.enum(['instagram', 'youtube', 'both']).default('instagram'),
  pillar: z.string().trim().min(1).max(80).default('Lifestyle'),
  status: z.enum(['idea', 'scripting', 'recording', 'editing', 'published']).default('idea'),
  scheduledDate: z.string().optional(),
  script: z.string().max(8000).default(''),
  caption: z.string().max(2500).default(''),
  recordingChecklist: z.array(contentChecklistItemSchema).max(20).default([]),
  editingChecklist: z.array(contentChecklistItemSchema).max(20).default([]),
  reflection: z.string().max(1500).optional(),
});

export const updateContentItemSchema = createContentItemSchema.partial();

export const updateContentProfileSchema = z.object({
  igFollowersCurrent: z.number().int().min(0).max(100_000_000).optional(),
  igFollowersTarget: z.number().int().min(1).max(100_000_000).optional(),
  ytSubscribersCurrent: z.number().int().min(0).max(100_000_000).optional(),
  ytSubscribersTarget: z.number().int().min(1).max(100_000_000).optional(),
  igPostsPerWeek: z.number().int().min(0).max(14).optional(),
  ytCadenceWeeks: z.number().int().min(1).max(12).optional(),
  toggleChallengeId: z.string().min(1).optional(),
  monthlyReview: z
    .object({
      monthKey: z.string().regex(/^\d{4}-\d{2}$/),
      note: z.string().max(4000),
    })
    .optional(),
});

export const dsaReflectionSchema = z.object({
  status: z
    .enum([
      'not_started',
      'started',
      'saved_for_later',
      'solved_independently',
      'solved_with_hints',
      'solved_after_approach',
      'partially_solved',
      'could_not_solve',
    ])
    .optional(),
  difficultyExperienced: z
    .enum(['very_easy', 'easy', 'moderate', 'difficult', 'very_difficult'])
    .optional(),
  whereStuck: z.string().max(2000).optional(),
  mainChallenge: z
    .enum([
      'understanding',
      'approach',
      'data_structure',
      'algorithm',
      'coding',
      'debugging',
      'time_complexity',
      'edge_cases',
      'other',
    ])
    .optional(),
  whatLearned: z.string().max(2000).optional(),
  mistakesMade: z.string().max(2000).optional(),
  helpNeeded: z.enum(['no_help', 'small_hint', 'multiple_hints', 'editorial']).optional(),
  confidence: z.number().int().min(1).max(5).optional(),
  revisionNeeded: z.enum(['yes', 'no', 'not_sure']).optional(),
  isComplete: z.boolean().default(false),
});

export const dsaStateUpdateSchema = z.object({
  state: z.enum(['pending', 'started', 'saved_for_later']),
});

export const dsaRevisionUpdateSchema = z.object({
  status: z.enum(['pending', 'completed']).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
