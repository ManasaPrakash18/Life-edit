import React from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Pencil,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  DSA_TOPICS,
  type DsaAssignedQuestion,
  type DsaAttemptRecord,
  type DsaDailyPlan,
  type DsaDailySummary,
  type DsaExperiencedDifficulty,
  type DsaHelpNeeded,
  type DsaMainChallenge,
  type DsaProblemStatus,
  type DsaReflection,
  type DsaRevisionItem,
  type DsaRevisionNeeded,
  type DsaTopicMastery,
} from '@life-edit/shared';
import { apiRequest } from '../../lib/apiClient';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { Badge, Button, Card, EmptyState, Modal } from '../ui';
import { DsaSkillTree } from './DsaSkillTree';
import { cn } from '../../lib/utils';

type DsaSubTab = 'today' | 'revisions' | 'history' | 'mastery' | 'skill_tree';

const STATUS_OPTIONS: Array<{ value: DsaProblemStatus; label: string }> = [
  { value: 'solved_independently', label: 'Solved independently' },
  { value: 'solved_with_hints', label: 'Solved with hints' },
  { value: 'solved_after_approach', label: 'Solved after seeing approach' },
  { value: 'partially_solved', label: 'Partially solved' },
  { value: 'could_not_solve', label: 'Could not solve' },
];

const DIFF_EXP_OPTIONS: Array<{ value: DsaExperiencedDifficulty; label: string }> = [
  { value: 'very_easy', label: 'Very Easy' },
  { value: 'easy', label: 'Easy' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'difficult', label: 'Difficult' },
  { value: 'very_difficult', label: 'Very Difficult' },
];

const CHALLENGE_OPTIONS: Array<{ value: DsaMainChallenge; label: string }> = [
  { value: 'understanding', label: 'Understanding the problem' },
  { value: 'approach', label: 'Identifying the correct approach' },
  { value: 'data_structure', label: 'Choosing the data structure' },
  { value: 'algorithm', label: 'Developing the algorithm' },
  { value: 'coding', label: 'Writing code' },
  { value: 'debugging', label: 'Debugging' },
  { value: 'time_complexity', label: 'Time complexity' },
  { value: 'edge_cases', label: 'Edge cases' },
  { value: 'other', label: 'Other' },
];

const HELP_OPTIONS: Array<{ value: DsaHelpNeeded; label: string }> = [
  { value: 'no_help', label: 'No help' },
  { value: 'small_hint', label: 'Small hint' },
  { value: 'multiple_hints', label: 'Multiple hints' },
  { value: 'editorial', label: 'Editorial / solution explanation' },
];

const DIFF_TONE: Record<'Easy' | 'Medium' | 'Hard', 'mint' | 'peach' | 'pink'> = {
  Easy: 'mint',
  Medium: 'peach',
  Hard: 'pink',
};

const MASTERY_TONE: Record<DsaTopicMastery['masteryLabel'], 'cream' | 'peach' | 'sky' | 'lavender' | 'mint'> = {
  Unexplored: 'cream',
  Foundational: 'peach',
  Building: 'sky',
  Solid: 'lavender',
  Strong: 'mint',
};

