import mongoose, { Schema } from 'mongoose';

const userSchema = new Schema(
  {
    displayName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    timezone: { type: String, default: 'Asia/Kolkata' },
    onboardingSeeded: { type: Boolean, default: false },
    unlockedBadgeIds: { type: [String], default: [] },
  },
  { timestamps: true },
);

const milestoneSubSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    completionCriteria: { type: String, required: true },
    targetDate: { type: String },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
    },
    progressPct: { type: Number, min: 0, max: 100, default: 0 },
  },
  { _id: false },
);

const goalSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'career',
        'health',
        'finance',
        'relationships',
        'personal_growth',
        'travel',
        'lifestyle',
        'content_creation',
        'hobbies',
      ],
      required: true,
    },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    status: { type: String, enum: ['active', 'paused', 'achieved', 'archived'], default: 'active' },
    startDate: { type: String, required: true },
    targetDate: { type: String, required: true },
    progressPct: { type: Number, min: 0, max: 100, default: 0 },
    isQualitative: { type: Boolean, default: false },
    metrics: {
      targetValue: Number,
      currentValue: Number,
      unit: String,
      conditionalNote: String,
    },
    milestones: { type: [milestoneSubSchema], default: [] },
    notes: String,
  },
  { timestamps: true },
);
goalSchema.index({ userId: 1, category: 1, status: 1 });

const taskSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: String,
    nextAction: { type: String, required: true, trim: true },
    category: { type: String, required: true, default: 'career' },
    goalId: String,
    projectId: String,
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    energyRequired: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: {
      type: String,
      enum: ['inbox', 'not_started', 'in_progress', 'completed', 'deferred', 'cancelled'],
      default: 'not_started',
    },
    isDailyPriority: { type: Boolean, default: false },
    dailyPriorityDate: String,
    dueDate: String,
    scheduledStart: String,
    estimatedMinutes: Number,
    captureType: { type: String, enum: ['task', 'idea', 'reminder', 'thought'] },
    subtasks: {
      type: [
        {
          id: { type: String, required: true },
          title: { type: String, required: true },
          isDone: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    completedAt: Date,
  },
  { timestamps: true },
);
taskSchema.index({ userId: 1, status: 1, dailyPriorityDate: 1 });

const habitSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, default: 'health' },
    frequencyType: { type: String, enum: ['daily', 'weekly', 'custom'], default: 'daily' },
    targetPerWeek: { type: Number, min: 1, max: 7, default: 5 },
    energyRequired: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
    preferredTimeOfDay: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'anytime'],
      default: 'anytime',
    },
    isPaused: { type: Boolean, default: false },
    completedDates: { type: [String], default: [] },
  },
  { timestamps: true },
);

const calendarEventSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, default: null }, // Nullable for provisional Coaching Class
    category: { type: String, default: 'personal' },
    source: { type: String, enum: ['local', 'google', 'coaching'], default: 'local' },
    status: { type: String, enum: ['confirmed', 'provisional'], default: 'confirmed' },
    notes: String,
  },
  { timestamps: true },
);
calendarEventSchema.index({ userId: 1, date: 1, startTime: 1 });

const coachingConfigSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    eventTitle: { type: String, default: 'Coaching Class' },
    firstDate: { type: String, default: '2027-01-11' },
    startTime: { type: String, default: '10:30' },
    endTime: { type: String, default: null },
    daysOfWeek: { type: [Number], default: [] },
    recurrenceConfirmed: { type: Boolean, default: false },
    timezone: { type: String, default: 'Asia/Kolkata' },
    commuteMinMinutes: { type: Number, default: 30 },
    commuteMaxMinutes: { type: Number, default: 60 },
    actualCommuteMinutes: { type: Number, default: null },
    prepBufferMinutes: { type: Number, default: 30 },
    status: { type: String, enum: ['provisional', 'confirmed'], default: 'provisional' },
  },
  { timestamps: true },
);

const xpEventSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Non-punitive invariant enforced at DB layer: XP can ONLY be positive
    amount: { type: Number, required: true, min: 1 },
    sourceType: {
      type: String,
      enum: ['task', 'habit', 'focus', 'milestone', 'review', 'capture'],
      required: true,
    },
    label: { type: String, required: true },
  },
  { timestamps: true },
);

const rewardSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    costXp: { type: Number, required: true, min: 20 },
    isRedeemed: { type: Boolean, default: false },
    redeemedAt: Date,
  },
  { timestamps: true },
);

const pushSubscriptionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    endpoint: { type: String, required: true, unique: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
  },
  { timestamps: true },
);

const googleIntegrationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    encryptedAccessToken: { type: String, required: true },
    encryptedRefreshToken: { type: String },
    tokenExpiry: { type: Date },
    status: { type: String, enum: ['connected', 'needs_reauth', 'revoked'], default: 'connected' },
  },
  { timestamps: true },
);

const bucketItemSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: String,
    category: {
      type: String,
      enum: [
        'travel',
        'adventure',
        'learning',
        'health',
        'social',
        'creativity',
        'personal_growth',
        'lifestyle',
      ],
      default: 'travel',
    },
    status: {
      type: String,
      enum: ['dreaming', 'planned', 'in_progress', 'completed'],
      default: 'dreaming',
    },
    targetDate: String,
    targetYear: Number,
    estimatedBudget: Number,
    location: String,
    notes: String,
    photos: {
      type: [
        {
          id: { type: String, required: true },
          dataUrl: { type: String, required: true },
          caption: String,
          addedAt: { type: String, required: true },
        },
      ],
      default: [],
    },
    reflection: {
      whatIDid: String,
      howIFelt: String,
      favouriteMoment: String,
      whatILearned: String,
      updatedAt: String,
    },
    completedAt: Date,
  },
  { timestamps: true },
);
bucketItemSchema.index({ userId: 1, category: 1, status: 1, targetYear: 1 });

export const UserModel = mongoose.model('User', userSchema);
export const GoalModel = mongoose.model('Goal', goalSchema);
export const TaskModel = mongoose.model('Task', taskSchema);
export const HabitModel = mongoose.model('Habit', habitSchema);
export const CalendarEventModel = mongoose.model('CalendarEvent', calendarEventSchema);
export const CoachingConfigModel = mongoose.model('CoachingConfig', coachingConfigSchema);
export const XpEventModel = mongoose.model('XpEvent', xpEventSchema);
export const RewardModel = mongoose.model('Reward', rewardSchema);
export const PushSubscriptionModel = mongoose.model('PushSubscription', pushSubscriptionSchema);
export const GoogleIntegrationModel = mongoose.model('GoogleIntegration', googleIntegrationSchema);
export const BucketItemModel = mongoose.model('BucketItem', bucketItemSchema);

const quarterlyPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    quarterId: { type: String, enum: ['Q1', 'Q2', 'Q3', 'Q4'], required: true },
    monthsLabel: { type: String, required: true },
    theme: { type: String, required: true },
    priorities: { type: [String], default: [] },
    monthlyTargets: { type: [String], default: [] },
    categories: { type: [String], default: [] },
    isActiveFocus: { type: Boolean, default: false },
  },
  { timestamps: true },
);
quarterlyPlanSchema.index({ userId: 1, quarterId: 1 }, { unique: true });

export const QuarterlyPlanModel = mongoose.model('QuarterlyPlan', quarterlyPlanSchema);

const careerTopicSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    topicKey: { type: String, required: true },
    track: {
      type: String,
      enum: ['dsa', 'cs', 'mern', 'projects', 'interview'],
      required: true,
    },
    title: { type: String, required: true },
    status: {
      type: String,
      enum: ['not_started', 'learning', 'revising', 'confident'],
      default: 'not_started',
    },
    needsRevision: { type: Boolean, default: false },
    mistakeNotes: String,
    lastReviewedAt: Date,
  },
  { timestamps: true },
);
careerTopicSchema.index({ userId: 1, topicKey: 1 }, { unique: true });

const jobApplicationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true },
    role: { type: String, default: 'Software Engineer', trim: true },
    source: String,
    referralContact: String,
    status: {
      type: String,
      enum: ['wishlist', 'applied', 'oa', 'interview', 'offer', 'rejected'],
      default: 'wishlist',
    },
    appliedDate: String,
    followUpDate: String,
    feedbackNotes: String,
  },
  { timestamps: true },
);

export const CareerTopicModel = mongoose.model('CareerTopic', careerTopicSchema);
export const JobApplicationModel = mongoose.model('JobApplication', jobApplicationSchema);

const financeEntrySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['income', 'expense', 'saving'], required: true },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    monthKey: { type: String, required: true, index: true },
    notes: String,
  },
  { timestamps: true },
);
financeEntrySchema.index({ userId: 1, monthKey: 1, date: -1 });

const financeProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    immediateSavingsTarget: { type: Number, default: 100000 },
    stretchSavingsTarget: { type: Number, default: 300000 },
    emergencyFundTarget: { type: Number, default: 50000 },
    travelFundTarget: { type: Number, default: 0 },
    currentSavingsBase: { type: Number, default: 0 },
    emergencyFundCurrent: { type: Number, default: 0 },
    travelFundCurrent: { type: Number, default: 0 },
    learningStatuses: { type: Schema.Types.Mixed, default: {} },
    monthlyReviews: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

const travelTripSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tripKey: { type: String },
    destination: { type: String, required: true, trim: true },
    country: { type: String, default: 'India', trim: true },
    datesLabel: String,
    estimatedBudgetInr: { type: Number, default: 0, min: 0 },
    allocatedBudgetInr: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['wishlist', 'researching', 'booked', 'completed'],
      default: 'wishlist',
    },
    isInternational: { type: Boolean, default: false },
    notes: String,
    itinerary: {
      type: [
        {
          id: { type: String, required: true },
          dayLabel: { type: String, required: true },
          title: { type: String, required: true },
          notes: String,
        },
      ],
      default: [],
    },
    checklists: {
      type: [
        {
          id: { type: String, required: true },
          group: {
            type: String,
            enum: ['packing', 'booking', 'documents', 'visa', 'safety'],
            required: true,
          },
          text: { type: String, required: true },
          done: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

export const FinanceEntryModel = mongoose.model('FinanceEntry', financeEntrySchema);
export const FinanceProfileModel = mongoose.model('FinanceProfile', financeProfileSchema);
export const TravelTripModel = mongoose.model('TravelTrip', travelTripSchema);

const contentChecklistSubSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    done: { type: Boolean, default: false },
  },
  { _id: false },
);

const contentItemSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    platform: { type: String, enum: ['instagram', 'youtube', 'both'], default: 'instagram' },
    pillar: { type: String, default: 'Lifestyle' },
    status: {
      type: String,
      enum: ['idea', 'scripting', 'recording', 'editing', 'published'],
      default: 'idea',
    },
    scheduledDate: String,
    script: { type: String, default: '' },
    caption: { type: String, default: '' },
    recordingChecklist: { type: [contentChecklistSubSchema], default: [] },
    editingChecklist: { type: [contentChecklistSubSchema], default: [] },
    reflection: String,
  },
  { timestamps: true },
);

const contentProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    igFollowersCurrent: { type: Number, default: 0 },
    igFollowersTarget: { type: Number, default: 5000 },
    ytSubscribersCurrent: { type: Number, default: 0 },
    ytSubscribersTarget: { type: Number, default: 1000 },
    igPostsPerWeek: { type: Number, default: 2 },
    ytCadenceWeeks: { type: Number, default: 3 },
    completedConfidenceChallenges: { type: [String], default: [] },
    monthlyReviews: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

export const ContentItemModel = mongoose.model('ContentItem', contentItemSchema);
export const ContentProfileModel = mongoose.model('ContentProfile', contentProfileSchema);

const dsaReflectionSubSchema = new Schema(
  {
    status: String,
    difficultyExperienced: String,
    whereStuck: String,
    mainChallenge: String,
    whatLearned: String,
    mistakesMade: String,
    helpNeeded: String,
    confidence: { type: Number, min: 1, max: 5 },
    revisionNeeded: String,
    isComplete: { type: Boolean, default: false },
    submittedAt: String,
  },
  { _id: false },
);

const dsaDailyPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dateKey: { type: String, required: true }, // YYYY-MM-DD (Asia/Kolkata)
    learningFocus: { type: String, required: true },
    questions: {
      type: [
        {
          slot: { type: Number, enum: [1, 2], required: true },
          problemId: { type: String, required: true },
          title: { type: String, required: true },
          platform: { type: String, default: 'LeetCode' },
          url: { type: String, required: true },
          difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
          topic: { type: String, required: true },
          subtopic: { type: String, required: true },
          reason: { type: String, required: true },
          estimatedMinutes: { type: Number, default: 20 },
          prerequisites: { type: [String], default: [] },
          isRevision: { type: Boolean, default: false },
          state: {
            type: String,
            enum: ['pending', 'started', 'saved_for_later', 'reflected'],
            default: 'pending',
          },
          reflection: dsaReflectionSubSchema,
        },
      ],
      default: [],
    },
    dailySummary: {
      didWell: String,
      struggledWith: String,
      learned: String,
      toImprove: String,
      tomorrowFocus: String,
      sourceMode: { type: String, enum: ['live-llm', 'guided-fallback'] },
      generatedAt: String,
    },
    sourceMode: { type: String, enum: ['adaptive-engine', 'live-llm'], default: 'adaptive-engine' },
  },
  { timestamps: true },
);
dsaDailyPlanSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

const dsaAttemptSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dateKey: { type: String, required: true },
    problemId: { type: String, required: true },
    title: { type: String, required: true },
    platform: { type: String, default: 'LeetCode' },
    url: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
    topic: { type: String, required: true },
    subtopic: { type: String, required: true },
    reflection: { type: dsaReflectionSubSchema, required: true },
  },
  { timestamps: true },
);
dsaAttemptSchema.index({ userId: 1, dateKey: -1, topic: 1 });

const dsaRevisionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    problemId: { type: String, required: true },
    title: { type: String, required: true },
    topic: { type: String, required: true },
    url: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
    dueDate: { type: String, required: true, index: true },
    intervalDays: { type: Number, default: 1 },
    resetCount: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    reason: String,
  },
  { timestamps: true },
);
dsaRevisionSchema.index({ userId: 1, problemId: 1 }, { unique: true });

export const DsaDailyPlanModel = mongoose.model('DsaDailyPlan', dsaDailyPlanSchema);
export const DsaAttemptModel = mongoose.model('DsaAttempt', dsaAttemptSchema);
export const DsaRevisionModel = mongoose.model('DsaRevision', dsaRevisionSchema);

const syncStateSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    payload: { type: Schema.Types.Mixed, default: {} },
    clientUpdatedAt: { type: String },
  },
  { timestamps: true },
);

const telegramConfigSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    encryptedBotToken: { type: String, required: true },
    chatId: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },
    morningDsaEnabled: { type: Boolean, default: true },
    coachingReminderEnabled: { type: Boolean, default: true },
    workoutReminderEnabled: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const SyncStateModel = mongoose.model('SyncState', syncStateSchema);
export const TelegramConfigModel = mongoose.model('TelegramConfig', telegramConfigSchema);
