import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Clock,
  GripVertical,
  Headphones,
  Inbox,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_META,
  type EnergyLevel,
  type LifeCategory,
  type PriorityLevel,
  type TaskStatus,
} from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, EmptyState, Modal, SectionHeader } from '../components/ui';
import { cn } from '../lib/utils';

type ViewMode = 'list' | 'kanban' | 'daily' | 'weekly' | 'monthly';

const DAILY_ROUTINE_BLOCKS: Array<{
  id: string;
  title: string;
  hint: string;
  tone: 'cream' | 'lavender' | 'mint' | 'peach' | 'sky';
  steps: Array<{ id: string; label: string }>;
}> = [
  {
    id: 'morning',
    title: 'Morning Routine',
    hint: 'Gentle launch — skip whatever does not fit today.',
    tone: 'cream',
    steps: [
      { id: 'm-wake', label: 'Wake up honoring sleep needs' },
      { id: 'm-water', label: 'Hydrate (glass of water)' },
      { id: 'm-hygiene', label: 'Personal hygiene & freshen up' },
      { id: 'm-bed', label: 'Make bed' },
      { id: 'm-bfast', label: 'Eat breakfast' },
      { id: 'm-plan', label: 'Check today’s priorities & calendar' },
      { id: 'm-first', label: 'Start first tiny important step' },
    ],
  },
  {
    id: 'work',
    title: 'Main Work Block (Career Prep)',
    hint: 'Pick 1 focus lane today — no marathon required.',
    tone: 'lavender',
    steps: [
      { id: 'w-dsa', label: 'DSA practice / revision' },
      { id: 'w-cs', label: 'CS fundamentals (OOP, DBMS, OS, CN, SQL)' },
      { id: 'w-mern', label: 'MERN stack / project work' },
      { id: 'w-int', label: 'Interview prep or applications' },
    ],
  },
  {
    id: 'health',
    title: 'Health Block',
    hint: 'Skip intense workouts if dizzy or unwell.',
    tone: 'mint',
    steps: [
      { id: 'h-meals', label: 'Regular meals on time' },
      { id: 'h-move', label: 'Planned home workout or gentle rest' },
      { id: 'h-water', label: 'Stay hydrated & take breaks' },
    ],
  },
  {
    id: 'growth',
    title: 'Personal Development Block (Pick 1)',
    hint: 'One small joyful/growth pick keeps life balanced.',
    tone: 'peach',
    steps: [
      { id: 'g-comm', label: '5–10 min spoken English / Hindi practice' },
      { id: 'g-read', label: 'Read a few pages' },
      { id: 'g-journal', label: 'Short reflection journal' },
      { id: 'g-hobby', label: 'Hobby / crochet / content idea' },
    ],
  },
  {
    id: 'evening',
    title: 'Evening Routine',
    hint: 'Close the day calmly and protect tomorrow’s rest.',
    tone: 'sky',
    steps: [
      { id: 'e-rev', label: 'Review completed tasks (zero guilt)' },
      { id: 'e-tmrw', label: 'Prepare tomorrow’s top priorities' },
      { id: 'e-desk', label: 'Tidy desk / workspace' },
      { id: 'e-phone', label: 'Digital wind-down — park phone before sleep' },
    ],
  },
];

const STATUS_COLUMNS: Array<{
  id: TaskStatus;
  label: string;
  tone: 'peach' | 'sky' | 'lavender' | 'mint';
}> = [
  { id: 'inbox', label: 'Inbox', tone: 'peach' },
  { id: 'not_started', label: 'Not Started', tone: 'sky' },
  { id: 'in_progress', label: 'In Progress', tone: 'lavender' },
  { id: 'completed', label: 'Completed', tone: 'mint' },
];

