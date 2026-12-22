import type { AppMode, BadgeDefinition, LifeCategory } from '../types/index.js';

export const BRAND = {
  name: 'Life Edit',
  tagline: 'Your life. Your rules. Your next chapter.',
  mission: 'Turn life goals into manageable daily actions.',
  philosophy: 'Progress over perfection.',
  motto: 'I work. I earn. I grow. I choose myself.',
  identity: 'I am employed, strong and independent. I decide my own life.',
  yearTitle: '2027 — My year of becoming.',
} as const;

export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

export interface CategoryMeta {
  id: LifeCategory;
  label: string;
  shortLabel: string;
  tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream';
  description: string;
}

export const CATEGORY_META: Record<LifeCategory, CategoryMeta> = {
  career: {
    id: 'career',
    label: 'Career',
    shortLabel: 'Career',
    tone: 'lavender',
    description: 'SWE prep, DSA, CS fundamentals, MERN & interviews',
  },
  health: {
    id: 'health',
    label: 'Health',
    shortLabel: 'Health',
    tone: 'mint',
    description: 'Strength, regular PG vegetarian meals, posture & sleep',
  },
  finance: {
    id: 'finance',
    label: 'Finance',
    shortLabel: 'Finance',
    tone: 'sky',
    description: 'Savings targets, emergency fund & financial literacy',
  },
  relationships: {
    id: 'relationships',
    label: 'Relationships & Social',
    shortLabel: 'Social',
    tone: 'pink',
    description: 'Friendships, boundaries, emotional independence & joy',
  },
  personal_growth: {
    id: 'personal_growth',
    label: 'Personal Growth',
    shortLabel: 'Growth',
    tone: 'peach',
    description: 'Confidence, calm thinking, reading & communication',
  },
  travel: {
    id: 'travel',
    label: 'Travel',
    shortLabel: 'Travel',
    tone: 'sky',
    description: '2027 international trip & domestic escapes',
  },
  lifestyle: {
    id: 'lifestyle',
    label: 'Lifestyle',
    shortLabel: 'Lifestyle',
    tone: 'cream',
    description: 'Practical independence & peaceful Bengaluru living',
  },
  content_creation: {
    id: 'content_creation',
    label: 'Content Creation',
    shortLabel: 'Content',
    tone: 'peach',
    description: 'Instagram & YouTube consistency, scripts & on-camera confidence',
  },
  hobbies: {
    id: 'hobbies',
    label: 'Hobbies & Fun',
    shortLabel: 'Hobbies',
    tone: 'pink',
    description: 'Crochet, dance, reading (12 books) & pure joy',
  },
};