const statusLabel = (s?: string) =>
  STATUS_OPTIONS.find((o) => o.value === s)?.label ?? (s ? s.replace(/_/g, ' ') : 'Not reflected');

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function DailyDsaLogPanel() {
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const [subTab, setSubTab] = React.useState<DsaSubTab>('today');
  const [loading, setLoading] = React.useState(true);
  const [synced, setSynced] = React.useState(false);
  const [plan, setPlan] = React.useState<DsaDailyPlan | null>(null);
  const [yesterdaySummary, setYesterdaySummary] = React.useState<
    (DsaDailySummary & { dateKey: string }) | null
  >(null);
  const [revisions, setRevisions] = React.useState<DsaRevisionItem[]>([]);
  const [history, setHistory] = React.useState<DsaAttemptRecord[]>([]);
  const [mastery, setMastery] = React.useState<DsaTopicMastery[]>([]);

  // History filters
  const [hSearch, setHSearch] = React.useState('');
  const [hDate, setHDate] = React.useState('');
  const [hTopic, setHTopic] = React.useState('all');
  const [hDiff, setHDiff] = React.useState('all');
  const [hStatus, setHStatus] = React.useState('all');
  const [hConf, setHConf] = React.useState('all');
  const [hRev, setHRev] = React.useState('all');

  // Reflection modal state (shared for Today slot 1/2 AND editing History!)
  const [modalTarget, setModalTarget] = React.useState<{
    mode: 'today' | 'history';
    slot?: 1 | 2;
    attemptId?: string;
    title: string;
    topic: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
  } | null>(null);
  const [rStatus, setRStatus] = React.useState<DsaProblemStatus | ''>('');
  const [rDiffExp, setRDiffExp] = React.useState<DsaExperiencedDifficulty | ''>('');
  const [rWhereStuck, setRWhereStuck] = React.useState('');
  const [rMainChallenge, setRMainChallenge] = React.useState<DsaMainChallenge | ''>('');
  const [rWhatLearned, setRWhatLearned] = React.useState('');
  const [rMistakes, setRMistakes] = React.useState('');
  const [rHelp, setRHelp] = React.useState<DsaHelpNeeded | ''>('');
  const [rConf, setRConf] = React.useState<number | null>(null);
  const [rRevNeeded, setRRevNeeded] = React.useState<DsaRevisionNeeded | ''>('');
  const [saving, setSaving] = React.useState(false);

  const loadToday = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        synced: boolean;
        plan: DsaDailyPlan;
        yesterdaySummary: (DsaDailySummary & { dateKey: string }) | null;
        upcomingRevisions: DsaRevisionItem[];
        mastery: DsaTopicMastery[];
      }>('/dsa/today');
      setPlan(res.plan);
      setSynced(res.synced);
      setYesterdaySummary(res.yesterdaySummary);
      setRevisions(res.upcomingRevisions);
      setMastery(res.mastery);
    } catch {
      setSynced(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRevisions = React.useCallback(async () => {
    try {
      const res = await apiRequest<{ revisions: DsaRevisionItem[] }>('/dsa/revisions');
      setRevisions(res.revisions);
    } catch {
      // ignore offline
    }
  }, []);

  const loadHistory = React.useCallback(async () => {
    const params = new URLSearchParams();
    if (hSearch.trim()) params.set('q', hSearch.trim());
    if (hDate) params.set('date', hDate);
    if (hTopic !== 'all') params.set('topic', hTopic);
    if (hDiff !== 'all') params.set('difficulty', hDiff);
    if (hStatus !== 'all') params.set('status', hStatus);
    if (hConf !== 'all') params.set('confidence', hConf);
    if (hRev !== 'all') params.set('revision', hRev);
    try {
      const res = await apiRequest<{ attempts: DsaAttemptRecord[] }>(
        `/dsa/history?${params.toString()}`,
      );
      setHistory(res.attempts);
    } catch {
      setHistory([]);
    }
  }, [hSearch, hDate, hTopic, hDiff, hStatus, hConf, hRev]);

  React.useEffect(() => {
    void loadToday();
  }, [loadToday]);

  React.useEffect(() => {
    if (subTab === 'revisions') void loadRevisions();
    if (subTab === 'history') void loadHistory();
  }, [subTab, loadRevisions, loadHistory]);

  const openReflectionModal = (
    target: NonNullable<typeof modalTarget>,
    existing?: DsaReflection,
  ) => {
    setModalTarget(target);
    setRStatus(existing?.status ?? '');
    setRDiffExp(existing?.difficultyExperienced ?? '');
    setRWhereStuck(existing?.whereStuck ?? '');
    setRMainChallenge(existing?.mainChallenge ?? '');
    setRWhatLearned(existing?.whatLearned ?? '');
    setRMistakes(existing?.mistakesMade ?? '');
    setRHelp(existing?.helpNeeded ?? '');
    setRConf(existing?.confidence ?? null);
    setRRevNeeded(existing?.revisionNeeded ?? '');
  };

  const handleStateUpdate = async (slot: 1 | 2, state: 'started' | 'saved_for_later') => {
    setPlan((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((q) => (q.slot === slot ? { ...q, state } : q)),
          }
        : prev,
    );
    if (synced) {
      await apiRequest(`/dsa/today/${slot}/state`, {
        method: 'PATCH',
        body: JSON.stringify({ state }),
      }).catch(() => null);
    }
    pushToast(state === 'started' ? 'Marked as started — good luck!' : 'Saved for later.', 'sky');
  };

  const handleSaveReflection = async (isComplete: boolean) => {
    if (!modalTarget) return;
    setSaving(true);
    const payload = {
      status: rStatus || undefined,
      difficultyExperienced: rDiffExp || undefined,
      whereStuck: rWhereStuck.trim() || undefined,
      mainChallenge: rMainChallenge || undefined,
      whatLearned: rWhatLearned.trim() || undefined,
      mistakesMade: rMistakes.trim() || undefined,
      helpNeeded: rHelp || undefined,
      confidence: rConf ?? undefined,
      revisionNeeded: rRevNeeded || undefined,
      isComplete,
    };

    try {
      if (modalTarget.mode === 'today' && modalTarget.slot) {
        const res = await apiRequest<{ plan: DsaDailyPlan; tomorrowPrepared?: boolean }>(
          `/dsa/today/${modalTarget.slot}/reflection`,
          {
            method: 'POST',
            body: JSON.stringify(payload),
          },
        );
        setPlan(res.plan);
        pushToast(
          res.tomorrowPrepared
            ? 'Reflection saved! Tomorrow’s 2 adaptive questions are ready.'
            : isComplete
              ? 'Reflection saved & revision schedule updated!'
              : 'Partial reflection saved.',
          'mint',
        );
        void loadToday();
      } else if (modalTarget.mode === 'history' && modalTarget.attemptId) {
        await apiRequest(`/dsa/history/${modalTarget.attemptId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        pushToast('Updated reflection & spaced revision.', 'mint');
        void loadHistory();
        void loadToday();
      }
      setModalTarget(null);
    } catch {
      pushToast('Could not save reflection — make sure the API server is running.', 'peach');
    } finally {
      setSaving(false);
    }
  };

  const handleRevisionAction = async (
    id: string,
    patch: { status?: 'pending' | 'completed'; dueDate?: string },
  ) => {
    try {
      await apiRequest(`/dsa/revisions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      pushToast(patch.status === 'completed' ? 'Revision completed!' : 'Revision rescheduled.', 'mint');
      void loadRevisions();
      void loadToday();
    } catch {
      pushToast('Could not update revision item.', 'peach');
    }
  };

  const pendingReflections =
    plan?.questions.filter((q) => !q.reflection?.isComplete).length ?? 0;
  const dueRevisionsCount = revisions.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-5 w-full max-w-full overflow-x-hidden">
      {/* Sub-navigation inside Daily DSA Log */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'today', label: 'Today’s 2 Questions', icon: Target, tone: 'lavender' },
              { id: 'revisions', label: `Spaced Revisions (${dueRevisionsCount})`, icon: RefreshCw, tone: 'peach' },
              { id: 'history', label: 'Learning History', icon: History, tone: 'sky' },
              { id: 'mastery', label: 'Topic Mastery (18)', icon: BookOpen, tone: 'mint' },
              { id: 'skill_tree', label: 'Skill Tree Map', icon: Sparkles, tone: 'cream' },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold border-2 transition cursor-pointer',
                  `tone-${item.tone}`,
                  subTab === item.id
                    ? 'border-[var(--ink)] shadow-[var(--shadow-xs)] -translate-y-0.5'
                    : 'border-transparent opacity-80 hover:opacity-100',
                )}
              >
                <Icon className="w-3.5 h-3.5" /> {item.label}
              </button>
            );
          })}
        </div>
        <Badge tone={synced ? 'mint' : 'peach'}>
          {synced ? 'Synced · Daily Set Locked' : 'Local / Server Offline'}
        </Badge>
      </div>

      {/* ======================== TODAY (2 QUESTIONS) ======================== */}
      {subTab === 'today' && (
        <div className="space-y-5">
          {loading ? (
            <Card className="tone-cream p-6 text-center text-xs font-semibold">
              Loading today’s adaptive DSA pair…
            </Card>
          ) : plan ? (
            <>
              {/* Today's Focus Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <Card className="tone-cream p-4 md:col-span-2 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="lavender">{plan.dateKey}</Badge>
                    <Badge tone="sky">Adaptive Engine</Badge>
                  </div>
                  <h2 className="text-base font-extrabold mt-1">
                    Today’s Focus: {plan.learningFocus}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Exactly 2 verified problems locked for today — opening the app again never
                    replaces them. Missed a day? No guilt; we continue right from your latest log.
                  </p>
                </Card>

                <Card className="tone-peach p-4 flex flex-col justify-between">
                  <p className="text-[11px] font-bold uppercase opacity-75">Pending Reflections</p>
                  <p className="text-3xl font-extrabold tabular-nums">{pendingReflections}/2</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {dueRevisionsCount} revision{dueRevisionsCount === 1 ? '' : 's'} queued
                  </p>
                </Card>
              </div>

              {/* Exactly 2 Recommended Question Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {plan.questions.map((q: DsaAssignedQuestion) => (
                  <Card
                    key={q.problemId}
                    className={cn(
                      'p-5 flex flex-col gap-3.5 border-2 border-[var(--ink)]',
                      q.slot === 1 ? 'tone-lavender' : 'tone-sky',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="cream">Q{q.slot}</Badge>
                        <Badge tone={DIFF_TONE[q.difficulty]}>{q.difficulty}</Badge>
                        <Badge tone="neutral">{q.platform}</Badge>
                        {q.isRevision && <Badge tone="peach">Spaced Revision</Badge>}
                      </div>
                      {q.state === 'reflected' ? (
                        <Badge tone="mint">
                          <CheckCircle2 className="w-3 h-3" /> Reflected
                        </Badge>
                      ) : q.state === 'started' ? (
                        <Badge tone="sky">Started</Badge>
                      ) : q.state === 'saved_for_later' ? (
                        <Badge tone="cream">Saved</Badge>
                      ) : null}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-lg font-extrabold leading-snug">{q.title}</h3>
                      <p className="text-xs font-semibold text-[var(--text-secondary)]">
                        {q.topic} · {q.subtopic}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--ink)]/30 bg-[var(--bg-surface)]/80 p-3 text-xs leading-relaxed">
                      <p className="font-extrabold text-[11px] uppercase tracking-wide opacity-70 mb-0.5">
                        Why this problem today
                      </p>
                      <p>{q.reason}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> ~{q.estimatedMinutes} min
                      </span>
                      {q.prerequisites && q.prerequisites.length > 0 && (
                        <span>Prereqs: {q.prerequisites.join(', ')}</span>
                      )}
                    </div>

                    {q.reflection && (
                      <div className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] space-y-0.5">
                        <p className="font-extrabold">
                          {statusLabel(q.reflection.status)}
                          {q.reflection.confidence ? ` · Confidence ${q.reflection.confidence}/5` : ''}
                        </p>
                        {q.reflection.whatLearned && (
                          <p className="text-[var(--text-secondary)] line-clamp-2">
                            Learned: {q.reflection.whatLearned}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 mt-auto pt-1">
                      <a href={q.url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm">
                          <ExternalLink className="w-3.5 h-3.5" /> Open Problem
                        </Button>
                      </a>
                      {q.state !== 'started' && q.state !== 'reflected' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleStateUpdate(q.slot, 'started')}
                        >
                          <Play className="w-3.5 h-3.5" /> Mark Started
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="soft"
                        onClick={() =>
                          openReflectionModal(
                            {
                              mode: 'today',
                              slot: q.slot,
                              title: q.title,
                              topic: q.topic,
                              difficulty: q.difficulty,
                            },
                            q.reflection,
                          )
                        }
                      >
                        <Pencil className="w-3.5 h-3.5" />{' '}
                        {q.reflection ? 'Edit Reflection' : 'Submit Reflection'}
                      </Button>
                      {q.state !== 'saved_for_later' && q.state !== 'reflected' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleStateUpdate(q.slot, 'saved_for_later')}
                        >
                          <Bookmark className="w-3.5 h-3.5" /> Later
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>

              {/* Today's AI Daily Learning Summary */}
              {plan.dailySummary && (
                <Card className="tone-mint p-5 space-y-3 border-2 border-[var(--ink)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold flex items-center gap-2">
                      <Sparkles className="w-4.5 h-4.5" /> Today’s Learning Summary
                    </h3>
                    <Badge tone="cream">{plan.dailySummary.sourceMode}</Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-xl border border-[var(--ink)]/30 bg-[var(--bg-surface)]/80 p-3">
                      <p className="font-extrabold mb-0.5">What went well</p>
                      <p>{plan.dailySummary.didWell}</p>
                    </div>
                    <div className="rounded-xl border border-[var(--ink)]/30 bg-[var(--bg-surface)]/80 p-3">
                      <p className="font-extrabold mb-0.5">Where you struggled</p>
                      <p>{plan.dailySummary.struggledWith}</p>
                    </div>
                    <div className="rounded-xl border border-[var(--ink)]/30 bg-[var(--bg-surface)]/80 p-3">
                      <p className="font-extrabold mb-0.5">What you learned</p>
                      <p>{plan.dailySummary.learned}</p>
                    </div>
                    <div className="rounded-xl border border-[var(--ink)]/30 bg-[var(--bg-surface)]/80 p-3">
                      <p className="font-extrabold mb-0.5">What to improve</p>
                      <p>{plan.dailySummary.toImprove}</p>
                    </div>
                    <div className="rounded-xl border border-[var(--ink)]/30 bg-[var(--bg-surface)]/80 p-3 sm:col-span-2">
                      <p className="font-extrabold mb-0.5">Tomorrow’s learning focus</p>
                      <p>{plan.dailySummary.tomorrowFocus}</p>
                    </div>
                  </div>
                </Card>
              )}

              {/* Yesterday's Summary */}
              {yesterdaySummary && (
                <Card className="tone-cream p-4 space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span className="font-extrabold">
                      Yesterday’s Summary ({yesterdaySummary.dateKey})
                    </span>
                  </div>
                  <p>{yesterdaySummary.didWell}</p>
                  <p className="text-[var(--text-secondary)]">
                    Focus carried forward: {yesterdaySummary.tomorrowFocus}
                  </p>
                </Card>
              )}
            </>
          ) : (
            <EmptyState
              icon={<Target className="w-6 h-6" />}
              title="Daily DSA Log is ready"
              description="Make sure the backend API server is running to load your 2 adaptive problems."
            />
          )}
        </div>
      )}

      {/* ======================== SPACED REVISIONS ======================== */}
      {subTab === 'revisions' && (
        <div className="space-y-3">
          {revisions.length === 0 ? (
            <EmptyState
              icon={<RefreshCw className="w-6 h-6" />}
              title="No revisions scheduled yet"
              description="After you submit reflections, problems that need reinforcement are auto-scheduled on a 1 → 3 → 7 → 14 → 30 day ladder."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {revisions.map((rev) => (
                <Card
                  key={rev.id}
                  className={cn(
                    'p-4 space-y-2.5',
                    rev.status === 'completed'
                      ? 'tone-mint opacity-80'
                      : rev.resetCount >= 2
                        ? 'tone-pink'
                        : 'tone-peach',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge tone={DIFF_TONE[rev.difficulty]}>{rev.difficulty}</Badge>
                      <Badge tone="cream">Every {rev.intervalDays}d</Badge>
                      {rev.resetCount >= 2 && (
                        <Badge tone="neutral">
                          <AlertCircle className="w-3 h-3" /> Repeatedly forgotten ({rev.resetCount}×)
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] font-extrabold tabular-nums">
                      Due {rev.dueDate}
                    </span>
                  </div>
                  <div>
                    <a
                      href={rev.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-extrabold hover:underline inline-flex items-center gap-1"
                    >
                      {rev.title} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <p className="text-xs text-[var(--text-secondary)]">{rev.topic}</p>
                    {rev.reason && (
                      <p className="text-[11px] opacity-80 mt-0.5">{rev.reason}</p>
                    )}
                  </div>
                  {rev.status === 'pending' && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Button
                        size="sm"
                        onClick={() => void handleRevisionAction(rev.id, { status: 'completed' })}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Revised
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void handleRevisionAction(rev.id, { dueDate: addDays(rev.dueDate, 1) })
                        }
                      >
                        +1d
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void handleRevisionAction(rev.id, { dueDate: addDays(rev.dueDate, 3) })
                        }
                      >
                        +3d
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void handleRevisionAction(rev.id, { dueDate: addDays(rev.dueDate, 7) })
                        }
                      >
                        +7d
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================== SEARCHABLE HISTORY ======================== */}
      {subTab === 'history' && (
        <div className="space-y-4">
          <Card className="tone-cream p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Search title, topic, mistakes, or takeaway…"
                value={hSearch}
                onChange={(e) => setHSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
            </div>
            <input
              type="date"
              value={hDate}
              onChange={(e) => setHDate(e.target.value)}
              className="h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
            <select
              value={hTopic}
              onChange={(e) => setHTopic(e.target.value)}
              className="h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              <option value="all">All 18 topics</option>
              {DSA_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={hDiff}
              onChange={(e) => setHDiff(e.target.value)}
              className="h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              <option value="all">Any difficulty</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <select
              value={hStatus}
              onChange={(e) => setHStatus(e.target.value)}
              className="h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              <option value="all">Any status</option>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              value={hConf}
              onChange={(e) => setHConf(e.target.value)}
              className="h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              <option value="all">Any confidence</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={String(n)}>
                  Confidence {n}/5
                </option>
              ))}
            </select>
            <select
              value={hRev}
              onChange={(e) => setHRev(e.target.value)}
              className="h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              <option value="all">Revision: Any</option>
              <option value="yes">Needs revision</option>
              <option value="not_sure">Not sure</option>
              <option value="no">No revision needed</option>
            </select>
          </Card>

          {history.length === 0 ? (
            <EmptyState
              icon={<History className="w-6 h-6" />}
              title="No matching attempts yet"
              description="Submit your first reflection on Today’s 2 Questions to start building your adaptive learning history."
            />
          ) : (
            <div className="space-y-3">
              {history.map((att) => (
                <Card key={att.id} className="tone-sky p-4 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <Badge tone="cream">{att.dateKey}</Badge>
                        <Badge tone={DIFF_TONE[att.difficulty]}>{att.difficulty}</Badge>
                        <Badge tone="mint">{statusLabel(att.reflection.status)}</Badge>
                        {att.reflection.confidence && (
                          <Badge tone="neutral">{att.reflection.confidence}/5</Badge>
                        )}
                      </div>
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-extrabold hover:underline inline-flex items-center gap-1"
                      >
                        {att.title} <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {att.topic} · {att.subtopic}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        openReflectionModal(
                          {
                            mode: 'history',
                            attemptId: att.id,
                            title: att.title,
                            topic: att.topic,
                            difficulty: att.difficulty,
                          },
                          att.reflection,
                        )
                      }
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </Button>
                  </div>
                  {(att.reflection.whereStuck ||
                    att.reflection.mistakesMade ||
                    att.reflection.whatLearned) && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] pt-1">
                      {att.reflection.whereStuck && (
                        <div className="rounded-xl bg-[var(--bg-surface)]/80 border border-[var(--ink)]/25 p-2">
                          <strong>Stuck:</strong> {att.reflection.whereStuck}
                        </div>
                      )}
                      {att.reflection.mistakesMade && (
                        <div className="rounded-xl bg-[var(--bg-surface)]/80 border border-[var(--ink)]/25 p-2">
                          <strong>Mistakes:</strong> {att.reflection.mistakesMade}
                        </div>
                      )}
                      {att.reflection.whatLearned && (
                        <div className="rounded-xl bg-[var(--bg-surface)]/80 border border-[var(--ink)]/25 p-2">
                          <strong>Learned:</strong> {att.reflection.whatLearned}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================== TOPIC MASTERY (18 TOPICS) ======================== */}
      {subTab === 'skill_tree' && <DsaSkillTree mastery={mastery} />}

      {subTab === 'mastery' && (
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Mastery weighs <strong>independence</strong>, <strong>recent confidence</strong>,{' '}
            <strong>spaced-revision retention</strong>, and topic coverage — never raw problem
            count alone.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {mastery.map((m) => (
              <Card
                key={m.topic}
                className={cn('p-4 space-y-2', `tone-${MASTERY_TONE[m.masteryLabel]}`)}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold">{m.topic}</h3>
                  <Badge tone="cream">{m.masteryLabel}</Badge>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--primary)] transition-all duration-300"
                    style={{ width: `${m.masteryScore}%` }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1 text-[11px] font-semibold">
                  <span>Tried: {m.attempted}</span>
                  <span>Solo: {m.solvedIndependently}</span>
                  <span>Conf: {m.recentConfidence ?? '—'}</span>
                </div>
                {m.revisionsDue > 0 && (
                  <p className="text-[11px] font-extrabold">
                    {m.revisionsDue} revision{m.revisionsDue === 1 ? '' : 's'} due
                  </p>
                )}
                {m.commonMistakes.length > 0 && (
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                    Watch: {m.commonMistakes[0]}
                  </p>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ======================== FULL REFLECTION MODAL (A–I) ======================== */}
      <Modal
        open={Boolean(modalTarget)}
        onClose={() => setModalTarget(null)}
        title={modalTarget ? `Reflection — ${modalTarget.title}` : 'Reflection'}
        subtitle="Every field is optional. Save a partial draft anytime or finish when ready."
      >
        <div className="space-y-3.5 max-h-[68dvh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-bold space-y-1">
              <span>A. Problem status</span>
              <select
                value={rStatus}
                onChange={(e) => setRStatus(e.target.value as DsaProblemStatus | '')}
                className="w-full h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
              >
                <option value="">Select…</option>
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold space-y-1">
              <span>B. Difficulty experienced</span>
              <select
                value={rDiffExp}
                onChange={(e) => setRDiffExp(e.target.value as DsaExperiencedDifficulty | '')}
                className="w-full h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
              >
                <option value="">Select…</option>
                {DIFF_EXP_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="text-xs font-bold space-y-1 block">
            <span>C. Where did I get stuck?</span>
            <textarea
              rows={2}
              value={rWhereStuck}
              onChange={(e) => setRWhereStuck(e.target.value)}
              placeholder="e.g., Unsure when to shrink the left pointer…"
              className="w-full p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-bold space-y-1">
              <span>D. Main challenge</span>
              <select
                value={rMainChallenge}
                onChange={(e) => setRMainChallenge(e.target.value as DsaMainChallenge | '')}
                className="w-full h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
              >
                <option value="">Select…</option>
                {CHALLENGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold space-y-1">
              <span>G. How much help did I need?</span>
              <select
                value={rHelp}
                onChange={(e) => setRHelp(e.target.value as DsaHelpNeeded | '')}
                className="w-full h-9 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
              >
                <option value="">Select…</option>
                {HELP_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="text-xs font-bold space-y-1 block">
            <span>E. What did I learn?</span>
            <textarea
              rows={2}
              value={rWhatLearned}
              onChange={(e) => setRWhatLearned(e.target.value)}
              placeholder="Key pattern, invariant, or intuition…"
              className="w-full p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
          </label>

          <label className="text-xs font-bold space-y-1 block">
            <span>F. What mistakes did I make?</span>
            <textarea
              rows={2}
              value={rMistakes}
              onChange={(e) => setRMistakes(e.target.value)}
              placeholder="Off-by-one, missed empty input, wrong DS…"
              className="w-full p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-xs font-bold block">H. Confidence (1–5)</span>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRConf(n)}
                    className={cn(
                      'w-9 h-9 rounded-xl border-2 border-[var(--ink)] text-xs font-extrabold cursor-pointer transition',
                      rConf === n
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                        : 'bg-[var(--bg-surface)]',
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold block">I. Revision needed?</span>
              <div className="flex gap-1.5">
                {(
                  [
                    { value: 'yes', label: 'Yes' },
                    { value: 'no', label: 'No' },
                    { value: 'not_sure', label: 'Not sure' },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setRRevNeeded(o.value)}
                    className={cn(
                      'px-3 h-9 rounded-xl border-2 border-[var(--ink)] text-xs font-extrabold cursor-pointer transition',
                      rRevNeeded === o.value
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                        : 'bg-[var(--bg-surface)]',
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <Button
              variant="secondary"
              size="sm"
              disabled={saving}
              onClick={() => void handleSaveReflection(false)}
            >
              Save Partial Draft
            </Button>
            <Button
              size="sm"
              disabled={saving}
              onClick={() => void handleSaveReflection(true)}
            >
              Submit Reflection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
