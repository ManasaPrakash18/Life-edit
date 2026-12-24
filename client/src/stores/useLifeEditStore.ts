import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  BADGE_DEFINITIONS,
  DAILY_XP_SPARK_GOAL,
  DEFAULT_TIMEZONE,
  INITIAL_BUCKET_ITEMS,
  INITIAL_COACHING_CONFIG,
  INITIAL_FITNESS_REMINDER,
  INITIAL_GOALS_2027,
  INITIAL_QUARTERLY_ROADMAP_2027,
  INITIAL_REWARDS,
  INITIAL_WEEKLY_FITNESS_PLAN,
  INITIAL_WORKOUT_ROUTINES,
  INITIAL_XP_EVENTS,
  MAX_DAILY_PRIORITIES,
  calculateLevelProgress,
  createInitialCalendarEvents,
  createInitialHabits,
  createInitialTasks,
  getLocalDateKey,
  type AppMode,
  type BucketCategory,
  type BucketItem,
  type BucketMemoryPhoto,
  type BucketReflection,
  type BucketStatus,
  type CalendarEvent,
  type CaptureType,
  type CoachingConfig,
  type CustomReward,
  type DistractionItem,
  type EnergyLevel,
  type FitnessReminderConfig,
  type FocusSessionRecord,
  type Goal,
  type Habit,
  type HabitFrequency,
  type LifeCategory,
  type PriorityLevel,
  type QuarterId,
  type QuarterlyPlan,
  type Task,
  type TaskStatus,
  type WeeklyFitnessSlot,
  type WorkoutRoutine,
  type XpEvent,
} from '@life-edit/shared';
import { createId } from '../lib/utils';
import { playPaperClick, playPencilStrike } from '../lib/uiSounds';

export type ThemeMode = 'light' | 'dark';

export interface ToastNotice {
  id: string;
  message: string;
  tone?: 'lavender' | 'mint' | 'peach' | 'sky' | 'pink' | 'cream';
}

export interface InAppNotification {
  id: string;
  title: string;
  body: string;
  category: 'coaching' | 'morning' | 'habit' | 'evening';
  read: boolean;
  snoozedUntil?: string;
  createdAt: string;
}

export interface QuietHoursConfig {
  enabled: boolean;
  start: string; // HH:mm
  end: string; // HH:mm
}

interface LifeEditState {
  theme: ThemeMode;
  appMode: AppMode;
  sidebarCollapsed: boolean;
  quickCaptureOpen: boolean;
  mobileMoreOpen: boolean;
  activeFocusTaskId: string | null;
  toasts: ToastNotice[];
  celebrationKey: number;

  todayKey: string;
  goals: Goal[];
  quarterlyRoadmap: QuarterlyPlan[];
  bucketItems: BucketItem[];
  workoutRoutines: WorkoutRoutine[];
  weeklyFitnessPlan: WeeklyFitnessSlot[];
  fitnessReminder: FitnessReminderConfig;
  dailyRoutineChecks: Record<string, boolean>;
  tasks: Task[];
  habits: Habit[];
  calendarEvents: CalendarEvent[];
  coachingConfig: CoachingConfig;
  focusHistory: FocusSessionRecord[];
  xpEvents: XpEvent[];
  rewards: CustomReward[];
  unlockedBadgeIds: string[];
  notifications: InAppNotification[];
  quietHours: QuietHoursConfig;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setAppMode: (mode: AppMode) => void;
  toggleSidebar: () => void;
  setQuickCaptureOpen: (open: boolean) => void;
  setMobileMoreOpen: (open: boolean) => void;
  setActiveFocusTaskId: (id: string | null) => void;
  triggerCelebration: () => void;
  pushToast: (message: string, tone?: ToastNotice['tone']) => void;
  dismissToast: (id: string) => void;

  // Goals CRUD
  addGoal: (input: {
    title: string;
    description: string;
    category: LifeCategory;
    priority: PriorityLevel;
    targetDate: string;
    isQualitative: boolean;
  }) => void;
  addMilestone: (goalId: string, title: string, completionCriteria: string) => void;
  updateMilestoneProgress: (goalId: string, milestoneId: string, progressPct: number) => void;
  toggleMilestonePin: (goalId: string, milestoneId: string) => void;
  editMilestoneTitle: (goalId: string, milestoneId: string, title: string) => void;
  toggleMilestoneStep: (goalId: string, milestoneId: string, stepId: string) => void;
  reorderMilestone: (goalId: string, milestoneId: string, dir: 'up' | 'down') => void;
  deleteGoal: (goalId: string) => void;
  setActiveQuarter: (quarterId: QuarterId) => void;

  // Bucket List CRUD
  setBucketItems: (items: BucketItem[]) => void;
  addBucketItem: (input: {
    title: string;
    description?: string;
    category: BucketCategory;
    status: BucketStatus;
    targetDate?: string;
    targetYear?: number;
    estimatedBudget?: number;
    location?: string;
    notes?: string;
    photos?: BucketMemoryPhoto[];
  }) => BucketItem;
  updateBucketItem: (id: string, partial: Partial<BucketItem>) => boolean;
  deleteBucketItem: (id: string) => void;
  saveBucketReflection: (id: string, reflection: Omit<BucketReflection, 'updatedAt'>) => void;
  addBucketPhoto: (id: string, photo: Omit<BucketMemoryPhoto, 'id' | 'addedAt'>) => void;
  removeBucketPhoto: (id: string, photoId: string) => void;