export interface AppModeMeta {
  id: AppMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const APP_MODES: AppModeMeta[] = [
  {
    id: 'standard',
    label: 'Standard',
    shortLabel: 'Standard',
    description: 'Your balanced daily view with up to 3 priorities.',
  },
  {
    id: 'low_energy',
    label: 'Low Energy',
    shortLabel: 'Low Energy',
    description: 'Gentle view surfacing lower-effort tasks only.',
  },
  {
    id: 'overwhelm',
    label: 'Overwhelm Mode',
    shortLabel: 'Calm',
    description: 'Hides extras and shows just the next 3 calm actions.',
  },
  {
    id: 'restart',
    label: 'Restart Mode',
    shortLabel: 'Restart',
    description: 'Reset softly after missed days — zero guilt.',
  },
  {
    id: 'focus',
    label: 'Focus Mode',
    shortLabel: 'Focus',
    description: 'Pick one task and step into a distraction-free sprint.',
  },
  {
    id: 'planning',
    label: 'Planning Mode',
    shortLabel: 'Plan',
    description: 'Choose up to 3 realistic priorities with buffers.',
  },
];

export const DAILY_XP_SPARK_GOAL = 100;

export const LEVEL_TITLES: Array<{ minLevel: number; title: string }> = [
  { minLevel: 1, title: 'Fresh Chapter' },
  { minLevel: 2, title: 'Momentum Builder' },
  { minLevel: 3, title: 'Steady Climber' },
  { minLevel: 4, title: 'Focus Wizard' },
  { minLevel: 5, title: 'Routine Architect' },
  { minLevel: 7, title: 'Future Engineer' },
  { minLevel: 10, title: 'Main Character' },
];

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-step',
    title: 'First Small Step',
    description: 'Completed a task — starting is the hardest part.',
    accent: 'mint',
    iconName: 'Sprout',
    xpBonus: 25,
  },
  {
    id: 'gentle-return',
    title: 'Graceful Restart',
    description: 'Used Restart Mode to come back without guilt.',
    accent: 'lavender',
    iconName: 'RotateCcw',
    xpBonus: 25,
  },
  {
    id: 'deep-focus',
    title: 'Focus Sanctuary',
    description: 'Finished a distraction-free Focus Room session.',
    accent: 'sky',
    iconName: 'Headphones',
    xpBonus: 40,
  },
  {
    id: 'brain-unclutter',
    title: 'Clear Headspace',
    description: 'Parked a wandering thought in Quick Capture.',
    accent: 'peach',
    iconName: 'Sparkles',
    xpBonus: 15,
  },
  {
    id: 'care-anchor',
    title: 'Body & Mind Anchor',
    description: 'Checked in with a health or wellbeing habit.',
    accent: 'pink',
    iconName: 'Heart',
    xpBonus: 20,
  },
  {
    id: 'daily-spark',
    title: 'Daily Spark Hit',
    description: 'Earned 100+ XP in a single day at your own pace.',
    accent: 'peach',
    iconName: 'Zap',
    xpBonus: 30,
  },
  {
    id: 'triple-focus',
    title: 'Top Three Hero',
    description: 'Finished 3 tasks on your board.',
    accent: 'lavender',
    iconName: 'Crown',
    xpBonus: 50,
  },
  {
    id: 'goal-dreamer',
    title: '2027 Visionary',
    description: 'Added or updated a milestone for your next chapter.',
    accent: 'sky',
    iconName: 'Compass',
    xpBonus: 25,
  },
  {
    id: 'habit-groove',
    title: 'Gentle Rhythm',
    description: 'Checked in on 3+ habits in a single day.',
    accent: 'mint',
    iconName: 'Flame',
    xpBonus: 30,
  },
  {
    id: 'treat-yourself',
    title: 'Joy Protected',
    description: 'Claimed a personal reward you earned.',
    accent: 'pink',
    iconName: 'Gift',
    xpBonus: 20,
  },
];

export const MAX_DAILY_PRIORITIES = 3;

import type { BucketCategory, BucketStatus } from '../types/index.js';

