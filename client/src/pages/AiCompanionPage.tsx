import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Compass,
  Headphones,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  type AiChatMessage,
  type AiProposal,
  type EnergyLevel,
  type LifeCategory,
} from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { apiRequest } from '../lib/apiClient';
import {
  fetchAiStatus,
  requestDailyPlan,
  requestGoalBreakdown,
  requestTaskBreakdown,
  sendAiChat,
  type AiStatusResponse,
} from '../lib/aiClient';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { AiCompanionSticker } from '../components/ui/EditorialIllustrations';
import { cn, createId } from '../lib/utils';

const QUICK_PROMPTS = [
  "I don't feel like studying.",
  'I have too many things to do.',
  'I wasted the whole morning.',
  'I am overwhelmed.',
  'What should I do next?',
  "I can't concentrate.",
];

type AiTab = 'companion' | 'planner';

export function AiCompanionPage() {
  const navigate = useNavigate();
  const appMode = useLifeEditStore((s) => s.appMode);
  const setAppMode = useLifeEditStore((s) => s.setAppMode);
  const goals = useLifeEditStore((s) => s.goals);
  const tasks = useLifeEditStore((s) => s.tasks);
  const habits = useLifeEditStore((s) => s.habits);
  const focusHistory = useLifeEditStore((s) => s.focusHistory);
  const addSubtask = useLifeEditStore((s) => s.addSubtask);
  const addMilestone = useLifeEditStore((s) => s.addMilestone);
  const toggleDailyPriority = useLifeEditStore((s) => s.toggleDailyPriority);
  const setActiveFocusTaskId = useLifeEditStore((s) => s.setActiveFocusTaskId);
  const triggerCelebration = useLifeEditStore((s) => s.triggerCelebration);
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const openTasks = tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
  const firstOpenTask = openTasks[0];
  const dailyPriorityCount = openTasks.filter((t) => t.isDailyPriority).length;
  const activeQuarterTheme = 'Q1 2027: Build the Foundation';

  // Detect quiet/untouched life categories gently (never guilt-based)
  const neglectedCategories = React.useMemo(() => {
    const activeCats = new Set<LifeCategory>();
    openTasks.forEach((t) => activeCats.add(t.category));
    return (Object.keys(CATEGORY_META) as LifeCategory[])
      .filter((c) => !activeCats.has(c))
      .map((c) => CATEGORY_META[c].shortLabel);
  }, [openTasks]);

  const [isDizzy, setIsDizzy] = React.useState(false);
  const [reviewSummary, setReviewSummary] = React.useState<{
    summary: string;
    sourceMode: string;
  } | null>(null);
  const [reviewLoading, setReviewLoading] = React.useState(false);

  const [tab, setTab] = React.useState<AiTab>('companion');
  const [aiStatus, setAiStatus] = React.useState<AiStatusResponse | null>(null);
  const [input, setInput] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [messages, setMessages] = React.useState<AiChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hey — no pressure and no judgement here. Tell me how your head feels right now, or switch to AI Planner to break a goal or task into calm, editable steps.',
      createdAt: new Date().toISOString(),
    },
  ]);

  // Planner state
  const [selectedGoalId, setSelectedGoalId] = React.useState(goals[0]?.id ?? '');
  const [selectedTaskId, setSelectedTaskId] = React.useState(openTasks[0]?.id ?? '');
  const [planEnergy, setPlanEnergy] = React.useState<EnergyLevel>('medium');
  const [planMinutes, setPlanMinutes] = React.useState('120');
  const [proposal, setProposal] = React.useState<AiProposal | null>(null);

  React.useEffect(() => {
    void fetchAiStatus().then(setAiStatus);
  }, []);

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput('');
    setMessages((prev) => [
      ...prev,
      { id: createId('msg'), role: 'user', content: trimmed, createdAt: new Date().toISOString() },
    ]);

    const reply = await sendAiChat({
      message: trimmed,
      activeMode: appMode,
      nextTaskTitle: firstOpenTask?.title,
      nextTaskAction: firstOpenTask?.nextAction,
      activeQuarterTheme,
      neglectedCategories: neglectedCategories.slice(0, 4),
      isFeelingDizzyOrUnwell: isDizzy,
      dailyPriorityCount,
    });

    setMessages((prev) => [
      ...prev,
      {
        id: createId('msg'),
        role: 'assistant',
        content: reply.content,
        suggestedMode: reply.suggestedMode,
        suggestedAction: reply.suggestedAction,
        sourceMode: reply.sourceMode,
        createdAt: new Date().toISOString(),
      },
    ]);
    setSending(false);
  };

  const handleApplyProposal = () => {
    if (!proposal) return;
    const selected = proposal.items.filter((i) => i.selected && i.title.trim());
    if (selected.length === 0) {
      pushToast('Select at least one step to apply.', 'peach');
      return;
    }

    if (proposal.type === 'task_breakdown' && proposal.targetId) {
      selected.forEach((item) => addSubtask(proposal.targetId!, item.title));
      pushToast(`Added ${selected.length} micro-steps to your task!`, 'mint');
    } else if (proposal.type === 'goal_breakdown' && proposal.targetId) {
      selected.forEach((item) =>
        addMilestone(proposal.targetId!, item.title, item.detail ?? 'Steady step forward'),
      );
      pushToast(`Added ${selected.length} milestones to your goal!`, 'lavender');
    } else if (proposal.type === 'daily_plan') {
      selected.slice(0, 3).forEach((item) => {
        if (!item.targetId) return;
        const already = tasks.find((t) => t.id === item.targetId)?.isDailyPriority;
        if (!already) toggleDailyPriority(item.targetId);
      });
      pushToast('Confirmed today’s buffered priorities!', 'sky');
    }

    triggerCelebration();
    setProposal(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Phase 5 · Confirmation-Gated AI"
        title="AI Companion"
        description="Empathetic accountability chat plus an editable AI Planner. Nothing is created or rescheduled without your explicit click."
        action={
          <div className="flex items-center gap-2.5">
            <AiCompanionSticker className="hidden sm:block w-11 h-11 animate-float-slow" />
            <Badge tone={aiStatus?.liveConfigured ? 'mint' : 'peach'}>
              {aiStatus?.liveConfigured
                ? `Live · ${aiStatus.provider}`
                : 'Guided Local Engine · Add API key for LLM'}
            </Badge>
          </div>
        }
      />

      {/* Subtle Context Awareness Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-2xl border-2 border-[var(--ink)] tone-lavender px-4 py-2.5 text-xs">
          <p className="font-extrabold">2027 Roadmap Lens</p>
          <p className="text-[var(--text-secondary)]">{activeQuarterTheme}</p>
        </div>
        <div
          className={cn(
            'rounded-2xl border-2 border-[var(--ink)] px-4 py-2.5 text-xs',
            dailyPriorityCount > 3 ? 'tone-peach' : 'tone-mint',
          )}
        >
          <p className="font-extrabold">
            Workload: {dailyPriorityCount}/3 pinned priorities
          </p>
          <p className="text-[var(--text-secondary)]">
            {dailyPriorityCount > 3
              ? 'Slightly overloaded — consider trimming back to 3.'
              : neglectedCategories.length > 0
                ? `Quiet lately: ${neglectedCategories.slice(0, 3).join(', ')}`
                : 'Balanced across your life areas.'}
          </p>
        </div>
        <label className="rounded-2xl border-2 border-[var(--ink)] tone-cream px-4 py-2.5 text-xs flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={isDizzy}
            onChange={(e) => setIsDizzy(e.target.checked)}
            className="w-4 h-4 accent-[var(--primary)]"
          />
          <div>
            <p className="font-extrabold">Feeling dizzy or unwell</p>
            <p className="text-[var(--text-secondary)]">
              Pauses intense suggestions &amp; keeps rest first.
            </p>
          </div>
        </label>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 gap-1">
          <button
            onClick={() => setTab('companion')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition',
              tab === 'companion'
                ? 'bg-[var(--primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            <MessageCircle className="w-3.5 h-3.5" /> Focus Companion
          </button>
          <button
            onClick={() => setTab('planner')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition',
              tab === 'planner'
                ? 'bg-[var(--primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            <Compass className="w-3.5 h-3.5" /> AI Planner (Preview → Confirm)
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--mint-solid)]" />
          Zero silent mutations · Keys stay server-side
        </div>
      </div>

      {tab === 'companion' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Chat Card */}
          <Card className="lg:col-span-8 flex flex-col min-h-[420px] p-5 space-y-4 tone-sky border-2">
            <div className="flex-1 space-y-3 overflow-y-auto soft-scrollbar max-h-[360px] pr-1">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'max-w-[88%] rounded-2xl border p-3.5 text-sm leading-relaxed space-y-2',
                    m.role === 'user'
                      ? 'ml-auto tone-lavender font-medium'
                      : 'bg-[var(--bg-surface-muted)] border-[var(--border-subtle)] text-[var(--text-primary)]',
                  )}
                >
                  <p>{m.content}</p>
                  {m.role === 'assistant' && (m.suggestedMode || m.suggestedAction) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {m.suggestedMode && (
                        <Button
                          size="sm"
                          variant="soft"
                          onClick={() => {
                            setAppMode(m.suggestedMode!);
                            navigate('/');
                          }}
                        >
                          Switch to {m.suggestedMode.replace('_', ' ')} mode
                        </Button>
                      )}
                      {firstOpenTask && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setActiveFocusTaskId(firstOpenTask.id);
                            navigate('/focus');
                          }}
                        >
                          <Headphones className="w-3.5 h-3.5" /> Start 10m Focus
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend(input);
              }}
              className="flex gap-2 pt-2 border-t border-[var(--border-subtle)]"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tell me what's blocking you right now..."
                className="flex-1 h-11 px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm"
              />
              <Button type="submit" disabled={!input.trim() || sending}>
                <Send className="w-4 h-4" /> Send
              </Button>
            </form>
          </Card>

          {/* Quick ADHD Prompt Chips */}
          <Card className="lg:col-span-4 space-y-3 h-fit tone-peach border-2">
            <h2 className="text-sm font-bold inline-flex items-center gap-1.5 text-[var(--text-primary)]">
              <Sparkles className="w-4 h-4 text-[var(--primary)]" /> Quick check-ins
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tap one whenever typing feels like too much effort.
            </p>
            <div className="flex flex-col gap-2">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => void handleSend(p)}
                  className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 hover:border-[var(--primary)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
                >
                  “{p}”
                </button>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 3 Generator Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="space-y-3 tone-lavender border-2">
              <Badge tone="cream">Goal → Milestones</Badge>
              <select
                value={selectedGoalId}
                onChange={(e) => setSelectedGoalId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
              >
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
              <Button
                className="w-full"
                variant="soft"
                onClick={async () => {
                  const g = goals.find((x) => x.id === selectedGoalId);
                  if (!g) return;
                  const prop = await requestGoalBreakdown({
                    goalId: g.id,
                    goalTitle: g.title,
                    goalDescription: g.description,
                    category: g.category,
                  });
                  setProposal(prop);
                }}
              >
                Propose Milestones
              </Button>
            </Card>

            <Card className="space-y-3 tone-mint border-2">
              <Badge tone="cream">Task → Tiny Steps</Badge>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
              >
                {openTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <Button
                className="w-full"
                variant="soft"
                disabled={!selectedTaskId}
                onClick={async () => {
                  const t = openTasks.find((x) => x.id === selectedTaskId);
                  if (!t) return;
                  const prop = await requestTaskBreakdown({
                    taskId: t.id,
                    taskTitle: t.title,
                    taskDescription: t.description,
                  });
                  setProposal(prop);
                }}
              >
                Break Into Micro-Steps
              </Button>
            </Card>

            <Card className="space-y-3 tone-peach border-2">
              <Badge tone="cream">Buffered Daily Plan</Badge>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={planEnergy}
                  onChange={(e) => setPlanEnergy(e.target.value as EnergyLevel)}
                  className="h-10 px-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
                >
                  <option value="low">Low energy</option>
                  <option value="medium">Medium</option>
                  <option value="high">High focus</option>
                </select>
                <input
                  type="number"
                  min={15}
                  max={480}
                  value={planMinutes}
                  onChange={(e) => setPlanMinutes(e.target.value)}
                  className="h-10 px-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs tabular-nums"
                  placeholder="Min"
                />
              </div>
              <Button
                className="w-full"
                variant="soft"
                onClick={async () => {
                  const prop = await requestDailyPlan({
                    energy: planEnergy,
                    availableMinutes: Number(planMinutes) || 120,
                    openTasks: openTasks.map((t) => ({
                      id: t.id,
                      title: t.title,
                      energyRequired: t.energyRequired,
                      estimatedMinutes: t.estimatedMinutes,
                    })),
                  });
                  setProposal(prop);
                }}
              >
                Suggest Top 3 (20% buffer)
              </Button>
            </Card>
          </div>

          {/* Editable Proposal Review Card (Explicit Consent Gate) */}
          {proposal && (
            <Card className="border-2 border-[var(--primary)] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge tone="lavender">Awaiting Confirmation</Badge>
                    <Badge tone="neutral">{proposal.sourceMode}</Badge>
                  </div>
                  <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                    {proposal.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{proposal.summary}</p>
                </div>
                <Button size="icon" variant="ghost" onClick={() => setProposal(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-2">
                {proposal.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-3"
                  >
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() =>
                        setProposal((prev) =>
                          prev
                            ? {
                                ...prev,
                                items: prev.items.map((x) =>
                                  x.id === item.id ? { ...x, selected: !x.selected } : x,
                                ),
                              }
                            : prev,
                        )
                      }
                      className="accent-[var(--primary)] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        setProposal((prev) =>
                          prev
                            ? {
                                ...prev,
                                items: prev.items.map((x) =>
                                  x.id === item.id ? { ...x, title: e.target.value } : x,
                                ),
                              }
                            : prev,
                        )
                      }
                      className="flex-1 bg-transparent text-xs font-semibold text-[var(--text-primary)] border-b border-transparent focus:border-[var(--primary)]"
                    />
                    {item.estimatedMinutes && (
                      <Badge tone="neutral" className="tabular-nums">
                        {item.estimatedMinutes}m
                      </Badge>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" onClick={() => setProposal(null)}>
                  Dismiss
                </Button>
                <Button onClick={handleApplyProposal}>
                  <Check className="w-4 h-4" /> Confirm &amp; Apply Selected
                </Button>
              </div>
            </Card>
          )}

          {/* Consented Weekly Review Helper */}
          <Card className="tone-cream border-2 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold">AI Weekly Supportive Review</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Uses only task, focus &amp; habit counts — private journal entries are never sent
                  without explicit opt-in.
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                disabled={reviewLoading}
                onClick={async () => {
                  setReviewLoading(true);
                  try {
                    const completedTasks = tasks.filter((t) => t.status === 'completed').length;
                    const focusMinutes = focusHistory.reduce(
                      (sum, s) => sum + (s.actualMinutes ?? s.plannedMinutes),
                      0,
                    );
                    const habitsDoneCount = habits.reduce(
                      (sum, h) => sum + h.completedDates.length,
                      0,
                    );
                    const res = await apiRequest<{
                      proposal: { summary: string; sourceMode: string };
                    }>('/ai/proposals/weekly-review', {
                      method: 'POST',
                      body: JSON.stringify({
                        completedTasks,
                        focusMinutes,
                        habitsDoneCount,
                        consentedJournalNotes: [],
                      }),
                    });
                    setReviewSummary({
                      summary: res.proposal.summary,
                      sourceMode: res.proposal.sourceMode,
                    });
                  } catch {
                    pushToast('Start the backend server to generate your review.', 'peach');
                  } finally {
                    setReviewLoading(false);
                  }
                }}
              >
                {reviewLoading ? 'Summarizing…' : 'Generate Review'}
              </Button>
            </div>
            {reviewSummary && (
              <div className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] p-3.5 text-xs leading-relaxed space-y-1">
                <Badge tone="sky">{reviewSummary.sourceMode}</Badge>
                <p>{reviewSummary.summary}</p>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