  // Fitness & Movement Planner (NOT a tracker — no sets/reps/calories/weights)
  addWorkoutRoutine: (input: Omit<WorkoutRoutine, 'id' | 'isCustom'>) => void;
  updateWorkoutRoutine: (id: string, partial: Partial<WorkoutRoutine>) => void;
  deleteWorkoutRoutine: (id: string) => void;
  assignFitnessDay: (dayIndex: number, routineId: string | null) => void;
  swapFitnessDays: (dayA: number, dayB: number) => void;
  updateFitnessReminder: (partial: Partial<FitnessReminderConfig>) => void;
  toggleDailyRoutineStep: (stepKey: string, label: string) => void;

  // Tasks CRUD
  addQuickCapture: (input: {
    title: string;
    captureType: CaptureType;
    category: LifeCategory;
    energyRequired: EnergyLevel;
  }) => void;
  addTask: (input: {
    title: string;
    nextAction: string;
    category: LifeCategory;
    priority: PriorityLevel;
    energyRequired: EnergyLevel;
    estimatedMinutes?: number;
    isDailyPriority?: boolean;
  }) => void;
  addSubtask: (taskId: string, title: string) => void;
  moveTaskStatus: (taskId: string, status: TaskStatus) => void;
  deleteTask: (taskId: string) => void;
  toggleTaskComplete: (taskId: string) => void;
  toggleTaskSubtask: (taskId: string, subtaskId: string) => void;
  toggleDailyPriority: (taskId: string) => void;
  deferTask: (taskId: string) => void;

  // Habits CRUD
  addHabit: (input: {
    title: string;
    category: LifeCategory;
    frequencyType: HabitFrequency;
    targetPerWeek: number;
    preferredTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'anytime';
  }) => void;
  deleteHabit: (habitId: string) => void;
  toggleHabitToday: (habitId: string) => void;
  toggleHabitDate: (habitId: string, dateKey: string) => void;
  resetXpToZero: () => void;
  toggleHabitPause: (habitId: string) => void;

  // Calendar CRUD & Coaching
  addCalendarEvent: (input: Omit<CalendarEvent, 'id' | 'source'>) => void;
  deleteCalendarEvent: (eventId: string) => void;
  updateCoachingConfig: (partial: Partial<CoachingConfig>) => void;

  // Focus & Gamification
  recordFocusSession: (session: {
    taskId?: string;
    taskTitle: string;
    plannedMinutes: number;
    actualMinutes: number;
    distractions: DistractionItem[];
  }) => void;
  promoteDistractionToInbox: (text: string) => void;
  redeemReward: (rewardId: string) => void;
  addCustomReward: (title: string, costXp: number) => void;
  markAllNotificationsRead: () => void;
  snoozeNotification: (id: string, minutes: 5 | 10 | 15) => void;
  dismissNotification: (id: string) => void;
  updateQuietHours: (partial: Partial<QuietHoursConfig>) => void;
  resetPreviewData: () => void;
}

const initialTodayKey = getLocalDateKey(new Date(), DEFAULT_TIMEZONE);

function makePositiveXp(
  amount: number,
  sourceType: XpEvent['sourceType'],
  label: string,
): XpEvent {
  return {
    id: createId('xp'),
    amount: Math.max(1, Math.round(amount)),
    sourceType,
    label,
    createdAt: new Date().toISOString(),
  };
}