export const BUCKET_CATEGORY_META: Record<
  BucketCategory,
  { id: BucketCategory; label: string; shortLabel: string; tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream' }
> = {
  travel: { id: 'travel', label: 'Travel', shortLabel: 'Travel', tone: 'sky' },
  adventure: { id: 'adventure', label: 'Adventure', shortLabel: 'Adventure', tone: 'peach' },
  learning: { id: 'learning', label: 'Learning', shortLabel: 'Learning', tone: 'lavender' },
  health: { id: 'health', label: 'Health', shortLabel: 'Health', tone: 'mint' },
  social: { id: 'social', label: 'Social Experiences', shortLabel: 'Social', tone: 'pink' },
  creativity: { id: 'creativity', label: 'Creativity', shortLabel: 'Creativity', tone: 'cream' },
  personal_growth: { id: 'personal_growth', label: 'Personal Growth', shortLabel: 'Growth', tone: 'peach' },
  lifestyle: { id: 'lifestyle', label: 'Lifestyle', shortLabel: 'Lifestyle', tone: 'lavender' },
};

export const BUCKET_STATUS_META: Record<
  BucketStatus,
  { id: BucketStatus; label: string; tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream' }
> = {
  dreaming: { id: 'dreaming', label: 'Dreaming', tone: 'cream' },
  planned: { id: 'planned', label: 'Planned', tone: 'sky' },
  in_progress: { id: 'in_progress', label: 'In Progress', tone: 'peach' },
  completed: { id: 'completed', label: 'Completed', tone: 'mint' },
};

import type { FitnessCategory } from '../types/index.js';

export const FITNESS_CATEGORY_META: Record<
  FitnessCategory,
  { id: FitnessCategory; label: string; tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream' }
> = {
  strength: { id: 'strength', label: 'Strength Training', tone: 'mint' },
  cardio: { id: 'cardio', label: 'Cardio', tone: 'pink' },
  yoga: { id: 'yoga', label: 'Yoga', tone: 'lavender' },
  mobility: { id: 'mobility', label: 'Mobility', tone: 'sky' },
  stretching: { id: 'stretching', label: 'Stretching', tone: 'peach' },
  recovery: { id: 'recovery', label: 'Recovery', tone: 'cream' },
};

import type {
  FinanceCategory,
  FinanceLearningTopic,
  FinanceProfile,
  TravelChecklistGroup,
  TravelTrip,
} from '../types/index.js';

export const FINANCE_CATEGORY_META: Record<
  FinanceCategory,
  { id: FinanceCategory; label: string; tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream' }
> = {
  accommodation: { id: 'accommodation', label: 'Accommodation', tone: 'cream' },
  food: { id: 'food', label: 'Food', tone: 'peach' },
  transportation: { id: 'transportation', label: 'Transportation', tone: 'sky' },
  education: { id: 'education', label: 'Education', tone: 'lavender' },
  shopping: { id: 'shopping', label: 'Shopping', tone: 'pink' },
  personal_care: { id: 'personal_care', label: 'Personal care', tone: 'mint' },
  entertainment: { id: 'entertainment', label: 'Entertainment', tone: 'pink' },
  travel: { id: 'travel', label: 'Travel', tone: 'sky' },
  savings: { id: 'savings', label: 'Savings', tone: 'mint' },
  investments: { id: 'investments', label: 'Investments', tone: 'lavender' },
};

export const DEFAULT_FINANCE_PROFILE: FinanceProfile = {
  immediateSavingsTarget: 100000,
  stretchSavingsTarget: 300000,
  emergencyFundTarget: 50000,
  travelFundTarget: 0,
  currentSavingsBase: 0,
  emergencyFundCurrent: 0,
  travelFundCurrent: 0,
  learningStatuses: {},
  monthlyReviews: {},
};

export const INITIAL_FINANCE_LEARNING: FinanceLearningTopic[] = [
  {
    id: 'fin-salary',
    title: 'Salary Structure & Take-Home Pay',
    summary: 'Understand CTC vs fixed pay, EPF, professional tax, and actual monthly bank credit.',
    status: 'not_started',
  },
  {
    id: 'fin-budget',
    title: 'Budgeting Basics',
    summary: 'Simple fixed-needs, savings-first, and guilt-free spending buckets without obsessing over every rupee.',
    status: 'not_started',
  },
  {
    id: 'fin-tax',
    title: 'Taxation Basics (India)',
    summary: 'Old vs new tax regime basics, slabs, TDS, Form 16, and filing dates.',
    status: 'not_started',
  },
  {
    id: 'fin-banking',
    title: 'Banking & Responsible Credit',
    summary: 'Savings accounts, FD liquidity, credit score basics, and avoiding unnecessary debt.',
    status: 'not_started',
  },
  {
    id: 'fin-investing',
    title: 'Emergency Funds & Conservative Investing',
    summary: 'Build liquid safety first before learning about diversified, low-risk long-term options.',
    status: 'not_started',
  },
  {
    id: 'fin-gold',
    title: 'Gold Savings Overview',
    summary: 'Compare physical gold, digital gold, gold ETFs, and liquidity/safety considerations.',
    status: 'not_started',
  },
];

export const TRAVEL_CHECKLIST_GROUP_META: Record<
  TravelChecklistGroup,
  { id: TravelChecklistGroup; label: string; tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream' }
> = {
  packing: { id: 'packing', label: 'Packing', tone: 'peach' },
  booking: { id: 'booking', label: 'Booking', tone: 'sky' },
  documents: { id: 'documents', label: 'Documents', tone: 'cream' },
  visa: { id: 'visa', label: 'Visa Research', tone: 'lavender' },
  safety: { id: 'safety', label: 'Safety Prep', tone: 'mint' },
};

export const INITIAL_TRAVEL_WISHLIST: Omit<TravelTrip, 'createdAt'>[] = [
  {
    id: 'trip-vietnam',
    destination: 'Vietnam',
    country: 'Vietnam',
    datesLabel: 'Q3 2027 (tentative)',
    estimatedBudgetInr: 0,
    allocatedBudgetInr: 0,
    status: 'wishlist',
    isInternational: true,
    notes: 'Possible first international trip. Research realistic flights, stays, and visa rules before budgeting.',
    itinerary: [],
    checklists: [
      { id: 'vn-doc-1', group: 'documents', text: 'Check passport validity (6+ months)', done: false },
      { id: 'vn-visa-1', group: 'visa', text: 'Research Vietnam e-visa process & fees', done: false },
      { id: 'vn-safe-1', group: 'safety', text: 'Save embassy contact & travel insurance notes', done: false },
    ],
  },
  {
    id: 'trip-bali',
    destination: 'Bali',
    country: 'Indonesia',
    datesLabel: 'Alternative Q3 2027',
    estimatedBudgetInr: 0,
    allocatedBudgetInr: 0,
    status: 'wishlist',
    isInternational: true,
    notes: 'Alternative option for 2027 international trip — beaches, hikes, and sunset views.',
    itinerary: [],
    checklists: [
      { id: 'bl-doc-1', group: 'documents', text: 'Check passport validity (6+ months)', done: false },
      { id: 'bl-visa-1', group: 'visa', text: 'Research Indonesia visa-on-arrival requirements', done: false },
      { id: 'bl-safe-1', group: 'safety', text: 'Research safe neighbourhoods & local transport', done: false },
    ],
  },
  {
    id: 'trip-domestic',
    destination: 'Domestic Escape (India)',
    country: 'India',
    datesLabel: 'Flexible 2027',
    estimatedBudgetInr: 0,
    allocatedBudgetInr: 0,
    status: 'wishlist',
    isInternational: false,
    notes: 'Short weekend getaway or beach sunset trip inside India when finances permit.',
    itinerary: [],
    checklists: [
      { id: 'dm-book-1', group: 'booking', text: 'Compare budget train/bus/stay options', done: false },
      { id: 'dm-pack-1', group: 'packing', text: 'Light backpack essentials checklist', done: false },
    ],
  },
];

import type { ContentChecklistItem, ContentProfile, ContentStatus } from '../types/index.js';

export const CONTENT_PILLARS = [
  'Lifestyle',
  'Education',
  'Personal development',
  'Emotional health',
  'Mental wellbeing',
  'Funny & relatable',
  'Student life',
  'Learning & career journey',
  'Independent living',
  'Personal experiences',
] as const;

export const CONTENT_STATUS_META: Record<
  ContentStatus,
  { id: ContentStatus; label: string; tone: 'cream' | 'lavender' | 'peach' | 'sky' | 'mint' }
> = {
  idea: { id: 'idea', label: 'Idea', tone: 'cream' },
  scripting: { id: 'scripting', label: 'Scripting', tone: 'lavender' },
  recording: { id: 'recording', label: 'Recording', tone: 'peach' },
  editing: { id: 'editing', label: 'Editing', tone: 'sky' },
  published: { id: 'published', label: 'Published', tone: 'mint' },
};

export const DEFAULT_RECORDING_CHECKLIST: ContentChecklistItem[] = [
  { id: 'rec-1', label: 'Natural light & tidy background', done: false },
  { id: 'rec-2', label: 'Check mic / quiet room', done: false },
  { id: 'rec-3', label: 'Record a relaxed test line', done: false },
  { id: 'rec-4', label: 'Capture main takes (no perfectionism)', done: false },
];

export const DEFAULT_EDITING_CHECKLIST: ContentChecklistItem[] = [
  { id: 'ed-1', label: 'Trim pauses & dead air', done: false },
  { id: 'ed-2', label: 'Add readable captions', done: false },
  { id: 'ed-3', label: 'Write honest caption & hook', done: false },
  { id: 'ed-4', label: 'Export & publish (or schedule)', done: false },
];

export const DEFAULT_CONTENT_PROFILE: ContentProfile = {
  igFollowersCurrent: 0,
  igFollowersTarget: 5000,
  ytSubscribersCurrent: 0,
  ytSubscribersTarget: 1000,
  igPostsPerWeek: 2,
  ytCadenceWeeks: 3,
  completedConfidenceChallenges: [],
  monthlyReviews: {},
};

export const ON_CAMERA_CHALLENGES: Array<{ id: string; title: string; tip: string }> = [
  { id: 'cam-1', title: 'Record a 15-second private voice/video diary', tip: 'Never post it — just get used to hearing your own voice.' },
  { id: 'cam-2', title: 'Tell one funny daily moment to the lens', tip: 'Pretend you are sending a quick voice note to a close friend.' },
  { id: 'cam-3', title: 'Explain one concept you learned today in 30 seconds', tip: 'Simple language beats fancy vocabulary every time.' },
  { id: 'cam-4', title: 'One-take story without restarting', tip: 'Let small stumbles stay — relatability builds trust.' },
  { id: 'cam-5', title: 'Walk-and-talk casual clip outdoors', tip: 'Moving naturally removes stiff camera posture.' },
  { id: 'cam-6', title: 'Post one imperfect piece on purpose', tip: 'Done teaches far more than polishing for two weeks.' },
];
