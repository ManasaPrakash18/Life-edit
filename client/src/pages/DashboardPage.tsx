import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Feather,
  Flame,
  Focus,
  Headphones,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import {
  BRAND,
  CATEGORY_META,
  DAILY_XP_SPARK_GOAL,
  DEFAULT_TIMEZONE,
  MAX_DAILY_PRIORITIES,
  calculateLevelProgress,
  computeCoachingWindow,
  getGreetingForHour,
  type AppMode,
  type LifeCategory,
} from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, ProgressRing } from '../components/ui';
import {
  HeroEditorialSticker,
  MoodStickerFace,
  PlanningMapSticker,
  type MoodFaceType,
} from '../components/ui/EditorialIllustrations';
import { GuidedBreathing } from '../components/focus/GuidedBreathing';
import { cn, formatTime12h, formatTodayLabel } from '../lib/utils';

export function DashboardPage() {
  const navigate = useNavigate();
  const appMode = useLifeEditStore((s) => s.appMode);
  const setAppMode = useLifeEditStore((s) => s.setAppMode);
  const tasks = useLifeEditStore((s) => s.tasks);
  const habits = useLifeEditStore((s) => s.habits);
  const calendarEvents = useLifeEditStore((s) => s.calendarEvents);
  const coachingConfig = useLifeEditStore((s) => s.coachingConfig);
  const quarterlyRoadmap = useLifeEditStore((s) => s.quarterlyRoadmap);
  const workoutRoutines = useLifeEditStore((s) => s.workoutRoutines);
  const weeklyFitnessPlan = useLifeEditStore((s) => s.weeklyFitnessPlan);
  const focusHistory = useLifeEditStore((s) => s.focusHistory);
  const xpEvents = useLifeEditStore((s) => s.xpEvents);
  const todayKey = useLifeEditStore((s) => s.todayKey);
  const toggleTaskComplete = useLifeEditStore((s) => s.toggleTaskComplete);
  const toggleDailyPriority = useLifeEditStore((s) => s.toggleDailyPriority);
  const deferTask = useLifeEditStore((s) => s.deferTask);
  const toggleHabitToday = useLifeEditStore((s) => s.toggleHabitToday);
  const setActiveFocusTaskId = useLifeEditStore((s) => s.setActiveFocusTaskId);
  const addQuickCapture = useLifeEditStore((s) => s.addQuickCapture);

  const [inlineCapture, setInlineCapture] = React.useState('');
  const [selectedMood, setSelectedMood] = React.useState<MoodFaceType>('steady');
  const [planBudgetMins, setPlanBudgetMins] = React.useState(120);

  const hour = Number(
    new Intl.DateTimeFormat('en-IN', {
      timeZone: DEFAULT_TIMEZONE,
      hour: 'numeric',
      hour12: false,
    }).format(new Date()),
  );
  const activeQuarter =
    quarterlyRoadmap.find((q) => q.isActiveFocus) ?? quarterlyRoadmap[0];
  const todayDayIdx = new Date().getDay();
  const todayWorkoutId = weeklyFitnessPlan.find((s) => s.dayIndex === todayDayIdx)?.routineId;
  const todayWorkout = workoutRoutines.find((r) => r.id === todayWorkoutId) ?? null;

  const { greeting, note } = getGreetingForHour(hour);
  const todayLabel = formatTodayLabel(DEFAULT_TIMEZONE);
  const coachingWindow = computeCoachingWindow(coachingConfig);

  const totalXp = React.useMemo(
    () => xpEvents.reduce((sum, evt) => sum + evt.amount, 0),
    [xpEvents],
  );
  const todayXp = React.useMemo(
    () =>
      xpEvents
        .filter((evt) => evt.createdAt.slice(0, 10) === todayKey)
        .reduce((sum, evt) => sum + evt.amount, 0),
    [xpEvents, todayKey],
  );
  const dailySparkPct = Math.min(100, Math.round((todayXp / DAILY_XP_SPARK_GOAL) * 100));
  const level = calculateLevelProgress(totalXp);

  const dailyPriorities = React.useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            t.isDailyPriority && t.dailyPriorityDate === todayKey && t.status !== 'cancelled',
        )
        .slice(0, MAX_DAILY_PRIORITIES),
    [tasks, todayKey],
  );

  const openTasks = React.useMemo(
    () => tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled' && t.status !== 'deferred'),
    [tasks],
  );

  const lowEnergyTasks = React.useMemo(
    () => openTasks.filter((t) => t.energyRequired === 'low').slice(0, 3),
    [openTasks],
  );

  const visiblePriorities = appMode === 'low_energy' ? lowEnergyTasks : dailyPriorities;

  const activeHabits = habits.filter((h) => !h.isPaused);
  const completedHabitsToday = activeHabits.filter((h) => h.completedDates.includes(todayKey)).length;
  const completedTasksCount = tasks.filter((t) => t.status === 'completed').length;
  const totalFocusMins = focusHistory.reduce((sum, s) => sum + s.actualMinutes, 0);
  const dailyCompletionPct =
    dailyPriorities.length + activeHabits.length === 0
      ? 0
      : Math.round(
          ((dailyPriorities.filter((t) => t.status === 'completed').length + completedHabitsToday) /
            (dailyPriorities.length + activeHabits.length)) *
            100,
        );

  const plannedPriorityMinutes = dailyPriorities.reduce(
    (sum, t) => sum + (t.estimatedMinutes ?? 25),
    0,
  );

  const todayEvents = calendarEvents
    .filter((evt) => evt.date === todayKey)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const inboxCount = tasks.filter((t) => t.status === 'inbox').length;

  const nextActionTask =
    visiblePriorities.find((t) => t.status !== 'completed') ??
    openTasks.find((t) => t.status !== 'inbox') ??
    openTasks[0];

  const handleInlineCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineCapture.trim()) return;
    addQuickCapture({
      title: inlineCapture,
      captureType: 'task',
      category: 'personal_growth',
      energyRequired: 'low',
    });
    setInlineCapture('');
  };

  const handleStartFocus = (taskId?: string) => {
    if (taskId) setActiveFocusTaskId(taskId);
    navigate('/focus');
  };

  // Special Mode: Overwhelm Mode (3 calm actions + interactive Box Breathing)
  if (appMode === 'overwhelm') {
    const calmActions = [
      {
        id: 'calm-water',
        title: 'Drink a sip of water and drop your shoulders',
        sub: 'Small physical reset before touching any task.',
      },
      ...(nextActionTask
        ? [
            {
              id: nextActionTask.id,
              title: nextActionTask.nextAction,
              sub: `Tiny start for: ${nextActionTask.title}`,
              taskId: nextActionTask.id,
            },
          ]
        : []),
      {
        id: 'calm-park',
        title: 'Park every other thought in Inbox',
        sub: 'Your brain does not have to remember everything right now.',
      },
    ].slice(0, 3);

    return (
      <div className="max-w-2xl mx-auto py-6 sm:py-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl tone-mint border flex items-center justify-center">
            <Feather className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            Breathe. Just these three.
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Everything else is tucked away safely. Pick just one tiny step.
          </p>
        </div>

        {/* Explicit Guided Box Breathing Visual + Optional Voice Cues */}
        <GuidedBreathing />

        <div className="space-y-3">
          {calmActions.map((step, idx) => (
            <Card key={step.id} className="flex items-start gap-4 p-5">
              <div className="w-8 h-8 rounded-full tone-lavender border flex items-center justify-center font-bold text-xs shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[var(--text-primary)]">{step.title}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{step.sub}</p>
              </div>
              {'taskId' in step && step.taskId && (
                <Button size="sm" onClick={() => handleStartFocus(step.taskId)}>
                  Start Focus
                </Button>
              )}
            </Card>
          ))}
        </div>

        <div className="flex justify-center pt-1">
          <Button variant="secondary" onClick={() => setAppMode('standard')}>
            I feel steadier — show full dashboard
          </Button>
        </div>
      </div>
    );
  }

  // Special Mode: Restart Mode (guilt-free reset + one-click defer)
  if (appMode === 'restart') {
    const anchorHabit = activeHabits[0];
    const unstartedPriorities = dailyPriorities.filter((t) => t.status !== 'completed');
    return (
      <div className="max-w-2xl mx-auto py-6 sm:py-10 space-y-6">
        <Card className="p-6 sm:p-8 tone-lavender border text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--bg-surface)] flex items-center justify-center">
            <RotateCcw className="w-5 h-5 text-[var(--primary)]" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            Welcome back. Nothing was ruined.
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            No lost XP, no broken streaks. Clear heavy carryover with zero guilt and restart from right now.
          </p>
        </Card>

        <div className="grid sm:grid-cols-2 gap-4">
          {anchorHabit && (
            <Card className="space-y-3">
              <Badge tone="mint">1 Anchor Habit</Badge>
              <p className="text-sm font-bold text-[var(--text-primary)]">{anchorHabit.title}</p>
              <Button
                size="sm"
                variant={anchorHabit.completedDates.includes(todayKey) ? 'soft' : 'primary'}
                onClick={() => toggleHabitToday(anchorHabit.id)}
              >
                {anchorHabit.completedDates.includes(todayKey) ? 'Checked in!' : 'Mark done (+15 XP)'}
              </Button>
            </Card>
          )}
          <Card className="space-y-3">
            <Badge tone="sky">1 Small Win</Badge>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {nextActionTask?.nextAction ?? 'Pick one tiny 10-minute task.'}
            </p>
            <Button size="sm" onClick={() => handleStartFocus(nextActionTask?.id)}>
              Start gentle focus
            </Button>
          </Card>
        </div>

        {unstartedPriorities.length > 0 && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[var(--text-primary)]">
                Need breathing room? Defer unfinished priorities cleanly:
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => unstartedPriorities.forEach((t) => deferTask(t.id))}
              >
                Defer all ({unstartedPriorities.length})
              </Button>
            </div>
          </Card>
        )}

        <div className="text-center">
          <Button variant="ghost" onClick={() => setAppMode('standard')}>
            Back to Standard Dashboard
          </Button>
        </div>
      </div>
    );
  }

  // Special Mode: Focus Mode Launchpad
  if (appMode === 'focus') {
    return (
      <div className="max-w-xl mx-auto py-8 sm:py-12 space-y-6 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl tone-lavender border flex items-center justify-center">
          <Focus className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            Pick one thing to focus on
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Single-tasking saves energy. Step straight into Zen Focus Room when ready.
          </p>
        </div>
        <div className="space-y-2.5 text-left">
          {openTasks.slice(0, 4).map((t) => (
            <Card key={t.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{t.title}</p>
                <p className="text-xs text-[var(--text-muted)] truncate">{t.nextAction}</p>
              </div>
              <Button size="sm" onClick={() => handleStartFocus(t.id)}>
                Focus
              </Button>
            </Card>
          ))}
        </div>
        <Button variant="ghost" onClick={() => setAppMode('standard')}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  // Special Mode: Planning Mode (crystal-clear 3-step guide + available time picker!)
  if (appMode === 'planning') {
    const safeCapacity = Math.round(planBudgetMins * 0.8);
    const overloaded = plannedPriorityMinutes > safeCapacity;
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card className="tone-peach border-2 shadow-[var(--shadow-md)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <Badge tone="cream">What Planning Mode does</Badge>
              <h1 className="text-2xl font-extrabold inline-flex items-center gap-2">
                <Compass className="w-5 h-5" /> Pick Your Top 3 for Today
              </h1>
              <p className="text-xs opacity-90 max-w-lg leading-relaxed">
                Instead of staring at a huge to-do list, Planning Mode helps you pick{' '}
                <strong>just 3 tasks</strong> that realistically fit your time — with 20% breathing
                room automatically kept free.
              </p>
            </div>
            <PlanningMapSticker className="w-20 h-20 animate-float-slow shrink-0 self-center" />
          </div>

          <div className="grid sm:grid-cols-3 gap-2.5 text-xs pt-1">
            <div className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] p-3">
              <p className="font-extrabold">Step 1 · Set Time</p>
              <div className="flex gap-1.5 mt-2">
                {[60, 120, 180].map((m) => (
                  <button
                    key={m}
                    onClick={() => setPlanBudgetMins(m)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer',
                      planBudgetMins === m
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                        : 'bg-[var(--bg-surface-muted)] border-[var(--ink)]/40',
                    )}
                  >
                    {m / 60}h
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] p-3">
              <p className="font-extrabold">Step 2 · Pin up to 3</p>
              <p className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">
                {dailyPriorities.length}/3 pinned below
              </p>
            </div>
            <div className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] p-3">
              <p className="font-extrabold">Step 3 · Buffer Check</p>
              <Badge tone={overloaded ? 'pink' : 'mint'} className="mt-1">
                {plannedPriorityMinutes}m / {safeCapacity}m comfortable
              </Badge>
            </div>
          </div>
        </Card>

        <div className="space-y-2.5">
          {openTasks.map((t) => {
            const pinned = t.isDailyPriority && t.dailyPriorityDate === todayKey;
            const cat = CATEGORY_META[t.category];
            return (
              <Card
                key={t.id}
                className={cn(
                  'flex items-center justify-between gap-3 p-4',
                  pinned && `tone-${cat.tone} border-2`,
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={cat.tone}>{cat.shortLabel}</Badge>
                    <p className="text-sm font-bold truncate">{t.title}</p>
                    <Badge tone="neutral">{t.estimatedMinutes ?? 25}m</Badge>
                  </div>
                  <p className="text-xs opacity-80 truncate mt-1">{t.nextAction}</p>
                </div>
                <Button
                  size="sm"
                  variant={pinned ? 'primary' : 'secondary'}
                  onClick={() => toggleDailyPriority(t.id)}
                >
                  <Star className={cn('w-3.5 h-3.5', pinned && 'fill-current')} />
                  {pinned ? 'Pinned' : 'Pin'}
                </Button>
              </Card>
            );
          })}
        </div>

        <div className="flex justify-end">
          <Button onClick={() => setAppMode('standard')}>Lock in My Top 3 → View Today</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* A. Soft Neo-Brutalist Color-Blocked Hero + Retro-Editorial Illustration */}
      <section className="rounded-3xl border-2 border-[var(--ink)] tone-lavender p-6 sm:p-7 shadow-[var(--shadow-md)] animate-pop-in">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="sky">{todayLabel}</Badge>
              <Badge tone="pink">
                Lv.{level.level} · {level.title}
              </Badge>
              <Badge tone="cream">{BRAND.motto}</Badge>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-primary)] tracking-tight">
              {greeting}. Let’s make today count.
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{note}</p>
            <p className="text-xs font-bold text-[var(--primary)]">
              “{BRAND.identity}”
            </p>

            {/* Clean Solid Daily XP Spark Quest Bar */}
            <div className="max-w-md pt-1 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1 text-[var(--text-primary)]">
                  <Zap className="w-3.5 h-3.5 text-[var(--primary)]" /> Daily Spark Quest
                </span>
                <span className="tabular-nums text-[var(--primary)]">
                  {todayXp} / {DAILY_XP_SPARK_GOAL} XP
                  {todayXp >= DAILY_XP_SPARK_GOAL ? ' · Complete!' : ''}
                </span>
              </div>
              <div className="h-3 rounded-full bg-[var(--bg-surface)] overflow-hidden border-2 border-[var(--ink)]">
                <div
                  className="h-full bg-[var(--mint-solid)] transition-all duration-300"
                  style={{ width: `${dailySparkPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <HeroEditorialSticker className="hidden sm:block w-28 h-24 animate-float-slow shrink-0" />
            <ProgressRing
              value={dailyCompletionPct}
              size={84}
              stroke={8}
              color="var(--primary)"
              track="var(--bg-surface)"
            >
              <div className="text-center">
                <span className="block text-base font-extrabold tabular-nums text-[var(--text-primary)] leading-none">
                  {dailyCompletionPct}%
                </span>
                <span className="block text-[9px] font-bold text-[var(--text-secondary)] mt-0.5">
                  TODAY
                </span>
              </div>
            </ProgressRing>
            <div className="space-y-1.5">
              <Button onClick={() => handleStartFocus(nextActionTask?.id)} size="md">
                <Headphones className="w-4 h-4" />
                Start Focus
              </Button>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Next: <span className="font-bold">25 min sprint</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Current Quarter Focus + Today's Planned Workout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {activeQuarter && (
          <Card className="tone-cream p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Badge tone="neutral">{activeQuarter.id} · {activeQuarter.monthsLabel}</Badge>
              <p className="text-sm font-extrabold mt-1 truncate">{activeQuarter.theme}</p>
              <p className="text-[11px] opacity-80 truncate">{activeQuarter.monthlyTargets[0]}</p>
            </div>
            <Link to="/goals" className="shrink-0">
              <Button size="sm" variant="secondary">Roadmap</Button>
            </Link>
          </Card>
        )}
        <Card className="tone-mint p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <Badge tone="neutral">Today’s Movement</Badge>
            <p className="text-sm font-extrabold mt-1 truncate">
              {todayWorkout ? todayWorkout.name : 'Rest & Recovery'}
            </p>
            <p className="text-[11px] opacity-80">
              {todayWorkout
                ? `~${todayWorkout.durationMinutes} min · Skip anytime if dizzy or unwell`
                : 'Recharge gently today'}
            </p>
          </div>
          <Link to="/fitness" className="shrink-0">
            <Button size="sm" variant="secondary">Plan</Button>
          </Link>
        </Card>
      </div>

      {/* Self-Selected Mood Check-In + Category Color Key */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 p-4 space-y-2.5 tone-cream">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[var(--text-primary)]">
              How are you feeling? <span className="font-medium text-[var(--text-muted)]">(You tell me — I never guess!)</span>
            </p>
            <Badge tone="cream">Adapts your view</Badge>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {(
              [
                { id: 'energized', label: 'Energized', target: 'focus' },
                { id: 'calm', label: 'Calm', target: 'standard' },
                { id: 'steady', label: 'Steady', target: 'standard' },
                { id: 'tired', label: 'Tired', target: 'low_energy' },
                { id: 'overwhelmed', label: 'Overwhelmed', target: 'overwhelm' },
              ] as Array<{ id: MoodFaceType; label: string; target: AppMode }>
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setSelectedMood(m.id);
                  setAppMode(m.target);
                }}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl border-2 p-2 transition cursor-pointer hover:-translate-y-0.5',
                  selectedMood === m.id
                    ? 'tone-cream border-[var(--ink)] shadow-[var(--shadow-xs)]'
                    : 'bg-[var(--bg-surface-muted)]/60 border-transparent',
                )}
              >
                <MoodStickerFace mood={m.id} className="w-8 h-8" />
                <span className="text-[10px] font-bold truncate max-w-full">{m.label}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 p-4 space-y-2.5 tone-sky">
          <p className="text-xs font-extrabold text-[var(--text-primary)]">
            Life Category Color Key
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(CATEGORY_META) as LifeCategory[]).map((id) => {
              const c = CATEGORY_META[id];
              return (
                <span
                  key={id}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-2.5 py-0.5 text-[10px] font-bold',
                    `tone-${c.tone}`,
                  )}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: `var(--${c.tone}-solid)` }}
                  />
                  {c.shortLabel}
                </span>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          {/* B. Daily Priorities (Max 3) */}
          <Card className="space-y-4 tone-cream">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {appMode === 'low_energy' ? 'Gentle low-energy picks' : 'Today’s top priorities'}
                  </h2>
                  <Badge tone="neutral">
                    {visiblePriorities.length}/{MAX_DAILY_PRIORITIES} max
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {appMode === 'low_energy'
                    ? 'Lower mental effort options to keep calm momentum.'
                    : 'Capped at three so your brain knows exactly what matters most.'}
                </p>
              </div>
              <Link
                to="/tasks"
                className="text-xs font-semibold text-[var(--primary)] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                All tasks <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {visiblePriorities.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-5 text-center text-xs text-[var(--text-muted)]">
                  No priorities pinned yet. Switch to Plan mode or visit Tasks to pin up to 3.
                </div>
              ) : (
                visiblePriorities.map((task, idx) => {
                  const done = task.status === 'completed';
                  const cat = CATEGORY_META[task.category];
                  return (
                    <div
                      key={task.id}
                      className={cn(
                        'rounded-2xl border-2 border-[var(--ink)] p-3.5 transition-all flex items-start gap-3 shadow-[var(--shadow-xs)]',
                        done ? 'tone-mint opacity-80' : `tone-${cat.tone}`,
                      )}
                    >
                      <button
                        onClick={() => toggleTaskComplete(task.id)}
                        className="mt-0.5 shrink-0 cursor-pointer"
                        aria-label={done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-5 h-5 text-[var(--mint-solid)]" />
                        ) : (
                          <Circle className="w-5 h-5 text-[var(--text-muted)] hover:text-[var(--primary)]" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-extrabold uppercase tracking-wide opacity-80">
                            {idx === 0 ? 'Must-Do' : idx === 1 ? 'Important' : 'Small Personal'}
                          </span>
                          <Badge tone={cat.tone}>{cat.shortLabel}</Badge>
                          <Badge tone="neutral">{task.energyRequired} energy</Badge>
                          {task.estimatedMinutes && (
                            <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-0.5 tabular-nums">
                              <Clock className="w-3 h-3" /> {task.estimatedMinutes}m
                            </span>
                          )}
                        </div>
                        <p
                          className={cn(
                            'text-sm font-bold text-[var(--text-primary)]',
                            done && 'line-through opacity-70',
                          )}
                        >
                          {task.title}
                        </p>
                        {!done && (
                          <p className="text-xs text-[var(--text-secondary)] mt-1">
                            <span className="font-semibold text-[var(--primary)]">Next step:</span>{' '}
                            {task.nextAction}
                          </p>
                        )}
                      </div>

                      {!done && (
                        <Button
                          size="sm"
                          variant="soft"
                          onClick={() => handleStartFocus(task.id)}
                          className="shrink-0"
                        >
                          Focus
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          {/* C. Today's Schedule + Provisional Coaching Banner */}
          <Card className="space-y-4 tone-sky">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">Today’s timeline</h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Flexible blocks with breathing room (Asia/Kolkata).
                </p>
              </div>
              <Link
                to="/calendar"
                className="text-xs font-semibold text-[var(--primary)] hover:underline inline-flex items-center gap-1"
              >
                Calendar <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2">
              {todayEvents.map((evt) => {
                const catTone =
                  evt.category === 'personal' ? 'cream' : CATEGORY_META[evt.category].tone;
                return (
                  <div
                    key={evt.id}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border-2 border-[var(--ink)] px-3.5 py-3 shadow-[var(--shadow-xs)]',
                      `tone-${catTone}`,
                    )}
                  >
                    <div className="w-20 shrink-0 text-xs font-bold tabular-nums text-[var(--text-secondary)]">
                      {formatTime12h(evt.startTime)}
                    </div>
                    <div
                      className="w-1.5 h-8 rounded-full shrink-0"
                      style={{ backgroundColor: `var(--${catTone}-solid)` }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {evt.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {evt.endTime
                          ? `${formatTime12h(evt.startTime)} – ${formatTime12h(evt.endTime)}`
                          : 'Duration not set'}
                      </p>
                    </div>
                    <Badge tone={catTone}>{evt.category}</Badge>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-dashed border-[var(--sky-border)] tone-sky p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <CalendarClock className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-extrabold">
                      Upcoming: Coaching Class · 11 Jan 2027
                    </p>
                    <Badge tone="peach">
                      <AlertCircle className="w-3 h-3" />
                      {coachingConfig.status === 'provisional' ? 'Provisional' : 'Confirmed'}
                    </Badge>
                  </div>
                  <p className="text-[11px] opacity-90 mt-1">
                    Starts <strong>{coachingWindow.classStartLabel}</strong> ({coachingConfig.timezone}) · Leave{' '}
                    <strong>{coachingWindow.departureWindowLabel}</strong> ·{' '}
                    {coachingWindow.isDurationConfirmed
                      ? `Ends ${coachingWindow.classEndLabel}`
                      : 'End time & days not yet confirmed (no recurrence created).'}
                  </p>
                </div>
              </div>
              <Link to="/settings" className="shrink-0">
                <Button size="sm" variant="secondary">
                  Configure
                </Button>
              </Link>
            </div>
          </Card>

          {/* F. Inline Quick Capture */}
          <Card className="p-4 tone-peach">
            <form onSubmit={handleInlineCapture} className="flex items-center gap-2.5">
              <input
                type="text"
                value={inlineCapture}
                onChange={(e) => setInlineCapture(e.target.value)}
                placeholder="Quick capture a task, thought, or reminder straight into Inbox..."
                className="flex-1 h-10 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <Button type="submit" size="md" disabled={!inlineCapture.trim()}>
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </form>
            <p className="text-[11px] text-[var(--text-muted)] mt-2 px-1">
              {inboxCount} item{inboxCount === 1 ? '' : 's'} parked in Inbox · Press{' '}
              <kbd className="font-semibold">⌘K</kbd> anywhere.
            </p>
          </Card>
        </div>

        {/* Right column */}
        <div className="lg:col-span-5 space-y-5">
          {/* G. AI Daily Suggestion */}
          <Card className="tone-peach border space-y-3">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                <Sparkles className="w-4 h-4" /> AI Daily Suggestion
              </div>
              <Badge tone="neutral">Preview</Badge>
            </div>
            <p className="text-sm leading-relaxed font-medium">
              {nextActionTask
                ? `Start with just 10 minutes on "${nextActionTask.title}". Opening the file counts as a real win — stop or keep going once momentum kicks in.`
                : 'Your pinned priorities look clear! Protect some rest or crochet time today.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => handleStartFocus(nextActionTask?.id)}>
                Try 10m start
              </Button>
              <Link to="/ai">
                <Button size="sm" variant="secondary">
                  AI Companion
                </Button>
              </Link>
            </div>
          </Card>

          {/* E. Progress Overview */}
          <Card className="space-y-4 tone-lavender">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--text-primary)]">Progress overview</h2>
              <Badge tone="pink">Lv.{level.level}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl tone-mint border p-3.5">
                <p className="text-[11px] font-semibold opacity-85">Tasks done</p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5">{completedTasksCount}</p>
              </div>
              <div className="rounded-2xl tone-lavender border p-3.5">
                <p className="text-[11px] font-semibold opacity-85 inline-flex items-center gap-1">
                  <Zap className="w-3 h-3" /> XP earned
                </p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5">{totalXp}</p>
              </div>
              <div className="rounded-2xl tone-sky border p-3.5">
                <p className="text-[11px] font-semibold opacity-85">Focus mins</p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5">{totalFocusMins}</p>
              </div>
              <div className="rounded-2xl tone-cream border p-3.5">
                <p className="text-[11px] font-semibold opacity-85 inline-flex items-center gap-1">
                  <Flame className="w-3 h-3" /> Habits
                </p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                  {completedHabitsToday}/{activeHabits.length}
                </p>
              </div>
            </div>
          </Card>

          {/* D. Habit Overview */}
          <Card className="space-y-3 tone-mint">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">Habit check-ins</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  No streak guilt — every check-in counts.
                </p>
              </div>
              <Link
                to="/habits"
                className="text-xs font-semibold text-[var(--primary)] hover:underline"
              >
                See all
              </Link>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto soft-scrollbar pr-1">
              {activeHabits.slice(0, 7).map((habit) => {
                const checked = habit.completedDates.includes(todayKey);
                return (
                  <button
                    key={habit.id}
                    onClick={() => toggleHabitToday(habit.id)}
                    className={cn(
                      'w-full flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer',
                      checked
                        ? 'tone-mint'
                        : 'bg-[var(--bg-surface-muted)]/65 border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)]',
                    )}
                  >
                    <span className="text-xs font-semibold truncate">{habit.title}</span>
                    <span
                      className={cn(
                        'w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition',
                        checked
                          ? 'bg-[var(--mint-solid)] border-[var(--mint-solid)] text-white'
                          : 'border-[var(--border-strong)] bg-[var(--bg-surface)]',
                      )}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