export function TasksPage() {
  const navigate = useNavigate();
  const tasks = useLifeEditStore((s) => s.tasks);
  const goals = useLifeEditStore((s) => s.goals);
  const quarterlyRoadmap = useLifeEditStore((s) => s.quarterlyRoadmap);
  const dailyRoutineChecks = useLifeEditStore((s) => s.dailyRoutineChecks);
  const todayKey = useLifeEditStore((s) => s.todayKey);
  const toggleDailyRoutineStep = useLifeEditStore((s) => s.toggleDailyRoutineStep);
  const addTask = useLifeEditStore((s) => s.addTask);
  const addSubtask = useLifeEditStore((s) => s.addSubtask);
  const moveTaskStatus = useLifeEditStore((s) => s.moveTaskStatus);
  const deleteTask = useLifeEditStore((s) => s.deleteTask);
  const toggleTaskComplete = useLifeEditStore((s) => s.toggleTaskComplete);
  const toggleTaskSubtask = useLifeEditStore((s) => s.toggleTaskSubtask);
  const toggleDailyPriority = useLifeEditStore((s) => s.toggleDailyPriority);
  const deferTask = useLifeEditStore((s) => s.deferTask);
  const setActiveFocusTaskId = useLifeEditStore((s) => s.setActiveFocusTaskId);

  const [view, setView] = React.useState<ViewMode>('list');
  const [draggedTaskId, setDraggedTaskId] = React.useState<string | null>(null);
  const [dropCol, setDropCol] = React.useState<TaskStatus | null>(null);
  const [search, setSearch] = React.useState('');
  const [energyFilter, setEnergyFilter] = React.useState<'all' | EnergyLevel>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | TaskStatus>('all');
  const [subtaskDrafts, setSubtaskDrafts] = React.useState<Record<string, string>>({});

  const [newTaskOpen, setNewTaskOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [nextAction, setNextAction] = React.useState('');
  const [category, setCategory] = React.useState<LifeCategory>('career');
  const [priority, setPriority] = React.useState<PriorityLevel>('medium');
  const [energy, setEnergy] = React.useState<EnergyLevel>('medium');
  const [estMins, setEstMins] = React.useState('25');
  const [pinToday, setPinToday] = React.useState(false);

  const filtered = tasks.filter((t) => {
    if (energyFilter !== 'all' && t.energyRequired !== energyFilter) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (
      search.trim() &&
      !t.title.toLowerCase().includes(search.toLowerCase()) &&
      !t.nextAction.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title,
      nextAction: nextAction.trim() || `Open "${title.trim()}" and spend 5 minutes starting.`,
      category,
      priority,
      energyRequired: energy,
      estimatedMinutes: Number(estMins) || undefined,
      isDailyPriority: pinToday,
    });
    setTitle('');
    setNextAction('');
    setPinToday(false);
    setNewTaskOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Execution · Phase 3 CRUD"
        title="Tasks & Projects"
        description="Pin up to 3 daily priorities, break big tasks into micro-steps, search fast, and switch between List and Kanban."
        action={
          <>
            <div className="inline-flex flex-wrap rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-0.5 gap-0.5">
              {(
                [
                  { id: 'list', label: 'List', icon: List },
                  { id: 'kanban', label: 'Kanban', icon: LayoutGrid },
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  onClick={() => setView(v.id)}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer',
                    view === v.id ? 'tone-cream border border-[var(--ink)]' : 'text-[var(--text-muted)]',
                  )}
                >
                  {'icon' in v && v.icon && <v.icon className="w-3.5 h-3.5" />}
                  {v.label}
                </button>
              ))}
            </div>
            <Button onClick={() => setNewTaskOpen(true)}>
              <Plus className="w-4 h-4" /> New Task
            </Button>
          </>
        }
      />

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks or next actions..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'low', 'medium', 'high'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setEnergyFilter(lvl)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer capitalize transition',
                energyFilter === lvl
                  ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)] shadow-[var(--shadow-xs)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
              )}
            >
              {lvl === 'all' ? 'Any energy' : `${lvl}`}
            </button>
          ))}
          {(['all', 'inbox', 'in_progress', 'completed', 'deferred'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer capitalize',
                statusFilter === st
                  ? 'tone-lavender'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
              )}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {view === 'daily' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DAILY_ROUTINE_BLOCKS.map((block) => (
            <Card key={block.id} className={cn('space-y-3 border-2', `tone-${block.tone}`)}>
              <div>
                <h2 className="text-base font-extrabold">{block.title}</h2>
                <p className="text-xs opacity-80">{block.hint}</p>
              </div>
              <div className="space-y-2">
                {block.steps.map((step) => {
                  const checked = Boolean(dailyRoutineChecks[`${todayKey}:${step.id}`]);
                  return (
                    <button
                      key={step.id}
                      onClick={() => toggleDailyRoutineStep(step.id, step.label)}
                      className={cn(
                        'w-full flex items-center gap-2.5 rounded-xl border border-[var(--ink)] px-3 py-2 text-left text-xs font-semibold cursor-pointer transition',
                        checked ? 'bg-[var(--bg-surface)]/95 line-through opacity-75' : 'bg-[var(--bg-surface)]/65 hover:bg-[var(--bg-surface)]',
                      )}
                    >
                      {checked ? (
                        <CheckCircle2 className="w-4 h-4 text-[var(--mint-solid)] shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                      )}
                      <span>{step.label}</span>
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      ) : view === 'weekly' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="tone-lavender border-2 space-y-3">
            <h2 className="text-base font-extrabold">This Week’s Top 3</h2>
            {tasks.filter((t) => t.isDailyPriority && t.status !== 'cancelled').slice(0, 3).map((t, idx) => (
              <div key={t.id} className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)]/80 p-3 text-xs space-y-1">
                <Badge tone="neutral">{idx === 0 ? 'Must-Do' : idx === 1 ? 'Important' : 'Small Personal'}</Badge>
                <p className="font-bold">{t.title}</p>
                <p className="opacity-75">{t.nextAction}</p>
              </div>
            ))}
          </Card>
          <Card className="tone-mint border-2 space-y-3">
            <h2 className="text-base font-extrabold">Low-Energy Alternatives</h2>
            {tasks.filter((t) => t.energyRequired === 'low' && t.status !== 'completed').slice(0, 4).map((t) => (
              <div key={t.id} className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)]/80 p-3 text-xs">
                <p className="font-bold">{t.title}</p>
                <p className="opacity-75 mt-0.5">{t.estimatedMinutes ?? 15} min · {t.nextAction}</p>
              </div>
            ))}
          </Card>
          <Card className="tone-peach border-2 space-y-3">
            <h2 className="text-base font-extrabold">Inbox Waiting to Sort</h2>
            {tasks.filter((t) => t.status === 'inbox').slice(0, 5).map((t) => (
              <div key={t.id} className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)]/80 p-3 text-xs flex items-center justify-between gap-2">
                <span className="font-semibold truncate">{t.title}</span>
                <Button size="sm" variant="soft" onClick={() => moveTaskStatus(t.id, 'not_started')}>
                  Plan
                </Button>
              </div>
            ))}
          </Card>
        </div>
      ) : view === 'monthly' ? (
        <div className="space-y-4">
          {quarterlyRoadmap
            .filter((q) => q.isActiveFocus)
            .map((q) => (
              <Card key={q.id} className="tone-cream border-2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold">{q.id}: {q.theme}</h2>
                  <Badge tone="neutral">{q.monthsLabel}</Badge>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  {q.monthlyTargets.map((target, idx) => (
                    <div key={idx} className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)]/85 p-3.5 text-xs font-semibold">
                      {target}
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {goals.filter((g) => g.milestones.length > 0).map((g) => (
              <Card key={g.id} className={cn('border-2 space-y-2', `tone-${CATEGORY_META[g.category].tone}`)}>
                <Badge tone="neutral">{CATEGORY_META[g.category].shortLabel}</Badge>
                <p className="text-sm font-extrabold">{g.title}</p>
                <ul className="list-disc pl-4 text-[11px] space-y-1 opacity-90">
                  {g.milestones.slice(0, 3).map((m) => (
                    <li key={m.id}>{m.title}</li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="w-5 h-5" />}
          title="No tasks match these filters"
          description="Try clearing a filter or creating a fresh tiny task."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setEnergyFilter('all');
                setStatusFilter('all');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : view === 'list' ? (
        <div className="space-y-3">
          {filtered.map((task) => {
            const done = task.status === 'completed';
            const cat = CATEGORY_META[task.category];
            return (
              <Card
                key={task.id}
                className={cn(
                  'space-y-3 p-4 sm:p-5 border-2 border-[var(--ink)]',
                  done ? 'tone-mint opacity-80' : `tone-${cat.tone}`,
                )}
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleTaskComplete(task.id)}
                    className="mt-0.5 cursor-pointer shrink-0"
                    aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-[var(--mint-fg)]" />
                    ) : (
                      <Circle className="w-5 h-5 text-[var(--text-muted)] hover:text-[var(--primary)]" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <Badge tone={cat.tone}>{cat.shortLabel}</Badge>
                      <Badge tone="neutral">{task.energyRequired} energy</Badge>
                      <Badge tone="neutral">{task.status.replace('_', ' ')}</Badge>
                      {task.estimatedMinutes && (
                        <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3" /> {task.estimatedMinutes}m
                        </span>
                      )}
                    </div>
                    <h3
                      className={cn(
                        'text-sm font-bold text-[var(--text-primary)]',
                        done && 'line-through opacity-65',
                      )}
                    >
                      {task.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      <span className="font-semibold text-[var(--primary)]">Next step:</span>{' '}
                      {task.nextAction}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant={task.isDailyPriority ? 'soft' : 'ghost'}
                      onClick={() => toggleDailyPriority(task.id)}
                      title="Toggle Top 3 Daily Priority"
                      aria-label="Toggle daily priority"
                    >
                      <Star
                        className={cn(
                          'w-4 h-4',
                          task.isDailyPriority && 'fill-current text-[var(--primary)]',
                        )}
                      />
                    </Button>
                    {!done && (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => deferTask(task.id)}>
                          Defer
                        </Button>
                        <Button
                          size="icon"
                          variant="soft"
                          onClick={() => {
                            setActiveFocusTaskId(task.id);
                            navigate('/focus');
                          }}
                          aria-label="Start focus session"
                        >
                          <Headphones className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteTask(task.id)}
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </Button>
                  </div>
                </div>

                {/* Subtasks + quick micro-step adder */}
                <div className="pl-8 pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                  {task.subtasks.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => toggleTaskSubtask(task.id, st.id)}
                      className="flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {st.isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--mint-fg)]" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      )}
                      <span className={cn(st.isDone && 'line-through opacity-65')}>{st.title}</span>
                    </button>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = subtaskDrafts[task.id] ?? '';
                      if (!val.trim()) return;
                      addSubtask(task.id, val);
                      setSubtaskDrafts((prev) => ({ ...prev, [task.id]: '' }));
                    }}
                    className="flex gap-2 pt-1 max-w-md"
                  >
                    <input
                      type="text"
                      value={subtaskDrafts[task.id] ?? ''}
                      onChange={(e) =>
                        setSubtaskDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                      placeholder="+ Break into smaller step..."
                      className="flex-1 h-7 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-[11px]"
                    />
                    <Button type="submit" size="sm" variant="ghost" className="h-7 px-2 text-[11px]">
                      Add
                    </Button>
                  </form>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUS_COLUMNS.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col.id);
            const isOver = dropCol === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dropCol !== col.id) setDropCol(col.id);
                }}
                onDragLeave={() => {
                  if (dropCol === col.id) setDropCol(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  if (taskId) moveTaskStatus(taskId, col.id);
                  setDraggedTaskId(null);
                  setDropCol(null);
                }}
                className={cn(
                  'rounded-3xl border-2 p-3.5 space-y-3 min-h-[240px] transition-all',
                  isOver
                    ? `tone-${col.tone} border-dashed border-[var(--ink)] scale-[1.01]`
                    : `tone-${col.tone} border-[var(--ink)]/50`,
                )}
              >
                <div className="flex items-center justify-between px-1">
                  <Badge tone={col.tone}>{col.label}</Badge>
                  <span className="text-xs font-extrabold text-[var(--text-muted)] tabular-nums">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <Card
                      key={t.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedTaskId(t.id);
                        e.dataTransfer.setData('text/plain', t.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDropCol(null);
                      }}
                      className={cn(
                        'p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing select-none card-surface-hover border-2 border-[var(--ink)]',
                        `tone-${CATEGORY_META[t.category].tone}`,
                        draggedTaskId === t.id && 'opacity-50 rotate-1',
                      )}
                    >
                      <div className="flex items-start gap-1.5">
                        <GripVertical className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                        <p className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                          {t.title}
                        </p>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 pl-5">
                        {t.nextAction}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pl-5">
                        <Badge tone={CATEGORY_META[t.category].tone}>
                          {CATEGORY_META[t.category].shortLabel}
                        </Badge>
                        <select
                          value={t.status}
                          onChange={(e) => moveTaskStatus(t.id, e.target.value as TaskStatus)}
                          aria-label={`Move ${t.title}`}
                          className="text-[10px] font-semibold rounded-lg border border-[var(--ink)] bg-[var(--bg-surface-muted)] px-1.5 py-1"
                        >
                          <option value="inbox">Inbox</option>
                          <option value="not_started">Not started</option>
                          <option value="in_progress">In progress</option>
                          <option value="completed">Completed</option>
                          <option value="deferred">Deferred</option>
                        </select>
                      </div>
                    </Card>
                  ))}
                  {colTasks.length === 0 && (
                    <div className="rounded-2xl border-2 border-dashed border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-muted)] text-center py-8">
                      Drop a task here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Task Modal */}
      <Modal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        title="New Task"
        subtitle="Keep it small — give it one super obvious first step."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title..."
            className="w-full h-11 px-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
          />
          <input
            type="text"
            value={nextAction}
            onChange={(e) => setNextAction(e.target.value)}
            placeholder="First tiny action (e.g., Open repo and read 1 file)"
            className="w-full h-10 px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as LifeCategory)}
              className="h-9 px-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            >
              {Object.values(CATEGORY_META).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortLabel}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="h-9 px-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <select
              value={energy}
              onChange={(e) => setEnergy(e.target.value as EnergyLevel)}
              className="h-9 px-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            >
              <option value="low">Low energy</option>
              <option value="medium">Medium</option>
              <option value="high">High focus</option>
            </select>
            <input
              type="number"
              min={1}
              max={240}
              value={estMins}
              onChange={(e) => setEstMins(e.target.value)}
              placeholder="Min"
              className="h-9 px-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={pinToday}
              onChange={(e) => setPinToday(e.target.checked)}
              className="accent-[var(--primary)]"
            />
            Pin to Today’s Top 3 Priorities
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setNewTaskOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
