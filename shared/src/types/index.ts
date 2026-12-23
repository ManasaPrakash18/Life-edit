export type LifeCategory =
  | 'career'
  | 'health'
  | 'finance'
  | 'relationships'
  | 'personal_growth'
  | 'travel'
  | 'lifestyle'
  | 'content_creation'
  | 'hobbies';

export type AppMode =
  | 'standard'
  | 'low_energy'
  | 'overwhelm'
  | 'restart'
  | 'focus'
  | 'planning';

export type EnergyLevel = 'low' | 'medium' | 'high';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'critical';

export type TaskStatus =
  | 'inbox'
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'deferred'
  | 'cancelled';

export type GoalStatus = 'active' | 'paused' | 'achieved' | 'archived';

export type CaptureType = 'task' | 'idea' | 'reminder' | 'thought';

export type HabitFrequency = 'daily' | 'weekly' | 'custom';

export interface Subtask {
  id: string;
  title: string;
  isDone: boolean;
  estimatedMinutes?: number;
}

export interface MilestoneStep {
  id: string;
  title: string;
  done: boolean;
}

export interface Milestone {
  id: string;
  goalId: string;
  title: string;
  completionCriteria: string;
  targetDate?: string;
  status: 'not_started' | 'in_progress' | 'completed';
  progressPct: number;
  steps?: MilestoneStep[];
  weight?: number;
  xpReward?: number;
  worldRegion?: string;
  completedAt?: string;
}

export interface GoalMetric {
  targetValue: number;
  currentValue: number;
  unit: string;
  conditionalNote?: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: LifeCategory;
  priority: PriorityLevel;
  status: GoalStatus;
  startDate: string;
  targetDate: string;
  progressPct: number;
  isQualitative?: boolean;
  metrics?: GoalMetric;
  milestones: Milestone[];
  notes?: string;
  reflection?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  nextAction: string;
  category: LifeCategory;
  goalId?: string;
  projectId?: string;
  priority: PriorityLevel;
  energyRequired: EnergyLevel;
  status: TaskStatus;
  isDailyPriority: boolean;
  dailyPriorityDate?: string;
  dueDate?: string;
  scheduledStart?: string; // HH:mm in user's local timezone for preview/today
  estimatedMinutes?: number;
  actualMinutes?: number;
  subtasks: Subtask[];
  captureType?: CaptureType;
  notes?: string;
  completedAt?: string;
  createdAt: string;
}

export interface Habit {
  id: string;
  title: string;
  category: LifeCategory;
  frequencyType: HabitFrequency;
  targetPerWeek: number;
  energyRequired: EnergyLevel;
  preferredTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'anytime';
  isPaused: boolean;
  completedDates: string[]; // YYYY-MM-DD in Asia/Kolkata
}

export interface CoachingConfig {
  eventTitle: string;
  firstDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string | null; // null until confirmed
  daysOfWeek: number[]; // 0=Sun..6=Sat; empty until confirmed
  recurrenceConfirmed: boolean;
  timezone: string; // Asia/Kolkata
  commuteMinMinutes: number;
  commuteMaxMinutes: number;
  actualCommuteMinutes: number | null;
  prepBufferMinutes: number;
  notifications: {
    prepEnabled: boolean;
    departureEnabled: boolean;
    classStartEnabled: boolean;
    prepOffsetMinutes: number;
  };
  status: 'provisional' | 'confirmed';
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string | null; // nullable for provisional events
  category: LifeCategory | 'personal';
  source: 'local' | 'google' | 'coaching';
  status: 'confirmed' | 'provisional';
  location?: string;
  notes?: string;
}

export interface DistractionItem {
  id: string;
  text: string;
  createdAt: string;
  promotedToInbox?: boolean;
}

export interface FocusSessionRecord {
  id: string;
  taskId?: string;
  taskTitle: string;
  plannedMinutes: number;
  actualMinutes: number;
  mode: 'pomodoro' | 'custom';
  completedAt: string;
  xpEarned: number;
  distractions: DistractionItem[];
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  accent: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky';
  iconName: string;
  xpBonus: number;
}

export interface Project {
  id: string;
  title: string;
  category: LifeCategory;
  color: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream';
  goalId?: string;
}

export type AiProposalType =
  | 'goal_breakdown'
  | 'task_breakdown'
  | 'daily_plan'
  | 'weekly_review';

export type AiProposalStatus = 'pending' | 'applied' | 'dismissed';

export interface AiProposalItem {
  id: string;
  kind: 'milestone' | 'task' | 'subtask' | 'priority_pin' | 'insight';
  title: string;
  detail?: string;
  estimatedMinutes?: number;
  selected: boolean;
  targetId?: string;
}