export const useLifeEditStore = create<LifeEditState>()(
  persist(
    (set, get) => {
      const awardXpAndBadges = (
        event: XpEvent,
        maybeBadgeIds: string[] = [],
        celebrate = false,
      ) => {
        const before = get();
        const prevTotal = before.xpEvents.reduce((s, e) => s + e.amount, 0);
        const prevLevel = calculateLevelProgress(prevTotal).level;
        const todayStart = before.todayKey;
        const prevTodayXp = before.xpEvents
          .filter((e) => e.createdAt.slice(0, 10) === todayStart)
          .reduce((s, e) => s + e.amount, 0);

        const nextUnlocked = new Set(before.unlockedBadgeIds);
        const newlyUnlockedTitles: string[] = [];

        const tryUnlock = (badgeId: string) => {
          if (!nextUnlocked.has(badgeId)) {
            nextUnlocked.add(badgeId);
            const def = BADGE_DEFINITIONS.find((b) => b.id === badgeId);
            if (def) newlyUnlockedTitles.push(def.title);
          }
        };

        maybeBadgeIds.forEach(tryUnlock);

        const nextEvents = [...before.xpEvents, event];
        const nextTodayXp = prevTodayXp + event.amount;
        if (nextTodayXp >= DAILY_XP_SPARK_GOAL && prevTodayXp < DAILY_XP_SPARK_GOAL) {
          tryUnlock('daily-spark');
        }

        const completedTasks = before.tasks.filter((t) => t.status === 'completed').length;
        if (completedTasks >= 3) tryUnlock('triple-focus');

        const habitsDoneToday = before.habits.filter((h) =>
          h.completedDates.includes(before.todayKey),
        ).length;
        if (habitsDoneToday >= 3) tryUnlock('habit-groove');

        const newTotal = prevTotal + event.amount;
        const newLevel = calculateLevelProgress(newTotal).level;
        const leveledUp = newLevel > prevLevel;

        set({
          xpEvents: nextEvents,
          unlockedBadgeIds: Array.from(nextUnlocked),
          ...(celebrate || leveledUp || newlyUnlockedTitles.length > 0
            ? { celebrationKey: Date.now() }
            : {}),
        });

        if (leveledUp) {
          get().pushToast(
            `Level Up! Welcome to Level ${newLevel} (${calculateLevelProgress(newTotal).title})!`,
            'pink',
          );
        } else if (newlyUnlockedTitles.length > 0) {
          get().pushToast(`Badge unlocked: ${newlyUnlockedTitles[0]}!`, 'peach');
        }
      };

      return {
        theme: 'light',
        appMode: 'standard',
        sidebarCollapsed: false,
        quickCaptureOpen: false,
        mobileMoreOpen: false,
        activeFocusTaskId: null,
        toasts: [],
        celebrationKey: 0,

        todayKey: initialTodayKey,
        goals: INITIAL_GOALS_2027,
        quarterlyRoadmap: INITIAL_QUARTERLY_ROADMAP_2027,
        bucketItems: INITIAL_BUCKET_ITEMS,
        workoutRoutines: INITIAL_WORKOUT_ROUTINES,
        weeklyFitnessPlan: INITIAL_WEEKLY_FITNESS_PLAN,
        fitnessReminder: INITIAL_FITNESS_REMINDER,
        dailyRoutineChecks: {},
        tasks: createInitialTasks(initialTodayKey),
        habits: createInitialHabits(initialTodayKey),
        calendarEvents: createInitialCalendarEvents(initialTodayKey),
        coachingConfig: INITIAL_COACHING_CONFIG,
        focusHistory: [],
        xpEvents: INITIAL_XP_EVENTS,
        rewards: INITIAL_REWARDS,
        unlockedBadgeIds: ['first-step', 'care-anchor'],
        notifications: [
          {
            id: 'notif-coaching-prep',
            title: 'Coaching Class reminder (11 Jan 2027)',
            body: 'Provisional start at 10:30 AM IST. Leave between 9:30–10:00 AM once confirmed.',
            category: 'coaching',
            read: false,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'notif-morning-plan',
            title: 'Gentle morning check-in',
            body: 'Pick up to 3 realistic priorities — leave buffers between blocks.',
            category: 'morning',
            read: false,
            createdAt: new Date().toISOString(),
          },
        ],
        quietHours: { enabled: true, start: '22:30', end: '07:30' },

        setTheme: (theme) => set({ theme }),
        toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
        setAppMode: (appMode) => {
          set({ appMode });
          if (appMode === 'restart') {
            awardXpAndBadges(
              makePositiveXp(15, 'habit', 'Returned gently with Restart Mode'),
              ['gentle-return'],
            );
            get().pushToast('Restart mode on. Zero guilt, fresh slate (+15 XP).', 'lavender');
          } else if (appMode === 'overwhelm') {
            get().pushToast('Calm mode on. Just 3 gentle steps.', 'mint');
          }
        },
        toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
        setQuickCaptureOpen: (quickCaptureOpen) => set({ quickCaptureOpen }),
        setMobileMoreOpen: (mobileMoreOpen) => set({ mobileMoreOpen }),
        setActiveFocusTaskId: (activeFocusTaskId) => set({ activeFocusTaskId }),
        triggerCelebration: () => set({ celebrationKey: Date.now() }),

        pushToast: (message, tone = 'lavender') => {
          const id = createId('toast');
          set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone }] }));
          window.setTimeout(() => {
            set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
          }, 3800);
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

        // Goals CRUD
        addGoal: (input) => {
          const goal: Goal = {
            id: createId('goal'),
            ...input,
            status: 'active',
            startDate: get().todayKey,
            progressPct: 0,
            milestones: [],
          };
          set((s) => ({ goals: [goal, ...s.goals] }));
          awardXpAndBadges(
            makePositiveXp(25, 'milestone', `Created goal: ${goal.title}`),
            ['goal-dreamer'],
            true,
          );
          get().pushToast('New goal added! (+25 XP)', 'lavender');
        },
        addMilestone: (goalId, title, completionCriteria) => {
          if (!title.trim()) return;
          set((s) => ({
            goals: s.goals.map((g) => {
              if (g.id !== goalId) return g;
              const milestones = [
                ...g.milestones,
                {
                  id: createId('ms'),
                  goalId,
                  title: title.trim(),
                  completionCriteria: completionCriteria.trim() || 'Clear steady progress',
                  status: 'not_started' as const,
                  progressPct: 0,
                },
              ];
              const avg = Math.round(
                milestones.reduce((sum, m) => sum + m.progressPct, 0) / milestones.length,
              );
              return { ...g, milestones, progressPct: avg };
            }),
          }));
          awardXpAndBadges(
            makePositiveXp(15, 'milestone', `Added milestone: ${title.trim()}`),
            ['goal-dreamer'],
          );
        },
        toggleMilestonePin: (goalId, milestoneId) => {
          const goal = get().goals.find((g) => g.id === goalId);
          const ms = goal?.milestones.find((m) => m.id === milestoneId);
          if (!ms) return;
          const nextPct = ms.status === 'completed' ? 0 : 100;
          playPaperClick();
          get().updateMilestoneProgress(goalId, milestoneId, nextPct);
        },
        editMilestoneTitle: (goalId, milestoneId, title) => {
          const trimmed = title.trim();
          if (!trimmed) return;
          set((s) => ({
            goals: s.goals.map((g) =>
              g.id !== goalId
                ? g
                : {
                    ...g,
                    milestones: g.milestones.map((m) =>
                      m.id === milestoneId ? { ...m, title: trimmed } : m,
                    ),
                  },
            ),
          }));
        },
        updateMilestoneProgress: (goalId, milestoneId, progressPct) => {
          const clamped = Math.max(0, Math.min(100, progressPct));
          set((s) => ({
            goals: s.goals.map((g) => {
              if (g.id !== goalId) return g;
              const milestones = g.milestones.map((m) =>
                m.id === milestoneId
                  ? {
                      ...m,
                      progressPct: clamped,
                      status: (clamped >= 100
                        ? 'completed'
                        : clamped > 0
                          ? 'in_progress'
                          : 'not_started') as 'not_started' | 'in_progress' | 'completed',
                    }
                  : m,
              );
              const totalWeight = milestones.reduce((sum, m) => sum + (m.weight ?? 1), 0);
              const avg =
                milestones.length === 0 || totalWeight === 0
                  ? g.progressPct
                  : Math.round(
                      milestones.reduce((sum, m) => sum + m.progressPct * (m.weight ?? 1), 0) /
                        totalWeight,
                    );
              return { ...g, milestones, progressPct: avg };
            }),
          }));
          if (clamped >= 100) {
            awardXpAndBadges(
              makePositiveXp(50, 'milestone', 'Completed a goal milestone!'),
              ['goal-dreamer'],
              true,
            );
            get().pushToast('Milestone complete! (+50 XP)', 'mint');
          }
        },
        toggleMilestoneStep: (goalId, milestoneId, stepId) => {
          set((s) => ({
            goals: s.goals.map((g) => {
              if (g.id !== goalId) return g;
              const milestones = g.milestones.map((m) => {
                if (m.id !== milestoneId || !m.steps?.length) return m;
                const steps = m.steps.map((st) =>
                  st.id === stepId ? { ...st, done: !st.done } : st,
                );
                const doneCount = steps.filter((st) => st.done).length;
                const pct = Math.round((doneCount / steps.length) * 100);
                return {
                  ...m,
                  steps,
                  progressPct: pct,
                  status: (pct >= 100
                    ? 'completed'
                    : pct > 0
                      ? 'in_progress'
                      : 'not_started') as 'not_started' | 'in_progress' | 'completed',
                };
              });
              const totalWeight = milestones.reduce((sum, m) => sum + (m.weight ?? 1), 0);
              const avg =
                milestones.length === 0 || totalWeight === 0
                  ? g.progressPct
                  : Math.round(
                      milestones.reduce((sum, m) => sum + m.progressPct * (m.weight ?? 1), 0) /
                        totalWeight,
                    );
              return { ...g, milestones, progressPct: avg };
            }),
          }));
        },

        reorderMilestone: (goalId, milestoneId, dir) => {
          set((s) => ({
            goals: s.goals.map((g) => {
              if (g.id !== goalId) return g;
              const idx = g.milestones.findIndex((m) => m.id === milestoneId);
              if (idx === -1) return g;
              const target = dir === 'up' ? idx - 1 : idx + 1;
              if (target < 0 || target >= g.milestones.length) return g;
              const milestones = [...g.milestones];
              const [item] = milestones.splice(idx, 1);
              milestones.splice(target, 0, item);
              return { ...g, milestones };
            }),
          }));
        },

        deleteGoal: (goalId) => {
          set((s) => ({ goals: s.goals.filter((g) => g.id !== goalId) }));
          get().pushToast('Goal removed.', 'sky');
        },
        setActiveQuarter: (quarterId) => {
          set((s) => ({
            quarterlyRoadmap: s.quarterlyRoadmap.map((q) => ({
              ...q,
              isActiveFocus: q.id === quarterId,
            })),
          }));
          get().pushToast(`Focused on ${quarterId} in your 2027 Roadmap.`, 'cream');
        },

        // Bucket List CRUD (non-punitive XP, scrapbook memories)
        setBucketItems: (bucketItems) => set({ bucketItems }),
        addBucketItem: (input) => {
          const derivedYear =
            input.targetYear ??
            (input.targetDate ? Number(input.targetDate.slice(0, 4)) : undefined);
          const item: BucketItem = {
            id: createId('bk'),
            title: input.title.trim(),
            description: input.description?.trim() || undefined,
            category: input.category,
            status: input.status,
            targetDate: input.targetDate || undefined,
            targetYear: derivedYear,
            estimatedBudget: input.estimatedBudget,
            location: input.location?.trim() || undefined,
            notes: input.notes?.trim() || undefined,
            photos: input.photos ?? [],
            completedAt: input.status === 'completed' ? new Date().toISOString() : undefined,
            createdAt: new Date().toISOString(),
          };
          set((s) => ({ bucketItems: [item, ...s.bucketItems] }));
          awardXpAndBadges(
            makePositiveXp(20, 'milestone', `Added dream: ${item.title}`),
            ['goal-dreamer'],
            item.status === 'completed',
          );
          get().pushToast('Added to your Bucket List! (+20 XP)', 'peach');
          return item;
        },
        updateBucketItem: (id, partial) => {
          const existing = get().bucketItems.find((b) => b.id === id);
          if (!existing) return false;
          const becomingComplete =
            partial.status === 'completed' && existing.status !== 'completed';
          const derivedYear =
            partial.targetYear ??
            (partial.targetDate ? Number(partial.targetDate.slice(0, 4)) : existing.targetYear);
          set((s) => ({
            bucketItems: s.bucketItems.map((b) =>
              b.id === id
                ? {
                    ...b,
                    ...partial,
                    targetYear: derivedYear,
                    completedAt: becomingComplete ? new Date().toISOString() : b.completedAt,
                  }
                : b,
            ),
          }));
          if (becomingComplete) {
            awardXpAndBadges(
              makePositiveXp(60, 'milestone', `Completed adventure: ${existing.title}`),
              ['goal-dreamer'],
              true,
            );
            get().pushToast('Memory unlocked! (+60 XP)', 'mint');
          }
          return becomingComplete;
        },
        deleteBucketItem: (id) => {
          set((s) => ({ bucketItems: s.bucketItems.filter((b) => b.id !== id) }));
          get().pushToast('Bucket list item removed.', 'sky');
        },
        saveBucketReflection: (id, reflection) => {
          set((s) => ({
            bucketItems: s.bucketItems.map((b) =>
              b.id === id
                ? { ...b, reflection: { ...reflection, updatedAt: new Date().toISOString() } }
                : b,
            ),
          }));
          awardXpAndBadges(
            makePositiveXp(20, 'review', 'Preserved an adventure reflection'),
            [],
          );
          get().pushToast('Memory reflection saved (+20 XP)', 'mint');
        },
        addBucketPhoto: (id, photo) => {
          const entry: BucketMemoryPhoto = {
            id: createId('ph'),
            dataUrl: photo.dataUrl,
            caption: photo.caption?.trim() || undefined,
            addedAt: new Date().toISOString(),
          };
          set((s) => ({
            bucketItems: s.bucketItems.map((b) =>
              b.id === id ? { ...b, photos: [...b.photos, entry].slice(0, 6) } : b,
            ),
          }));
          get().pushToast('Photo tucked into your scrapbook!', 'pink');
        },
        removeBucketPhoto: (id, photoId) => {
          set((s) => ({
            bucketItems: s.bucketItems.map((b) =>
              b.id === id ? { ...b, photos: b.photos.filter((p) => p.id !== photoId) } : b,
            ),
          }));
        },

        // Fitness & Movement Planner actions (simple scheduling, zero tracking)
        addWorkoutRoutine: (input) => {
          const routine: WorkoutRoutine = {
            id: createId('rt'),
            ...input,
            name: input.name.trim(),
            instructions: input.instructions.trim(),
            referenceLink: input.referenceLink?.trim() || undefined,
            isCustom: true,
          };
          set((s) => ({ workoutRoutines: [routine, ...s.workoutRoutines] }));
          get().pushToast('Routine saved to your library!', 'mint');
        },
        updateWorkoutRoutine: (id, partial) => {
          set((s) => ({
            workoutRoutines: s.workoutRoutines.map((r) => (r.id === id ? { ...r, ...partial } : r)),
          }));
          get().pushToast('Routine updated.', 'sky');
        },
        deleteWorkoutRoutine: (id) => {
          set((s) => ({
            workoutRoutines: s.workoutRoutines.filter((r) => r.id !== id),
            weeklyFitnessPlan: s.weeklyFitnessPlan.map((slot) =>
              slot.routineId === id ? { ...slot, routineId: null } : slot,
            ),
          }));
          get().pushToast('Routine removed (day shifted to Rest & Recovery).', 'cream');
        },
        assignFitnessDay: (dayIndex, routineId) => {
          set((s) => ({
            weeklyFitnessPlan: s.weeklyFitnessPlan.map((slot) =>
              slot.dayIndex === dayIndex ? { ...slot, routineId } : slot,
            ),
          }));
        },
        swapFitnessDays: (dayA, dayB) => {
          set((s) => {
            const slotA = s.weeklyFitnessPlan.find((x) => x.dayIndex === dayA);
            const slotB = s.weeklyFitnessPlan.find((x) => x.dayIndex === dayB);
            if (!slotA || !slotB) return s;
            return {
              weeklyFitnessPlan: s.weeklyFitnessPlan.map((slot) => {
                if (slot.dayIndex === dayA) return { ...slot, routineId: slotB.routineId };
                if (slot.dayIndex === dayB) return { ...slot, routineId: slotA.routineId };
                return slot;
              }),
            };
          });
          get().pushToast('Swapped workout days smoothly!', 'sky');
        },
        updateFitnessReminder: (partial) => {
          set((s) => ({ fitnessReminder: { ...s.fitnessReminder, ...partial } }));
          get().pushToast('Movement reminder preferences saved.', 'mint');
        },
        toggleDailyRoutineStep: (stepKey, label) => {
          const fullKey = `${get().todayKey}:${stepKey}`;
          const nextVal = !get().dailyRoutineChecks[fullKey];
          set((s) => ({
            dailyRoutineChecks: { ...s.dailyRoutineChecks, [fullKey]: nextVal },
          }));
          if (nextVal) {
            awardXpAndBadges(makePositiveXp(5, 'habit', `Routine: ${label}`), []);
            get().pushToast(`${label} (+5 XP)`, 'mint');
          }
        },

        // Tasks CRUD
        addQuickCapture: ({ title, captureType, category, energyRequired }) => {
          const trimmed = title.trim();
          if (!trimmed) return;
          const newTask: Task = {
            id: createId('task'),
            title: trimmed,
            nextAction: 'Review this in your Inbox when you have a quiet minute.',
            category,
            priority: 'low',
            energyRequired,
            status: 'inbox',
            isDailyPriority: false,
            captureType,
            subtasks: [],
            createdAt: new Date().toISOString(),
          };
          set((s) => ({ tasks: [newTask, ...s.tasks] }));
          awardXpAndBadges(
            makePositiveXp(5, 'capture', 'Captured a thought to Inbox'),
            ['brain-unclutter'],
          );
          get().pushToast('Parked safely in Inbox (+5 XP)', 'peach');
        },

        addTask: (input) => {
          const { todayKey, tasks } = get();
          let pin = Boolean(input.isDailyPriority);
          if (pin) {
            const pinnedCount = tasks.filter(
              (t) => t.isDailyPriority && t.dailyPriorityDate === todayKey && t.status !== 'cancelled',
            ).length;
            if (pinnedCount >= MAX_DAILY_PRIORITIES) {
              pin = false;
              get().pushToast('Added to backlog (max 3 daily priorities already pinned).', 'peach');
            }
          }
          const task: Task = {
            id: createId('task'),
            title: input.title.trim(),
            nextAction: input.nextAction.trim(),
            category: input.category,
            priority: input.priority,
            energyRequired: input.energyRequired,
            estimatedMinutes: input.estimatedMinutes,
            status: 'not_started',
            isDailyPriority: pin,
            dailyPriorityDate: pin ? todayKey : undefined,
            subtasks: [],
            createdAt: new Date().toISOString(),
          };
          set((s) => ({ tasks: [task, ...s.tasks] }));
          get().pushToast('Task created!', 'sky');
        },

        addSubtask: (taskId, title) => {
          if (!title.trim()) return;
          set((s) => ({
            tasks: s.tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    subtasks: [...t.subtasks, { id: createId('st'), title: title.trim(), isDone: false }],
                  }
                : t,
            ),
          }));
        },

        moveTaskStatus: (taskId, status) => {
          const existing = get().tasks.find((t) => t.id === taskId);
          if (!existing || existing.status === status) return;
          if (status === 'completed') {
            get().toggleTaskComplete(taskId);
            return;
          }
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
          }));
        },

        deleteTask: (taskId) => {
          set((s) => ({ tasks: s.tasks.filter((t) => t.id !== taskId) }));
          get().pushToast('Task removed.', 'sky');
        },

        toggleTaskComplete: (taskId) => {
          const target = get().tasks.find((t) => t.id === taskId);
          if (!target) return;
          const completing = target.status !== 'completed';
          set((s) => ({
            tasks: s.tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    status: completing ? 'completed' : 'not_started',
                    completedAt: completing ? new Date().toISOString() : undefined,
                  }
                : t,
            ),
          }));
          if (completing) {
            playPencilStrike();
            awardXpAndBadges(
              makePositiveXp(30, 'task', `Completed: ${target.title}`),
              ['first-step'],
              true,
            );
            get().pushToast('Awesome win! (+30 XP)', 'mint');
          } else {
            playPaperClick();
          }
        },

        toggleTaskSubtask: (taskId, subtaskId) => {
          playPencilStrike();
          set((s) => ({
            tasks: s.tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    subtasks: t.subtasks.map((st) =>
                      st.id === subtaskId ? { ...st, isDone: !st.isDone } : st,
                    ),
                  }
                : t,
            ),
          }));
        },

        toggleDailyPriority: (taskId) => {
          const { tasks, todayKey } = get();
          const target = tasks.find((t) => t.id === taskId);
          if (!target) return;
          if (!target.isDailyPriority) {
            const currentCount = tasks.filter(
              (t) =>
                t.isDailyPriority && t.dailyPriorityDate === todayKey && t.status !== 'cancelled',
            ).length;
            if (currentCount >= MAX_DAILY_PRIORITIES) {
              get().pushToast('Max 3 daily priorities to stay overwhelm-free.', 'peach');
              return;
            }
          }
          set((s) => ({
            tasks: s.tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    isDailyPriority: !t.isDailyPriority,
                    dailyPriorityDate: !t.isDailyPriority ? todayKey : undefined,
                  }
                : t,
            ),
          }));
        },

        deferTask: (taskId) => {
          set((s) => ({
            tasks: s.tasks.map((t) =>
              t.id === taskId
                ? { ...t, status: 'deferred', isDailyPriority: false, dailyPriorityDate: undefined }
                : t,
            ),
          }));
          get().pushToast('Gently deferred — zero penalty.', 'sky');
        },

        // Habits CRUD
        addHabit: (input) => {
          const habit: Habit = {
            id: createId('hab'),
            ...input,
            energyRequired: 'low',
            isPaused: false,
            completedDates: [],
          };
          set((s) => ({ habits: [...s.habits, habit] }));
          get().pushToast('Habit added to your gentle rhythm!', 'mint');
        },
        deleteHabit: (habitId) => {
          set((s) => ({ habits: s.habits.filter((h) => h.id !== habitId) }));
        },
        toggleHabitToday: (habitId) => {
          get().toggleHabitDate(habitId, get().todayKey);
        },
        toggleHabitDate: (habitId, dateKey) => {
          const { habits } = get();
          const habit = habits.find((h) => h.id === habitId);
          if (!habit) return;
          const alreadyDone = habit.completedDates.includes(dateKey);
          set((s) => ({
            habits: s.habits.map((h) =>
              h.id === habitId
                ? {
                    ...h,
                    completedDates: alreadyDone
                      ? h.completedDates.filter((d) => d !== dateKey)
                      : [...h.completedDates, dateKey],
                  }
                : h,
            ),
          }));
          if (!alreadyDone) {
            playPaperClick();
            awardXpAndBadges(
              makePositiveXp(15, 'habit', `Habit: ${habit.title}`),
              ['care-anchor'],
            );
            get().pushToast(`Checked in: ${habit.title} (+15 XP)`, 'mint');
          }
        },
        resetXpToZero: () => {
          set({ xpEvents: [], unlockedBadgeIds: [] });
          get().pushToast('XP reset to 0 (Lv.1) — fresh start!', 'cream');
        },
        toggleHabitPause: (habitId) => {
          set((s) => ({
            habits: s.habits.map((h) => (h.id === habitId ? { ...h, isPaused: !h.isPaused } : h)),
          }));
        },

        // Calendar & Coaching
        addCalendarEvent: (input) => {
          const evt: CalendarEvent = {
            id: createId('evt'),
            source: 'local',
            ...input,
          };
          set((s) => ({ calendarEvents: [...s.calendarEvents, evt] }));
          get().pushToast('Event added to your calendar!', 'sky');
        },
        deleteCalendarEvent: (eventId) => {
          set((s) => ({
            calendarEvents: s.calendarEvents.filter((e) => e.id !== eventId),
          }));
        },
        updateCoachingConfig: (partial) => {
          set((s) => {
            const updated: CoachingConfig = { ...s.coachingConfig, ...partial };
            const isConfirmed =
              Boolean(updated.endTime) &&
              updated.daysOfWeek.length > 0 &&
              updated.recurrenceConfirmed;
            updated.status = isConfirmed ? 'confirmed' : 'provisional';
            const calendarEvents = s.calendarEvents.map((evt) =>
              evt.source === 'coaching'
                ? {
                    ...evt,
                    title: isConfirmed
                      ? 'Coaching Class'
                      : 'Coaching Class (First Date — Provisional)',
                    date: updated.firstDate,
                    startTime: updated.startTime,
                    endTime: updated.endTime,
                    status: updated.status,
                  }
                : evt,
            );
            return { coachingConfig: updated, calendarEvents };
          });
          get().pushToast('Coaching settings updated.', 'sky');
        },

        recordFocusSession: ({ taskId, taskTitle, plannedMinutes, actualMinutes, distractions }) => {
          const xpEarned = Math.max(15, Math.min(80, Math.round(actualMinutes * 1.5)));
          const record: FocusSessionRecord = {
            id: createId('focus'),
            taskId,
            taskTitle,
            plannedMinutes,
            actualMinutes,
            mode: plannedMinutes === 25 ? 'pomodoro' : 'custom',
            completedAt: new Date().toISOString(),
            xpEarned,
            distractions,
          };
          set((s) => ({ focusHistory: [record, ...s.focusHistory] }));
          awardXpAndBadges(
            makePositiveXp(xpEarned, 'focus', `Focus session (${actualMinutes} min)`),
            ['deep-focus'],
            true,
          );
          get().pushToast(`Focus sprint complete! (+${xpEarned} XP)`, 'lavender');
        },

        promoteDistractionToInbox: (text) => {
          get().addQuickCapture({
            title: text,
            captureType: 'thought',
            category: 'personal_growth',
            energyRequired: 'low',
          });
        },

        redeemReward: (rewardId) => {
          set((s) => ({
            rewards: s.rewards.map((r) => (r.id === rewardId ? { ...r, isRedeemed: true } : r)),
          }));
          awardXpAndBadges(
            makePositiveXp(10, 'milestone', 'Celebrated a personal reward!'),
            ['treat-yourself'],
            true,
          );
          get().pushToast('Enjoy your reward — you earned it!', 'pink');
        },

        addCustomReward: (title, costXp) => {
          if (!title.trim()) return;
          set((s) => ({
            rewards: [
              ...s.rewards,
              {
                id: createId('rew'),
                title: title.trim(),
                costXp: Math.max(50, costXp),
                isRedeemed: false,
              },
            ],
          }));
          get().pushToast('Custom reward added!', 'peach');
        },

        markAllNotificationsRead: () => {
          set((s) => ({
            notifications: s.notifications.map((n) => ({ ...n, read: true })),
          }));
        },

        snoozeNotification: (id, minutes) => {
          const until = new Date(Date.now() + minutes * 60 * 1000).toISOString();
          set((s) => ({
            notifications: s.notifications.map((n) =>
              n.id === id ? { ...n, snoozedUntil: until, read: true } : n,
            ),
          }));
          get().pushToast(`Snoozed reminder for ${minutes} minutes.`, 'sky');
        },

        dismissNotification: (id) => {
          set((s) => ({
            notifications: s.notifications.filter((n) => n.id !== id),
          }));
        },

        updateQuietHours: (partial) => {
          set((s) => ({ quietHours: { ...s.quietHours, ...partial } }));
          get().pushToast('Quiet hours updated.', 'lavender');
        },

        resetPreviewData: () => {
          const todayKey = getLocalDateKey(new Date(), DEFAULT_TIMEZONE);
          set({
            todayKey,
            appMode: 'standard',
            goals: INITIAL_GOALS_2027,
            bucketItems: INITIAL_BUCKET_ITEMS,
            tasks: createInitialTasks(todayKey),
            habits: createInitialHabits(todayKey),
            calendarEvents: createInitialCalendarEvents(todayKey),
            coachingConfig: INITIAL_COACHING_CONFIG,
            focusHistory: [],
            xpEvents: INITIAL_XP_EVENTS,
            rewards: INITIAL_REWARDS,
            unlockedBadgeIds: ['first-step', 'care-anchor'],
          });
          get().pushToast('Preview data restored to defaults.', 'lavender');
        },
      };
    },
    {
      name: 'life-edit-phase3-state',
      partialize: (state) => ({
        theme: state.theme,
        appMode: state.appMode,
        sidebarCollapsed: state.sidebarCollapsed,
        goals: state.goals,
        quarterlyRoadmap: state.quarterlyRoadmap,
        bucketItems: state.bucketItems,
        workoutRoutines: state.workoutRoutines,
        weeklyFitnessPlan: state.weeklyFitnessPlan,
        fitnessReminder: state.fitnessReminder,
        dailyRoutineChecks: state.dailyRoutineChecks,
        tasks: state.tasks,
        habits: state.habits,
        calendarEvents: state.calendarEvents,
        coachingConfig: state.coachingConfig,
        focusHistory: state.focusHistory,
        xpEvents: state.xpEvents,
        rewards: state.rewards,
        unlockedBadgeIds: state.unlockedBadgeIds,
        quietHours: state.quietHours,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<LifeEditState>;
        // Upgrade old Phase 2 placeholder goals (which had invented 18%/22%/12% progress)
        // to the honest 0%-start 9-category 2027 goals automatically.
        const hasOldInventedSeed =
          Array.isArray(p.goals) &&
          p.goals.some(
            (g) =>
              g.id === 'goal-career-swe' &&
              g.progressPct === 18 &&
              g.milestones.some((m) => m.id === 'ms-dsa' && m.progressPct === 30),
          );
        const needsCatalogueUpgrade =
          !Array.isArray(p.goals) ||
          hasOldInventedSeed ||
          !p.goals.some((g) =>
            g.milestones.some((m) => Array.isArray(m.steps) && m.steps.length > 0),
          );
        return {
          ...current,
          ...p,
          goals: needsCatalogueUpgrade ? current.goals : (p.goals ?? current.goals),
          calendarEvents: Array.isArray(p.calendarEvents)
            ? p.calendarEvents.filter(
                (e) =>
                  e.id !== 'evt-study-block' &&
                  e.id !== 'evt-cs-rev' &&
                  e.id !== 'evt-workout',
              )
            : current.calendarEvents,
          quarterlyRoadmap:
            Array.isArray(p.quarterlyRoadmap) && p.quarterlyRoadmap.length === 4
              ? p.quarterlyRoadmap
              : current.quarterlyRoadmap,
          bucketItems:
            Array.isArray(p.bucketItems) &&
            p.bucketItems.length > 0 &&
            p.bucketItems.some((b) => b.id.startsWith('bk-2027-'))
              ? [
                  ...p.bucketItems,
                  ...current.bucketItems.filter(
                    (c) => !p.bucketItems!.some((pb) => pb.id === c.id),
                  ),
                ]
              : current.bucketItems,
          workoutRoutines:
            Array.isArray(p.workoutRoutines) &&
            p.workoutRoutines.some((r) => r.id === 'rt-strength-day1' || r.isCustom)
              ? p.workoutRoutines
              : current.workoutRoutines,
          weeklyFitnessPlan:
            Array.isArray(p.weeklyFitnessPlan) &&
            p.weeklyFitnessPlan.length === 7 &&
            p.weeklyFitnessPlan.some((s) => s.routineId === 'rt-strength-day1')
              ? p.weeklyFitnessPlan
              : current.weeklyFitnessPlan,
          fitnessReminder: p.fitnessReminder ?? current.fitnessReminder,
        };
      },
    },
  ),
);
