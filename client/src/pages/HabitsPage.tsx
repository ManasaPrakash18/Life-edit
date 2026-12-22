import React from 'react';
import { Check, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { CATEGORY_META, type HabitFrequency, type LifeCategory } from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, Modal, SectionHeader } from '../components/ui';
import { cn } from '../lib/utils';

export function HabitsPage() {
  const habits = useLifeEditStore((s) => s.habits);
  const todayKey = useLifeEditStore((s) => s.todayKey);
  const toggleHabitToday = useLifeEditStore((s) => s.toggleHabitToday);
  const toggleHabitPause = useLifeEditStore((s) => s.toggleHabitPause);
  const addHabit = useLifeEditStore((s) => s.addHabit);
  const deleteHabit = useLifeEditStore((s) => s.deleteHabit);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [category, setCategory] = React.useState<LifeCategory>('health');
  const [frequencyType, setFrequencyType] = React.useState<HabitFrequency>('daily');
  const [targetPerWeek, setTargetPerWeek] = React.useState('5');
  const [timeOfDay, setTimeOfDay] = React.useState<'morning' | 'afternoon' | 'evening' | 'anytime'>('anytime');

  const activeCount = habits.filter((h) => !h.isPaused).length;
  const doneToday = habits.filter((h) => !h.isPaused && h.completedDates.includes(todayKey)).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addHabit({
      title: title.trim(),
      category,
      frequencyType,
      targetPerWeek: Math.max(1, Math.min(7, Number(targetPerWeek) || 5)),
      preferredTimeOfDay: timeOfDay,
    });
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Flexible Routines · No Streak Guilt"
        title="Habits"
        description="Supportive weekly targets that flex around real life (PG meals served — zero cooking habits needed)."
        action={
          <>
            <Badge tone="mint" className="text-xs px-3 py-1.5">
              {doneToday}/{activeCount} today
            </Badge>
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="w-4 h-4" /> New Habit
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {habits.map((habit) => {
          const checked = habit.completedDates.includes(todayKey);
          const cat = CATEGORY_META[habit.category];
          return (
            <Card
              key={habit.id}
              className={cn(
                'flex items-center justify-between gap-3 p-4 transition card-surface-hover border-2',
                `tone-${cat.tone}`,
                checked && 'ring-2 ring-[var(--primary)]',
                habit.isPaused && 'opacity-50',
              )}
            >
              <button
                onClick={() => !habit.isPaused && toggleHabitToday(habit.id)}
                disabled={habit.isPaused}
                className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer disabled:cursor-not-allowed"
              >
                <span
                  className={cn(
                    'w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition',
                    checked
                      ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface-muted)]',
                  )}
                >
                  {checked && <Check className="w-4 h-4" />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{habit.title}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <Badge tone={cat.tone}>{cat.shortLabel}</Badge>
                    <Badge tone="neutral">
                      {habit.targetPerWeek}×/wk · {habit.preferredTimeOfDay}
                    </Badge>
                    {habit.isPaused && <Badge tone="cream">Paused</Badge>}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => toggleHabitPause(habit.id)}
                  title={habit.isPaused ? 'Resume habit' : 'Pause habit'}
                  aria-label={habit.isPaused ? 'Resume habit' : 'Pause habit'}
                >
                  {habit.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => deleteHabit(habit.id)}
                  aria-label="Delete habit"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add a gentle habit"
        subtitle="Pick a realistic target — even 3×/week builds lasting rhythm."
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., 10 min evening stretch, English speaking practice..."
            className="w-full h-11 px-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as LifeCategory)}
              className="h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            >
              {Object.values(CATEGORY_META).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={frequencyType}
              onChange={(e) => setFrequencyType(e.target.value as HabitFrequency)}
              className="h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Target days / week
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={targetPerWeek}
                onChange={(e) => setTargetPerWeek(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Preferred time
              </label>
              <select
                value={timeOfDay}
                onChange={(e) =>
                  setTimeOfDay(e.target.value as 'morning' | 'afternoon' | 'evening' | 'anytime')
                }
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
                <option value="anytime">Anytime</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Habit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