export interface AiProposal {
  id: string;
  type: AiProposalType;
  title: string;
  summary: string;
  targetId?: string;
  status: AiProposalStatus;
  items: AiProposalItem[];
  sourceMode: 'live-llm' | 'guided-fallback';
  createdAt: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  suggestedMode?: AppMode;
  suggestedAction?: string;
  sourceMode?: 'live-llm' | 'guided-fallback';
  createdAt: string;
}

export type BucketCategory =
  | 'travel'
  | 'adventure'
  | 'learning'
  | 'health'
  | 'social'
  | 'creativity'
  | 'personal_growth'
  | 'lifestyle';

export type BucketStatus = 'dreaming' | 'planned' | 'in_progress' | 'completed';

export interface BucketMemoryPhoto {
  id: string;
  dataUrl: string;
  caption?: string;
  addedAt: string;
}

export interface BucketReflection {
  whatIDid: string;
  howIFelt: string;
  favouriteMoment: string;
  whatILearned: string;
  updatedAt: string;
}

export interface BucketItem {
  id: string;
  title: string;
  description?: string;
  category: BucketCategory;
  status: BucketStatus;
  targetDate?: string; // YYYY-MM-DD optional
  targetYear?: number;
  estimatedBudget?: number; // INR optional
  location?: string;
  notes?: string;
  photos: BucketMemoryPhoto[];
  reflection?: BucketReflection;
  completedAt?: string;
  createdAt: string;
}

export type FitnessCategory =
  | 'strength'
  | 'cardio'
  | 'yoga'
  | 'mobility'
  | 'stretching'
  | 'recovery';

export interface WorkoutRoutine {
  id: string;
  name: string;
  category: FitnessCategory;
  durationMinutes: number;
  energyLevel: EnergyLevel;
  instructions: string;
  referenceLink?: string;
  isCustom?: boolean;
}

export interface WeeklyFitnessSlot {
  dayIndex: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  dayLabel: string;
  routineId: string | null; // null = Rest & Recovery day
}

export interface FitnessReminderConfig {
  enabled: boolean;
  time: string; // HH:mm
  gentleMessage: string;
}

export type QuarterId = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface QuarterlyPlan {
  id: QuarterId;
  monthsLabel: string;
  theme: string;
  priorities: string[];
  monthlyTargets: string[];
  categories: LifeCategory[];
  isActiveFocus: boolean;
}

export type CareerTrack = 'dsa' | 'cs' | 'mern' | 'projects' | 'interview';
export type CareerTopicStatus = 'not_started' | 'learning' | 'revising' | 'confident';

export interface CareerTopic {
  id: string;
  track: CareerTrack;
  title: string;
  status: CareerTopicStatus;
  needsRevision: boolean;
  mistakeNotes?: string;
  lastReviewedAt?: string;
}

export type JobApplicationStatus =
  | 'wishlist'
  | 'applied'
  | 'oa'
  | 'interview'
  | 'offer'
  | 'rejected';

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  source?: string;
  referralContact?: string;
  status: JobApplicationStatus;
  appliedDate?: string;
  followUpDate?: string;
  feedbackNotes?: string;
  createdAt: string;
}

export interface CustomReward {
  id: string;
  title: string;
  costXp: number;
  isRedeemed: boolean;
}

export interface XpEvent {
  id: string;
  amount: number; // ALWAYS > 0 (non-punitive)
  sourceType: 'task' | 'habit' | 'focus' | 'milestone' | 'review' | 'capture';
  label: string;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  type: 'daily' | 'weekly' | 'monthly';
  periodKey: string;
  prompts: Record<string, string>;
  moodTag?: string;
  aiAnalysisConsent: boolean;
  updatedAt: string;
}

export type FinanceCategory =
  | 'accommodation'
  | 'food'
  | 'transportation'
  | 'education'
  | 'shopping'
  | 'personal_care'
  | 'entertainment'
  | 'travel'
  | 'savings'
  | 'investments';

export type FinanceEntryKind = 'income' | 'expense' | 'saving';

export interface FinanceEntry {
  id: string;
  kind: FinanceEntryKind;
  amount: number;
  category: FinanceCategory | 'income';
  title: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  notes?: string;
  createdAt: string;
}

export type FinanceLearningStatus = 'not_started' | 'learning' | 'understood';

export interface FinanceLearningTopic {
  id: string;
  title: string;
  summary: string;
  status: FinanceLearningStatus;
}

export interface FinanceProfile {
  immediateSavingsTarget: number; // default 100000
  stretchSavingsTarget: number; // default 300000
  emergencyFundTarget: number;
  travelFundTarget: number;
  currentSavingsBase: number; // starts honestly at 0
  emergencyFundCurrent: number; // starts honestly at 0
  travelFundCurrent: number; // starts honestly at 0
  learningStatuses: Record<string, FinanceLearningStatus>;
  monthlyReviews: Record<string, string>;
}

export type TravelChecklistGroup =
  | 'packing'
  | 'booking'
  | 'documents'
  | 'visa'
  | 'safety';

export interface TravelChecklistItem {
  id: string;
  group: TravelChecklistGroup;
  text: string;
  done: boolean;
}

