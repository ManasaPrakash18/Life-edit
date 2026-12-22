import React from 'react';
import {
  ArrowLeftRight,
  Bell,
  CalendarDays,
  ExternalLink,
  Leaf,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  FITNESS_CATEGORY_META,
  type EnergyLevel,
  type FitnessCategory,
  type WorkoutRoutine,
} from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, Modal } from '../components/ui';
import { HomeWorkoutSticker } from '../components/ui/EditorialIllustrations';
import { cn, formatTime12h } from '../lib/utils';

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function FitnessMovementPage() {
  const workoutRoutines = useLifeEditStore((s) => s.workoutRoutines);
  const weeklyFitnessPlan = useLifeEditStore((s) => s.weeklyFitnessPlan);
  const fitnessReminder = useLifeEditStore((s) => s.fitnessReminder);
  const addWorkoutRoutine = useLifeEditStore((s) => s.addWorkoutRoutine);
  const updateWorkoutRoutine = useLifeEditStore((s) => s.updateWorkoutRoutine);
  const deleteWorkoutRoutine = useLifeEditStore((s) => s.deleteWorkoutRoutine);
  const assignFitnessDay = useLifeEditStore((s) => s.assignFitnessDay);
  const swapFitnessDays = useLifeEditStore((s) => s.swapFitnessDays);
  const updateFitnessReminder = useLifeEditStore((s) => s.updateFitnessReminder);
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const todayDayIndex = new Date().getDay(); // 0=Sun..6=Sat
  const todaySlot = weeklyFitnessPlan.find((s) => s.dayIndex === todayDayIndex);
  const todayRoutine = workoutRoutines.find((r) => r.id === todaySlot?.routineId) ?? null;

  const [catFilter, setCatFilter] = React.useState<'all' | FitnessCategory>('all');
  const [swapSourceDay, setSwapSourceDay] = React.useState<number | null>(null);
  const [feelingUnwell, setFeelingUnwell] = React.useState(false);

  // Suggestions filter
  const [sugTime, setSugTime] = React.useState<'10' | '15' | 'any'>('15');
  const [sugEnergy, setSugEnergy] = React.useState<EnergyLevel>('low');

  // Create / Edit Routine Modal
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [name, setName] = React.useState('');
  const [category, setCategory] = React.useState<FitnessCategory>('strength');
  const [durationMinutes, setDurationMinutes] = React.useState('12');
  const [energyLevel, setEnergyLevel] = React.useState<EnergyLevel>('low');
  const [instructions, setInstructions] = React.useState('');
  const [referenceLink, setReferenceLink] = React.useState('');

  const filteredRoutines =
    catFilter === 'all'
      ? workoutRoutines
      : workoutRoutines.filter((r) => r.category === catFilter);

  const suggestedRoutines = workoutRoutines.filter((r) => {
    if (feelingUnwell) {
      return r.category === 'recovery' || r.category === 'stretching' || r.energyLevel === 'low';
    }
    const timeOk = sugTime === 'any' || r.durationMinutes <= Number(sugTime);
    const energyOk =
      sugEnergy === 'high' ? true : sugEnergy === 'medium' ? r.energyLevel !== 'high' : r.energyLevel === 'low';
    return timeOk && energyOk;
  });

  const shortFallback =
    workoutRoutines.find((r) => r.durationMinutes <= 8) ?? workoutRoutines[0] ?? null;

  const openCreateModal = () => {
    setEditingId(null);
    setName('');
    setCategory('strength');
    setDurationMinutes('12');
    setEnergyLevel('low');
    setInstructions('');
    setReferenceLink('');
    setModalOpen(true);
  };

  const openEditModal = (r: WorkoutRoutine) => {
    setEditingId(r.id);
    setName(r.name);
    setCategory(r.category);
    setDurationMinutes(String(r.durationMinutes));
    setEnergyLevel(r.energyLevel);
    setInstructions(r.instructions);
    setReferenceLink(r.referenceLink ?? '');
    setModalOpen(true);
  };

  const handleSaveRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (referenceLink.trim() && !isSafeHttpUrl(referenceLink.trim())) {
      pushToast('Please use a valid http:// or https:// link.', 'peach');
      return;
    }
    const payload = {
      name: name.trim(),
      category,
      durationMinutes: Math.max(1, Math.min(180, Number(durationMinutes) || 10)),
      energyLevel,
      instructions: instructions.trim() || 'Move gently at your own pace.',
      referenceLink: referenceLink.trim() || undefined,
    };
    if (editingId) {
      updateWorkoutRoutine(editingId, payload);
    } else {
      addWorkoutRoutine(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      {/* Simple Friendly Header & Today's Planned Activity */}
      <section className="rounded-3xl border-2 border-[var(--ink)] tone-mint p-6 sm:p-7 shadow-[var(--shadow-md)] animate-pop-in">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="cream">Fitness &amp; Movement Planner</Badge>
              <Badge tone="sky">No logs · No pressure</Badge>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-primary)] tracking-tight">
              {todayRoutine ? `Today: ${todayRoutine.name}` : 'Today: Rest & Recovery'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {todayRoutine
                ? `${FITNESS_CATEGORY_META[todayRoutine.category].label} · ~${todayRoutine.durationMinutes} min · ${todayRoutine.energyLevel} energy. Reschedule anytime without guilt.`
                : 'Rest days are part of a healthy routine. Recharge, hydrate, and stretch only if you want to.'}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button onClick={openCreateModal}>
                <Plus className="w-4 h-4" /> New Routine
              </Button>
              {todayRoutine && shortFallback && shortFallback.id !== todayRoutine.id && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    assignFitnessDay(todayDayIndex, shortFallback.id);
                    pushToast(`Swapped today to ${shortFallback.name} (${shortFallback.durationMinutes}m).`, 'sky');
                  }}
                >
                  Busy day? Use {shortFallback.durationMinutes}m version
                </Button>
              )}
              {todayRoutine && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    assignFitnessDay(todayDayIndex, null);
                    pushToast('Today switched to Rest & Recovery — listen to your body.', 'cream');
                  }}
                >
                  <Leaf className="w-4 h-4" /> Make today Rest
                </Button>
              )}
            </div>
          </div>

          <HomeWorkoutSticker className="w-36 h-28 animate-float-slow shrink-0 self-center lg:self-auto" />
        </div>
      </section>

      {/* Health Safety Check — Dizziness / Poor Sleep / Unwell */}
      <Card className={cn('border-2 space-y-3', feelingUnwell ? 'tone-pink' : 'tone-cream')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold">
              Health Check: Feeling dizzy, unwell, or under-slept today?
            </h2>
            <p className="text-xs opacity-85 mt-0.5">
              Never push through intense workouts when your body feels off.
            </p>
          </div>
          <Button
            size="sm"
            variant={feelingUnwell ? 'primary' : 'secondary'}
            onClick={() => setFeelingUnwell((v) => !v)}
          >
            {feelingUnwell ? 'Recovery Mode Active' : 'Yes, take it gentle today'}
          </Button>
        </div>
        {feelingUnwell && (
          <div className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)]/85 p-3.5 text-xs space-y-2 text-[var(--text-primary)]">
            <p className="font-bold">
              Intense &amp; strength suggestions are paused for today.
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Drink a full glass of water and have a regular vegetarian meal if you haven’t eaten.</li>
              <li>Rest or choose only gentle seated stretching / slow breathing.</li>
              <li>
                <strong>Medical reminder:</strong> If dizziness keeps happening, please get checked
                by a doctor rather than pushing through it.
              </li>
            </ul>
            <Button
              size="sm"
              variant="soft"
              onClick={() => {
                assignFitnessDay(todayDayIndex, null);
                pushToast('Today switched to Rest & Recovery. Take good care.', 'mint');
              }}
            >
              <Leaf className="w-3.5 h-3.5" /> Make Today Rest &amp; Recovery
            </Button>
          </div>
        )}
      </Card>

      {/* Weekly Workout Schedule */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold inline-flex items-center gap-2 text-[var(--text-primary)]">
              <CalendarDays className="w-4.5 h-4.5 text-[var(--primary)]" /> Weekly Movement Plan
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Flexible schedule — pick any routine, set a Rest &amp; Recovery day, or tap Swap to move days.
            </p>
          </div>
          {swapSourceDay !== null && (
            <Button size="sm" variant="ghost" onClick={() => setSwapSourceDay(null)}>
              Cancel swap
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {weeklyFitnessPlan.map((slot) => {
            const routine = workoutRoutines.find((r) => r.id === slot.routineId) ?? null;
            const isToday = slot.dayIndex === todayDayIndex;
            const isSwapSource = swapSourceDay === slot.dayIndex;
            const tone = routine ? FITNESS_CATEGORY_META[routine.category].tone : 'cream';

            return (
              <div
                key={slot.dayIndex}
                className={cn(
                  'rounded-2xl border-2 p-3 flex flex-col gap-2.5 transition',
                  `tone-${tone}`,
                  isToday && 'ring-2 ring-[var(--primary)] shadow-[var(--shadow-xs)]',
                  isSwapSource && 'border-dashed ring-2 ring-[var(--ink)]',
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">{slot.dayLabel.slice(0, 3)}</span>
                  {isToday && <Badge tone="mint">Today</Badge>}
                </div>

                <div className="min-h-[42px]">
                  <p className="text-xs font-bold leading-snug">
                    {routine ? routine.name : 'Rest & Recovery'}
                  </p>
                  <p className="text-[10px] opacity-80 mt-0.5">
                    {routine
                      ? `${routine.durationMinutes} min · ${FITNESS_CATEGORY_META[routine.category].label}`
                      : 'Recharge & gentle living'}
                  </p>
                </div>

                <select
                  value={slot.routineId ?? ''}
                  onChange={(e) => assignFitnessDay(slot.dayIndex, e.target.value || null)}
                  aria-label={`Assign routine for ${slot.dayLabel}`}
                  className="w-full h-8 px-2 rounded-lg border border-[var(--ink)] bg-[var(--bg-surface)] text-[10px] font-bold text-[var(--text-primary)]"
                >
                  <option value="">Rest &amp; Recovery</option>
                  {workoutRoutines.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.durationMinutes}m)
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (swapSourceDay === null) {
                      setSwapSourceDay(slot.dayIndex);
                    } else if (swapSourceDay === slot.dayIndex) {
                      setSwapSourceDay(null);
                    } else {
                      swapFitnessDays(swapSourceDay, slot.dayIndex);
                      setSwapSourceDay(null);
                    }
                  }}
                  className="text-[10px] font-bold inline-flex items-center justify-center gap-1 py-1 rounded-lg bg-[var(--bg-surface)]/80 border border-[var(--ink)]/50 hover:border-[var(--ink)] cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  {isSwapSource
                    ? 'Select day…'
                    : swapSourceDay !== null
                      ? 'Swap here'
                      : 'Swap day'}
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Suggestions & Gentle Reminder Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Workout Suggestions */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold inline-flex items-center gap-2 text-[var(--text-primary)]">
                <Sparkles className="w-4.5 h-4.5 text-[var(--primary)]" /> What fits right now?
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Pick your time and energy — skipping a day is never a failure.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: '10', label: '≤ 10 min' },
                { id: '15', label: '≤ 15 min' },
                { id: 'any', label: 'Any length' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setSugTime(opt.id)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-bold border-[1.5px] cursor-pointer',
                  sugTime === opt.id
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-subtle)] text-[var(--text-secondary)]',
                )}
              >
                {opt.label}
              </button>
            ))}
            <span className="h-4 w-px bg-[var(--border-hairline)] self-center" />
            {(['low', 'medium', 'high'] as EnergyLevel[]).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setSugEnergy(lvl)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-bold border-[1.5px] cursor-pointer capitalize',
                  sugEnergy === lvl
                    ? 'tone-peach shadow-[var(--shadow-xs)]'
                    : 'bg-[var(--bg-surface-muted)] border-[var(--border-subtle)] text-[var(--text-secondary)]',
                )}
              >
                {lvl} energy
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {(suggestedRoutines.length > 0 ? suggestedRoutines : shortFallback ? [shortFallback] : [])
              .slice(0, 3)
              .map((r) => (
                <div
                  key={r.id}
                  className={cn(
                    'rounded-xl border-2 border-[var(--ink)] p-3 flex flex-wrap items-center justify-between gap-2',
                    `tone-${FITNESS_CATEGORY_META[r.category].tone}`,
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold">{r.name}</p>
                    <p className="text-[11px] opacity-85">
                      {r.durationMinutes} min · {FITNESS_CATEGORY_META[r.category].label}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      assignFitnessDay(todayDayIndex, r.id);
                      pushToast(`Planned "${r.name}" for today!`, 'mint');
                    }}
                  >
                    Use for today
                  </Button>
                </div>
              ))}
          </div>
        </Card>

        {/* Gentle Workout Reminders */}
        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold inline-flex items-center gap-2 text-[var(--text-primary)]">
              <Bell className="w-4.5 h-4.5 text-[var(--primary)]" /> Gentle Reminder
            </h2>
            <Badge tone={fitnessReminder.enabled ? 'mint' : 'neutral'}>
              {fitnessReminder.enabled ? formatTime12h(fitnessReminder.time) : 'Off'}
            </Badge>
          </div>

          <label className="flex items-center justify-between rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 cursor-pointer">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Enable movement reminder
            </span>
            <input
              type="checkbox"
              checked={fitnessReminder.enabled}
              onChange={(e) => updateFitnessReminder({ enabled: e.target.checked })}
              className="accent-[var(--primary)] w-4 h-4"
            />
          </label>

          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
              Preferred reminder time
            </label>
            <input
              type="time"
              value={fitnessReminder.time}
              onChange={(e) => updateFitnessReminder({ time: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
              Encouraging note (no guilt!)
            </label>
            <input
              type="text"
              value={fitnessReminder.gentleMessage}
              onChange={(e) => updateFitnessReminder({ gentleMessage: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
          </div>
        </Card>
      </div>

      {/* Workout Routine Library */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
            Routine Library ({workoutRoutines.length})
          </h2>
          <Button size="sm" variant="soft" onClick={openCreateModal}>
            <Plus className="w-3.5 h-3.5" /> Add Routine
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCatFilter('all')}
            className={cn(
              'px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] cursor-pointer',
              catFilter === 'all'
                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]',
            )}
          >
            All Categories
          </button>
          {(Object.keys(FITNESS_CATEGORY_META) as FitnessCategory[]).map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(catFilter === c ? 'all' : c)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] cursor-pointer',
                catFilter === c
                  ? `tone-${FITNESS_CATEGORY_META[c].tone} shadow-[var(--shadow-xs)]`
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]',
              )}
            >
              {FITNESS_CATEGORY_META[c].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRoutines.map((routine) => {
            const meta = FITNESS_CATEGORY_META[routine.category];
            return (
              <Card key={routine.id} className={cn('space-y-3 card-surface-hover flex flex-col border-2', `tone-${meta.tone}`)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="neutral">{meta.label}</Badge>
                    <Badge tone="neutral">{routine.durationMinutes} min</Badge>
                    <Badge tone="neutral">{routine.energyLevel} energy</Badge>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEditModal(routine)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-surface)]/70 cursor-pointer"
                      aria-label={`Edit ${routine.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteWorkoutRoutine(routine.id)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-surface)]/70 cursor-pointer"
                      aria-label={`Delete ${routine.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-extrabold">{routine.name}</h3>
                <ul className="space-y-1.5 text-xs leading-relaxed flex-1 list-disc pl-4 rounded-xl border border-[var(--ink)]/40 bg-[var(--bg-surface)]/75 p-3 pl-7 text-[var(--text-primary)]">
                  {routine.instructions
                    .split('\n')
                    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
                    .filter(Boolean)
                    .map((exercise, idx) => (
                      <li key={idx} className="font-medium">
                        {exercise}
                      </li>
                    ))}
                </ul>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
                  <Button
                    size="sm"
                    variant="soft"
                    onClick={() => {
                      assignFitnessDay(todayDayIndex, routine.id);
                      pushToast(`Scheduled "${routine.name}" for today!`, 'mint');
                    }}
                  >
                    Plan for Today
                  </Button>
                  {routine.referenceLink && isSafeHttpUrl(routine.referenceLink) && (
                    <a
                      href={routine.referenceLink}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline"
                    >
                      Video / Link <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Create / Edit Routine Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Routine' : 'Add Workout Routine'}
        subtitle="Simple routine planner — no sets, reps, weights, or calorie fields."
      >
        <form onSubmit={handleSaveRoutine} className="space-y-3.5">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Routine name (e.g., 10-min Living Room Stretch)"
            className="w-full h-11 px-4 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm font-medium"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FitnessCategory)}
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              {(Object.keys(FITNESS_CATEGORY_META) as FitnessCategory[]).map((c) => (
                <option key={c} value={c}>
                  {FITNESS_CATEGORY_META[c].label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={180}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="Minutes"
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs tabular-nums"
            />
            <select
              value={energyLevel}
              onChange={(e) => setEnergyLevel(e.target.value as EnergyLevel)}
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              <option value="low">Low energy</option>
              <option value="medium">Medium energy</option>
              <option value="high">High energy</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Short instructions or favourite moves..."
            className="w-full p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
          <input
            type="url"
            value={referenceLink}
            onChange={(e) => setReferenceLink(e.target.value)}
            placeholder="Optional YouTube or guide link (https://...)"
            className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingId ? 'Save Routine' : 'Save to Library'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
