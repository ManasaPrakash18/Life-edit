import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  Pencil,
  Pin,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META, type LifeCategory, type PriorityLevel } from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, Modal, SectionHeader } from '../components/ui';
import { cn } from '../lib/utils';

export function GoalsPage() {
  const goals = useLifeEditStore((s) => s.goals);
  const quarterlyRoadmap = useLifeEditStore((s) => s.quarterlyRoadmap);
  const setActiveQuarter = useLifeEditStore((s) => s.setActiveQuarter);
  const addGoal = useLifeEditStore((s) => s.addGoal);
  const addMilestone = useLifeEditStore((s) => s.addMilestone);
  const toggleMilestonePin = useLifeEditStore((s) => s.toggleMilestonePin);
  const editMilestoneTitle = useLifeEditStore((s) => s.editMilestoneTitle);
  const toggleMilestoneStep = useLifeEditStore((s) => s.toggleMilestoneStep);
  const reorderMilestone = useLifeEditStore((s) => s.reorderMilestone);
  const deleteGoal = useLifeEditStore((s) => s.deleteGoal);
  const pushToast = useLifeEditStore((s) => s.pushToast);
  const [editingMsId, setEditingMsId] = React.useState<string | null>(null);
  const [editingMsText, setEditingMsText] = React.useState('');
  const [expandedMsId, setExpandedMsId] = React.useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = React.useState<LifeCategory | 'all'>('all');
  const [newGoalOpen, setNewGoalOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [category, setCategory] = React.useState<LifeCategory>('career');
  const [priority, setPriority] = React.useState<PriorityLevel>('medium');
  const [targetDate, setTargetDate] = React.useState('2027-12-31');
  const [isQualitative, setIsQualitative] = React.useState(false);
  const [msDrafts, setMsDrafts] = React.useState<Record<string, string>>({});

  const filtered =
    selectedCategory === 'all' ? goals : goals.filter((g) => g.category === selectedCategory);

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({
      title: title.trim(),
      description: description.trim() || 'A meaningful intention for my next chapter.',
      category,
      priority,
      targetDate,
      isQualitative,
    });
    setTitle('');
    setDescription('');
    setIsQualitative(false);
    setNewGoalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="2027 Master Roadmap · Zero Invented Progress"
        title="My Goals & Quarterly Plan"
        description="Nine interconnected life areas paired with your Q1–Q4 2027 roadmap. Everything starts honestly at 0% until you update it."
        action={
          <>
            <Button
              variant="soft"
              onClick={() => pushToast('AI Goal Breakdown connects in Phase 5.', 'lavender')}
            >
              <Sparkles className="w-4 h-4" /> AI Breakdown
            </Button>
            <Button onClick={() => setNewGoalOpen(true)}>
              <Plus className="w-4 h-4" /> New Goal
            </Button>
          </>
        }
      />

      {/* Q1–Q4 2027 Quarterly Roadmap */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {quarterlyRoadmap.map((q) => {
          const tones = { Q1: 'cream', Q2: 'sky', Q3: 'peach', Q4: 'mint' } as const;
          return (
            <Card
              key={q.id}
              className={cn(
                'space-y-3 flex flex-col border-2',
                `tone-${tones[q.id]}`,
                q.isActiveFocus && 'ring-2 ring-[var(--primary)] shadow-[var(--shadow-md)]',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="neutral">{q.id} · {q.monthsLabel}</Badge>
                {q.isActiveFocus && <Badge tone="mint">Active Focus</Badge>}
              </div>
              <h2 className="text-sm font-extrabold leading-snug">{q.theme}</h2>
              <ul className="text-[11px] space-y-1 list-disc pl-4 flex-1 opacity-90">
                {q.priorities.slice(0, 4).map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
              <div className="rounded-xl border border-[var(--ink)]/35 bg-[var(--bg-surface)]/75 p-2.5 text-[10px] space-y-1 text-[var(--text-primary)]">
                <p className="font-extrabold uppercase opacity-70">Monthly Targets</p>
                {q.monthlyTargets.map((m, i) => (
                  <p key={i} className="font-medium">{m}</p>
                ))}
              </div>
              {!q.isActiveFocus && (
                <Button size="sm" variant="secondary" onClick={() => setActiveQuarter(q.id)}>
                  Set as Active Focus
                </Button>
              )}
            </Card>
          );
        })}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory('all')}
          className={cn(
            'px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer transition',
            selectedCategory === 'all'
              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)] shadow-[var(--shadow-xs)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
          )}
        >
          All ({goals.length})
        </button>
        {Object.values(CATEGORY_META).map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={cn(
              'px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition',
              selectedCategory === cat.id
                ? `tone-${cat.tone} shadow-[var(--shadow-xs)]`
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
            )}
          >
            {cat.shortLabel}
          </button>
        ))}
      </div>

      {/* Goal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((goal) => {
          const cat = CATEGORY_META[goal.category];
          return (
            <Card
              key={goal.id}
              className={cn('flex flex-col gap-4 card-surface-hover border-2', `tone-${cat.tone}`)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={cat.tone}>{cat.label}</Badge>
                    {goal.isQualitative ? (
                      <Badge tone="pink">
                        <Heart className="w-3 h-3" /> Intention
                      </Badge>
                    ) : (
                      <Badge tone="neutral">{goal.priority} priority</Badge>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] leading-snug">
                    {goal.title}
                  </h2>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <div className={cn('w-9 h-9 rounded-2xl border flex items-center justify-center', `tone-${cat.tone}`)}>
                    <Target className="w-4 h-4" />
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteGoal(goal.id)}
                    aria-label="Delete goal"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  </Button>
                </div>
              </div>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {goal.description}
              </p>

              {goal.metrics && (
                <div className="rounded-2xl border border-[var(--ink)] bg-[var(--bg-surface)]/80 p-3 text-xs text-[var(--text-primary)]">
                  <p className="font-bold tabular-nums">
                    Target: {goal.metrics.targetValue.toLocaleString('en-IN')} {goal.metrics.unit}
                    {goal.metrics.currentValue > 0 &&
                      ` · Current: ${goal.metrics.currentValue.toLocaleString('en-IN')}`}
                  </p>
                  {goal.metrics.conditionalNote && (
                    <p className="text-[11px] opacity-85 mt-0.5">{goal.metrics.conditionalNote}</p>
                  )}
                </div>
              )}

              {!goal.isQualitative && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[var(--text-muted)]">Overall progress</span>
                    <span className="text-[var(--primary)] tabular-nums">{goal.progressPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--primary-soft)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${goal.progressPct}%`,
                        backgroundColor: `var(--${cat.tone}-solid)`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Milestones */}
              <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wide">
                  Milestones ({goal.milestones.length})
                </p>
                {goal.milestones.map((ms, msIdx) => {
                  const isDone = ms.status === 'completed';
                  const isEditing = editingMsId === ms.id;
                  const isExpanded = expandedMsId === ms.id;
                  const hasDetails = Boolean(ms.steps?.length || ms.completionCriteria);
                  return (
                    <div
                      key={ms.id}
                      className="rounded-xl border border-[var(--ink)]/25 bg-[var(--bg-surface)]/75 px-2.5 py-1.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleMilestonePin(goal.id, ms.id)}
                          className={cn(
                            'w-6 h-6 rounded-lg border-[1.5px] border-[var(--ink)] flex items-center justify-center shrink-0 cursor-pointer transition',
                            isDone
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-muted)]',
                          )}
                          title={isDone ? 'Pinned as completed' : 'Tick off & pin milestone'}
                          aria-label={`Toggle milestone ${ms.title}`}
                        >
                          {isDone ? (
                            <Pin className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3 h-3 opacity-35" />
                          )}
                        </button>

                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              editMilestoneTitle(goal.id, ms.id, editingMsText);
                              setEditingMsId(null);
                            }}
                            className="flex-1 flex gap-1 min-w-0"
                          >
                            <input
                              type="text"
                              value={editingMsText}
                              onChange={(e) => setEditingMsText(e.target.value)}
                              autoFocus
                              className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                            />
                            <Button type="submit" size="sm">
                              Save
                            </Button>
                          </form>
                        ) : (
                          <span className="flex-1 min-w-0 text-[var(--text-primary)] font-semibold truncate">
                            {ms.title}
                          </span>
                        )}

                        <div className="flex items-center gap-1 shrink-0">
                          {ms.worldRegion && <Badge tone="sky">{ms.worldRegion}</Badge>}
                          {isDone && <Badge tone="mint">Pinned</Badge>}
                          <button
                            type="button"
                            onClick={() => reorderMilestone(goal.id, ms.id, 'up')}
                            disabled={msIdx === 0}
                            className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                            title="Move up"
                            aria-label={`Move ${ms.title} up`}
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderMilestone(goal.id, ms.id, 'down')}
                            disabled={msIdx === goal.milestones.length - 1}
                            className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                            title="Move down"
                            aria-label={`Move ${ms.title} down`}
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          {hasDetails && (
                            <button
                              type="button"
                              onClick={() => setExpandedMsId(isExpanded ? null : ms.id)}
                              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                              title={isExpanded ? 'Hide steps' : 'Show steps & criteria'}
                              aria-label={`Toggle details for ${ms.title}`}
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsId(ms.id);
                              setEditingMsText(ms.title);
                            }}
                            className="p-1 rounded hover:bg-black/10 cursor-pointer"
                            aria-label="Edit milestone"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                        </div>
                      </div>

                      {isExpanded && hasDetails && (
                        <div className="pt-1.5 border-t border-[var(--border-subtle)] space-y-1.5">
                          {ms.completionCriteria && (
                            <p className="text-[11px] text-[var(--text-muted)]">
                              <span className="font-bold text-[var(--text-primary)]">Criteria:</span>{' '}
                              {ms.completionCriteria}
                            </p>
                          )}
                          {ms.steps && ms.steps.length > 0 && (
                            <div className="space-y-1">
                              {ms.steps.map((st) => (
                                <label
                                  key={st.id}
                                  className="flex items-center gap-2 text-[11px] text-[var(--text-primary)] cursor-pointer select-none"
                                >
                                  <input
                                    type="checkbox"
                                    checked={st.done}
                                    onChange={() => toggleMilestoneStep(goal.id, ms.id, st.id)}
                                    className="rounded border-[var(--ink)] accent-[var(--primary)] cursor-pointer"
                                  />
                                  <span className={st.done ? 'line-through text-[var(--text-muted)]' : ''}>
                                    {st.title}
                                  </span>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {!goal.isQualitative && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = msDrafts[goal.id] ?? '';
                      if (!val.trim()) return;
                      addMilestone(goal.id, val, 'Measurable step forward');
                      setMsDrafts((prev) => ({ ...prev, [goal.id]: '' }));
                    }}
                    className="flex gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={msDrafts[goal.id] ?? ''}
                      onChange={(e) =>
                        setMsDrafts((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      placeholder="Add a milestone..."
                      className="flex-1 h-8 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-xs"
                    />
                    <Button type="submit" size="sm" variant="soft">
                      <Plus className="w-3.5 h-3.5" />
                    </Button>
                  </form>
                )}
              </div>

              {goal.notes && (
                <p className="text-[11px] italic text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-2">
                  {goal.notes}
                </p>
              )}
            </Card>
          );
        })}
      </div>

      {/* Create Goal Modal */}
      <Modal
        open={newGoalOpen}
        onClose={() => setNewGoalOpen(false)}
        title="Create a new goal"
        subtitle="Turn a big wish into a joyful 2027 chapter (+25 XP)."
      >
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Goal title..."
            className="w-full h-11 px-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why does this matter to you?"
            className="w-full p-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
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
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            >
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-3">
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isQualitative}
                onChange={(e) => setIsQualitative(e.target.checked)}
                className="accent-[var(--primary)]"
              />
              Intention only (no % metric)
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setNewGoalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Goal (+25 XP)</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