export interface TravelItineraryDay {
  id: string;
  dayLabel: string;
  title: string;
  notes?: string;
}

export type TravelTripStatus = 'wishlist' | 'researching' | 'booked' | 'completed';

export interface TravelTrip {
  id: string;
  destination: string;
  country: string;
  datesLabel?: string;
  estimatedBudgetInr: number;
  allocatedBudgetInr: number;
  status: TravelTripStatus;
  isInternational: boolean;
  notes?: string;
  itinerary: TravelItineraryDay[];
  checklists: TravelChecklistItem[];
  createdAt: string;
}

export type ContentPlatform = 'instagram' | 'youtube' | 'both';
export type ContentStatus = 'idea' | 'scripting' | 'recording' | 'editing' | 'published';

export interface ContentChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ContentItem {
  id: string;
  title: string;
  platform: ContentPlatform;
  pillar: string;
  status: ContentStatus;
  scheduledDate?: string; // YYYY-MM-DD optional
  script: string;
  caption: string;
  recordingChecklist: ContentChecklistItem[];
  editingChecklist: ContentChecklistItem[];
  reflection?: string;
  createdAt: string;
}

export interface ContentProfile {
  igFollowersCurrent: number;
  igFollowersTarget: number; // aspirational 5000
  ytSubscribersCurrent: number;
  ytSubscribersTarget: number; // aspirational 1000
  igPostsPerWeek: number; // default 2
  ytCadenceWeeks: number; // default 2 (every 2–4 weeks)
  completedConfidenceChallenges: string[];
  monthlyReviews: Record<string, string>;
}

export type DsaProblemStatus =
  | 'not_started'
  | 'started'
  | 'saved_for_later'
  | 'solved_independently'
  | 'solved_with_hints'
  | 'solved_after_approach'
  | 'partially_solved'
  | 'could_not_solve';

export type DsaExperiencedDifficulty =
  | 'very_easy'
  | 'easy'
  | 'moderate'
  | 'difficult'
  | 'very_difficult';

export type DsaMainChallenge =
  | 'understanding'
  | 'approach'
  | 'data_structure'
  | 'algorithm'
  | 'coding'
  | 'debugging'
  | 'time_complexity'
  | 'edge_cases'
  | 'other';

export type DsaHelpNeeded =
  | 'no_help'
  | 'small_hint'
  | 'multiple_hints'
  | 'editorial';

export type DsaRevisionNeeded = 'yes' | 'no' | 'not_sure';

export interface DsaReflection {
  status?: DsaProblemStatus;
  difficultyExperienced?: DsaExperiencedDifficulty;
  whereStuck?: string;
  mainChallenge?: DsaMainChallenge;
  whatLearned?: string;
  mistakesMade?: string;
  helpNeeded?: DsaHelpNeeded;
  confidence?: number; // 1–5
  revisionNeeded?: DsaRevisionNeeded;
  isComplete: boolean;
  submittedAt: string;
}

export interface DsaAssignedQuestion {
  slot: 1 | 2;
  problemId: string;
  title: string;
  platform: 'LeetCode' | 'GeeksforGeeks';
  url: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  subtopic: string;
  reason: string;
  estimatedMinutes: number;
  prerequisites?: string[];
  isRevision: boolean;
  state: 'pending' | 'started' | 'saved_for_later' | 'reflected';
  reflection?: DsaReflection;
}

export interface DsaDailySummary {
  didWell: string;
  struggledWith: string;
  learned: string;
  toImprove: string;
  tomorrowFocus: string;
  sourceMode: 'live-llm' | 'guided-fallback';
  generatedAt: string;
}

export interface DsaDailyPlan {
  id: string;
  dateKey: string; // YYYY-MM-DD (Asia/Kolkata)
  learningFocus: string;
  questions: DsaAssignedQuestion[];
  dailySummary?: DsaDailySummary;
  sourceMode: 'adaptive-engine' | 'live-llm';
  createdAt: string;
}

export interface DsaAttemptRecord {
  id: string;
  dateKey: string;
  problemId: string;
  title: string;
  platform: string;
  url: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  subtopic: string;
  reflection: DsaReflection;
  createdAt: string;
}

export interface DsaRevisionItem {
  id: string;
  problemId: string;
  title: string;
  topic: string;
  url: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  dueDate: string; // YYYY-MM-DD
  intervalDays: number; // 1, 3, 7, 14, 30
  resetCount: number;
  status: 'pending' | 'completed';
  reason?: string;
}

export interface DsaTopicMastery {
  topic: string;
  attempted: number;
  solvedIndependently: number;
  recentConfidence: number | null;
  commonMistakes: string[];
  revisionsDue: number;
  masteryScore: number; // 0–100 weighted (never problem count alone)
  masteryLabel: 'Unexplored' | 'Foundational' | 'Building' | 'Solid' | 'Strong';
}
