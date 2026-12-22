import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  PiggyBank,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  DEFAULT_FINANCE_PROFILE,
  FINANCE_CATEGORY_META,
  INITIAL_FINANCE_LEARNING,
  type FinanceCategory,
  type FinanceEntry,
  type FinanceEntryKind,
  type FinanceLearningStatus,
  type FinanceLearningTopic,
  type FinanceProfile,
} from '@life-edit/shared';
import { apiRequest } from '../lib/apiClient';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { cn } from '../lib/utils';

type FinanceTab = 'overview' | 'budget' | 'funds' | 'learn' | 'review';

const formatInr = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, value || 0));

const currentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const todayIso = () => new Date().toISOString().slice(0, 10);

export function FinancePage() {
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const [tab, setTab] = React.useState<FinanceTab>('overview');
  const [syncState, setSyncState] = React.useState<'synced' | 'local'>('local');
  const [profile, setProfile] = React.useState<FinanceProfile>(DEFAULT_FINANCE_PROFILE);
  const [entries, setEntries] = React.useState<FinanceEntry[]>([]);
  const [learningTopics, setLearningTopics] = React.useState<FinanceLearningTopic[]>(
    INITIAL_FINANCE_LEARNING,
  );
  const [selectedMonth, setSelectedMonth] = React.useState<string>('2027-01');

  // Entry form
  const [kind, setKind] = React.useState<FinanceEntryKind>('expense');
  const [title, setTitle] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [category, setCategory] = React.useState<FinanceCategory>('food');
  const [date, setDate] = React.useState<string>(todayIso());
  const [notes, setNotes] = React.useState('');

  // Editable target fields
  const [editTargets, setEditTargets] = React.useState(false);
  const [immediateInput, setImmediateInput] = React.useState('100000');
  const [stretchInput, setStretchInput] = React.useState('300000');
  const [emergencyTargetInput, setEmergencyTargetInput] = React.useState('50000');
  const [travelTargetInput, setTravelTargetInput] = React.useState('0');
  const [savingsBaseInput, setSavingsBaseInput] = React.useState('0');
  const [emergencyCurrentInput, setEmergencyCurrentInput] = React.useState('0');
  const [travelCurrentInput, setTravelCurrentInput] = React.useState('0');

  // Monthly review text
  const [reviewDraft, setReviewDraft] = React.useState('');

  React.useEffect(() => {
    void apiRequest<{
      synced: boolean;
      profile: FinanceProfile;
      entries: FinanceEntry[];
      learningTopics: FinanceLearningTopic[];
    }>('/finance/overview')
      .then((res) => {
        setProfile(res.profile);
        setEntries(res.entries);
        setLearningTopics(res.learningTopics);
        setSyncState(res.synced ? 'synced' : 'local');
        setImmediateInput(String(res.profile.immediateSavingsTarget));
        setStretchInput(String(res.profile.stretchSavingsTarget));
        setEmergencyTargetInput(String(res.profile.emergencyFundTarget));
        setTravelTargetInput(String(res.profile.travelFundTarget));
        setSavingsBaseInput(String(res.profile.currentSavingsBase));
        setEmergencyCurrentInput(String(res.profile.emergencyFundCurrent));
        setTravelCurrentInput(String(res.profile.travelFundCurrent));
      })
      .catch(() => {
        setSyncState('local');
        setSelectedMonth(currentMonthKey());
      });
  }, []);

  React.useEffect(() => {
    setReviewDraft(profile.monthlyReviews?.[selectedMonth] ?? '');
  }, [profile.monthlyReviews, selectedMonth]);

  const monthEntries = React.useMemo(
    () => entries.filter((e) => e.monthKey === selectedMonth),
    [entries, selectedMonth],
  );

  const monthIncome = monthEntries
    .filter((e) => e.kind === 'income')
    .reduce((sum, e) => sum + e.amount, 0);
  const monthExpenses = monthEntries
    .filter((e) => e.kind === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);
  const monthSavingsLogged = monthEntries
    .filter((e) => e.kind === 'saving')
    .reduce((sum, e) => sum + e.amount, 0);

  const totalSavingsLogged = entries
    .filter((e) => e.kind === 'saving')
    .reduce((sum, e) => sum + e.amount, 0);

  const totalSavings = profile.currentSavingsBase + totalSavingsLogged;
  const immediatePct =
    profile.immediateSavingsTarget > 0
      ? Math.min(100, Math.round((totalSavings / profile.immediateSavingsTarget) * 100))
      : 0;
  const stretchPct =
    profile.stretchSavingsTarget > 0
      ? Math.min(100, Math.round((totalSavings / profile.stretchSavingsTarget) * 100))
      : 0;
  const emergencyPct =
    profile.emergencyFundTarget > 0
      ? Math.min(100, Math.round((profile.emergencyFundCurrent / profile.emergencyFundTarget) * 100))
      : 0;
  const travelPct =
    profile.travelFundTarget > 0
      ? Math.min(100, Math.round((profile.travelFundCurrent / profile.travelFundTarget) * 100))
      : 0;

  const categoryTotals = React.useMemo(() => {
    const map: Record<FinanceCategory, number> = {
      accommodation: 0,
      food: 0,
      transportation: 0,
      education: 0,
      shopping: 0,
      personal_care: 0,
      entertainment: 0,
      travel: 0,
      savings: 0,
      investments: 0,
    };
    monthEntries.forEach((e) => {
      if (e.category !== 'income') {
        map[e.category] += e.amount;
      }
    });
    return map;
  }, [monthEntries]);

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      pushToast('Enter a clear title and positive amount.', 'peach');
      return;
    }

    const payload = {
      kind,
      amount: numericAmount,
      category: kind === 'income' ? ('income' as const) : kind === 'saving' ? ('savings' as const) : category,
      title: title.trim(),
      date,
      notes: notes.trim() || undefined,
    };

    const localEntry: FinanceEntry = {
      id: `fin-${Date.now()}`,
      ...payload,
      monthKey: date.slice(0, 7),
      createdAt: new Date().toISOString(),
    };

    if (syncState === 'synced') {
      try {
        const res = await apiRequest<{ entry: FinanceEntry }>('/finance/entries', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setEntries((prev) => [res.entry, ...prev]);
      } catch {
        setEntries((prev) => [localEntry, ...prev]);
      }
    } else {
      setEntries((prev) => [localEntry, ...prev]);
    }

    setSelectedMonth(date.slice(0, 7));
    setTitle('');
    setAmount('');
    setNotes('');
    pushToast('Entry saved.', 'mint');
  };

  const handleDeleteEntry = async (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (syncState === 'synced') {
      await apiRequest(`/finance/entries/${id}`, { method: 'DELETE' }).catch(() => null);
    }
    pushToast('Entry removed.', 'cream');
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    const patch = {
      immediateSavingsTarget: Math.max(0, Number(immediateInput) || 0),
      stretchSavingsTarget: Math.max(0, Number(stretchInput) || 0),
      emergencyFundTarget: Math.max(0, Number(emergencyTargetInput) || 0),
      travelFundTarget: Math.max(0, Number(travelTargetInput) || 0),
      currentSavingsBase: Math.max(0, Number(savingsBaseInput) || 0),
      emergencyFundCurrent: Math.max(0, Number(emergencyCurrentInput) || 0),
      travelFundCurrent: Math.max(0, Number(travelCurrentInput) || 0),
    };
    setProfile((prev) => ({ ...prev, ...patch }));
    if (syncState === 'synced') {
      await apiRequest('/finance/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }).catch(() => null);
    }
    setEditTargets(false);
    pushToast('Targets & balances updated.', 'sky');
  };

  const handleLearningStatus = async (topicId: string, status: FinanceLearningStatus) => {
    setLearningTopics((prev) =>
      prev.map((t) => (t.id === topicId ? { ...t, status } : t)),
    );
    setProfile((prev) => ({
      ...prev,
      learningStatuses: { ...prev.learningStatuses, [topicId]: status },
    }));
    if (syncState === 'synced') {
      await apiRequest('/finance/profile', {
        method: 'PATCH',
        body: JSON.stringify({ learningStatus: { topicId, status } }),
      }).catch(() => null);
    }
  };

  const handleSaveReview = async () => {
    setProfile((prev) => ({
      ...prev,
      monthlyReviews: { ...prev.monthlyReviews, [selectedMonth]: reviewDraft },
    }));
    if (syncState === 'synced') {
      await apiRequest('/finance/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          monthlyReview: { monthKey: selectedMonth, note: reviewDraft },
        }),
      }).catch(() => null);
    }
    pushToast(`Saved ${selectedMonth} financial review.`, 'mint');
  };

  const understoodCount = learningTopics.filter((t) => t.status === 'understood').length;

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      {/* Header */}
      <section className="rounded-3xl border-2 border-[var(--ink)] tone-sky p-6 sm:p-7 shadow-[var(--shadow-md)] animate-pop-in">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="cream">2027 Financial Independence</Badge>
              <Badge tone={syncState === 'synced' ? 'mint' : 'peach'}>
                {syncState === 'synced' ? 'Cloud Synced' : 'Local Preview'}
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-primary)] tracking-tight">
              Money &amp; Savings Planner
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              No salary or future pay is assumed here. Everything starts honestly at{' '}
              <strong>₹0</strong> and updates only when you record real income, expenses, or
              savings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button
              variant="secondary"
              onClick={() => {
                setTab('overview');
                setEditTargets((v) => !v);
              }}
            >
              {editTargets ? 'Close Editor' : 'Edit Targets & Balances'}
            </Button>
            <Button onClick={() => setTab('budget')}>
              <Plus className="w-4 h-4" /> Log Entry
            </Button>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'overview', label: 'Overview & Goals', icon: TrendingUp, tone: 'sky' },
            { id: 'budget', label: 'Monthly Budget', icon: Wallet, tone: 'peach' },
            { id: 'funds', label: 'Savings & Funds', icon: PiggyBank, tone: 'mint' },
            { id: 'learn', label: `Learn Finance (${understoodCount}/${learningTopics.length})`, icon: BookOpen, tone: 'lavender' },
            { id: 'review', label: 'Monthly Review', icon: Calendar, tone: 'cream' },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold border-2 transition cursor-pointer',
                `tone-${item.tone}`,
                active
                  ? 'border-[var(--ink)] shadow-[var(--shadow-xs)] -translate-y-0.5'
                  : 'border-transparent opacity-80 hover:opacity-100',
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {editTargets && (
            <Card className="tone-cream p-5 space-y-4">
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Edit Targets &amp; Current Balances (INR)
              </h2>
              <form
                onSubmit={handleSaveTargets}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
              >
                <label className="text-xs font-bold space-y-1">
                  <span>Immediate Savings Target</span>
                  <input
                    type="number"
                    min="0"
                    value={immediateInput}
                    onChange={(e) => setImmediateInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
                  />
                </label>
                <label className="text-xs font-bold space-y-1">
                  <span>2027 Stretch Target</span>
                  <input
                    type="number"
                    min="0"
                    value={stretchInput}
                    onChange={(e) => setStretchInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
                  />
                </label>
                <label className="text-xs font-bold space-y-1">
                  <span>Starting / Existing Savings</span>
                  <input
                    type="number"
                    min="0"
                    value={savingsBaseInput}
                    onChange={(e) => setSavingsBaseInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
                  />
                </label>
                <label className="text-xs font-bold space-y-1">
                  <span>Emergency Fund Target</span>
                  <input
                    type="number"
                    min="0"
                    value={emergencyTargetInput}
                    onChange={(e) => setEmergencyTargetInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
                  />
                </label>
                <label className="text-xs font-bold space-y-1">
                  <span>Emergency Fund Saved</span>
                  <input
                    type="number"
                    min="0"
                    value={emergencyCurrentInput}
                    onChange={(e) => setEmergencyCurrentInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
                  />
                </label>
                <label className="text-xs font-bold space-y-1">
                  <span>Travel Fund Target</span>
                  <input
                    type="number"
                    min="0"
                    value={travelTargetInput}
                    onChange={(e) => setTravelTargetInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
                  />
                </label>
                <label className="text-xs font-bold space-y-1">
                  <span>Travel Fund Saved</span>
                  <input
                    type="number"
                    min="0"
                    value={travelCurrentInput}
                    onChange={(e) => setTravelCurrentInput(e.target.value)}
                    className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
                  />
                </label>
                <div className="flex items-end">
                  <Button type="submit" className="w-full">
                    Save Numbers
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Core Savings Bars */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="tone-mint p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge tone="cream">Immediate Milestone</Badge>
                  <h2 className="text-lg font-extrabold mt-2">
                    {formatInr(totalSavings)} / {formatInr(profile.immediateSavingsTarget)}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Includes starting balance ({formatInr(profile.currentSavingsBase)}) + logged
                    savings ({formatInr(totalSavingsLogged)}).
                  </p>
                </div>
                <span className="text-xl font-extrabold tabular-nums">{immediatePct}%</span>
              </div>
              <div className="h-3 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] overflow-hidden">
                <div
                  className="h-full bg-[var(--primary)] transition-all duration-300"
                  style={{ width: `${immediatePct}%` }}
                />
              </div>
            </Card>

            <Card className="tone-lavender p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge tone="cream">2027 Stretch Goal</Badge>
                  <h2 className="text-lg font-extrabold mt-2">
                    {formatInr(totalSavings)} / {formatInr(profile.stretchSavingsTarget)}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Aspirational only — feasible if employed throughout the year and expenses allow.
                  </p>
                </div>
                <span className="text-xl font-extrabold tabular-nums">{stretchPct}%</span>
              </div>
              <div className="h-3 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] overflow-hidden">
                <div
                  className="h-full bg-[var(--primary)] transition-all duration-300"
                  style={{ width: `${stretchPct}%` }}
                />
              </div>
            </Card>
          </div>

          {/* Safety & Quick Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="tone-peach p-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide opacity-80">
                Selected Month ({selectedMonth})
              </p>
              <p className="text-2xl font-extrabold tabular-nums">{formatInr(monthIncome)}</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Income logged · Expenses {formatInr(monthExpenses)} · Saved{' '}
                {formatInr(monthSavingsLogged)}
              </p>
            </Card>

            <Card className="tone-sky p-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide opacity-80">Emergency Fund</p>
              <p className="text-2xl font-extrabold tabular-nums">
                {formatInr(profile.emergencyFundCurrent)}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Target {formatInr(profile.emergencyFundTarget)} ({emergencyPct}%)
              </p>
            </Card>

            <Card className="tone-cream p-5 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide opacity-80">Travel Fund</p>
              <p className="text-2xl font-extrabold tabular-nums">
                {formatInr(profile.travelFundCurrent)}
              </p>
              <Link
                to="/bucket"
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[var(--primary)] hover:underline"
              >
                Open Travel Planner <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Card>
          </div>

          {/* Conservative Guidance Strip */}
          <Card className="tone-pink p-5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-[var(--text-primary)]" />
            <div className="space-y-1 text-xs text-[var(--text-secondary)] leading-relaxed">
              <p className="font-extrabold text-[var(--text-primary)]">
                Calm Money Ground Rules
              </p>
              <p>
                This planner never recommends risky investments or assumes a future paycheck. Focus
                first on tracking real expenses, building an emergency cushion, and learning
                conservative personal finance step by step.
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* MONTHLY BUDGET */}
      {tab === 'budget' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Add Entry Form */}
          <Card className="lg:col-span-5 tone-cream p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold">Log Income, Expense or Saving</h2>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-bold"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['expense', 'income', 'saving'] as FinanceEntryKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={cn(
                    'py-2 rounded-xl text-xs font-extrabold border-2 capitalize cursor-pointer transition',
                    kind === k
                      ? k === 'income'
                        ? 'tone-mint border-[var(--ink)]'
                        : k === 'saving'
                          ? 'tone-sky border-[var(--ink)]'
                          : 'tone-peach border-[var(--ink)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]',
                  )}
                >
                  {k}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddEntry} className="space-y-3">
              <input
                type="text"
                placeholder={
                  kind === 'income'
                    ? 'e.g., Stipend, Internship pay, Freelance'
                    : kind === 'saving'
                      ? 'e.g., Transfer to emergency fund'
                      : 'e.g., Metro pass, PG rent, DSA book'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="1"
                  step="any"
                  placeholder="Amount (₹)"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold tabular-nums"
                  required
                />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold"
                  required
                />
              </div>

              {kind === 'expense' && (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FinanceCategory)}
                  className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
                >
                  {(Object.keys(FINANCE_CATEGORY_META) as FinanceCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {FINANCE_CATEGORY_META[cat].label}
                    </option>
                  ))}
                </select>
              )}

              <input
                type="text"
                placeholder="Optional note"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border-2 border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />

              <Button type="submit" className="w-full">
                <Plus className="w-4 h-4" /> Save {kind}
              </Button>
            </form>
          </Card>

          {/* Breakdown & Entries */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="tone-peach p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold">
                  10 Expense Categories · {selectedMonth}
                </h2>
                <span className="text-xs font-extrabold tabular-nums">
                  Outflow {formatInr(monthExpenses)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(FINANCE_CATEGORY_META) as FinanceCategory[]).map((cat) => {
                  const meta = FINANCE_CATEGORY_META[cat];
                  const val = categoryTotals[cat];
                  const pct =
                    monthExpenses > 0 ? Math.min(100, Math.round((val / monthExpenses) * 100)) : 0;
                  return (
                    <div
                      key={cat}
                      className={cn(
                        'rounded-2xl border-2 border-[var(--ink)] p-3 space-y-1.5',
                        `tone-${meta.tone}`,
                      )}
                    >
                      <div className="flex items-center justify-between text-xs font-extrabold">
                        <span>{meta.label}</span>
                        <span className="tabular-nums">{formatInr(val)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="tone-sky p-5 space-y-3">
              <h2 className="text-base font-extrabold">Logged Entries ({monthEntries.length})</h2>
              {monthEntries.length === 0 ? (
                <EmptyState
                  icon={<Wallet className="w-6 h-6" />}
                  title={`No entries for ${selectedMonth}`}
                  description="Add real income, expenses, or savings whenever you have them."
                />
              ) : (
                <div className="space-y-2">
                  {monthEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold truncate">{entry.title}</p>
                        <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                          {entry.date} ·{' '}
                          {entry.category === 'income'
                            ? 'Income'
                            : FINANCE_CATEGORY_META[entry.category].label}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-extrabold tabular-nums">
                          {entry.kind === 'income' ? '+' : entry.kind === 'saving' ? '→ ' : '-'}
                          {formatInr(entry.amount)}
                        </span>
                        <button
                          onClick={() => void handleDeleteEntry(entry.id)}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-muted)] text-[var(--text-muted)] cursor-pointer"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* SAVINGS & FUNDS */}
      {tab === 'funds' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="tone-mint p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Badge tone="cream">Safety Cushion</Badge>
              <span className="text-sm font-extrabold tabular-nums">{emergencyPct}%</span>
            </div>
            <h2 className="text-xl font-extrabold">Emergency Fund</h2>
            <p className="text-3xl font-extrabold tabular-nums">
              {formatInr(profile.emergencyFundCurrent)}{' '}
              <span className="text-sm font-semibold text-[var(--text-secondary)]">
                of {formatInr(profile.emergencyFundTarget)}
              </span>
            </p>
            <div className="h-3 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] overflow-hidden">
              <div className="h-full bg-[var(--primary)]" style={{ width: `${emergencyPct}%` }} />
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Prioritise a basic emergency fund before independent 1RK/1BHK rent commitments or
              international trips.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setTab('overview');
                setEditTargets(true);
              }}
            >
              Update Balance
            </Button>
          </Card>

          <Card className="tone-sky p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Badge tone="cream">Adventures Fund</Badge>
              <span className="text-sm font-extrabold tabular-nums">{travelPct}%</span>
            </div>
            <h2 className="text-xl font-extrabold">Travel Savings Fund</h2>
            <p className="text-3xl font-extrabold tabular-nums">
              {formatInr(profile.travelFundCurrent)}{' '}
              <span className="text-sm font-semibold text-[var(--text-secondary)]">
                of {formatInr(profile.travelFundTarget)}
              </span>
            </p>
            <div className="h-3 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] overflow-hidden">
              <div className="h-full bg-[var(--primary)]" style={{ width: `${travelPct}%` }} />
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Use this fund to verify whether Vietnam, Bali, or a domestic getaway fits your real
              finances.
            </p>
            <Link to="/bucket">
              <Button size="sm">
                <Compass className="w-4 h-4" /> Open Travel Planner
              </Button>
            </Link>
          </Card>
        </div>
      )}

      {/* FINANCIAL LEARNING ROADMAP */}
      {tab === 'learn' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {learningTopics.map((topic, idx) => {
            const tones = ['lavender', 'peach', 'sky', 'mint', 'cream', 'pink'] as const;
            const tone = tones[idx % tones.length];
            return (
              <Card key={topic.id} className={cn('p-5 space-y-3', `tone-${tone}`)}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-extrabold">{topic.title}</h3>
                  {topic.status === 'understood' && (
                    <CheckCircle2 className="w-5 h-5 text-[var(--primary)] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {topic.summary}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['not_started', 'learning', 'understood'] as FinanceLearningStatus[]).map(
                    (st) => (
                      <button
                        key={st}
                        onClick={() => void handleLearningStatus(topic.id, st)}
                        className={cn(
                          'px-3 py-1 rounded-full text-[11px] font-extrabold border-[1.5px] cursor-pointer transition capitalize',
                          topic.status === st
                            ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
                        )}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ),
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* MONTHLY REVIEW */}
      {tab === 'review' && (
        <Card className="tone-cream p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold">Monthly Financial Review</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Reflect without guilt — what worked, what surprised you, and one gentle adjustment.
              </p>
            </div>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold"
            />
          </div>
          <textarea
            rows={7}
            value={reviewDraft}
            onChange={(e) => setReviewDraft(e.target.value)}
            placeholder={`Month: ${selectedMonth}\n- What did I spend wisely on?\n- Any unexpected expense?\n- How much could I realistically save?\n- One calm adjustment for next month:`}
            className="w-full rounded-2xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-4 text-sm leading-relaxed"
          />
          <Button onClick={() => void handleSaveReview()}>Save Review Note</Button>
        </Card>
      )}
    </div>
  );
}
